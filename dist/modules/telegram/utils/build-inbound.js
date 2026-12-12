// Turns a Telegram update into the chat turn the agent sees: text plus the user's attached files.
import { MAX_DOWNLOAD_BYTES, MAX_MODEL_IMAGE_BYTES, MODEL_READABLE_MEDIA_TYPES, TELEGRAM_FILE_HOST } from '../telegram.constants.js';
import { extractAttachments } from './parse-attachments.js';
/**
 * Builds the transcript URL for an attachment (see TELEGRAM_FILE_HOST for why it is not the real URL).
 * @param fileId - The Telegram file id.
 * @returns A placeholder URL the download hook can resolve.
 */
export const toTranscriptUrl = (fileId) => `https://${TELEGRAM_FILE_HOST}/${encodeURIComponent(fileId)}`;
/**
 * Reads the file id back out of a transcript URL.
 * @param url - A URL created by toTranscriptUrl.
 * @returns The file id, or null when the URL is not one of ours.
 */
export const fromTranscriptUrl = (url) => url.hostname === TELEGRAM_FILE_HOST ? decodeURIComponent(url.pathname.slice(1)) : null;
/**
 * Decides whether the model can read an attachment directly (an image or PDF within size limits).
 * Everything else is still reachable through the file tools, just not shown inline.
 * @param attachment - The attachment.
 * @returns True when it should be sent to the model as a file part.
 */
const isModelReadable = (attachment) => {
    if (!MODEL_READABLE_MEDIA_TYPES.includes(attachment.mimeType))
        return false;
    const limit = attachment.mimeType.startsWith('image/') ? MAX_MODEL_IMAGE_BYTES : MAX_DOWNLOAD_BYTES;
    return attachment.size === undefined || attachment.size <= limit;
};
/**
 * Describes an attachment to the model, including the id it needs to import the file.
 * @param attachment - The attachment.
 * @returns A one-line note.
 */
const describeAttachment = (attachment) => {
    const size = attachment.size === undefined ? 'unknown size' : `${Math.ceil(attachment.size / 1024)} KB`;
    const tooBig = attachment.size !== undefined && attachment.size > MAX_DOWNLOAD_BYTES;
    return (`[Attached file: "${attachment.fileName}", ${attachment.mimeType}, ${size}, fileId: ${attachment.fileId}` +
        (tooBig ? ' - too large for the bot to download (20 MB limit)' : '') +
        ']');
};
/**
 * Builds the user message for a Telegram update.
 * @param update - The webhook update.
 * @returns A message with text and files, or an empty string when the update carries neither
 *          (stickers, edits, reactions), which tells the connector to skip the turn.
 */
export const buildInbound = (update) => {
    const message = update.message;
    if (!message)
        return '';
    const attachments = extractAttachments(message);
    // A file's caption plays the role of the message text
    const text = message.text ?? message.caption ?? '';
    if (!text && attachments.length === 0)
        return '';
    const parts = [];
    // Notes first so the model learns the file ids before it reads the user's request
    const notes = attachments.map(describeAttachment);
    const body = [...notes, text].filter(Boolean).join('\n');
    parts.push({ type: 'text', text: body });
    for (const attachment of attachments) {
        // Skip files too large to fetch: the download hook would only fail and leave a note anyway
        if (!isModelReadable(attachment))
            continue;
        parts.push({
            type: 'file',
            mediaType: attachment.mimeType,
            filename: attachment.fileName,
            url: toTranscriptUrl(attachment.fileId)
        });
    }
    return { id: `telegram-${message.chat.id}-${message.message_id}`, role: 'user', parts };
};
