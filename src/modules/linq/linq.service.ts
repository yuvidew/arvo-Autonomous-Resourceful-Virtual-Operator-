// Decides what happens to a Linq webhook event: ignore it, forward it to the agent, or start account linking.

import type { LinqLinkAccountPayload } from '../../trigger/link-linq-account.js'
import { forwardToTrigger, queueLinkTask, routeChannelMessage, type ChannelRouteOutcome } from '../channels/index.js'
import {
  ENV_TRIGGER_WEBHOOK_SECRET,
  ENV_TRIGGER_WEBHOOK_URL,
  LINQ_LINK_ACCOUNT_TASK_ID,
  LINQ_SECRET_HEADER
} from './linq.constants.js'
import type { AuthenticatedLinqMessage, LinqInboundMessage } from './linq.types.js'
import { isOptOutRequest } from './utils/opt-out.js'

/**
 * Routes one inbound iMessage. A linked sender's message goes to the agent, anyone else gets the
 * connect-your-account flow. Requests to stop are dropped before either (the agent must not answer them).
 * @param message - The verified inbound message.
 * @returns What was done with it.
 */
export const routeLinqMessage = async (message: LinqInboundMessage): Promise<ChannelRouteOutcome> => {
  if (isOptOutRequest(message.text)) return 'ignored'

  return routeChannelMessage({
    platform: 'linq',
    externalId: message.handle,
    forward: (clerkUserId) => {
      const body: AuthenticatedLinqMessage = { ...message, clerkUserId }
      return forwardToTrigger({
        urlEnv: ENV_TRIGGER_WEBHOOK_URL,
        secretEnv: ENV_TRIGGER_WEBHOOK_SECRET,
        secretHeader: LINQ_SECRET_HEADER,
        body
      })
    },
    startLinking: () =>
      queueLinkTask(
        LINQ_LINK_ACCOUNT_TASK_ID,
        { handle: message.handle, chatId: message.chatId } satisfies LinqLinkAccountPayload,
        `linq-link-${message.handle}`
      )
  })
}
