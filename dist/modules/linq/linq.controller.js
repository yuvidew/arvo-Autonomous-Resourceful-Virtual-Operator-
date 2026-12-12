// Handles the HTTP side of the Linq webhook: verifies the signature, reads the event, calls the service.
import { requireEnv } from '../../shared/config/env.js';
import { ENV_LINQ_WEBHOOK_SECRET } from './linq.constants.js';
import { routeLinqMessage } from './linq.service.js';
import { getLinqClient } from './utils/linq-api.js';
import { toInboundMessage } from './utils/parse-event.js';
/**
 * Receives a Linq webhook.
 * Answers 200 once handled (Linq retries anything else), 401 for a bad signature and
 * 500 when a dependency failed so Linq redelivers the event.
 * @param c - The Hono context.
 * @returns The JSON response.
 */
export const handleLinqWebhook = async (c) => {
    // The signature covers the exact bytes Linq sent, so read the raw text, never re-serialised JSON
    const rawBody = await c.req.text();
    let event;
    try {
        // unwrap checks the Standard Webhooks signature and timestamp, then parses the event
        event = getLinqClient().webhooks.unwrap(rawBody, {
            headers: Object.fromEntries(c.req.raw.headers),
            key: requireEnv(ENV_LINQ_WEBHOOK_SECRET)
        });
    }
    catch {
        return c.json({ error: 'unauthorized' }, 401);
    }
    const message = toInboundMessage(event);
    if (!message)
        return c.json({ ok: true, outcome: 'ignored' });
    try {
        return c.json({ ok: true, outcome: await routeLinqMessage(message) });
    }
    catch (err) {
        // Log the reason only: never the message, which holds the user's text
        console.error('linq webhook failed:', err instanceof Error ? err.message : 'unknown error');
        return c.json({ error: 'temporary failure' }, 500);
    }
};
