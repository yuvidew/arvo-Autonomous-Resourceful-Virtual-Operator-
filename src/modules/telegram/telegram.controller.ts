// Handles the HTTP side of the Telegram webhook: checks the secret, reads the update, calls the service.

import type { Context } from 'hono'
import { requireEnv } from '../../shared/config/env.js'
import { safeEqual } from '../../shared/utils/safe-equal.js'
import { ENV_TELEGRAM_WEBHOOK_SECRET, TELEGRAM_SECRET_HEADER } from './telegram.constants.js'
import { routeTelegramUpdate } from './telegram.service.js'
import type { TelegramUpdate } from './telegram.types.js'

/**
 * Receives a Telegram update.
 * Answers 200 once handled (Telegram retries anything else), 401 for a wrong secret and
 * 500 when a dependency failed so Telegram redelivers the update.
 * @param c - The Hono context.
 * @returns The JSON response.
 */
export const handleTelegramWebhook = async (c: Context) => {
  // Only Telegram knows the secret_token it was given in setWebhook
  const provided = c.req.header(TELEGRAM_SECRET_HEADER) ?? ''
  if (!safeEqual(provided, requireEnv(ENV_TELEGRAM_WEBHOOK_SECRET))) {
    return c.json({ error: 'unauthorized' }, 401)
  }

  const update = await c.req.json<TelegramUpdate>().catch(() => null)
  if (!update || typeof update.update_id !== 'number') return c.json({ error: 'invalid update' }, 400)

  try {
    return c.json({ ok: true, outcome: await routeTelegramUpdate(update) })
  } catch (err) {
    // Log the reason only: never the update itself, which holds the user's message
    console.error('telegram webhook failed:', err instanceof Error ? err.message : 'unknown error')
    return c.json({ error: 'temporary failure' }, 500)
  }
}
