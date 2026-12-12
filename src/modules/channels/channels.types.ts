// Types shared by every messaging channel.

import type { ChannelRunSurface } from '@trigger.dev/sdk/ai'
import type { Platform } from '../../shared/constants/platforms.js'

/** A file the user attached, normalised from whatever shape the platform used. */
export interface ChannelAttachment {
  /** Platform id the file tools use to fetch the file. */
  fileId: string
  fileName: string
  mimeType: string
  /** Size in bytes when the platform reports it. */
  size?: number
}

/** What a channel's webhook route did with an inbound message; used for logging and tests. */
export type ChannelRouteOutcome = 'ignored' | 'forwarded' | 'linking-started'

/** Who is talking in a turn; every channel's surface extends this so shared tools can scope by user. */
export type ChannelSurface<T extends object = object> = ChannelRunSurface<{ clerkUserId: string } & T>

/** Inputs of the shared inbound-message builder. */
export interface BuildChannelMessageInput<A extends ChannelAttachment = ChannelAttachment> {
  /** Stable id for the user message (also dedupes it in the transcript). */
  id: string
  /** Message text, or the caption of an attachment. */
  text: string
  attachments: A[]
  /** Largest file the platform lets the bot download, in bytes. */
  maxDownloadBytes: number
  /** Builds the transcript URL kept for an attachment the model can read inline. */
  toTranscriptUrl: (attachment: A) => string
}

/** How one channel moves messages for the shared "who is this person" routing. */
export interface ChannelRouteHandlers {
  platform: Platform
  /** The sender's id on that platform, as text. */
  externalId: string
  /** Sends the message (with the Clerk user attached) to the channel's Trigger.dev endpoint. */
  forward: (clerkUserId: string) => Promise<void>
  /** Starts the account-linking task for an unlinked sender. */
  startLinking: () => Promise<void>
}
