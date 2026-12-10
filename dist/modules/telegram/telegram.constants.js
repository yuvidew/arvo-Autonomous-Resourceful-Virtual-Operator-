// Constants for the telegram module.
/** Base URL of the Telegram Bot API. */
export const TELEGRAM_API_BASE_URL = 'https://api.telegram.org';
/** Header Telegram sends with the secret passed to setWebhook. */
export const TELEGRAM_SECRET_HEADER = 'X-Telegram-Bot-Api-Secret-Token';
/** Bot API method that sends a text message to a chat. */
export const SEND_MESSAGE_METHOD = 'sendMessage';
/** Cheap, fast Anthropic model used to generate replies. */
export const AI_MODEL_ID = 'claude-haiku-5-5';
/** System prompt for the bot. */
export const AI_SYSTEM_PROMPT = 'You are a helpful assistant in a Telegram chat. Keep replies short and plain text.';
/** Reply sent when the incoming message has no text. */
export const NON_TEXT_REPLY = 'Sorry, I can only read text messages.';
/** Env var names. */
export const ENV_BOT_TOKEN = 'TELEGRAM_BOT_TOKEN';
export const ENV_WEBHOOK_SECRET = 'TELEGRAM_WEBHOOK_SECRET';
