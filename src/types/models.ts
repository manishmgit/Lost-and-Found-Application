export type PostSection = 'lost' | 'found';

export type PostStatus = 'open' | 'resolved';

export type ThemeMode = 'light' | 'dark';

export type ItemCategory =
  | 'Electronics'
  | 'ID Card'
  | 'Books and Notes'
  | 'Keys'
  | 'Bag or Bottle'
  | 'Accessories'
  | 'Other';

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  createdAt: string;
}

export interface Post {
  id: string;
  authorId: string;
  authorUsername: string;
  section: PostSection;
  title: string;
  body: string;
  location: string;
  category?: ItemCategory | null;
  imageUrls: string[];
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Fulfillment {
  id: string;
  postId: string;
  postOwnerId: string;
  finderId: string;
  ownerUsername: string;
  finderUsername: string;
  initialNote?: string | null;
  status: 'active' | 'returned';
  createdAt: string;
  updatedAt: string;
}

export type NotificationKind = 'fulfill_request' | 'new_message' | 'item_returned';

export interface NotificationItem {
  id: string;
  recipientId: string;
  senderId: string;
  senderUsername: string;
  postId: string;
  fulfillmentId: string;
  kind: NotificationKind;
  postTitle: string;
  postThumbnail?: string | null;
  previewText: string;
  isRead: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  fulfillmentId: string;
  senderId: string | null;
  senderUsername: string;
  body: string;
  imageUrl?: string | null;
  isSystem: boolean;
  createdAt: string;
}

export interface ChatThreadSummary {
  fulfillment: Fulfillment;
  post: Post | null;
  otherUsername: string;
  lastMessageText: string;
  lastMessageIsPhoto: boolean;
  lastMessageAt: string;
  unreadCount: number;
}

export interface KeywordMatchCandidate {
  post: Post;
  score: number;
  matchedKeywords: string[];
  sameLocation: boolean;
}

export interface KeywordMatchAnalysis {
  extractedKeywords: string[];
  lostMatches: KeywordMatchCandidate[];
  foundMatches: KeywordMatchCandidate[];
  bulletinDuplicates: KeywordMatchCandidate[];
  lostDuplicates: KeywordMatchCandidate[];
}

export interface CreatePostInput {
  section: PostSection;
  title: string;
  body: string;
  location: string;
  category?: ItemCategory | null;
  imageFiles: LocalImageInput[];
}

export interface LocalImageInput {
  uri: string;
  name?: string;
  mimeType?: string;
  base64?: string | null;
  width?: number;
  height?: number;
}
