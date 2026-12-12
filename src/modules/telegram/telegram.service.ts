// Decides what happens to a Telegram update: ignore it, forward it to the agent, or start account linking.

import type { LinkTelegramAccountPayload } from '../../trigger/link-telegram-account.js'
import { forwardToTrigger, queueLinkTask, routeChannelMessage, type ChannelRouteOutcome } from '../channels/index.js'
import {
  ENV_TRIGGER_WEBHOOK_SECRET,
  ENV_TRIGGER_WEBHOOK_URL,
  LINK_ACCOUNT_TASK_ID,
  PRIVATE_CHAT_TYPE,
  TELEGRAM_SECRET_HEADER
} from './telegram.constants.js'
import type { AuthenticatedTelegramUpdate, TelegramUpdate } from './telegram.types.js'

/**
 * Routes one Telegram update. Only private chats with a human sender are served; a linked
 * sender's update goes to the agent, anyone else gets the connect-your-account flow.
 * @param update - The verified Telegram update.
 * @returns What was done with it.
 */
export const routeTelegramUpdate = async (update: TelegramUpdate): Promise<ChannelRouteOutcome> => {
  const message = update.message
  // Groups, channels, bots and non-message updates (edits, reactions...) never reach the agent
  if (!message?.from || message.from.is_bot || message.chat.type !== PRIVATE_CHAT_TYPE) return 'ignored'

  const telegramUserId = message.from.id
  return routeChannelMessage({
    platform: 'telegram',
    externalId: String(telegramUserId),
    forward: (clerkUserId) => {
      const body: AuthenticatedTelegramUpdate = { ...update, clerkUserId }
      return forwardToTrigger({
        urlEnv: ENV_TRIGGER_WEBHOOK_URL,
        secretEnv: ENV_TRIGGER_WEBHOOK_SECRET,
        secretHeader: TELEGRAM_SECRET_HEADER,
        body
      })
    },
    // The task sends the "Connect your account" message itself, so the code the user sees is the one it waits on.
    // Another message from the same person while approval is pending reuses the same run.
    startLinking: () =>
      queueLinkTask(
        LINK_ACCOUNT_TASK_ID,
        { telegramUserId, chatId: message.chat.id } satisfies LinkTelegramAccountPayload,
        `telegram-link-${telegramUserId}`
      )
  })
}
