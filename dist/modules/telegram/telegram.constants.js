// Constants for the telegram module.
/** Base URL of the Telegram Bot API. */
export const TELEGRAM_API_BASE_URL = 'https://api.telegram.org';
/** Header Telegram sends with the secret passed to setWebhook. */
export const TELEGRAM_SECRET_HEADER = 'X-Telegram-Bot-Api-Secret-Token';
/** Bot API method that re-sends any message (text, photo, sticker, ...) to a chat. */
export const COPY_MESSAGE_METHOD = 'copyMessage';
/** Env var names. */
export const ENV_BOT_TOKEN = 'TELEGRAM_BOT_TOKEN';
export const ENV_WEBHOOK_SECRET = 'TELEGRAM_WEBHOOK_SECRET';
