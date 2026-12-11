// Helpers that cap how much tool output is handed to the model.

import { TRUNCATION_NOTICE } from '../firecrawl.constants.js'

/**
 * Cuts text to a maximum length, marking the cut.
 * @param text - The text to limit.
 * @param max - Maximum characters to keep.
 * @returns The original text, or a shortened copy ending with a truncation notice.
 */
export const truncateText = (text: string, max: number): string =>
  text.length > max ? text.slice(0, max) + TRUNCATION_NOTICE : text

/**
 * Limits any JSON-serialisable value to a maximum serialised size.
 * @param value - The value to limit.
 * @param max - Maximum characters of JSON to keep.
 * @returns The value untouched when small enough, otherwise a truncated JSON string.
 */
export const limitJson = (value: unknown, max: number): { value: unknown; truncated: boolean } => {
  const json = JSON.stringify(value) ?? ''
  // Small results pass through as real objects so the model sees clean structure
  if (json.length <= max) return { value, truncated: false }
  return { value: truncateText(json, max), truncated: true }
}
