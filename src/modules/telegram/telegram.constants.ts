// Constants for the telegram module.

import { LIVE_DATA_INSTRUCTIONS } from '../firecrawl/index.js'

/** Base URL of the Telegram Bot API. */
export const TELEGRAM_API_BASE_URL = 'https://api.telegram.org'

/** Header Telegram sends with the secret_token passed to setWebhook. */
export const TELEGRAM_SECRET_HEADER = 'X-Telegram-Bot-Api-Secret-Token'

/** Bot API method that sends a text message to a chat. */
export const SEND_MESSAGE_METHOD = 'sendMessage'

/** Anthropic model used to generate replies. */
export const AI_MODEL_ID = 'claude-sonnet-5-5'

/** System prompt for the bot: base persona plus when to use the live-web tools. */
export const AI_SYSTEM_PROMPT = `You are a helpful assistant in a Telegram chat. Keep replies short and plain text (no markdown tables or headings).

${LIVE_DATA_INSTRUCTIONS}`

/** Id of the Trigger.dev inbound webhook endpoint Telegram posts to. */
export const TELEGRAM_ENDPOINT_ID = 'telegram'

/** Id of the Trigger.dev channel connector that maps Telegram messages to chat turns. */
export const TELEGRAM_CHANNEL_ID = 'telegram-channel'

/** Id of the Trigger.dev chat agent that answers Telegram messages. */
export const TELEGRAM_AGENT_ID = 'telegram-agent'

/** Env var names. */
export const ENV_BOT_TOKEN = 'TELEGRAM_BOT_TOKEN'
