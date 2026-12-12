// Detects messages where the person asks us to stop (Linq enforces only the exact keywords).
import { OPT_OUT_INTENT, OPT_OUT_KEYWORDS } from '../linq.constants.js';
/**
 * Tells whether a message is a request to stop messaging.
 * Linq blocks sends after the exact keywords, but "please stop texting me" matches nothing on its side,
 * so the plain-English requests are caught here and never reach the agent.
 * @param text - The message text.
 * @returns True when the person asked us to stop.
 */
export const isOptOutRequest = (text) => {
    const trimmed = text.trim();
    if (OPT_OUT_KEYWORDS.includes(trimmed))
        return true;
    if (/^opt[\s-]?out$/i.test(trimmed))
        return true;
    // Long messages that merely mention "stop" are normal conversation; intent phrases are short requests
    return trimmed.length <= 120 && OPT_OUT_INTENT.test(trimmed);
};
