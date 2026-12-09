import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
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
import { prepareImageForLocalStore } from '../utils/imageUtils';
import {
  normalizeUsernameInput,
  validateEmailFormat,
  validatePassword,
  validateUsernameFormat,
} from '../utils/validation';
import { buildChatThreadSummaries } from './chatHelpers';
import { DataBackend, StoredLocalUser } from './dataTypes';
import { SEED_POSTS, SEED_USERS, simpleHash } from './seedData';

const IDB_NAME = 'rnsit_lost_and_found_db';
const IDB_VERSION = 1;
const IDB_STORE = 'kv';
const ASYNC_PREFIX = '@rnsit_lnf:';

const KEYS = {
  users: 'users',
  posts: 'posts',
  fulfillments: 'fulfillments',
  notifications: 'notifications',
  messages: 'messages',
  sessionUserId: 'sessionUserId',
  theme: 'theme',
  seeded: 'seeded',
} as const;

function chatReadsKey(userId: string): string {
  return `chatReads:${userId}`;
}

export async function getChatReadMap(userId: string): Promise<Record<string, string>> {
  return kvGet<Record<string, string>>(chatReadsKey(userId), {});
}

export async function setChatReadTimestamp(
  userId: string,
  fulfillmentId: string,
  isoTimestamp: string
): Promise<void> {
  const existing = await getChatReadMap(userId);
  await kvSet(chatReadsKey(userId), {
    ...existing,
    [fulfillmentId]: isoTimestamp,
  });
}

const memoryFallback = new Map<string, unknown>();
let idbPromise: Promise<IDBDatabase | null> | null = null;
let seedInitPromise: Promise<void> | null = null;

type Listener = () => void;
const listeners = new Set<Listener>();
let broadcastChannel: BroadcastChannel | null = null;

if (Platform.OS === 'web' && typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    broadcastChannel = new BroadcastChannel('rnsit_lnf_local_events');
    broadcastChannel.onmessage = () => {
      listeners.forEach((cb) => cb());
    };
  } catch {
    broadcastChannel = null;
  }
}

function emitChange(): void {
  listeners.forEach((cb) => cb());
  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage({ updatedAt: Date.now() });
    } catch {
      // Ignore broadcast errors across tabs
    }
  }
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function openIndexedDB(): Promise<IDBDatabase | null> {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  if (idbPromise) {
    return idbPromise;
  }

  idbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return idbPromise;
}

async function kvGet<T>(key: string, fallback: T): Promise<T> {
  if (Platform.OS === 'web') {
    const db = await openIndexedDB();
    if (!db) {
      return memoryFallback.has(key) ? (memoryFallback.get(key) as T) : fallback;
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(key);
        req.onsuccess = () => {
          if (req.result === undefined) {
            resolve(fallback);
          } else {
            resolve(req.result as T);
          }
        };
        req.onerror = () => resolve(fallback);
      } catch {
        resolve(fallback);
      }
    });
  }

  try {
    const raw = await AsyncStorage.getItem(`${ASYNC_PREFIX}${key}`);
    if (raw === null) {
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function kvSet<T>(key: string, value: T): Promise<void> {
  if (Platform.OS === 'web') {
    const db = await openIndexedDB();
    if (!db) {
      memoryFallback.set(key, value);
      return;
    }
    await new Promise<void>((resolve, reject) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        const req = store.put(value, key);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      } catch (err) {
        reject(err);
      }
    });
    return;
  }

  await AsyncStorage.setItem(`${ASYNC_PREFIX}${key}`, JSON.stringify(value));
}

async function ensureSeeded(): Promise<void> {
  if (seedInitPromise) {
    return seedInitPromise;
  }

  seedInitPromise = (async () => {
    const seeded = await kvGet<boolean>(KEYS.seeded, false);
    if (seeded) {
      return;
    }

    const existingUsers = await kvGet<StoredLocalUser[]>(KEYS.users, []);
    const existingPosts = await kvGet<Post[]>(KEYS.posts, []);

    if (existingUsers.length === 0) {
      await kvSet(KEYS.users, SEED_USERS);
    }
    if (existingPosts.length === 0) {
      await kvSet(KEYS.posts, SEED_POSTS);
    }
    await kvSet(KEYS.seeded, true);
  })();

  try {
    await seedInitPromise;
  } finally {
    seedInitPromise = null;
  }
}

