// Route definitions for the telegram module (URL -> controller).
import { Hono } from 'hono';
import { webhookController } from './telegram.controller.js';
import { verifyWebhookSecret } from './utils/verify-secret.js';
export const telegramRoutes = new Hono().post('/webhook', verifyWebhookSecret, webhookController);
