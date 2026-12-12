// Trigger.dev inbound webhook + chat agent that answers iMessages sent through Linq.
// Messages arrive from the Hono route (never straight from Linq) already tagged with the sender's
// Clerk user id. Conversation memory is the agent's transcript, kept by Trigger.dev, one per Clerk user.
import { webhooks } from '@trigger.dev/sdk';
import { chat } from '@trigger.dev/sdk/ai';
import { createChannelAgent } from '../modules/channels/index.js';
import { LINQ_AGENT_ID, LINQ_CHANNEL_ID, LINQ_ENDPOINT_ID, LINQ_SECRET_HEADER, LINQ_SURFACE_NAME } from '../modules/linq/linq.constants.js';
import { linqTools } from '../modules/linq/linq.tools.js';
import { buildInbound, fromTranscriptUrl } from '../modules/linq/utils/build-inbound.js';
import { downloadLinqFile, sendLinqText } from '../modules/linq/utils/linq-api.js';
/**
 * Hosted webhook endpoint the Hono route forwards linked users' messages to. Trigger.dev verifies
 * the shared-secret header, dedupes retries on the Linq event id, and stores each delivery before answering 200.
 */
export const linqEndpoint = webhooks.endpoint.define({
    id: LINQ_ENDPOINT_ID,
    source: webhooks.custom({
        scheme: 'shared-secret',
        placement: 'header',
        fieldName: LINQ_SECRET_HEADER,
        idempotencyField: { from: 'body', name: 'eventId' }
    })
});
/**
 * Channel connector: turns an iMessage into a chat turn and posts the reply back.
 * The session key is the Clerk user id, so every message from a person reaches the same
 * durable session (and transcript) and nobody else's.
 */
export const linqChannel = chat.channels.custom({
    id: LINQ_CHANNEL_ID,
    endpoint: linqEndpoint,
    key: '{event.clerkUserId}',
    // An empty string means "no turn": messages without text/files or without a Clerk user are dropped
    // (the route filters these too; this is the second lock)
    inbound: (event) => (event.clerkUserId ? buildInbound(event) : ''),
    // Tools read the Clerk user (owner of the computer), the chat (where files go) and this turn's files
    surface: (ctx) => ({
        chatId: ctx.event?.chatId,
        clerkUserId: ctx.event?.clerkUserId,
        attachments: ctx.event?.attachments ?? []
    }),
    // Fetches attachment links kept in the transcript while they are still fresh, so the model can read images and PDFs
    download: async (url) => {
        const link = fromTranscriptUrl(url);
        if (link === null)
            return null;
        return { data: await downloadLinqFile(link) };
    },
    // Nothing to post for tool-only turns
    outbound: (reply) => (reply.text ? { text: reply.text } : null),
    send: async (message, ctx) => {
        const chatId = ctx.event?.chatId;
        if (chatId === undefined)
            return {};
        await sendLinqText(chatId, message.text);
        return {};
    }
});
/** Chat agent that replies to iMessages (shared model, tools and memory setup). */
export const linqAgent = createChannelAgent({
    id: LINQ_AGENT_ID,
    channel: linqChannel,
    channelTools: linqTools,
    surfaceName: LINQ_SURFACE_NAME
});