function toPublicProfile(user: StoredLocalUser): UserProfile {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    createdAt: user.createdAt,
  };
}

export const localBackend: DataBackend = {
  mode: 'local',

  async getThemePreference(): Promise<ThemeMode> {
    const saved = await kvGet<ThemeMode>(KEYS.theme, 'light');
    return saved === 'dark' ? 'dark' : 'light';
  },

  async setThemePreference(mode: ThemeMode): Promise<void> {
    await kvSet(KEYS.theme, mode);
  },

  async getCurrentSessionUser(): Promise<UserProfile | null> {
    await ensureSeeded();
    const sessionUserId = await kvGet<string | null>(KEYS.sessionUserId, null);
    if (!sessionUserId) {
      return null;
    }
    const users = await kvGet<StoredLocalUser[]>(KEYS.users, []);
    const found = users.find((u) => u.id === sessionUserId);
    return found ? toPublicProfile(found) : null;
  },

  async checkUsernameAvailable(username: string): Promise<boolean> {
    await ensureSeeded();
    const clean = normalizeUsernameInput(username).toLowerCase();
    if (!clean) {
      return false;
    }
    const users = await kvGet<StoredLocalUser[]>(KEYS.users, []);
    return !users.some((u) => u.username.toLowerCase() === clean);
  },

  async signUp(input: { email: string; password: string; username: string }): Promise<UserProfile> {
    await ensureSeeded();

    const emailErr = validateEmailFormat(input.email);
    if (emailErr) {
      throw new Error(emailErr);
    }
    const passErr = validatePassword(input.password);
    if (passErr) {
      throw new Error(passErr);
    }
    const userErr = validateUsernameFormat(input.username);
    if (userErr) {
      throw new Error(userErr);
    }

    const cleanEmail = input.email.trim().toLowerCase();
    const cleanUsername = normalizeUsernameInput(input.username);

    const users = await kvGet<StoredLocalUser[]>(KEYS.users, []);

    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.');
    }
    if (users.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
      throw new Error('This username is already taken. Choose another one.');
    }

    const created: StoredLocalUser = {
      id: generateId('user'),
      email: cleanEmail,
      username: cleanUsername,
      passwordHash: simpleHash(input.password),
      createdAt: new Date().toISOString(),
    };

    const nextUsers = [...users, created];
    await kvSet(KEYS.users, nextUsers);
    await kvSet(KEYS.sessionUserId, created.id);
    emitChange();

    return toPublicProfile(created);
  },

  async signIn(input: { email: string; password: string }): Promise<UserProfile> {
    await ensureSeeded();

    const emailErr = validateEmailFormat(input.email);
    if (emailErr) {
      throw new Error(emailErr);
    }
    if (!input.password) {
      throw new Error('Enter your password.');
    }

    const cleanEmail = input.email.trim().toLowerCase();
    const users = await kvGet<StoredLocalUser[]>(KEYS.users, []);
    const found = users.find((u) => u.email.toLowerCase() === cleanEmail);

    if (!found || found.passwordHash !== simpleHash(input.password)) {
      throw new Error('Incorrect email or password.');
    }

    await kvSet(KEYS.sessionUserId, found.id);
    emitChange();

    return toPublicProfile(found);
  },

  async signOut(): Promise<void> {
    await kvSet(KEYS.sessionUserId, null);
    emitChange();
  },

  async listPosts(section?: PostSection): Promise<Post[]> {
    await ensureSeeded();
    const posts = await kvGet<Post[]>(KEYS.posts, []);
    const filtered = section ? posts.filter((p) => p.section === section) : posts;
    return [...filtered].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async getPostById(postId: string): Promise<Post | null> {
    await ensureSeeded();
    const posts = await kvGet<Post[]>(KEYS.posts, []);
    return posts.find((p) => p.id === postId) ?? null;
  },

  async createPost(user: UserProfile, input: CreatePostInput): Promise<Post> {
    await ensureSeeded();
    const processedImages = await Promise.all(
      input.imageFiles.map((img) => prepareImageForLocalStore(img))
    );

    const nowIso = new Date().toISOString();
    const newPost: Post = {
      id: generateId('post'),
      authorId: user.id,
      authorUsername: user.username,
      section: input.section,
      title: input.title.trim(),
      body: input.body.trim(),
      location: input.location,
      category: input.category ?? null,
      imageUrls: processedImages,
      status: 'open',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const posts = await kvGet<Post[]>(KEYS.posts, []);
    await kvSet(KEYS.posts, [newPost, ...posts]);
    emitChange();

    return newPost;
  },

  async updatePostStatus(user: UserProfile, postId: string, status: PostStatus): Promise<Post> {
    await ensureSeeded();
    const posts = await kvGet<Post[]>(KEYS.posts, []);
    const idx = posts.findIndex((p) => p.id === postId);
    if (idx === -1) {
      throw new Error('Post not found.');
    }
    if (posts[idx].authorId !== user.id) {
      throw new Error('You can only update your own posts.');
    }

    const updated: Post = {
      ...posts[idx],
      status,
      updatedAt: new Date().toISOString(),
    };
    const nextPosts = [...posts];
    nextPosts[idx] = updated;
    await kvSet(KEYS.posts, nextPosts);
    emitChange();

    return updated;
  },

  async deletePost(user: UserProfile, postId: string): Promise<void> {
    await ensureSeeded();
    const posts = await kvGet<Post[]>(KEYS.posts, []);
    const target = posts.find((p) => p.id === postId);
    if (!target) {
      return;
    }
    if (target.authorId !== user.id) {
      throw new Error('You can only delete your own posts.');
    }

    const fulfillments = await kvGet<Fulfillment[]>(KEYS.fulfillments, []);
    const removedFulfillmentIds = new Set(
      fulfillments.filter((f) => f.postId === postId).map((f) => f.id)
    );
    const nextFulfillments = fulfillments.filter((f) => f.postId !== postId);
    const notifications = await kvGet<NotificationItem[]>(KEYS.notifications, []);
    const nextNotifications = notifications.filter((n) => n.postId !== postId);
    const messages = await kvGet<ChatMessage[]>(KEYS.messages, []);
    const nextMessages = messages.filter((m) => !removedFulfillmentIds.has(m.fulfillmentId));

    await kvSet(
      KEYS.posts,
      posts.filter((p) => p.id !== postId)
    );
    await kvSet(KEYS.fulfillments, nextFulfillments);
    await kvSet(KEYS.notifications, nextNotifications);
    await kvSet(KEYS.messages, nextMessages);
    emitChange();
  },

  async createOrGetFulfillment(
    finder: UserProfile,
    post: Post,
    initialNote?: string
  ): Promise<Fulfillment> {
    await ensureSeeded();
    if (finder.id === post.authorId) {
      throw new Error('You cannot fulfill your own post.');
    }

    const fulfillments = await kvGet<Fulfillment[]>(KEYS.fulfillments, []);
    const existing = fulfillments.find(
      (f) => f.postId === post.id && f.finderId === finder.id
    );

    const trimmedNote = initialNote?.trim() || '';
    const nowIso = new Date().toISOString();

    if (existing) {
      if (trimmedNote) {
        await localBackend.sendMessage(finder, existing, post, trimmedNote, null);
      }
      return existing;
    }

    const created: Fulfillment = {
      id: generateId('fulfill'),
      postId: post.id,
      postOwnerId: post.authorId,
      finderId: finder.id,
      ownerUsername: post.authorUsername,
      finderUsername: finder.username,
      initialNote: trimmedNote || null,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await kvSet(KEYS.fulfillments, [created, ...fulfillments]);

    const starterBody =
      trimmedNote ||
      `Hi u/${post.authorUsername}, I found your item ("${post.title}") and opened this thread to coordinate returning it.`;

    const messages = await kvGet<ChatMessage[]>(KEYS.messages, []);
    const starterMessage: ChatMessage = {
      id: generateId('msg'),
      fulfillmentId: created.id,
      senderId: finder.id,
      senderUsername: finder.username,
      body: starterBody,
      imageUrl: null,
      isSystem: false,
      createdAt: nowIso,
    };
    await kvSet(KEYS.messages, [...messages, starterMessage]);
    await setChatReadTimestamp(finder.id, created.id, nowIso);

    const notifications = await kvGet<NotificationItem[]>(KEYS.notifications, []);
    const notif: NotificationItem = {
      id: generateId('notif'),
      recipientId: post.authorId,
      senderId: finder.id,
      senderUsername: finder.username,
      postId: post.id,
      fulfillmentId: created.id,
      kind: 'fulfill_request',
      postTitle: post.title,
      postThumbnail: post.imageUrls[0] ?? null,
      previewText: starterBody,
      isRead: false,
      createdAt: nowIso,
    };
    await kvSet(KEYS.notifications, [notif, ...notifications]);
    emitChange();

    return created;
  },

  async getFulfillmentContext(
    user: UserProfile,
    fulfillmentId: string
  ): Promise<{ fulfillment: Fulfillment; post: Post | null } | null> {
    await ensureSeeded();
    const fulfillments = await kvGet<Fulfillment[]>(KEYS.fulfillments, []);
    const fulfillment = fulfillments.find((f) => f.id === fulfillmentId);
    if (!fulfillment) {
      return null;
    }
    if (fulfillment.postOwnerId !== user.id && fulfillment.finderId !== user.id) {
      return null;
    }
    const posts = await kvGet<Post[]>(KEYS.posts, []);
    const post = posts.find((p) => p.id === fulfillment.postId) ?? null;
    return { fulfillment, post };
  },

  async listChatThreads(user: UserProfile): Promise<ChatThreadSummary[]> {
    await ensureSeeded();
    const [fulfillments, posts, messages, readMap] = await Promise.all([
      kvGet<Fulfillment[]>(KEYS.fulfillments, []),
      kvGet<Post[]>(KEYS.posts, []),
      kvGet<ChatMessage[]>(KEYS.messages, []),
      getChatReadMap(user.id),
    ]);
    return buildChatThreadSummaries(user, fulfillments, posts, messages, readMap);
  },

  async markChatRead(userId: string, fulfillmentId: string): Promise<void> {
    await setChatReadTimestamp(userId, fulfillmentId, new Date().toISOString());
    emitChange();
  },

  async listNotifications(userId: string): Promise<NotificationItem[]> {
    await ensureSeeded();
    const notifications = await kvGet<NotificationItem[]>(KEYS.notifications, []);
    return notifications
      .filter(
        (n) =>
          n.recipientId === userId &&
          (n.kind === 'fulfill_request' || n.kind === 'item_returned')
      )
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    await ensureSeeded();
    const notifications = await kvGet<NotificationItem[]>(KEYS.notifications, []);
    let changed = false;
    const next = notifications.map((n) => {
      if (n.id === notificationId && n.recipientId === userId && !n.isRead) {
        changed = true;
        return { ...n, isRead: true };
      }
      return n;
    });
    if (changed) {
      await kvSet(KEYS.notifications, next);
      emitChange();
    }
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    await ensureSeeded();
    const notifications = await kvGet<NotificationItem[]>(KEYS.notifications, []);
    let changed = false;
    const next = notifications.map((n) => {
      if (n.recipientId === userId && !n.isRead) {
        changed = true;
        return { ...n, isRead: true };
      }
      return n;
    });
    if (changed) {
      await kvSet(KEYS.notifications, next);
      emitChange();
    }
  },

  async listMessages(fulfillmentId: string): Promise<ChatMessage[]> {
    await ensureSeeded();
    const messages = await kvGet<ChatMessage[]>(KEYS.messages, []);
    return messages
      .filter((m) => m.fulfillmentId === fulfillmentId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  },

  async sendMessage(
    sender: UserProfile,
    fulfillment: Fulfillment,
    _post: Post | null,
    body: string,
    image?: LocalImageInput | null
  ): Promise<ChatMessage> {
    await ensureSeeded();
    const trimmed = body.trim();
    if (!trimmed && !image) {
      throw new Error('Enter a message or attach a photo.');
    }
    if (sender.id !== fulfillment.postOwnerId && sender.id !== fulfillment.finderId) {
      throw new Error('You do not have access to this conversation.');
    }

    const uploadedImageUrl = image ? await prepareImageForLocalStore(image) : null;
    const nowIso = new Date().toISOString();
    const msg: ChatMessage = {
      id: generateId('msg'),
      fulfillmentId: fulfillment.id,
      senderId: sender.id,
      senderUsername: sender.username,
      body: trimmed,
      imageUrl: uploadedImageUrl,
      isSystem: false,
      createdAt: nowIso,
    };

    const messages = await kvGet<ChatMessage[]>(KEYS.messages, []);
    await kvSet(KEYS.messages, [...messages, msg]);

    const fulfillments = await kvGet<Fulfillment[]>(KEYS.fulfillments, []);
    await kvSet(
      KEYS.fulfillments,
      fulfillments.map((f) => (f.id === fulfillment.id ? { ...f, updatedAt: nowIso } : f))
    );

    await setChatReadTimestamp(sender.id, fulfillment.id, nowIso);
    emitChange();

    return msg;
  },

  async markItemReturned(
    owner: UserProfile,
    fulfillment: Fulfillment,
    post: Post | null
  ): Promise<{ fulfillment: Fulfillment; post: Post | null; systemMessage: ChatMessage }> {
    await ensureSeeded();
    if (owner.id !== fulfillment.postOwnerId) {
      throw new Error('Only the post owner can mark the item as returned.');
    }

    const nowIso = new Date().toISOString();

    const fulfillments = await kvGet<Fulfillment[]>(KEYS.fulfillments, []);
    let updatedFulfillment: Fulfillment = {
      ...fulfillment,
      status: 'returned',
      updatedAt: nowIso,
    };
    await kvSet(
      KEYS.fulfillments,
      fulfillments.map((f) => {
        if (f.id === fulfillment.id) {
          updatedFulfillment = { ...f, status: 'returned', updatedAt: nowIso };
          return updatedFulfillment;
        }
        return f;
      })
    );

    const posts = await kvGet<Post[]>(KEYS.posts, []);
    let updatedPost: Post | null = post;
    await kvSet(
      KEYS.posts,
      posts.map((p) => {
        if (p.id === fulfillment.postId) {
          updatedPost = { ...p, status: 'resolved', updatedAt: nowIso };
          return updatedPost;
        }
        return p;
      })
    );

    const systemMessage: ChatMessage = {
      id: generateId('msg'),
      fulfillmentId: fulfillment.id,
      senderId: owner.id,
      senderUsername: owner.username,
      body: `u/${owner.username} marked this item as returned. Post status updated to Resolved.`,
      isSystem: true,
      createdAt: nowIso,
    };

    const messages = await kvGet<ChatMessage[]>(KEYS.messages, []);
    await kvSet(KEYS.messages, [...messages, systemMessage]);
    await setChatReadTimestamp(owner.id, fulfillment.id, nowIso);

    const notifications = await kvGet<NotificationItem[]>(KEYS.notifications, []);
    const notif: NotificationItem = {
      id: generateId('notif'),
      recipientId: fulfillment.finderId,
      senderId: owner.id,
      senderUsername: owner.username,
      postId: fulfillment.postId,
      fulfillmentId: fulfillment.id,
      kind: 'item_returned',
      postTitle: updatedPost?.title || post?.title || 'Lost Item',
      postThumbnail: updatedPost?.imageUrls[0] ?? post?.imageUrls[0] ?? null,
      previewText: `u/${owner.username} marked the item as returned.`,
      isRead: false,
      createdAt: nowIso,
    };
    await kvSet(KEYS.notifications, [notif, ...notifications]);
    emitChange();

    return {
      fulfillment: updatedFulfillment,
      post: updatedPost,
      systemMessage,
    };
  },

  subscribeToNotifications(_userId: string, onUpdate: () => void): () => void {
    listeners.add(onUpdate);
    return () => {
      listeners.delete(onUpdate);
    };
  },

  subscribeToChats(_userId: string, onUpdate: () => void): () => void {
    listeners.add(onUpdate);
    return () => {
      listeners.delete(onUpdate);
    };
  },

  subscribeToMessages(
    fulfillmentId: string,
    _onNewMessage: (msg: ChatMessage) => void,
    onThreadUpdated: () => void
  ): () => void {
    const wrapped = () => {
      onThreadUpdated();
    };
    listeners.add(wrapped);
    void fulfillmentId;
    return () => {
      listeners.delete(wrapped);
    };
  },
};
