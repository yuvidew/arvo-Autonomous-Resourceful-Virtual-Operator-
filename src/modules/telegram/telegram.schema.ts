// Validation for incoming Telegram webhook payloads.

import type { TelegramUpdate } from './telegram.types.js'

/**
 * Checks that an unknown value looks like a Telegram update.
 * @param value - The parsed JSON body.
 * @returns True if it has a numeric update_id.
 */
export const isTelegramUpdate = (value: unknown): value is TelegramUpdate => {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { update_id?: unknown }).update_id === 'number'
  )
}
