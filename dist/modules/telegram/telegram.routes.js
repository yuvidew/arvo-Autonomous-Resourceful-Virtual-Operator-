// Route definitions for the telegram module (URL -> controller only).
import { Hono } from 'hono';
import { handleTelegramWebhook } from './telegram.controller.js';
/** Telegram routes, mounted at /telegram by app.ts. */
export const telegramRouter = new Hono();
// Telegram's setWebhook points here: POST /telegram/webhook
telegramRouter.post('/webhook', handleTelegramWebhook);
