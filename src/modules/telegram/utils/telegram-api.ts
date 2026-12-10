// Thin client for calling Telegram Bot API methods.

import { requireEnv } from '../../../shared/config/env.js'
import { ENV_BOT_TOKEN, TELEGRAM_API_BASE_URL } from '../telegram.constants.js'

/**
 * Calls a Telegram Bot API method with a JSON body.
 * @param method - The API method name, e.g. "copyMessage".
 * @param body - The method's parameters.
 * @returns Resolves when Telegram accepts the call.
 * @throws If Telegram responds with a non-2xx status.
 */
export const callTelegram = async (
  method: string,
  body: Record<string, unknown>
): Promise<void> => {
  const response = await fetch(
    `${TELEGRAM_API_BASE_URL}/bot${requireEnv(ENV_BOT_TOKEN)}/${method}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }
  )
  if (!response.ok) {
    // Don't include the URL in the error: it contains the bot token
    throw new Error(`Telegram ${method} failed: ${response.status} ${await response.text()}`)
  }
}
