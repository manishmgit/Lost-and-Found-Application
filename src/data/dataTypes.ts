import {
  ChatMessage,
  ChatThreadSummary,
  CreatePostInput,
  Fulfillment,
  LocalImageInput,
  NotificationItem,
  Post,
  PostSection,
  PostStatus,
  ThemeMode,
  UserProfile,
} from '../types/models';

export interface StoredLocalUser extends UserProfile {
  passwordHash: string;
}

export interface DataBackend {
  mode: 'supabase' | 'local';
  getThemePreference: () => Promise<ThemeMode>;
  setThemePreference: (mode: ThemeMode) => Promise<void>;
  getCurrentSessionUser: () => Promise<UserProfile | null>;
  checkUsernameAvailable: (username: string) => Promise<boolean>;
  signUp: (input: { email: string; password: string; username: string }) => Promise<UserProfile>;
  signIn: (input: { email: string; password: string }) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  listPosts: (section?: PostSection) => Promise<Post[]>;
  getPostById: (postId: string) => Promise<Post | null>;
  createPost: (user: UserProfile, input: CreatePostInput) => Promise<Post>;
  updatePostStatus: (user: UserProfile, postId: string, status: PostStatus) => Promise<Post>;
  deletePost: (user: UserProfile, postId: string) => Promise<void>;
  createOrGetFulfillment: (
    finder: UserProfile,
    post: Post,
    initialNote?: string
  ) => Promise<Fulfillment>;
  getFulfillmentContext: (
    user: UserProfile,
    fulfillmentId: string
  ) => Promise<{ fulfillment: Fulfillment; post: Post | null } | null>;
  listChatThreads: (user: UserProfile) => Promise<ChatThreadSummary[]>;
  markChatRead: (userId: string, fulfillmentId: string) => Promise<void>;
  listNotifications: (userId: string) => Promise<NotificationItem[]>;
  markNotificationRead: (userId: string, notificationId: string) => Promise<void>;
  markAllNotificationsRead: (userId: string) => Promise<void>;
  listMessages: (fulfillmentId: string) => Promise<ChatMessage[]>;
  sendMessage: (
    sender: UserProfile,
    fulfillment: Fulfillment,
    post: Post | null,
    body: string,
    image?: LocalImageInput | null
  ) => Promise<ChatMessage>;
  markItemReturned: (
    owner: UserProfile,
    fulfillment: Fulfillment,
    post: Post | null
  ) => Promise<{ fulfillment: Fulfillment; post: Post | null; systemMessage: ChatMessage }>;
  subscribeToNotifications: (
    userId: string,
    onUpdate: () => void
  ) => () => void;
  subscribeToChats: (
    userId: string,
    onUpdate: () => void
  ) => () => void;
  subscribeToMessages: (
    fulfillmentId: string,
    onNewMessage: (msg: ChatMessage) => void,
    onThreadUpdated: () => void
  ) => () => void;
}
