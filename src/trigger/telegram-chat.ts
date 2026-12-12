// Trigger.dev inbound webhook + chat agent that answers Telegram messages.
// Updates arrive from the Hono route (never straight from Telegram) already tagged with the sender's
// Clerk user id. Conversation memory is the agent's transcript, kept by Trigger.dev, one per Clerk user.

import { webhooks } from '@trigger.dev/sdk'
import { chat } from '@trigger.dev/sdk/ai'
import { createChannelAgent } from '../modules/channels/index.js'
import {
  PRIVATE_CHAT_TYPE,
  SEND_MESSAGE_METHOD,
  TELEGRAM_AGENT_ID,
  TELEGRAM_CHANNEL_ID,
  TELEGRAM_ENDPOINT_ID,
  TELEGRAM_SECRET_HEADER,
  TELEGRAM_SURFACE_NAME
} from '../modules/telegram/telegram.constants.js'
import { telegramTools } from '../modules/telegram/telegram.tools.js'
import type { AuthenticatedTelegramUpdate } from '../modules/telegram/telegram.types.js'
import { buildInbound, fromTranscriptUrl } from '../modules/telegram/utils/build-inbound.js'
import { callTelegram, downloadTelegramFile } from '../modules/telegram/utils/telegram-api.js'

/**
 * Hosted webhook endpoint the Hono route forwards linked users' updates to. Trigger.dev verifies
 * the shared-secret header, dedupes retries on update_id, and stores each delivery before answering 200.
 */
export const telegramEndpoint = webhooks.endpoint.define({
  id: TELEGRAM_ENDPOINT_ID,
  source: webhooks.custom<AuthenticatedTelegramUpdate>({
    scheme: 'shared-secret',
    placement: 'header',
    fieldName: TELEGRAM_SECRET_HEADER,
    idempotencyField: { from: 'body', name: 'update_id' }
  })
})

/**
 * Channel connector: turns a Telegram message into a chat turn and posts the reply back.
 * The session key is the Clerk user id, so every message from a person reaches the same
 * durable session (and transcript) and nobody else's.
 */
export const telegramChannel = chat.channels.custom({
  id: TELEGRAM_CHANNEL_ID,
  endpoint: telegramEndpoint,
  key: '{event.clerkUserId}',
  // An empty string means "no turn": updates without text/files, without a Clerk user or from a
  // non-private chat are dropped (the route filters these too; this is the second lock)
  inbound: (event) =>
    event.clerkUserId && event.message?.chat.type === PRIVATE_CHAT_TYPE ? buildInbound(event) : '',
  // Tools read the Clerk user (owner of the computer) and the chat id (where files go) from chat.surface()
  surface: (ctx) => ({ chatId: ctx.event?.message?.chat.id, clerkUserId: ctx.event?.clerkUserId }),
  // Resolves the placeholder file URLs kept in the transcript into the real bytes, so the model
  // can read images and PDFs without the bot token ever entering the transcript
  download: async (url) => {
    const fileId = fromTranscriptUrl(url)
    if (fileId === null) return null
    return { data: await downloadTelegramFile(fileId) }
  },
  // Nothing to post for tool-only turns
  outbound: (reply) => (reply.text ? { text: reply.text } : null),
  send: async (message, ctx) => {
    const chatId = ctx.event?.message?.chat.id
    if (chatId === undefined) return {}
    await callTelegram(SEND_MESSAGE_METHOD, { chat_id: chatId, text: message.text })
    return {}
  }
})

/** Chat agent that replies to Telegram messages (shared model, tools and memory setup). */
export const telegramAgent = createChannelAgent({
  id: TELEGRAM_AGENT_ID,
  channel: telegramChannel,
  channelTools: telegramTools,
  surfaceName: TELEGRAM_SURFACE_NAME
})
