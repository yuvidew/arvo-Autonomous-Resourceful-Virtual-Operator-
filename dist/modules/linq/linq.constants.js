// Constants for the linq module (iMessage through Linq; settings shared by all channels live in modules/channels).
/** Header the Hono route sends to the Trigger.dev endpoint (the endpoint verifies its value). */
export const LINQ_SECRET_HEADER = 'X-Arvo-Linq-Secret';
/** Event type of an inbound message webhook. */
export const MESSAGE_RECEIVED_EVENT = 'message.received';
/** Largest file Linq accepts as an attachment, in bytes. */
export const MAX_DOWNLOAD_BYTES = 100 * 1024 * 1024;
/** Largest file the agent sends back to a user, in bytes (Linq's attachment limit). */
export const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
/**
 * Placeholder host for attachment URLs kept in the transcript. Linq's download links are presigned and
 * expire, so the transcript stores `https://<host>/<attachment id>?src=<link>` and the connector's
 * download hook fetches `src` while it is fresh. ".invalid" can never resolve, so nothing else can fetch it.
 */
export const LINQ_FILE_HOST = 'linq-file.invalid';
/** Where the user is chatting, used in the agent's system prompt. */
export const LINQ_SURFACE_NAME = 'an iMessage chat';
/** Id of the Trigger.dev inbound webhook endpoint the Hono route forwards to. */
export const LINQ_ENDPOINT_ID = 'linq';
/** Id of the Trigger.dev channel connector that maps iMessages to chat turns. */
export const LINQ_CHANNEL_ID = 'linq-channel';
/** Id of the Trigger.dev chat agent that answers iMessages. */
export const LINQ_AGENT_ID = 'linq-agent';
/** Id of the Trigger.dev task that links an iMessage sender to a Clerk user. */
export const LINQ_LINK_ACCOUNT_TASK_ID = 'link-linq-account';
/** Linq API key (the Linq SDK's own default variable name). */
export const ENV_LINQ_API_KEY = 'LINQ_API_V3_API_KEY';
/** Signing secret ("whsec_...") of the Linq webhook subscription. */
export const ENV_LINQ_WEBHOOK_SECRET = 'LINQ_WEBHOOK_SECRET';
/** Secret the Trigger.dev endpoint verifies; the Hono route sends it when forwarding a message. */
export const ENV_TRIGGER_WEBHOOK_SECRET = 'TRIGGER_LINQ_WEBHOOK_SECRET';
/** Full URL of the Trigger.dev webhook endpoint the route forwards linked users' messages to. */
export const ENV_TRIGGER_WEBHOOK_URL = 'TRIGGER_LINQ_WEBHOOK_URL';
/** Error code Linq returns (with HTTP 403) when the recipient opted out; nothing was sent and it must not be retried. */
export const OPTED_OUT_ERROR_CODE = 2024;
/** Whole-message keywords Linq treats as an opt-out (case-sensitive), plus "opt out" in any casing. */
export const OPT_OUT_KEYWORDS = ['STOP', 'UNSUBSCRIBE', 'OPTOUT', 'CANCEL', 'END', 'QUIT'];
/** Plain-English requests to stop, which Linq's keyword filter does not catch. */
export const OPT_OUT_INTENT = /\b(stop|quit|cease)\b.{0,20}\b(messag|text|contact|email)\w*|\bunsubscribe\b|\bleave me alone\b/i;
/** File extension to the media type Linq accepts for attachments. */
export const MEDIA_TYPE_BY_EXTENSION = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    heic: 'image/heic',
    svg: 'image/svg+xml',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    mp3: 'audio/mpeg',
    m4a: 'audio/x-m4a',
    wav: 'audio/x-wav',
    aac: 'audio/aac',
    pdf: 'application/pdf',
    txt: 'text/plain',
    md: 'text/markdown',
    csv: 'text/csv',
    html: 'text/html',
    xml: 'text/xml',
    json: 'application/json',
    rtf: 'text/rtf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    zip: 'application/zip',
    gz: 'application/x-gzip'
};
