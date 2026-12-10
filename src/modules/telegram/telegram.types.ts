// Types for the telegram module (subset of the Telegram Bot API Update object).

/** A Telegram chat; only the id is needed to reply. */
export interface TelegramChat {
  id: number
}

/** A Telegram message; only the ids and the text (absent for non-text messages) are typed. */
export interface TelegramMessage {
  message_id: number
  chat: TelegramChat
  text?: string
}

/** An incoming webhook update. */
export interface TelegramUpdate {
  update_id: number
  message?: TelegramMessage
}
