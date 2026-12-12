// Types for the telegram module (subset of the Telegram Bot API Update object).

import type { ChannelSurface } from '../channels/index.js'

/** A Telegram chat; the id is needed to reply and the type tells private chats from groups. */
export interface TelegramChat {
  id: number
  /** "private", "group", "supergroup" or "channel". */
  type?: string
}

/** The Telegram account that sent a message. */
export interface TelegramUser {
  id: number
  is_bot?: boolean
}

/** A downloadable file as described in a message (common fields of document, audio, video...). */
export interface TelegramFileInfo {
  file_id: string
  file_name?: string
  mime_type?: string
  file_size?: number
}

/** One size of a photo; Telegram sends several sizes per photo. */
export interface TelegramPhotoSize {
  file_id: string
  width: number
  height: number
  file_size?: number
}

/** A Telegram message with the text and attachment fields the bot understands. */
export interface TelegramMessage {
  message_id: number
  chat: TelegramChat
  from?: TelegramUser
  text?: string
  /** Text that accompanies a file or photo. */
  caption?: string
  document?: TelegramFileInfo
  photo?: TelegramPhotoSize[]
  audio?: TelegramFileInfo
  voice?: TelegramFileInfo
  video?: TelegramFileInfo
  video_note?: TelegramFileInfo
  animation?: TelegramFileInfo
}

/** An incoming webhook update. */
export interface TelegramUpdate {
  update_id: number
  message?: TelegramMessage
}

/**
 * An update the Hono route has checked and forwards to Trigger.dev.
 * `clerkUserId` is added by our server only: Telegram cannot send it, and the Trigger.dev
 * endpoint's secret is known only to the route, so the agent can trust it.
 */
export interface AuthenticatedTelegramUpdate extends TelegramUpdate {
  clerkUserId: string
}

/** What the connector exposes to tools through `chat.surface()`: who is talking and where to reply, plus Trigger's react/unreact. */
export type TelegramSurface = ChannelSurface<{
  /** Telegram chat id to send files and replies to. */
  chatId: number
}>

/** Result of a Telegram `getFile` call. */
export interface TelegramFileResult {
  file_path?: string
  file_size?: number
}
