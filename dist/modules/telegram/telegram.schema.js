// Validation for incoming Telegram webhook payloads.
/**
 * Checks that an unknown value looks like a Telegram update.
 * @param value - The parsed JSON body.
 * @returns True if it has a numeric update_id.
 */
export const isTelegramUpdate = (value) => {
    return (typeof value === 'object' &&
        value !== null &&
        typeof value.update_id === 'number');
};
