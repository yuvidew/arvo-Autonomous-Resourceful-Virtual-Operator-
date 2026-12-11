// Route definitions for the temporary ai-test module (URL -> controller).
import { Hono } from 'hono';
import { aiTestController } from './ai-test.controller.js';
export const aiTestRoutes = new Hono().get('/', aiTestController);
