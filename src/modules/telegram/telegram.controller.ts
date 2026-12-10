// Request/response handling for the telegram module.

import type { Context } from 'hono'
import { isTelegramUpdate } from './telegram.schema.js'
import { handleUpdate } from './telegram.service.js'

/**
 * Handles POST /telegram/webhook.
 * @param c - The Hono request context.
 * @returns 200 once processed; 400 for a malformed body.
 */
export const webhookController = async (c: Context): Promise<Response> => {
  const body: unknown = await c.req.json().catch(() => null)
  if (!isTelegramUpdate(body)) {
    return c.text('Bad Request', 400)
  }

  try {
    await handleUpdate(body)
  } catch (error) {
    // Still return 200: a non-2xx makes Telegram retry the same update repeatedly
    console.error('Failed to handle Telegram update:', error)
  }
  return c.text('ok')
}
