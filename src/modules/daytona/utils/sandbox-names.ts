// Helpers for building sandbox names and quoting values for the sandbox shell.

/**
 * Builds a valid sandbox name (lowercase letters, digits and dashes) from an owner key.
 * @param prefix - Name prefix, e.g. "arvo-".
 * @param ownerKey - Raw owner key such as a Telegram chat id (may be negative for groups).
 * @returns A sandbox name.
 */
export const toSandboxName = (prefix: string, ownerKey: string): string =>
  `${prefix}${ownerKey.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

/**
 * Quotes a value for safe use as one shell argument.
 * @param value - The raw value.
 * @returns The value wrapped in single quotes with inner quotes escaped.
 */
export const quoteShell = (value: string): string => `'${value.replace(/'/g, `'\\''`)}'`
