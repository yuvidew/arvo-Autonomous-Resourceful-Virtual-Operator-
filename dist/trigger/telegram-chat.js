// Trigger.dev inbound webhook + chat agent that answers Telegram messages.
// Updates arrive from the Hono route (never straight from Telegram) already tagged with the sender's
// Clerk user id. Conversation memory is the agent's transcript, kept by Trigger.dev, one per Clerk user.
import { anthropic } from '@ai-sdk/anthropic';
import { webhooks } from '@trigger.dev/sdk';
import { chat, defaultStorage } from '@trigger.dev/sdk/ai';
import { pruneMessages, stepCountIs } from 'ai';
import { liveDataTools } from '../modules/firecrawl/index.js';
import { AI_MODEL_ID, AI_SYSTEM_PROMPT, SEND_MESSAGE_METHOD, TELEGRAM_AGENT_ID, TELEGRAM_CHANNEL_ID, TELEGRAM_ENDPOINT_ID, TELEGRAM_MAX_AGENT_STEPS, PRIVATE_CHAT_TYPE, TELEGRAM_SECRET_HEADER } from '../modules/telegram/telegram.constants.js';
import { telegramTools } from '../modules/telegram/telegram.tools.js';
import { buildInbound, fromTranscriptUrl } from '../modules/telegram/utils/build-inbound.js';
import { callTelegram, downloadTelegramFile } from '../modules/telegram/utils/telegram-api.js';
/**
 * Hosted webhook endpoint the Hono route forwards linked users' updates to (Telegram no longer
 * posts here). Trigger.dev verifies the shared-secret header, dedupes retries on update_id, and
 * stores each delivery before answering with a 200.
 */
export const telegramEndpoint = webhooks.endpoint.define({
    id: TELEGRAM_ENDPOINT_ID,
    source: webhooks.custom({
        scheme: 'shared-secret',
        placement: 'header',
        fieldName: TELEGRAM_SECRET_HEADER,
        idempotencyField: { from: 'body', name: 'update_id' }
    })
});
/**
 * Channel connector: turns a Telegram message into a chat turn and posts the reply back.
 * The session key is the Clerk user id, so every message from a person reaches the same
 * durable session (and transcript) and nobody else's.
 */
export const telegramChannel = chat.channels.custom({
    id: TELEGRAM_CHANNEL_ID,
    endpoint: telegramEndpoint,
    key: '{event.clerkUserId}',
    // Text, captions and attached files become one user message. An empty string means "no turn":
    // updates with neither (stickers, edits, reactions) are ignored. Anything without a Clerk user or
    // from a non-private chat is dropped too: the route filters these, this is the second lock
    inbound: (event) => event.clerkUserId && event.message?.chat.type === PRIVATE_CHAT_TYPE ? buildInbound(event) : '',
    // Tools read the Clerk user (owner of the computer) and the chat id (where files go) from chat.surface()
    surface: (ctx) => ({ chatId: ctx.event?.message?.chat.id, clerkUserId: ctx.event?.clerkUserId }),
    // Resolves the placeholder file URLs kept in the transcript into the real bytes, so the model
    // can read images and PDFs without the bot token ever entering the transcript
    download: async (url) => {
        const fileId = fromTranscriptUrl(url);
        if (fileId === null)
            return null;
        return { data: await downloadTelegramFile(fileId) };
    },
    // Nothing to post for tool-only turns
    outbound: (reply) => (reply.text ? { text: reply.text } : null),
    send: async (message, ctx) => {
        const chatId = ctx.event?.message?.chat.id;
        if (chatId === undefined)
            return {};
        await callTelegram(SEND_MESSAGE_METHOD, { chat_id: chatId, text: message.text });
        return {};
    }
});
/** Everything the agent can do: look things up on the web, use its computer, and move files in and out of the chat. */
const allTools = { ...liveDataTools, ...telegramTools };
/**
 * Chat agent that replies to Telegram messages.
 * `defaultStorage` saves the UIMessage transcript to Trigger.dev's object storage after
 * each turn and reloads it when a new run boots, so memory survives restarts and deploys.
 */
export const telegramAgent = chat.agent({
    id: TELEGRAM_AGENT_ID,
    channels: [telegramChannel],
    storage: defaultStorage,
    // Declared here too so each tool's schema survives history re-conversion on later turns
    tools: allTools,
    // Anthropic binds each stored thinking block to the system prompt + tools it was made with.
    // Old transcripts survive deploys, so any prompt/tool edit would make them fail with
    // "Invalid signature in thinking block". Drop past reasoning from history before each call.
    // Old desktop screenshots are large images the model no longer needs once it has acted on them.
    prepareMessages: ({ messages }) => pruneMessages({
        messages,
        reasoning: 'all',
        toolCalls: [{ type: 'before-last-6-messages', tools: ['computerUse'] }]
    }),
    run: async ({ messages, tools, signal, streamText }) => 
    // streamText comes from the run argument so transcript/system-prompt options are applied
    streamText({
        model: anthropic(AI_MODEL_ID),
        system: AI_SYSTEM_PROMPT,
        messages,
        tools,
        // Cap tool loops so one question cannot burn unbounded credits
        stopWhen: stepCountIs(TELEGRAM_MAX_AGENT_STEPS),
        abortSignal: signal
    })
});
