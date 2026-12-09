import {
  ChatMessage,
  ChatThreadSummary,
  Fulfillment,
  Post,
  UserProfile,
} from '../types/models';

export function buildChatThreadSummaries(
  user: UserProfile,
  fulfillments: Fulfillment[],
  posts: Post[],
  messages: ChatMessage[],
  readMap: Record<string, string>
): ChatThreadSummary[] {
  const postById = new Map<string, Post>();
  for (const post of posts) {
    postById.set(post.id, post);
  }

  const messagesByThread = new Map<string, ChatMessage[]>();
  for (const msg of messages) {
    const bucket = messagesByThread.get(msg.fulfillmentId);
    if (bucket) {
      bucket.push(msg);
    } else {
      messagesByThread.set(msg.fulfillmentId, [msg]);
    }
  }

  const summaries: ChatThreadSummary[] = [];

  for (const fulfillment of fulfillments) {
    if (fulfillment.postOwnerId !== user.id && fulfillment.finderId !== user.id) {
      continue;
    }

    const threadMsgs = (messagesByThread.get(fulfillment.id) || []).slice().sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    const lastMsg = threadMsgs[threadMsgs.length - 1];
    const lastReadIso = readMap[fulfillment.id];
    const lastReadMs = lastReadIso ? new Date(lastReadIso).getTime() : 0;

    let unreadCount = 0;
    for (const msg of threadMsgs) {
      if (msg.senderId === user.id) {
        continue;
      }
      const msgMs = new Date(msg.createdAt).getTime();
      if (!lastReadIso || msgMs > lastReadMs) {
        unreadCount += 1;
      }
    }

    const hasImage = Boolean(lastMsg?.imageUrl);
    const bodyText = (lastMsg?.body || '').trim();
    let previewText = fulfillment.initialNote?.trim() || 'Handoff thread opened';
    if (lastMsg) {
      if (hasImage && !bodyText) {
        previewText = 'Sent a photo';
      } else if (hasImage && bodyText) {
        previewText = `Sent a photo: ${bodyText}`;
      } else if (bodyText) {
        previewText = bodyText;
      }
    }

    const otherUsername =
      fulfillment.postOwnerId === user.id
        ? fulfillment.finderUsername
        : fulfillment.ownerUsername;

    summaries.push({
      fulfillment,
      post: postById.get(fulfillment.postId) ?? null,
      otherUsername,
      lastMessageText: previewText,
      lastMessageIsPhoto: hasImage,
      lastMessageAt: lastMsg?.createdAt || fulfillment.updatedAt || fulfillment.createdAt,
      unreadCount,
    });
  }

  summaries.sort(
    (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
  );

  return summaries;
}
