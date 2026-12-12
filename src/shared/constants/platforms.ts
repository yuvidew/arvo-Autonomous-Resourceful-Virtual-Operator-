// Supported messaging platforms that can be linked to a Clerk user.

/** Platforms a channel identifier can belong to. Add new platforms here. */
export const PLATFORMS = ['telegram', 'linq'] as const

/** Union of the supported platform names, e.g. 'telegram'. */
export type Platform = (typeof PLATFORMS)[number]
