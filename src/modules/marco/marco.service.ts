// Business logic for the marco module.

import { MARCO_REPLY } from './marco.constants.js'

/**
 * Builds the reply to a "marco" call.
 * @returns The reply string ("polo").
 */
export const getMarcoReply = (): string => {
  // Kept in the service so the controller holds no business logic
  return MARCO_REPLY
}
