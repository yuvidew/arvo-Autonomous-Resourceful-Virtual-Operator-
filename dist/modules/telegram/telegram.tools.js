// Tools that move files between the user's Telegram chat and the agent's computer, plus the computer tools themselves.
import { chat } from '@trigger.dev/sdk/ai';
import { tool } from 'ai';
import { z } from 'zod';
import { createSandboxTools, OUTPUTS_DIR, readSandboxFile, safely, UPLOADS_DIR, writeSandboxFile } from '../daytona/index.js';
import { toSafeFileName } from '../../shared/utils/file-names.js';
import { MAX_UPLOAD_BYTES } from './telegram.constants.js';
import { downloadTelegramFile, sendTelegramDocument } from './utils/telegram-api.js';
/**
 * Finds the Telegram chat of the current turn.
 * @returns The chat id as a string (also used to name the chat's computer).
 * @throws If called outside a Telegram turn.
 */
const requireChatKey = () => {
    const surface = chat.surface();
    if (!surface)
        throw new Error('No Telegram chat is attached to this turn.');
    return String(surface.chatId);
};
/** Tools for working with files and a computer inside a Telegram chat. */
export const telegramTools = {
    // The computer is keyed by Telegram chat, so every chat has its own private files
    ...createSandboxTools(requireChatKey),
    importUserFile: tool({
        description: 'Copy a file the customer sent into your computer so you can read or edit it. Use the fileId from the "[Attached file ...]" note. Returns the path of the copy.',
        inputSchema: z.object({
            fileId: z.string().describe('The fileId exactly as shown in the attached-file note.'),
            fileName: z.string().describe('The file name shown in the attached-file note.')
        }),
        execute: ({ fileId, fileName }) => safely(async () => {
            const data = Buffer.from(await downloadTelegramFile(fileId));
            const path = `${UPLOADS_DIR}/${toSafeFileName(fileName, 'upload')}`;
            await writeSandboxFile(requireChatKey(), path, data);
            return { path, bytes: data.length };
        })
    }),
    sendFileToUser: tool({
        description: `Send a file from your computer to the customer in this chat. This is the only way they receive a file. Finished files belong in the "${OUTPUTS_DIR}/" folder.`,
        inputSchema: z.object({
            path: z.string().describe('Path of the file on your computer, relative to the home folder.'),
            caption: z.string().max(1000).optional().describe('Optional short text shown under the file.')
        }),
        execute: ({ path, caption }) => safely(async () => {
            const key = requireChatKey();
            const data = await readSandboxFile(key, path);
            if (data.length > MAX_UPLOAD_BYTES)
                throw new Error('That file is larger than the 50 MB limit for sending.');
            if (data.length === 0)
                throw new Error('That file is empty.');
            const fileName = toSafeFileName(path, 'file');
            await sendTelegramDocument(Number(key), data, fileName, caption);
            return { sent: true, fileName, bytes: data.length };
        })
    })
};
