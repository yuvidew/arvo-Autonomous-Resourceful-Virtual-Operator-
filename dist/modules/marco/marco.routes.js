// Route definitions for the marco module (URL -> controller).
import { Hono } from 'hono';
import { marcoController } from './marco.controller.js';
export const marcoRoutes = new Hono().get('/', marcoController);
