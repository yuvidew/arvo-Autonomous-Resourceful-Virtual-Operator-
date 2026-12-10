// Middleware that rejects webhook calls not carrying Telegram's secret token.

import { timingSafeEqual } from 'node:crypto'
import type { MiddlewareHandler } from 'hono'
import { requireEnv } from '../../../shared/config/env.js'
import { ENV_WEBHOOK_SECRET, TELEGRAM_SECRET_HEADER } from '../telegram.constants.js'

/**
 * Compares two strings in constant time to avoid timing attacks.
 * @param a - First string.
 * @param b - Second string.
 * @returns True when the strings are identical.
 */
const safeEqual = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  // timingSafeEqual throws on length mismatch, so check length first
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB)
}

/**
 * Hono middleware: allows the request only if the secret header matches.
 * @param c - The Hono request context.
 * @param next - Continues to the next handler.
 * @returns A 401 response on mismatch, otherwise the downstream response.
 */
export const verifyWebhookSecret: MiddlewareHandler = async (c, next) => {
  const provided = c.req.header(TELEGRAM_SECRET_HEADER) ?? ''
  if (!safeEqual(provided, requireEnv(ENV_WEBHOOK_SECRET))) {
    return c.text('Unauthorized', 401)
  }
  await next()
}
