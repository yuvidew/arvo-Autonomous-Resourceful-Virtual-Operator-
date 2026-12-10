// Business logic for the telegram module: echoing messages back.

import { COPY_MESSAGE_METHOD } from './telegram.constants.js'
import type { TelegramUpdate } from './telegram.types.js'
import { callTelegram } from './utils/telegram-api.js'

/**
 * Echoes the message in an update back to its chat.
 * @param update - The incoming Telegram update.
 * @returns Resolves once the echo is sent (or immediately if there is no message).
 */
export const handleUpdate = async (update: TelegramUpdate): Promise<void> => {
  const message = update.message
  // Ignore updates without a message (edits, reactions, etc.)
  if (!message) return

  // copyMessage echoes any message type (text, photo, sticker, voice...) without re-uploading
  await callTelegram(COPY_MESSAGE_METHOD, {
    chat_id: message.chat.id,
    from_chat_id: message.chat.id,
    message_id: message.message_id
  })
}
