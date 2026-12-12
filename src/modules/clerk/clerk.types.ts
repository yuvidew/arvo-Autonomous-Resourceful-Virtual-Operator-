// Types for the clerk module.

/** What Clerk returns when a device authorization starts. */
export interface DeviceAuthorization {
  /** Secret code only our server uses to poll for the result. Never shown to the user. */
  deviceCode: string
  /** Short code the user checks on the approval page, e.g. "BCDF-GHJK". */
  userCode: string
  /** Page where the user signs in and approves. */
  verificationUri: string
  /** Same page with the code already filled in. */
  verificationUriComplete: string
  /** Seconds until the codes expire. */
  expiresIn: number
  /** Minimum seconds between polls. */
  interval: number
}

/** Outcome of one poll of the token endpoint. */
export type DevicePollResult =
  | { status: 'approved'; accessToken: string }
  | { status: 'pending' }
  | { status: 'slow_down' }
  | { status: 'denied' }
  | { status: 'expired' }
