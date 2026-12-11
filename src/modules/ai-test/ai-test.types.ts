// Types for the temporary ai-test module.

/** JSON body returned by GET /ai-test. */
export type AiTestResponse = {
  runId: string
  text: string
  model: string
}
