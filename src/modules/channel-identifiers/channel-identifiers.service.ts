// Reads and writes the link between a messaging-platform identity and a Clerk user.

import { and, eq } from 'drizzle-orm'
import type { Platform } from '../../shared/constants/platforms.js'
import { db } from '../../shared/db/client.js'
import { channelIdentifiers } from '../../shared/db/schema/index.js'

/**
 * Finds the Clerk user linked to a platform identity.
 * @param platform - The messaging platform, e.g. "telegram".
 * @param externalId - The user's id on that platform, as text.
 * @returns The Clerk user id, or null when the identity has not been linked.
 */
export const findClerkUserId = async (platform: Platform, externalId: string): Promise<string | null> => {
  const [row] = await db
    .select({ clerkUserId: channelIdentifiers.clerkUserId })
    .from(channelIdentifiers)
    .where(and(eq(channelIdentifiers.platform, platform), eq(channelIdentifiers.externalId, externalId)))
    .limit(1)
  return row?.clerkUserId ?? null
}

/**
 * Links a platform identity to a Clerk user. Linking again replaces the previous owner,
 * so the identity never ends up with two Clerk users.
 * @param platform - The messaging platform, e.g. "telegram".
 * @param externalId - The user's id on that platform, as text.
 * @param clerkUserId - The Clerk user who approved the link.
 * @returns Resolves once the row is saved.
 */
export const linkChannelIdentity = async (
  platform: Platform,
  externalId: string,
  clerkUserId: string
): Promise<void> => {
  await db
    .insert(channelIdentifiers)
    .values({ platform, externalId, clerkUserId })
    .onConflictDoUpdate({
      target: [channelIdentifiers.platform, channelIdentifiers.externalId],
      set: { clerkUserId, linkedAt: new Date() }
    })
}
