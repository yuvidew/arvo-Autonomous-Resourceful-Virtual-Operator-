// Request/response handling for the marco module.
import { getMarcoReply } from './marco.service.js';
/**
 * Handles GET /marco.
 * @param c - The Hono request context.
 * @returns A plain-text response containing the service's reply.
 */
export const marcoController = (c) => {
    return c.text(getMarcoReply());
};
