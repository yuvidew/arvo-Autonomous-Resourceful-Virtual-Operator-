// Request/response handling for the marco module.

import type { Context } from 'hono'
import { getMarcoReply } from './marco.service.js'

/**
 * Handles GET /marco.
 * @param c - The Hono request context.
 * @returns A plain-text response containing the service's reply.
 */
export const marcoController = (c: Context): Response => {
  return c.text(getMarcoReply())
}
