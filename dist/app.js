// Creates the Hono app and mounts each module's router.
import { Hono } from 'hono';
const app = new Hono();
app.get('/', (c) => {
    return c.text('Hello Hono + Railway!');
});
// Telegram is handled by the Trigger.dev webhook in src/trigger/telegram-chat.ts, not a Hono route
export default app;
