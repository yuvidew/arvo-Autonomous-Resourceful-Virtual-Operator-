// Texts a channel sends while a user connects their messaging account to Clerk (same on every channel).

import type { DeviceAuthorization } from '../../clerk/index.js'

/**
 * The "Connect your account" message with the approval link and short code.
 * @param auth - The device authorization started for this user.
 * @returns Plain text (messaging apps turn the link into a tappable one).
 */
export const connectMessage = (auth: DeviceAuthorization): string =>
  [
    'Connect your account to start chatting.',
    '',
    `1. Open: ${auth.verificationUriComplete}`,
    `2. Check that the code shown is ${auth.userCode}`,
    '3. Sign in with Google and approve.',
    '',
    `The link works for ${Math.floor(auth.expiresIn / 60)} minutes. I will message you here once you are connected.`
  ].join('\n')

/** Sent once the account is linked. */
export const CONNECTED_MESSAGE = 'You are connected. Send me a message to get started.'

/** Sent when the user taps "deny" on the approval page. */
export const DENIED_MESSAGE = 'The connection was cancelled. Send me any message to try again.'

/** Sent when the code ran out before the user approved. */
export const EXPIRED_MESSAGE = 'The connection link expired. Send me any message to get a new one.'

/** Sent when something broke on our side while linking. */
export const LINK_FAILED_MESSAGE = 'I could not finish connecting your account. Send me any message to try again.'
