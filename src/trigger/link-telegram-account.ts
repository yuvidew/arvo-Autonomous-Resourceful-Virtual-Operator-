// Trigger.dev task: walks a Telegram user through Clerk's device authorization and saves the link.

import { task } from '@trigger.dev/sdk'
import { LINK_TASK_MAX_DURATION_SECONDS, runAccountLinking } from '../modules/channels/index.js'
import { LINK_ACCOUNT_TASK_ID, SEND_MESSAGE_METHOD } from '../modules/telegram/telegram.constants.js'
import { callTelegram } from '../modules/telegram/utils/telegram-api.js'

/** Input of the link task. */
export interface LinkTelegramAccountPayload {
  /** Telegram user id to link. */
  telegramUserId: number
  /** Private chat to send the link and the result to. */
  chatId: number
}

/**
 * Links a Telegram user to a Clerk user (the flow itself is shared by every channel).
 * Retries are off: a device code can be exchanged only once, so a retry could not recover it.
 */
export const linkTelegramAccount = task({
  id: LINK_ACCOUNT_TASK_ID,
  maxDuration: LINK_TASK_MAX_DURATION_SECONDS,
  retry: { maxAttempts: 1 },
  run: ({ telegramUserId, chatId }: LinkTelegramAccountPayload) =>
    runAccountLinking({
      platform: 'telegram',
      externalId: String(telegramUserId),
      say: (text) => callTelegram(SEND_MESSAGE_METHOD, { chat_id: chatId, text })
    })
})
