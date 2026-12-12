// Types for the daytona module.

/** Returns the key (for example a chat id) that identifies whose sandbox to use. */
export type SandboxKeyGetter = () => string

/** Result of running a shell command in the sandbox. */
export interface CommandResult {
  exitCode: number
  /** Combined output, shortened to fit the model's context. */
  output: string
}

/** Desktop actions the agent can perform. */
export type DesktopAction = 'screenshot' | 'click' | 'move' | 'type' | 'key' | 'scroll' | 'drag'

/** Inputs of one desktop action; which fields are needed depends on the action. */
export interface DesktopActionInput {
  action: DesktopAction
  x?: number
  y?: number
  toX?: number
  toY?: number
  button?: 'left' | 'right' | 'middle'
  double?: boolean
  text?: string
  keys?: string
  direction?: 'up' | 'down' | 'left' | 'right'
  amount?: number
}

/** Result of a desktop action: a note plus a fresh screenshot (base64 JPEG). */
export interface DesktopResult {
  note: string
  screenshotBase64?: string
}
