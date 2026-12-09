import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dataBackend } from '../data/backend';
import {
  ChatThreadSummary,
  CreatePostInput,
  Fulfillment,
  NotificationItem,
  Post,
  PostStatus,
} from '../types/models';
import { useAuth } from './AuthContext';

interface AppDataContextValue {
  posts: Post[];
  notifications: NotificationItem[];
  chatThreads: ChatThreadSummary[];
  unreadCount: number;
  unreadChatsCount: number;
  isLoadingPosts: boolean;
  isLoadingNotifications: boolean;
  isLoadingChats: boolean;
  refreshPosts: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  refreshChats: () => Promise<void>;
  createPost: (input: CreatePostInput) => Promise<Post>;
  updatePostStatus: (postId: string, status: PostStatus) => Promise<Post>;
  deletePost: (postId: string) => Promise<void>;
  fulfillPost: (post: Post, initialNote?: string) => Promise<Fulfillment>;
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  markChatRead: (fulfillmentId: string) => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [chatThreads, setChatThreads] = useState<ChatThreadSummary[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(true);
  const [isLoadingNotifications, setIsLoadingNotifications] = useState(false);
  const [isLoadingChats, setIsLoadingChats] = useState(false);

  const refreshPosts = useCallback(async () => {
    if (!user) {
      setPosts([]);
      setIsLoadingPosts(false);
      return;
    }
    try {
      const list = await dataBackend.listPosts();
      setPosts(list);
    } finally {
      setIsLoadingPosts(false);
    }
  }, [user]);

  const refreshNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setIsLoadingNotifications(false);
      return;
    }
    setIsLoadingNotifications(true);
    try {
      const list = await dataBackend.listNotifications(user.id);
      setNotifications(list);
    } finally {
      setIsLoadingNotifications(false);
    }
  }, [user]);

  const refreshChats = useCallback(async () => {
    if (!user) {
      setChatThreads([]);
      setIsLoadingChats(false);
      return;
    }
    setIsLoadingChats(true);
    try {
      const list = await dataBackend.listChatThreads(user);
      setChatThreads(list);
    } finally {
      setIsLoadingChats(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setPosts([]);
      setNotifications([]);
      setChatThreads([]);
      setIsLoadingPosts(false);
      return undefined;
    }

    setIsLoadingPosts(true);
    void refreshPosts();
    void refreshNotifications();
    void refreshChats();

    const unsubNotifications = dataBackend.subscribeToNotifications(user.id, () => {
      void refreshNotifications();
      void refreshPosts();
    });

    const unsubChats = dataBackend.subscribeToChats(user.id, () => {
      void refreshChats();
      void refreshPosts();
    });

    return () => {
      unsubNotifications();
      unsubChats();
    };
  }, [user, refreshPosts, refreshNotifications, refreshChats]);

  const createPost = useCallback(
    async (input: CreatePostInput): Promise<Post> => {
      if (!user) {
        throw new Error('Sign in required to create a post.');
      }
      const created = await dataBackend.createPost(user, input);
      setPosts((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
      return created;
    },
    [user]
  );

  const updatePostStatus = useCallback(
    async (postId: string, status: PostStatus): Promise<Post> => {
      if (!user) {
        throw new Error('Sign in required to update posts.');
      }
      const updated = await dataBackend.updatePostStatus(user, postId, status);
      setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
      return updated;
    },
    [user]
  );

  const deletePost = useCallback(
    async (postId: string): Promise<void> => {
      if (!user) {
        throw new Error('Sign in required to delete posts.');
      }
      await dataBackend.deletePost(user, postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setNotifications((prev) => prev.filter((n) => n.postId !== postId));
      setChatThreads((prev) => prev.filter((c) => c.fulfillment.postId !== postId));
    },
    [user]
  );

  const fulfillPost = useCallback(
    async (post: Post, initialNote?: string): Promise<Fulfillment> => {
      if (!user) {
        throw new Error('Sign in required to fulfill a request.');
      }
      const fulfillment = await dataBackend.createOrGetFulfillment(user, post, initialNote);
      await refreshChats();
      return fulfillment;
    },
    [user, refreshChats]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string): Promise<void> => {
      if (!user) {
        return;
      }
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
      );
      await dataBackend.markNotificationRead(user.id, notificationId);
    },
    [user]
  );

  const markAllNotificationsRead = useCallback(async (): Promise<void> => {
    if (!user) {
      return;
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    await dataBackend.markAllNotificationsRead(user.id);
  }, [user]);

  const markChatRead = useCallback(
    async (fulfillmentId: string): Promise<void> => {
      if (!user) {
        return;
      }
      setChatThreads((prev) =>
        prev.map((c) =>
          c.fulfillment.id === fulfillmentId ? { ...c, unreadCount: 0 } : c
        )
      );
      await dataBackend.markChatRead(user.id, fulfillmentId);
    },
    [user]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const unreadChatsCount = useMemo(
    () => chatThreads.reduce((sum, thread) => sum + thread.unreadCount, 0),
    [chatThreads]
  );

  const value = useMemo<AppDataContextValue>(
    () => ({
      posts,
      notifications,
      chatThreads,
      unreadCount,
      unreadChatsCount,
      isLoadingPosts,
      isLoadingNotifications,
      isLoadingChats,
      refreshPosts,
      refreshNotifications,
      refreshChats,
      createPost,
      updatePostStatus,
      deletePost,
      fulfillPost,
      markNotificationRead,
      markAllNotificationsRead,
      markChatRead,
    }),
    [
      posts,
      notifications,
      chatThreads,
      unreadCount,
      unreadChatsCount,
      isLoadingPosts,
      isLoadingNotifications,
      isLoadingChats,
      refreshPosts,
      refreshNotifications,
      refreshChats,
      createPost,
      updatePostStatus,
      deletePost,
      fulfillPost,
      markNotificationRead,
      markAllNotificationsRead,
      markChatRead,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}
