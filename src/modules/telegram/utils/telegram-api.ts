// Thin client for calling Telegram Bot API methods, uploading files and downloading user files.

import { requireEnv } from '../../../shared/config/env.js'
import {
  ENV_BOT_TOKEN,
  GET_FILE_METHOD,
  MAX_DOWNLOAD_BYTES,
  SEND_DOCUMENT_METHOD,
  TELEGRAM_API_BASE_URL
} from '../telegram.constants.js'
import type { TelegramFileResult } from '../telegram.types.js'

/** Shape of every Bot API response. */
interface TelegramResponse<T> {
  ok: boolean
  result?: T
  description?: string
}

/**
 * Sends a request to the Bot API and unwraps the result.
 * @param method - The API method name, e.g. "sendMessage".
 * @param init - Fetch options (method, headers, body).
 * @returns The `result` field of Telegram's response.
 * @throws If Telegram responds with an error (the message never includes the bot token).
 */
const requestTelegram = async <T>(method: string, init: RequestInit): Promise<T> => {
  const response = await fetch(`${TELEGRAM_API_BASE_URL}/bot${requireEnv(ENV_BOT_TOKEN)}/${method}`, init)
  const payload = (await response.json().catch(() => ({}))) as TelegramResponse<T>
  if (!response.ok || !payload.ok) {
    // Don't include the URL in the error: it contains the bot token
    throw new Error(`Telegram ${method} failed: ${response.status} ${payload.description ?? ''}`.trim())
  }
  return payload.result as T
}

/**
 * Calls a Telegram Bot API method with a JSON body.
 * @param method - The API method name, e.g. "sendMessage".
 * @param body - The method's parameters.
 * @returns The method's result.
 * @throws If Telegram responds with an error.
 */
export const callTelegram = async <T = unknown>(method: string, body: Record<string, unknown>): Promise<T> =>
  requestTelegram<T>(method, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })

/**
 * Sends a file to a chat as a document (keeps the original quality and file name).
 * @param chatId - The destination chat.
 * @param data - The file bytes.
 * @param fileName - Name the user will see.
 * @param caption - Optional text shown under the file.
 * @returns Resolves when Telegram accepts the file.
 */
export const sendTelegramDocument = async (
  chatId: number,
  data: Uint8Array,
  fileName: string,
  caption?: string
): Promise<void> => {
  const form = new FormData()
  form.set('chat_id', String(chatId))
  if (caption) form.set('caption', caption)
  form.set('document', new Blob([Uint8Array.from(data)]), fileName)
  // fetch sets the multipart boundary header itself when the body is FormData
  await requestTelegram(SEND_DOCUMENT_METHOD, { method: 'POST', body: form })
}

/**
 * Downloads a file the user sent, by its Telegram file id.
 * @param fileId - The file id from the message.
 * @returns The file bytes.
 * @throws If the file is too large for bots to download, or cannot be fetched.
 */
export const downloadTelegramFile = async (fileId: string): Promise<Uint8Array> => {
  const info = await callTelegram<TelegramFileResult>(GET_FILE_METHOD, { file_id: fileId })
  if (!info.file_path) throw new Error('Telegram returned no download path (the file may be larger than 20 MB).')
  if (info.file_size !== undefined && info.file_size > MAX_DOWNLOAD_BYTES) {
    throw new Error('This file is larger than the 20 MB limit for bots.')
  }
  const response = await fetch(`${TELEGRAM_API_BASE_URL}/file/bot${requireEnv(ENV_BOT_TOKEN)}/${info.file_path}`)
  // Status only: the URL contains the bot token
  if (!response.ok) throw new Error(`Telegram file download failed: ${response.status}`)
  return new Uint8Array(await response.arrayBuffer())
}
