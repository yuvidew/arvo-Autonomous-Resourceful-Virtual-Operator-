// Drizzle table linking a messaging-platform identity (e.g. Telegram user) to a Clerk user.
import { sql } from 'drizzle-orm'
import { check, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { PLATFORMS, type Platform } from '../../constants/platforms.js'

/**
 * Maps an external platform identity to a Clerk user so inbound messages
 * (e.g. the Telegram webhook) can be scoped to an authenticated user.
 */
export const channelIdentifiers = pgTable(
  'channel_identifiers',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    // Messaging platform the external id belongs to (only 'telegram' for now)
    platform: text('platform').$type<Platform>().notNull(),
    // The user's id on that platform (Telegram user id), stored as text
    externalId: text('external_id').notNull(),
    // Clerk (third-party auth) user id this identity is linked to
    clerkUserId: text('clerk_user_id').notNull(),
    linkedAt: timestamp('linked_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // One Clerk user per platform identity: fast lookup for an incoming message, and the
    // conflict target that lets re-linking update the row instead of creating a duplicate
    uniqueIndex('channel_identifiers_platform_external_id_idx').on(table.platform, table.externalId),
    // Keep the text column limited to supported platforms
    check(
      'channel_identifiers_platform_check',
      // Literals are inlined (sql.raw) because DDL cannot contain bind parameters
      sql`${table.platform} in (${sql.raw(PLATFORMS.map((p) => `'${p}'`).join(', '))})`,
    ),
  ],
)

/** Row shape returned when reading a channel identifier. */
export type ChannelIdentifier = typeof channelIdentifiers.$inferSelect

/** Row shape accepted when inserting a channel identifier. */
export type NewChannelIdentifier = typeof channelIdentifiers.$inferInsert
