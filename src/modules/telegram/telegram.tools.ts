// Telegram's tool set: the shared computer and file tools wired to the Telegram Bot API.

import { chat } from '@trigger.dev/sdk/ai'
import { createChannelTools } from '../channels/index.js'
import { MAX_UPLOAD_BYTES } from './telegram.constants.js'
import type { TelegramSurface } from './telegram.types.js'
import { downloadTelegramFile, sendTelegramDocument } from './utils/telegram-api.js'

/**
 * Finds who is talking in the current turn.
 * @returns The Telegram chat to send files to, and the Clerk user who owns the computer.
 * @throws If called outside a Telegram turn or without a linked Clerk user.
 */
const requireSurface = (): { chatId: number; clerkUserId: string } => {
  const surface = chat.surface<TelegramSurface>()
  if (!surface?.clerkUserId) throw new Error('No linked account is attached to this turn.')
  return { chatId: surface.chatId, clerkUserId: surface.clerkUserId }
}

/** Tools for working with files and a computer inside a Telegram chat. */
export const telegramTools = createChannelTools({
  getOwnerKey: () => requireSurface().clerkUserId,
  downloadFile: downloadTelegramFile,
  sendFile: (data, fileName, caption) => sendTelegramDocument(requireSurface().chatId, data, fileName, caption),
  maxUploadBytes: MAX_UPLOAD_BYTES
})
