// Request/response handling for the ai-test module.

import type { Context } from 'hono'
import { DEFAULT_AI_TEST_PROMPT } from './ai-test.constants.js'
import { generateTestResponse } from './ai-test.service.js'

/**
 * Handles GET /ai-test.
 * @param c - The Hono request context; optional query param `prompt`.
 * @returns JSON with the AI response, or a 502 JSON error if the run fails.
 */
export const aiTestController = async (c: Context): Promise<Response> => {
  const prompt = c.req.query('prompt') || DEFAULT_AI_TEST_PROMPT
  try {
    return c.json(await generateTestResponse(prompt))
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return c.json({ error: message }, 502)
  }
}
