// Business logic for the daytona module: per-owner sandboxes, shell commands, files and desktop control.

import { Daytona, DaytonaNotFoundError } from '@daytona/sdk'
import type { Sandbox } from '@daytona/sdk/v0'
import { requireEnv } from '../../shared/config/env.js'
import { truncateText } from '../../shared/utils/truncate.js'
import {
  DEFAULT_COMMAND_TIMEOUT_SECONDS,
  DESKTOP_ACTIVE_STATUS,
  DESKTOP_SETTLE_MS,
  ENV_DAYTONA_API_KEY,
  MAX_COMMAND_OUTPUT_CHARS,
  MAX_COMMAND_TIMEOUT_SECONDS,
  MAX_FILE_READ_CHARS,
  SANDBOX_AUTO_DELETE_MINUTES,
  SANDBOX_AUTO_STOP_MINUTES,
  SANDBOX_LANGUAGE,
  SANDBOX_NAME_PREFIX,
  SANDBOX_START_TIMEOUT_SECONDS,
  SCREENSHOT_QUALITY
} from './daytona.constants.js'
import type { CommandResult, DesktopActionInput, DesktopResult } from './daytona.types.js'
import { quoteShell, toSandboxName } from './utils/sandbox-names.js'

/** Lazily created client, so importing this file never requires the key. */
let client: Daytona | undefined

/** Sandbox lookups already in flight, so parallel tool calls share one create instead of racing. */
const pendingSandboxes = new Map<string, Promise<Sandbox>>()

/**
 * Returns the shared Daytona client, creating it on first use.
 * @returns A configured Daytona client.
 * @throws If DAYTONA_API_KEY is not set.
 */
const getClient = (): Daytona => {
  client ??= new Daytona({ apiKey: requireEnv(ENV_DAYTONA_API_KEY) })
  return client
}

/**
 * Finds the owner's sandbox, or creates it when it does not exist yet.
 * @param name - The sandbox name.
 * @param ownerKey - Raw owner key, stored as a label for debugging in the dashboard.
 * @returns A sandbox that exists (it may not be running yet).
 */
const findOrCreateSandbox = async (name: string, ownerKey: string): Promise<Sandbox> => {
  const daytona = getClient().v0
  try {
    return await daytona.get(name)
  } catch (err) {
    // Only "not found" means we should create; auth or network errors must surface
    if (!(err instanceof DaytonaNotFoundError)) throw err
  }
  return daytona.create(
    {
      name,
      language: SANDBOX_LANGUAGE,
      labels: { owner: ownerKey },
      autoStopInterval: SANDBOX_AUTO_STOP_MINUTES,
      autoDeleteInterval: SANDBOX_AUTO_DELETE_MINUTES
    },
    { timeout: SANDBOX_START_TIMEOUT_SECONDS }
  )
}

/**
 * Returns a running sandbox for the owner, creating or restarting it as needed.
 * @param ownerKey - Identifies who the sandbox belongs to (for example a chat id).
 * @returns A started sandbox.
 */
export const getSandbox = async (ownerKey: string): Promise<Sandbox> => {
  const name = toSandboxName(SANDBOX_NAME_PREFIX, ownerKey)
  let pending = pendingSandboxes.get(name)
  if (!pending) {
    pending = findOrCreateSandbox(name, ownerKey).finally(() => pendingSandboxes.delete(name))
    pendingSandboxes.set(name, pending)
  }
  const sandbox = await pending
  // An idle sandbox auto-stops; wake it so the caller never sees a stopped machine
  if (sandbox.state !== 'started') await sandbox.start(SANDBOX_START_TIMEOUT_SECONDS)
  return sandbox
}

/**
 * Runs a shell command in the owner's sandbox.
 * @param ownerKey - Whose sandbox to use.
 * @param command - The shell command.
 * @param cwd - Working directory (relative to the sandbox home unless absolute).
 * @param timeoutSeconds - How long the command may run.
 * @returns Exit code and shortened output.
 */
export const runCommand = async (
  ownerKey: string,
  command: string,
  cwd?: string,
  timeoutSeconds: number = DEFAULT_COMMAND_TIMEOUT_SECONDS
): Promise<CommandResult> => {
  const sandbox = await getSandbox(ownerKey)
  const timeout = Math.min(timeoutSeconds, MAX_COMMAND_TIMEOUT_SECONDS)
  const response = await sandbox.process.executeCommand(command, cwd, undefined, timeout)
  return { exitCode: response.exitCode, output: truncateText(response.result ?? '', MAX_COMMAND_OUTPUT_CHARS) }
}

/**
 * Writes bytes to a file in the owner's sandbox, creating parent folders.
 * @param ownerKey - Whose sandbox to use.
 * @param path - Destination path (relative to the sandbox home unless absolute).
 * @param data - The file content.
 * @returns Resolves when the file is written.
 */
export const writeSandboxFile = async (ownerKey: string, path: string, data: Buffer): Promise<void> => {
  const sandbox = await getSandbox(ownerKey)
  const folder = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : ''
  // The upload API needs the folder to exist already
  if (folder) await sandbox.process.executeCommand(`mkdir -p ${quoteShell(folder)}`)
  await sandbox.fs.uploadFile(data, path)
}

