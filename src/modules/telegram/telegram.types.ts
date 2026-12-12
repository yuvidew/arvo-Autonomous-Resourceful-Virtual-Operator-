// Types for the telegram module (subset of the Telegram Bot API Update object).

import type { ChannelRunSurface } from '@trigger.dev/sdk/ai'

/** A Telegram chat; only the id is needed to reply. */
export interface TelegramChat {
  id: number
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

/** A file the user attached, normalised from whichever message field carried it. */
export interface TelegramAttachment {
  fileId: string
  fileName: string
  mimeType: string
  /** Size in bytes when Telegram reports it. */
  size?: number
}

/** What the connector exposes to tools through `chat.surface()`: the chat id, plus Trigger's react/unreact. */
export type TelegramSurface = ChannelRunSurface<{
  /** Telegram chat id of the conversation this turn belongs to. */
  chatId: number
}>

/** Result of a Telegram `getFile` call. */
export interface TelegramFileResult {
  file_path?: string
  file_size?: number
}
