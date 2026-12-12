// Trigger.dev task: walks a Telegram user through Clerk's device authorization and saves the link.
import { logger, task, wait } from '@trigger.dev/sdk';
import { linkChannelIdentity } from '../modules/channel-identifiers/index.js';
import { getClerkUserId, pollDeviceToken, SLOW_DOWN_INCREMENT_SECONDS, startDeviceAuthorization } from '../modules/clerk/index.js';
import { LINK_ACCOUNT_TASK_ID, LINK_TASK_MAX_DURATION_SECONDS, SEND_MESSAGE_METHOD } from '../modules/telegram/telegram.constants.js';
import { CONNECTED_MESSAGE, connectMessage, DENIED_MESSAGE, EXPIRED_MESSAGE, LINK_FAILED_MESSAGE } from '../modules/telegram/utils/link-messages.js';
import { callTelegram } from '../modules/telegram/utils/telegram-api.js';
/**
 * Sends the sign-in link, waits (without using compute) until the user approves in Clerk,
 * then stores "this Telegram user belongs to this Clerk user".
 * Retries are off: a device code can be exchanged only once, so a retry could not recover it.
 * Every outcome except "linked" ends the run as failed on purpose: Trigger.dev clears a failed
 * run's idempotency key, so the user can message again right away and get a fresh link.
 */
export const linkTelegramAccount = task({
    id: LINK_ACCOUNT_TASK_ID,
    maxDuration: LINK_TASK_MAX_DURATION_SECONDS,
    retry: { maxAttempts: 1 },
    run: async ({ telegramUserId, chatId }) => {
        const say = (text) => callTelegram(SEND_MESSAGE_METHOD, { chat_id: chatId, text });
        const auth = await startDeviceAuthorization();
        await say(connectMessage(auth));
        let interval = auth.interval;
        const deadline = Date.now() + auth.expiresIn * 1000;
        while (Date.now() < deadline) {
            // Checkpointed wait: nothing is billed while the user is signing in
            await wait.for({ seconds: interval });
            let result;
            try {
                result = await pollDeviceToken(auth.deviceCode);
            }
            catch (err) {
                // A network blip must not lose the approval: Clerk keeps the code valid, so try again
                if (err instanceof TypeError)
                    continue;
                logger.error('device token poll failed', { error: err instanceof Error ? err.message : 'unknown' });
                await say(LINK_FAILED_MESSAGE);
                throw new Error('Clerk token poll failed');
            }
            if (result.status === 'pending')
                continue;
            if (result.status === 'slow_down') {
                interval += SLOW_DOWN_INCREMENT_SECONDS;
                continue;
            }
            if (result.status === 'denied') {
                await say(DENIED_MESSAGE);
                throw new Error('User denied the connection');
            }
            if (result.status === 'expired')
                break;
            // Approved: ask Clerk who approved, then save the link
            try {
                const clerkUserId = await getClerkUserId(result.accessToken);
                await linkChannelIdentity('telegram', String(telegramUserId), clerkUserId);
                await say(CONNECTED_MESSAGE);
                logger.info('telegram account linked', { telegramUserId, clerkUserId });
                return { status: 'linked', clerkUserId };
            }
            catch (err) {
                logger.error('saving the account link failed', { error: err instanceof Error ? err.message : 'unknown' });
                await say(LINK_FAILED_MESSAGE);
                throw new Error('Saving the account link failed');
            }
        }
        await say(EXPIRED_MESSAGE);
        throw new Error('Device code expired before approval');
    }
});
