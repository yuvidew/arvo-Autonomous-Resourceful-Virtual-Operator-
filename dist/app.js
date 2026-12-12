// Creates the Hono app and mounts each module's router.
import { Hono } from 'hono';
import { linqRouter } from './modules/linq/index.js';
import { telegramRouter } from './modules/telegram/index.js';
const app = new Hono();
app.get('/', (c) => {
    return c.text('Hello Hono + Railway!');
});
// Telegram posts here first; linked users are forwarded to the Trigger.dev webhook (src/trigger/telegram-chat.ts)
app.route('/telegram', telegramRouter);
// Linq posts iMessages here first; linked users are forwarded to the Trigger.dev webhook (src/trigger/linq-chat.ts)
app.route('/linq', linqRouter);
export default app;
