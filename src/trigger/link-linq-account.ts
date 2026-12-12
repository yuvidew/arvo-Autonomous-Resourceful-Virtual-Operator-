// Trigger.dev task: walks an iMessage user through Clerk's device authorization and saves the link.

import { task } from '@trigger.dev/sdk'
import { LINK_TASK_MAX_DURATION_SECONDS, runAccountLinking } from '../modules/channels/index.js'
import { LINQ_LINK_ACCOUNT_TASK_ID } from '../modules/linq/linq.constants.js'
import { sendLinqText } from '../modules/linq/utils/linq-api.js'

/** Input of the link task. */
export interface LinqLinkAccountPayload {
  /** Sender's phone number or Apple ID email; the identity to link. */
  handle: string
  /** Linq chat to send the link and the result to. */
  chatId: string
}

/**
 * Links an iMessage sender to a Clerk user (the flow itself is shared by every channel).
 * Retries are off: a device code can be exchanged only once, so a retry could not recover it.
 */
export const linkLinqAccount = task({
  id: LINQ_LINK_ACCOUNT_TASK_ID,
  maxDuration: LINK_TASK_MAX_DURATION_SECONDS,
  retry: { maxAttempts: 1 },
  run: ({ handle, chatId }: LinqLinkAccountPayload) =>
    runAccountLinking({ platform: 'linq', externalId: handle, say: (text) => sendLinqText(chatId, text) })
})
