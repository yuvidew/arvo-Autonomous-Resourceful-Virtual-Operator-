// Decides what happens to a Telegram update: ignore it, forward it to the agent, or start account linking.

import { tasks } from '@trigger.dev/sdk'
import { requireEnv } from '../../shared/config/env.js'
import type { linkTelegramAccount } from '../../trigger/link-telegram-account.js'
import { findClerkUserId } from '../channel-identifiers/index.js'
import {
  ENV_TRIGGER_WEBHOOK_SECRET,
  ENV_TRIGGER_WEBHOOK_URL,
  LINK_ACCOUNT_TASK_ID,
  LINK_REQUEST_TTL,
  PRIVATE_CHAT_TYPE,
  TELEGRAM_SECRET_HEADER
} from './telegram.constants.js'
import type { AuthenticatedTelegramUpdate, TelegramRouteOutcome, TelegramUpdate } from './telegram.types.js'

/**
 * Passes an update to the Trigger.dev webhook with the sender's Clerk user attached.
 * The Trigger.dev endpoint verifies the shared secret and drops retries of the same update_id.
 * @param update - The Telegram update.
 * @param clerkUserId - The Clerk user the sender is linked to.
 * @returns Resolves when Trigger.dev has accepted the delivery.
 * @throws If Trigger.dev rejects it, so the route answers with an error and Telegram retries.
 */
const forwardToTrigger = async (update: TelegramUpdate, clerkUserId: string): Promise<void> => {
  const body: AuthenticatedTelegramUpdate = { ...update, clerkUserId }
  const response = await fetch(requireEnv(ENV_TRIGGER_WEBHOOK_URL), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', [TELEGRAM_SECRET_HEADER]: requireEnv(ENV_TRIGGER_WEBHOOK_SECRET) },
    body: JSON.stringify(body)
  })
  if (!response.ok) throw new Error(`Trigger.dev webhook rejected the update: ${response.status}`)
}

/**
 * Starts the account-linking task for a stranger. The task sends the "Connect your account"
 * message itself, so the code the user sees is always the one it is waiting on.
 * @param telegramUserId - The sender's Telegram user id.
 * @param chatId - The private chat to answer in.
 * @returns Resolves when the task is queued.
 */
const startLinking = async (telegramUserId: number, chatId: number): Promise<void> => {
  await tasks.trigger<typeof linkTelegramAccount>(
    LINK_ACCOUNT_TASK_ID,
    { telegramUserId, chatId },
    // Another message from the same person while approval is pending reuses the same run
    { idempotencyKey: `telegram-link-${telegramUserId}`, idempotencyKeyTTL: LINK_REQUEST_TTL }
  )
}

/**
 * Routes one Telegram update. Only private chats with a human sender are served; a linked
 * sender's update goes to the agent, anyone else gets the connect-your-account flow.
 * @param update - The verified Telegram update.
 * @returns What was done with it.
 */
export const routeTelegramUpdate = async (update: TelegramUpdate): Promise<TelegramRouteOutcome> => {
  const message = update.message
  // Groups, channels, bots and non-message updates (edits, reactions...) never reach the agent
  if (!message?.from || message.from.is_bot || message.chat.type !== PRIVATE_CHAT_TYPE) return 'ignored'

  const clerkUserId = await findClerkUserId('telegram', String(message.from.id))
  if (clerkUserId) {
    await forwardToTrigger(update, clerkUserId)
    return 'forwarded'
  }

  await startLinking(message.from.id, message.chat.id)
  return 'linking-started'
}
