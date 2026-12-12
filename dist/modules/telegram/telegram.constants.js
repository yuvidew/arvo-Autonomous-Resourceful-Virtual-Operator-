// Constants for the telegram module (settings shared by all channels live in modules/channels).
/** Base URL of the Telegram Bot API. */
export const TELEGRAM_API_BASE_URL = 'https://api.telegram.org';
/** Header Telegram sends with the secret_token passed to setWebhook. */
export const TELEGRAM_SECRET_HEADER = 'X-Telegram-Bot-Api-Secret-Token';
/** Bot API method that sends a text message to a chat. */
export const SEND_MESSAGE_METHOD = 'sendMessage';
/** Bot API method that sends a file to a chat. */
export const SEND_DOCUMENT_METHOD = 'sendDocument';
/** Bot API method that resolves a file id to a download path. */
export const GET_FILE_METHOD = 'getFile';
/** Largest file a bot can download through getFile (Bot API limit), in bytes. */
export const MAX_DOWNLOAD_BYTES = 20 * 1024 * 1024;
/** Largest file a bot can upload through sendDocument (Bot API limit), in bytes. */
export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
/**
 * Placeholder host for attachment URLs kept in the transcript. The real Telegram file URL contains
 * the bot token, so the transcript stores `https://<host>/<file_id>` and the connector's download
 * hook swaps it for the real bytes. ".invalid" can never resolve, so nothing else can fetch it.
 */
export const TELEGRAM_FILE_HOST = 'telegram-file.invalid';
/** Where the user is chatting, used in the agent's system prompt. */
export const TELEGRAM_SURFACE_NAME = 'a Telegram chat';
/** Id of the Trigger.dev inbound webhook endpoint the Hono route forwards to. */
export const TELEGRAM_ENDPOINT_ID = 'telegram';
/** Id of the Trigger.dev channel connector that maps Telegram messages to chat turns. */
export const TELEGRAM_CHANNEL_ID = 'telegram-channel';
/** Id of the Trigger.dev chat agent that answers Telegram messages. */
export const TELEGRAM_AGENT_ID = 'telegram-agent';
/** Env var names. */
export const ENV_BOT_TOKEN = 'TELEGRAM_BOT_TOKEN';
/** Secret Telegram sends to the Hono route (the secret_token given to setWebhook). */
export const ENV_TELEGRAM_WEBHOOK_SECRET = 'TELEGRAM_WEBHOOK_SECRET';
/** Secret the Trigger.dev endpoint verifies; the Hono route sends it when forwarding an update. */
export const ENV_TRIGGER_WEBHOOK_SECRET = 'TRIGGER_TELEGRAM_WEBHOOK_SECRET';
/** Full URL of the Trigger.dev webhook endpoint the route forwards linked users' updates to. */
export const ENV_TRIGGER_WEBHOOK_URL = 'TRIGGER_TELEGRAM_WEBHOOK_URL';
/** Id of the Trigger.dev task that links a Telegram user to a Clerk user. */
export const LINK_ACCOUNT_TASK_ID = 'link-telegram-account';
/** Only chats of this type are served; groups would share one chat between many people. */
export const PRIVATE_CHAT_TYPE = 'private';
