// Shared body of every channel's link task: Clerk device authorization, then save the identity link.

import { logger, wait } from '@trigger.dev/sdk'
import type { Platform } from '../../../shared/constants/platforms.js'
import { linkChannelIdentity } from '../../channel-identifiers/index.js'
import {
  getClerkUserId,
  pollDeviceToken,
  SLOW_DOWN_INCREMENT_SECONDS,
  startDeviceAuthorization
} from '../../clerk/index.js'
import { CONNECTED_MESSAGE, connectMessage, DENIED_MESSAGE, EXPIRED_MESSAGE, LINK_FAILED_MESSAGE } from './link-messages.js'

/** Inputs of the shared linking flow. */
export interface RunAccountLinkingInput {
  platform: Platform
  /** The sender's id on the platform, as text. */
  externalId: string
  /** Sends a plain text message to the person being linked. */
  say: (text: string) => Promise<unknown>
}

/**
 * Sends the sign-in link, waits (without using compute) until the user approves in Clerk,
 * then stores "this platform identity belongs to this Clerk user".
 * Every outcome except "linked" throws on purpose: Trigger.dev clears a failed run's idempotency key,
 * so the user can message again right away and get a fresh link.
 * @param input - Platform, sender id and the channel's text sender.
 * @returns The linked Clerk user id.
 * @throws When the user denies, the code expires or something fails.
 */
export const runAccountLinking = async ({ platform, externalId, say }: RunAccountLinkingInput) => {
  const auth = await startDeviceAuthorization()
  await say(connectMessage(auth))

  let interval = auth.interval
  const deadline = Date.now() + auth.expiresIn * 1000
  while (Date.now() < deadline) {
    // Checkpointed wait: nothing is billed while the user is signing in
    await wait.for({ seconds: interval })

    let result
    try {
      result = await pollDeviceToken(auth.deviceCode)
    } catch (err) {
      // A network blip must not lose the approval: Clerk keeps the code valid, so try again
      if (err instanceof TypeError) continue
      logger.error('device token poll failed', { platform, error: err instanceof Error ? err.message : 'unknown' })
      await say(LINK_FAILED_MESSAGE)
      throw new Error('Clerk token poll failed')
    }

    if (result.status === 'pending') continue
    if (result.status === 'slow_down') {
      interval += SLOW_DOWN_INCREMENT_SECONDS
      continue
    }
    if (result.status === 'denied') {
      await say(DENIED_MESSAGE)
      throw new Error('User denied the connection')
    }
    if (result.status === 'expired') break

    // Approved: ask Clerk who approved, then save the link
    try {
      const clerkUserId = await getClerkUserId(result.accessToken)
      await linkChannelIdentity(platform, externalId, clerkUserId)
      await say(CONNECTED_MESSAGE)
      logger.info('account linked', { platform, clerkUserId })
      return { status: 'linked' as const, clerkUserId }
    } catch (err) {
      logger.error('saving the account link failed', { platform, error: err instanceof Error ? err.message : 'unknown' })
      await say(LINK_FAILED_MESSAGE)
      throw new Error('Saving the account link failed')
    }
  }

  await say(EXPIRED_MESSAGE)
  throw new Error('Device code expired before approval')
}
