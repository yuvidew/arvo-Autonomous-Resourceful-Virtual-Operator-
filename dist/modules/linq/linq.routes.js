// Route definitions for the linq module (URL -> controller only).
import { Hono } from 'hono';
import { handleLinqWebhook } from './linq.controller.js';
/** Linq routes, mounted at /linq by app.ts. */
export const linqRouter = new Hono();
// The Linq webhook subscription points here: POST /linq/webhook?version=2026-02-03
linqRouter.post('/webhook', handleLinqWebhook);
