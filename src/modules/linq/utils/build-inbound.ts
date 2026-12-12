// Turns an inbound iMessage into the chat turn the agent sees, and resolves attachment links kept in the transcript.

import type { UIMessage } from 'ai'
import { buildChannelMessage } from '../../channels/index.js'
import { LINQ_FILE_HOST, MAX_DOWNLOAD_BYTES } from '../linq.constants.js'
import type { LinqAttachment, LinqInboundMessage } from '../linq.types.js'

/**
 * Builds the transcript URL for an attachment (see LINQ_FILE_HOST for why it is not the plain link).
 * @param attachment - The attachment.
 * @returns A placeholder URL carrying the presigned link.
 */
export const toTranscriptUrl = (attachment: LinqAttachment): string =>
  `https://${LINQ_FILE_HOST}/${encodeURIComponent(attachment.fileId)}?src=${encodeURIComponent(attachment.url)}`

/**
 * Reads the presigned link back out of a transcript URL.
 * @param url - A URL created by toTranscriptUrl.
 * @returns The link, or null when the URL is not one of ours.
 */
export const fromTranscriptUrl = (url: URL): string | null =>
  url.hostname === LINQ_FILE_HOST ? url.searchParams.get('src') : null

/**
 * Builds the user message for an inbound iMessage.
 * @param message - The message our route forwarded.
 * @returns A message with text and files, or an empty string when it has neither (skips the turn).
 */
export const buildInbound = (message: LinqInboundMessage): UIMessage | '' =>
  buildChannelMessage({
    id: `linq-${message.chatId}-${message.messageId}`,
    text: message.text,
    attachments: message.attachments,
    maxDownloadBytes: MAX_DOWNLOAD_BYTES,
    toTranscriptUrl
  })
