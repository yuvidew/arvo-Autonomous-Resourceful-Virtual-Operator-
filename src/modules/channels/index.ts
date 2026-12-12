// Public entry point of the channels module: everything a messaging channel reuses.

export { createChannelAgent } from './channels.agent.js'
export { createChannelTools } from './channels.tools.js'
export { forwardToTrigger, queueLinkTask, routeChannelMessage } from './channels.service.js'
export { runAccountLinking } from './utils/link-account.js'
export { buildChannelMessage } from './utils/build-inbound.js'
export { DEFAULT_MEDIA_TYPE, LINK_TASK_MAX_DURATION_SECONDS } from './channels.constants.js'
export type { ChannelAttachment, ChannelRouteOutcome, ChannelSurface } from './channels.types.js'
