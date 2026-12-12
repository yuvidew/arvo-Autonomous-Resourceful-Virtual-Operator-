// Linq's tool set: the shared computer and file tools wired to Linq's attachment API.

import { chat } from '@trigger.dev/sdk/ai'
import { createChannelTools } from '../channels/index.js'
import { MAX_UPLOAD_BYTES } from './linq.constants.js'
import type { LinqSurface } from './linq.types.js'
import { downloadLinqFile, sendLinqFile } from './utils/linq-api.js'

/**
 * Finds who is talking in the current turn.
 * @returns The surface of the turn: Linq chat, Clerk user (owner of the computer) and this turn's attachments.
 * @throws If called outside an iMessage turn or without a linked Clerk user.
 */
const requireSurface = () => {
  const surface = chat.surface<LinqSurface>()
  if (!surface?.clerkUserId) throw new Error('No linked account is attached to this turn.')
  return surface
}

/**
 * Downloads one of the files attached to the current message.
 * Only this turn's attachments can be fetched, by id: the model never supplies a URL, so it cannot
 * point the server at an arbitrary address.
 * @param fileId - The attachment id from the attached-file note.
 * @returns The file bytes.
 * @throws If the id is not an attachment of the current message.
 */
const downloadAttachment = async (fileId: string): Promise<Uint8Array> => {
  const attachment = requireSurface().attachments?.find((item) => item.fileId === fileId)
  if (!attachment) throw new Error('That file is not attached to the latest message. Ask the customer to send it again.')
  return downloadLinqFile(attachment.url)
}

/** Tools for working with files and a computer inside an iMessage chat. */
export const linqTools = createChannelTools({
  getOwnerKey: () => requireSurface().clerkUserId,
  downloadFile: downloadAttachment,
  sendFile: (data, fileName, caption) => sendLinqFile(requireSurface().chatId, data, fileName, caption),
  maxUploadBytes: MAX_UPLOAD_BYTES
})
