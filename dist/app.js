// Creates the Hono app and mounts each module's router.
import { Hono } from 'hono';
import { marcoRouter } from './modules/marco/index.js';
import { telegramRouter } from './modules/telegram/index.js';
import { aiTestRouter } from './modules/ai-test/index.js';
const app = new Hono();
app.get('/', (c) => {
    return c.text('Hello Hono + Railway!');
});
app.route('/marco', marcoRouter);
app.route('/telegram', telegramRouter);
// Temporary public test route; remove together with src/modules/ai-test and src/trigger/ai-test.ts
app.route('/ai-test', aiTestRouter);
export default app;
