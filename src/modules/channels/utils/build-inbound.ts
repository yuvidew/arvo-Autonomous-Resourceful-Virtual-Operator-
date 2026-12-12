// Turns text plus attachments from any channel into the chat turn the agent sees.

import type { FileUIPart, TextUIPart, UIMessage } from 'ai'
import { MAX_MODEL_DOCUMENT_BYTES, MAX_MODEL_IMAGE_BYTES, MODEL_READABLE_MEDIA_TYPES } from '../channels.constants.js'
import type { BuildChannelMessageInput, ChannelAttachment } from '../channels.types.js'

/**
 * Decides whether the model can read an attachment directly (an image or PDF within size limits).
 * Everything else is still reachable through the file tools, just not shown inline.
 * @param attachment - The attachment.
 * @param maxDownloadBytes - Largest file the platform lets the bot download.
 * @returns True when it should be sent to the model as a file part.
 */
const isModelReadable = (attachment: ChannelAttachment, maxDownloadBytes: number): boolean => {
  if (!MODEL_READABLE_MEDIA_TYPES.includes(attachment.mimeType)) return false
  const limit = attachment.mimeType.startsWith('image/')
    ? MAX_MODEL_IMAGE_BYTES
    : Math.min(MAX_MODEL_DOCUMENT_BYTES, maxDownloadBytes)
  return attachment.size === undefined || attachment.size <= limit
}

/**
 * Describes an attachment to the model, including the id it needs to import the file.
 * @param attachment - The attachment.
 * @param maxDownloadBytes - Largest file the platform lets the bot download.
 * @returns A one-line note.
 */
const describeAttachment = (attachment: ChannelAttachment, maxDownloadBytes: number): string => {
  const size = attachment.size === undefined ? 'unknown size' : `${Math.ceil(attachment.size / 1024)} KB`
  const tooBig = attachment.size !== undefined && attachment.size > maxDownloadBytes
  return (
    `[Attached file: "${attachment.fileName}", ${attachment.mimeType}, ${size}, fileId: ${attachment.fileId}` +
    (tooBig ? ` - too large for the bot to download (${Math.floor(maxDownloadBytes / 1024 / 1024)} MB limit)` : '') +
    ']'
  )
}

/**
 * Builds the user message for an inbound channel message.
 * @param input - Message id, text, attachments and platform limits.
 * @returns A message with text and files, or an empty string when there is neither
 *          (stickers, edits, reactions), which tells the connector to skip the turn.
 */
export const buildChannelMessage = <A extends ChannelAttachment>({
  id,
  text,
  attachments,
  maxDownloadBytes,
  toTranscriptUrl
}: BuildChannelMessageInput<A>): UIMessage | '' => {
  if (!text && attachments.length === 0) return ''

  // Notes first so the model learns the file ids before it reads the user's request
  const notes = attachments.map((attachment) => describeAttachment(attachment, maxDownloadBytes))
  const parts: Array<TextUIPart | FileUIPart> = [{ type: 'text', text: [...notes, text].filter(Boolean).join('\n') }]

  for (const attachment of attachments) {
    // Skip files the model cannot read inline: the download hook would only fail and leave a note anyway
    if (!isModelReadable(attachment, maxDownloadBytes)) continue
    parts.push({
      type: 'file',
      mediaType: attachment.mimeType,
      filename: attachment.fileName,
      url: toTranscriptUrl(attachment)
    })
  }
  return { id, role: 'user', parts }
}
