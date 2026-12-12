// Helpers for turning untrusted file names into safe names for sandbox paths.

/** Characters allowed in a sanitised file name. */
const UNSAFE_FILE_NAME_CHARS = /[^A-Za-z0-9._-]+/g

/**
 * Makes a file name safe to use as a single path segment (no folders, no shell-special characters).
 * @param name - The original name, possibly with paths or spaces; may be undefined.
 * @param fallback - Name to use when nothing usable is left.
 * @returns A sanitised file name.
 */
export const toSafeFileName = (name: string | undefined, fallback: string): string => {
  // Keep only the last path segment so "../../etc/passwd" cannot escape the folder
  const base = (name ?? '').split(/[\\/]/).pop() ?? ''
  const cleaned = base.replace(UNSAFE_FILE_NAME_CHARS, '_').replace(/^\.+/, '')
  return cleaned.length > 0 ? cleaned : fallback
}
