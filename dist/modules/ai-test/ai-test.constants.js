// Constants for the temporary ai-test module.
/** Trigger.dev task id; must match the id in src/trigger/ai-test.ts. */
export const AI_TEST_TASK_ID = 'ai-test';
/** Prompt used when the caller does not pass ?prompt=. */
export const DEFAULT_AI_TEST_PROMPT = 'Say hello in one short sentence.';
/** How often (ms) to poll the run for completion. */
export const AI_TEST_POLL_INTERVAL_MS = 500;
/** Max time (ms) to wait for the run before giving up. */
export const AI_TEST_TIMEOUT_MS = 55_000;