/**
 * Reads a file from the owner's sandbox.
 * @param ownerKey - Whose sandbox to use.
 * @param path - Source path (relative to the sandbox home unless absolute).
 * @returns The file bytes.
 * @throws If the file does not exist.
 */
export const readSandboxFile = async (ownerKey: string, path: string): Promise<Buffer> => {
  const sandbox = await getSandbox(ownerKey)
  return sandbox.fs.downloadFile(path)
}

/**
 * Reads a text file from the owner's sandbox, shortened for the model.
 * @param ownerKey - Whose sandbox to use.
 * @param path - Source path.
 * @returns The file text, cut at the size limit.
 */
export const readSandboxText = async (ownerKey: string, path: string): Promise<string> =>
  truncateText((await readSandboxFile(ownerKey, path)).toString('utf8'), MAX_FILE_READ_CHARS)

/**
 * Makes sure the sandbox desktop (display, window manager, VNC) is running.
 * @param sandbox - The started sandbox.
 * @returns Resolves once the desktop processes are up.
 */
const ensureDesktop = async (sandbox: Sandbox): Promise<void> => {
  const { status } = await sandbox.computerUse.getStatus()
  // Desktop processes die when the sandbox auto-stops, so check every time
  if (status !== DESKTOP_ACTIVE_STATUS) await sandbox.computerUse.start()
}

/**
 * Takes a compressed screenshot of the desktop.
 * @param sandbox - The sandbox with a running desktop.
 * @returns Base64 JPEG data.
 * @throws If the screenshot comes back empty.
 */
const takeScreenshot = async (sandbox: Sandbox): Promise<string> => {
  const shot = await sandbox.computerUse.screenshot.takeCompressed({ format: 'jpeg', quality: SCREENSHOT_QUALITY })
  if (!shot.screenshot) throw new Error('The desktop returned an empty screenshot.')
  return shot.screenshot
}

/**
 * Returns a required numeric field of a desktop action.
 * @param value - The possibly missing value.
 * @param name - Field name, used in the error message the model sees.
 * @returns The number.
 * @throws If the value is missing.
 */
const needNumber = (value: number | undefined, name: string): number => {
  if (value === undefined) throw new Error(`This desktop action needs "${name}".`)
  return value
}

/**
 * Performs the mouse/keyboard part of a desktop action (everything except the screenshot).
 * @param sandbox - The sandbox with a running desktop.
 * @param input - The action and its parameters.
 * @returns A short note describing what was done.
 */
const performDesktopAction = async (sandbox: Sandbox, input: DesktopActionInput): Promise<string> => {
  const { mouse, keyboard } = sandbox.computerUse
  switch (input.action) {
    case 'click':
      await mouse.click(needNumber(input.x, 'x'), needNumber(input.y, 'y'), input.button ?? 'left', input.double ?? false)
      return `Clicked at (${input.x}, ${input.y}).`
    case 'move':
      await mouse.move(needNumber(input.x, 'x'), needNumber(input.y, 'y'))
      return `Moved the mouse to (${input.x}, ${input.y}).`
    case 'drag':
      await mouse.drag(needNumber(input.x, 'x'), needNumber(input.y, 'y'), needNumber(input.toX, 'toX'), needNumber(input.toY, 'toY'))
      return `Dragged from (${input.x}, ${input.y}) to (${input.toX}, ${input.toY}).`
    case 'scroll':
      await mouse.scroll(needNumber(input.x, 'x'), needNumber(input.y, 'y'), input.direction ?? 'down', input.amount ?? 3)
      return `Scrolled ${input.direction ?? 'down'}.`
    case 'type':
      if (input.text === undefined) throw new Error('This desktop action needs "text".')
      await keyboard.type(input.text)
      return `Typed ${input.text.length} characters.`
    case 'key':
      if (!input.keys) throw new Error('This desktop action needs "keys".')
      // A chord like "ctrl+s" is a hotkey; a lone key like "enter" is a plain key press
      if (input.keys.includes('+')) await keyboard.hotkey(input.keys)
      else await keyboard.press(input.keys)
      return `Pressed ${input.keys}.`
    default:
      return 'Took a screenshot.'
  }
}

/**
 * Runs one desktop action in the owner's sandbox and returns a fresh screenshot.
 * @param ownerKey - Whose sandbox to use.
 * @param input - The action and its parameters.
 * @returns A note and the screen after the action.
 */
export const runDesktopAction = async (ownerKey: string, input: DesktopActionInput): Promise<DesktopResult> => {
  const sandbox = await getSandbox(ownerKey)
  await ensureDesktop(sandbox)
  const note = await performDesktopAction(sandbox, input)
  // Let the UI react before looking at it; a screenshot taken instantly shows the old screen
  if (input.action !== 'screenshot') await new Promise((resolve) => setTimeout(resolve, DESKTOP_SETTLE_MS))
  return { note, screenshotBase64: await takeScreenshot(sandbox) }
}
