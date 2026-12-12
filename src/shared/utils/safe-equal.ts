// Constant-time string comparison for checking secrets.

import { createHash, timingSafeEqual } from 'node:crypto'

/**
 * Compares two strings without leaking, through timing, how much of them matched.
 * Both sides are hashed first so inputs of different lengths can still be compared safely.
 * @param a - First string (for example the secret a caller sent).
 * @param b - Second string (for example the secret we expect).
 * @returns True when the strings are identical.
 */
export const safeEqual = (a: string, b: string): boolean =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest())
