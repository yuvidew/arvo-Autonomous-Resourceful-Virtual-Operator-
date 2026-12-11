// Trigger.dev configuration: project ref, task directory and run limits.

import { defineConfig } from "@trigger.dev/sdk";

export default defineConfig({
  project: "proj_kjxllyilbenrrxtttgsb",
  dirs: ["./src/trigger"],
  // Maximum run duration in seconds
  maxDuration: 3600,
});
