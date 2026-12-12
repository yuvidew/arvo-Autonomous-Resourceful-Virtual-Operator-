// Turns a Telegram update into the chat turn the agent sees: text plus the user's attached files.

import type { UIMessage } from 'ai'
import { buildChannelMessage } from '../../channels/index.js'
import { MAX_DOWNLOAD_BYTES, TELEGRAM_FILE_HOST } from '../telegram.constants.js'
import type { TelegramUpdate } from '../telegram.types.js'
import { extractAttachments } from './parse-attachments.js'

/**
 * Builds the transcript URL for an attachment (see TELEGRAM_FILE_HOST for why it is not the real URL).
 * @param fileId - The Telegram file id.
 * @returns A placeholder URL the download hook can resolve.
 */
export const toTranscriptUrl = (fileId: string): string => `https://${TELEGRAM_FILE_HOST}/${encodeURIComponent(fileId)}`

/**
 * Reads the file id back out of a transcript URL.
 * @param url - A URL created by toTranscriptUrl.
 * @returns The file id, or null when the URL is not one of ours.
 */
export const fromTranscriptUrl = (url: URL): string | null =>
  url.hostname === TELEGRAM_FILE_HOST ? decodeURIComponent(url.pathname.slice(1)) : null

/**
 * Builds the user message for a Telegram update.
 * @param update - The webhook update.
 * @returns A message with text and files, or an empty string when the update carries neither
 *          (stickers, edits, reactions), which tells the connector to skip the turn.
 */
export const buildInbound = (update: TelegramUpdate): UIMessage | '' => {
  const message = update.message
  if (!message) return ''
  return buildChannelMessage({
    id: `telegram-${message.chat.id}-${message.message_id}`,
    // A file's caption plays the role of the message text
    text: message.text ?? message.caption ?? '',
    attachments: extractAttachments(message),
    maxDownloadBytes: MAX_DOWNLOAD_BYTES,
    toTranscriptUrl: (attachment) => toTranscriptUrl(attachment.fileId)
  })
}
