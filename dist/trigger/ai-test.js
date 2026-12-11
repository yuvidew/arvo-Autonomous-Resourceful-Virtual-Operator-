// Temporary Trigger.dev task that generates a test AI response (remove with the ai-test module).
import { anthropic } from "@ai-sdk/anthropic";
import { task } from "@trigger.dev/sdk";
import { generateText } from "ai";
/** Model used by the test task. */
const AI_TEST_MODEL_ID = "claude-sonnet-5-5";
/**
 * Generates a text response for a prompt using the AI SDK.
 * Payload: { prompt }. Returns the generated text and the model id.
 */
export const aiTestTask = task({
    id: "ai-test",
    run: async (payload) => {
        // Provider reads ANTHROPIC_API_KEY from the task's environment variables
        const { text } = await generateText({
            model: anthropic(AI_TEST_MODEL_ID),
            prompt: payload.prompt,
        });
        return { text, model: AI_TEST_MODEL_ID };
    },
});
