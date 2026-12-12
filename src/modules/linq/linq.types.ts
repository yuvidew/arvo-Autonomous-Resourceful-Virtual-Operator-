// Types for the linq module.

import type { ChannelAttachment, ChannelSurface } from '../channels/index.js'

/** A file attached to an iMessage: the shared fields plus the presigned download link. */
export interface LinqAttachment extends ChannelAttachment {
  /** Presigned download link; it expires after about an hour. */
  url: string
}

/** One inbound iMessage, reduced to what the agent needs (our own shape, not Linq's payload). */
export interface LinqInboundMessage {
  /** Linq's webhook event id; the Trigger.dev endpoint dedupes redeliveries on it. */
  eventId: string
  messageId: string
  /** Linq chat id replies are sent to. */
  chatId: string
  /** Sender's phone number (E.164) or Apple ID email: the identity linked to a Clerk user. */
  handle: string
  text: string
  attachments: LinqAttachment[]
}

/**
 * A message the Hono route has verified and forwards to Trigger.dev.
 * `clerkUserId` is added by our server only: Linq cannot send it, and the Trigger.dev endpoint's
 * secret is known only to the route, so the agent can trust it.
 */
export interface AuthenticatedLinqMessage extends LinqInboundMessage {
  clerkUserId: string
}

/** What the connector exposes to tools through `chat.surface()`. */
export type LinqSurface = ChannelSurface<{
  /** Linq chat id to send replies and files to. */
  chatId: string
  /** Files attached to the message that started this turn, by attachment id (the only files the model may import). */
  attachments: LinqAttachment[]
}>
