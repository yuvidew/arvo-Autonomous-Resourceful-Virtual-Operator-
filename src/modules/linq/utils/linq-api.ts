// Thin client for Linq: a shared SDK instance, text and file sending, and attachment downloads.

import Linq from '@linqapp/sdk'
import { requireEnv } from '../../../shared/config/env.js'
import { toSafeFileName } from '../../../shared/utils/file-names.js'
import {
  ENV_LINQ_API_KEY,
  MAX_DOWNLOAD_BYTES,
  MEDIA_TYPE_BY_EXTENSION,
  OPTED_OUT_ERROR_CODE
} from '../linq.constants.js'

/** SDK instance, created on first use so importing this file never needs the API key. */
let client: Linq | undefined

/**
 * Returns the shared Linq SDK client.
 * @returns The client.
 * @throws If the API key env var is missing.
 */
export const getLinqClient = (): Linq => (client ??= new Linq({ apiKey: requireEnv(ENV_LINQ_API_KEY) }))

/**
 * Tells whether a Linq error means the recipient opted out (HTTP 403, code 2024).
 * @param err - The thrown value.
 * @returns True when nothing was sent because the person asked us to stop.
 */
const isOptedOutError = (err: unknown): boolean => {
  const body = (err as { status?: number; error?: { error?: { code?: number } } } | null) ?? {}
  return body.status === 403 && body.error?.error?.code === OPTED_OUT_ERROR_CODE
}

/**
 * Sends a text message into a chat. A recipient who opted out is skipped silently:
 * Linq rejects the send, and retrying or switching lines cannot get around it.
 * @param chatId - The Linq chat id.
 * @param text - The message text.
 * @returns Resolves when Linq accepted the message (or the recipient had opted out).
 * @throws On any other Linq error, so the turn shows its failure line.
 */
export const sendLinqText = async (chatId: string, text: string): Promise<void> => {
  try {
    await getLinqClient().chats.messages.send(chatId, { message: { parts: [{ type: 'text', value: text }] } })
  } catch (err) {
    if (isOptedOutError(err)) return
    throw err
  }
}

/**
 * Looks up the media type Linq accepts for a file name.
 * @param fileName - The file name.
 * @returns The media type.
 * @throws If Linq does not accept that kind of file.
 */
const mediaTypeFor = (fileName: string): string => {
  const mediaType = MEDIA_TYPE_BY_EXTENSION[fileName.split('.').pop()?.toLowerCase() ?? '']
  if (!mediaType) throw new Error('iMessage cannot carry this file type. Convert it to a common format such as PDF, PNG or a zip first.')
  return mediaType
}

/**
 * Sends a file into a chat: reserve an attachment, upload the bytes to the presigned URL, then send it.
 * @param chatId - The Linq chat id.
 * @param data - The file bytes.
 * @param fileName - Name the user will see.
 * @param caption - Optional text sent with the file.
 * @returns Resolves when Linq accepts the message.
 */
export const sendLinqFile = async (chatId: string, data: Uint8Array, fileName: string, caption?: string): Promise<void> => {
  const api = getLinqClient()
  const safeName = toSafeFileName(fileName, 'file')
  const upload = await api.attachments.create({
    content_type: mediaTypeFor(safeName) as never,
    filename: safeName,
    size_bytes: data.length
  })
  // Raw bytes with exactly the headers the presigned URL was signed with
  const put = await fetch(upload.upload_url, {
    method: upload.http_method,
    headers: upload.required_headers,
    body: Uint8Array.from(data)
  })
  if (!put.ok) throw new Error(`Linq attachment upload failed: ${put.status}`)

  const parts: Array<{ type: 'media'; attachment_id: string } | { type: 'text'; value: string }> = [
    { type: 'media', attachment_id: upload.attachment_id }
  ]
  if (caption) parts.push({ type: 'text', value: caption })
  await api.chats.messages.send(chatId, { message: { parts } })
}

/**
 * Downloads an attachment from its presigned link.
 * @param url - The link taken from the webhook (only ever a link we received from Linq, never model input).
 * @returns The file bytes.
 * @throws If the link expired or the file is too large.
 */
export const downloadLinqFile = async (url: string): Promise<Uint8Array> => {
  const response = await fetch(url)
  // Status only: the link carries a signature
  if (!response.ok) throw new Error(`Linq file download failed: ${response.status} (the link may have expired)`)
  const data = new Uint8Array(await response.arrayBuffer())
  if (data.length > MAX_DOWNLOAD_BYTES) throw new Error('This file is too large to download.')
  return data
}
