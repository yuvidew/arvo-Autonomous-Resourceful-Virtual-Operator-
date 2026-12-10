// Business logic for the telegram module: replying to messages with AI-generated text.

import { anthropic } from '@ai-sdk/anthropic'
import { generateText } from 'ai'
import {
  AI_MODEL_ID,
  AI_SYSTEM_PROMPT,
  NON_TEXT_REPLY,
  SEND_MESSAGE_METHOD
} from './telegram.constants.js'
import type { TelegramUpdate } from './telegram.types.js'
import { callTelegram } from './utils/telegram-api.js'

/**
 * Generates an AI reply to the user's text.
 * @param prompt - The user's message text.
 * @returns The generated reply text.
 */
export const generateReply = async (prompt: string): Promise<string> => {
  // Provider reads ANTHROPIC_API_KEY from the environment
  const { text } = await generateText({
    model: anthropic(AI_MODEL_ID),
    system: AI_SYSTEM_PROMPT,
    prompt
  })
  return text
}

/**
 * Replies to the message in an update with an AI-generated response.
 * @param update - The incoming Telegram update.
 * @returns Resolves once the reply is sent (or immediately if there is no message).
 */
export const handleUpdate = async (update: TelegramUpdate): Promise<void> => {
  const message = update.message
  // Ignore updates without a message (edits, reactions, etc.)
  if (!message) return

  // Only text can be sent to the model; tell the user otherwise
  const reply = message.text ? await generateReply(message.text) : NON_TEXT_REPLY

  await callTelegram(SEND_MESSAGE_METHOD, {
    chat_id: message.chat.id,
    text: reply
  })
}
