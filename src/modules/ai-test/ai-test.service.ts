// Business logic for the ai-test module: runs the Trigger.dev AI task and waits for it.

import { runs, tasks } from '@trigger.dev/sdk'
// Type-only import so the task code is not bundled into the server
import type { aiTestTask } from '../../trigger/ai-test.js'
import {
  AI_TEST_POLL_INTERVAL_MS,
  AI_TEST_TASK_ID,
  AI_TEST_TIMEOUT_MS
} from './ai-test.constants.js'
import type { AiTestResponse } from './ai-test.types.js'

/**
 * Triggers the ai-test task and waits for its result.
 * @param prompt - The prompt to send to the model.
 * @returns The run id and the generated text.
 * @throws If the run fails, is cancelled, or exceeds the timeout.
 */
export const generateTestResponse = async (prompt: string): Promise<AiTestResponse> => {
  const handle = await tasks.trigger<typeof aiTestTask>(AI_TEST_TASK_ID, { prompt })

  // Poll until the run reaches a final state; race a timer so we never hang the request
  const run = await Promise.race([
    runs.poll(handle, { pollIntervalMs: AI_TEST_POLL_INTERVAL_MS }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('ai-test run timed out')), AI_TEST_TIMEOUT_MS)
    )
  ])

  if (!run.isSuccess || !run.output) {
    throw new Error(`ai-test run ${run.id} ended with status ${run.status}`)
  }
  return { runId: run.id, text: run.output.text, model: run.output.model }
}
