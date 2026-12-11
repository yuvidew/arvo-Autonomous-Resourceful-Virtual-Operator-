// Example Trigger.dev task used to verify the dev environment works.

import { task } from "@trigger.dev/sdk";

/**
 * Logs a greeting after a short delay.
 * Payload: { name?: string }. Returns the greeting message.
 */
export const helloWorldTask = task({
  id: "hello-world",
  run: async (payload: { name?: string }): Promise<{ message: string }> => {
    // Short pause so the run is visible in the dashboard
    await new Promise((resolve) => setTimeout(resolve, 1000));
    return { message: `Hello, ${payload.name ?? "world"}!` };
  },
});
