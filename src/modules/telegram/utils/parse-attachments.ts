// Pulls the user's attached files out of a Telegram message, whichever field carried them.

import { toSafeFileName } from '../../../shared/utils/file-names.js'
import { DEFAULT_MEDIA_TYPE, type ChannelAttachment } from '../../channels/index.js'
import type { TelegramFileInfo, TelegramMessage } from '../telegram.types.js'

/** Message fields that hold a single file, with the media type and extension Telegram implies. */
const SINGLE_FILE_FIELDS = [
  { field: 'document', mediaType: DEFAULT_MEDIA_TYPE, extension: '' },
  { field: 'audio', mediaType: 'audio/mpeg', extension: '.mp3' },
  { field: 'voice', mediaType: 'audio/ogg', extension: '.ogg' },
  { field: 'video', mediaType: 'video/mp4', extension: '.mp4' },
  { field: 'video_note', mediaType: 'video/mp4', extension: '.mp4' },
  { field: 'animation', mediaType: 'video/mp4', extension: '.mp4' }
] as const

/**
 * Normalises one single-file field of a message.
 * @param file - The Telegram file description.
 * @param fallbackName - Name to use when Telegram sends none.
 * @param fallbackType - Media type to use when Telegram sends none.
 * @returns The attachment.
 */
const toAttachment = (file: TelegramFileInfo, fallbackName: string, fallbackType: string): ChannelAttachment => ({
  fileId: file.file_id,
  fileName: toSafeFileName(file.file_name, fallbackName),
  mimeType: file.mime_type ?? fallbackType,
  size: file.file_size
})

/**
 * Lists every file attached to a message.
 * @param message - The Telegram message.
 * @returns Attachments (empty for a plain text message). A photo yields only its largest size.
 */
export const extractAttachments = (message: TelegramMessage): ChannelAttachment[] => {
  const attachments: ChannelAttachment[] = []

  for (const { field, mediaType, extension } of SINGLE_FILE_FIELDS) {
    const file = message[field]
    if (file) attachments.push(toAttachment(file, `${field}-${message.message_id}${extension}`, mediaType))
  }

  // Telegram sends the same photo in several sizes, smallest first: keep the largest
  const largestPhoto = message.photo?.at(-1)
  if (largestPhoto) {
    attachments.push({
      fileId: largestPhoto.file_id,
      fileName: `photo-${message.message_id}.jpg`,
      // Photos are always re-encoded as JPEG by Telegram
      mimeType: 'image/jpeg',
      size: largestPhoto.file_size
    })
  }
  return attachments
}
