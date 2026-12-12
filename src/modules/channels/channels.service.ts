// Channel-agnostic routing: decides whether a sender's message goes to the agent or starts account linking.

import { tasks } from '@trigger.dev/sdk'
import { requireEnv } from '../../shared/config/env.js'
import { findClerkUserId } from '../channel-identifiers/index.js'
import { LINK_REQUEST_TTL } from './channels.constants.js'
import type { ChannelRouteHandlers, ChannelRouteOutcome } from './channels.types.js'

/** Where and how to deliver a verified message to a channel's Trigger.dev webhook endpoint. */
interface ForwardOptions {
  /** Env var holding the endpoint URL. */
  urlEnv: string
  /** Env var holding the shared secret the endpoint verifies. */
  secretEnv: string
  /** Header the endpoint reads the secret from. */
  secretHeader: string
  /** JSON body, already carrying the Clerk user id. */
  body: unknown
}

/**
 * POSTs a message to a channel's Trigger.dev webhook endpoint.
 * The endpoint verifies the shared secret and drops redeliveries of the same event.
 * @param options - Endpoint, secret and body.
 * @returns Resolves when Trigger.dev has accepted the delivery.
 * @throws If Trigger.dev rejects it, so the channel's route answers with an error and the platform retries.
 */
export const forwardToTrigger = async ({ urlEnv, secretEnv, secretHeader, body }: ForwardOptions): Promise<void> => {
  const response = await fetch(requireEnv(urlEnv), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', [secretHeader]: requireEnv(secretEnv) },
    body: JSON.stringify(body)
  })
  if (!response.ok) throw new Error(`Trigger.dev webhook rejected the message: ${response.status}`)
}

/**
 * Queues a channel's account-linking task for a stranger.
 * @param taskId - Id of the channel's link task.
 * @param payload - The task payload.
 * @param idempotencyKey - Key that reuses one run while approval is pending (include the platform and sender).
 * @returns Resolves when the task is queued.
 */
export const queueLinkTask = async (taskId: string, payload: object, idempotencyKey: string): Promise<void> => {
  await tasks.trigger(taskId, payload, { idempotencyKey, idempotencyKeyTTL: LINK_REQUEST_TTL })
}

/**
 * Routes one verified inbound message: a linked sender goes to the agent, anyone else gets the
 * connect-your-account flow. Identity is looked up per (platform, sender), so one person's message
 * can only ever reach their own Clerk user.
 * @param handlers - Platform, sender id and the two actions.
 * @returns What was done with it.
 */
export const routeChannelMessage = async ({
  platform,
  externalId,
  forward,
  startLinking
}: ChannelRouteHandlers): Promise<ChannelRouteOutcome> => {
  const clerkUserId = await findClerkUserId(platform, externalId)
  if (clerkUserId) {
    await forward(clerkUserId)
    return 'forwarded'
  }
  await startLinking()
  return 'linking-started'
}
