// Reads a verified Linq webhook event and keeps only a plain inbound message from a person.

import type { MessageReceivedWebhookEvent, UnwrapWebhookEvent } from '@linqapp/sdk/resources/webhooks'
import { DEFAULT_MEDIA_TYPE } from '../../channels/index.js'
import { toSafeFileName } from '../../../shared/utils/file-names.js'
import { MESSAGE_RECEIVED_EVENT } from '../linq.constants.js'
import type { LinqAttachment, LinqInboundMessage } from '../linq.types.js'

/**
 * Extracts the message from a webhook event.
 * @param event - The signature-checked event.
 * @returns The inbound message, or null for anything else: other event types, our own messages,
 *          group chats (one chat would be shared by many people), late-recovered history and
 *          messages whose content Linq does not keep.
 */
export const toInboundMessage = (event: UnwrapWebhookEvent): LinqInboundMessage | null => {
  if (event.event_type !== MESSAGE_RECEIVED_EVENT) return null
  const message = (event as MessageReceivedWebhookEvent).data
  if (message.direction !== 'inbound' || message.sender_handle.is_me) return null
  if (message.chat.is_group || message.reconciled_at || message.zero_retention) return null

  const attachments: LinqAttachment[] = []
  const texts: string[] = []
  for (const part of message.parts) {
    if (part.type === 'text') texts.push(part.value)
    if (part.type === 'media') {
      attachments.push({
        fileId: part.id,
        fileName: toSafeFileName(part.filename, `attachment-${part.id}`),
        mimeType: part.mime_type || DEFAULT_MEDIA_TYPE,
        size: part.size_bytes,
        url: part.url
      })
    }
  }

  return {
    eventId: event.event_id,
    messageId: message.id,
    chatId: message.chat.id,
    handle: message.sender_handle.handle,
    text: texts.join('\n').trim(),
    attachments
  }
}
