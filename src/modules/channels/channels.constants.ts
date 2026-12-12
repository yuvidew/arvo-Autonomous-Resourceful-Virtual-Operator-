// Constants shared by every messaging channel (Telegram, Linq, ...).

/** Anthropic model used to generate replies on every channel. */
export const AI_MODEL_ID = 'claude-sonnet-5-5'

/** Maximum model steps (tool calls + final answer) per user message; file and desktop work needs more than web lookups. */
export const MAX_AGENT_STEPS = 30

/** Largest image sent straight to the model (Anthropic's per-image limit), in bytes. */
export const MAX_MODEL_IMAGE_BYTES = 5 * 1024 * 1024

/** Largest non-image file (PDF) sent straight to the model, in bytes. */
export const MAX_MODEL_DOCUMENT_BYTES = 20 * 1024 * 1024

/** Media types the model can read directly when attached to a message. */
export const MODEL_READABLE_MEDIA_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'application/pdf'
]

/** Media type used when a platform does not report one. */
export const DEFAULT_MEDIA_TYPE = 'application/octet-stream'

/** Minutes a pending link request is reused, so repeat messages do not start extra approvals (matches Clerk's 10 minute code life). */
export const LINK_REQUEST_TTL = '10m'

/** Seconds the link task may run: a little longer than Clerk's 10 minute code life. */
export const LINK_TASK_MAX_DURATION_SECONDS = 15 * 60

/** Largest file the agent may send back to a user by default, in bytes. */
export const DEFAULT_MAX_UPLOAD_BYTES = 50 * 1024 * 1024
