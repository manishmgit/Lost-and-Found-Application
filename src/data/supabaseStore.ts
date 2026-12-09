import {
  ChatMessage,
  ChatThreadSummary,
  CreatePostInput,
  Fulfillment,
  ItemCategory,
  LocalImageInput,
  NotificationItem,
  NotificationKind,
  Post,
  PostSection,
  PostStatus,
  ThemeMode,
  UserProfile,
} from '../types/models';
import { prepareImageBlobForUpload } from '../utils/imageUtils';
import {
  normalizeUsernameInput,
  validateEmailFormat,
  validatePassword,
  validateUsernameFormat,
} from '../utils/validation';
import { buildChatThreadSummaries } from './chatHelpers';
import { DataBackend } from './dataTypes';
import { getChatReadMap, localBackend, setChatReadTimestamp } from './localStore';
import { getSupabaseClient } from './supabaseClient';

interface DbProfileRow {
  id: string;
  email: string;
  username: string;
  created_at: string;
}

interface DbPostRow {
  id: string;
  author_id: string;
  author_username: string;
  section: PostSection;
  title: string;
  body: string;
  location: string;
  category: ItemCategory | null;
  image_urls: string[] | null;
  status: PostStatus;
  created_at: string;
  updated_at: string;
}

interface DbFulfillmentRow {
  id: string;
  post_id: string;
  post_owner_id: string;
  finder_id: string;
  owner_username: string;
  finder_username: string;
  initial_note: string | null;
  status: 'active' | 'returned';
  created_at: string;
  updated_at: string;
}

interface DbNotificationRow {
  id: string;
  recipient_id: string;
  sender_id: string;
  sender_username: string;
  post_id: string;
  fulfillment_id: string;
  kind: NotificationKind;
  post_title: string;
  post_thumbnail: string | null;
  preview_text: string;
  is_read: boolean;
  created_at: string;
}

interface DbMessageRow {
  id: string;
  fulfillment_id: string;
  sender_id: string | null;
  sender_username: string;
  body: string;
  image_url: string | null;
  is_system: boolean;
  created_at: string;
}

function mapPost(row: DbPostRow): Post {
  return {
    id: row.id,
    authorId: row.author_id,
    authorUsername: row.author_username,
    section: row.section,
    title: row.title,
    body: row.body,
    location: row.location,
    category: row.category,
    imageUrls: Array.isArray(row.image_urls) ? row.image_urls : [],
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapFulfillment(row: DbFulfillmentRow): Fulfillment {
  return {
    id: row.id,
    postId: row.post_id,
    postOwnerId: row.post_owner_id,
    finderId: row.finder_id,
    ownerUsername: row.owner_username,
    finderUsername: row.finder_username,
    initialNote: row.initial_note,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapNotification(row: DbNotificationRow): NotificationItem {
  return {
    id: row.id,
    recipientId: row.recipient_id,
    senderId: row.sender_id,
    senderUsername: row.sender_username,
    postId: row.post_id,
    fulfillmentId: row.fulfillment_id,
    kind: row.kind,
    postTitle: row.post_title,
    postThumbnail: row.post_thumbnail,
    previewText: row.preview_text,
    isRead: row.is_read,
    createdAt: row.created_at,
  };
}

function mapMessage(row: DbMessageRow): ChatMessage {
  return {
    id: row.id,
    fulfillmentId: row.fulfillment_id,
    senderId: row.sender_id,
    senderUsername: row.sender_username,
    body: row.body,
    imageUrl: row.image_url ?? null,
    isSystem: row.is_system,
    createdAt: row.created_at,
  };
}

function requireClient() {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not configured.');
  }
  return client;
}

async function uploadImageToItemImagesBucket(
  userId: string,
  image: LocalImageInput,
  namePrefix: string
): Promise<string> {
  const supabase = requireClient();
  const prepared = await prepareImageBlobForUpload(image);
  const path = `${userId}/${namePrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${prepared.extension}`;

  const { error: uploadError } = await supabase.storage
    .from('item-images')
    .upload(path, prepared.blob, {
      contentType: prepared.contentType,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`);
  }

  const { data: urlData } = supabase.storage.from('item-images').getPublicUrl(path);
  return urlData.publicUrl;
}

export const supabaseBackend: DataBackend = {
  mode: 'supabase',

  async getThemePreference(): Promise<ThemeMode> {
    return localBackend.getThemePreference();
  },

  async setThemePreference(mode: ThemeMode): Promise<void> {
    return localBackend.setThemePreference(mode);
  },

  async getCurrentSessionUser(): Promise<UserProfile | null> {
    const supabase = requireClient();
    const { data: sessionData } = await supabase.auth.getSession();
    const authUser = sessionData.session?.user;
    if (!authUser) {
      return null;
    }

    const { data: profileData } = await supabase
      .from('profiles')
      .select('id, email, username, created_at')
      .eq('id', authUser.id)
      .maybeSingle();

    if (profileData) {
      const row = profileData as DbProfileRow;
      return {
        id: row.id,
        email: row.email,
        username: row.username,
        createdAt: row.created_at,
      };
    }

    const fallbackUsername = normalizeUsernameInput(
      (authUser.user_metadata?.username as string) ||
        authUser.email?.split('@')[0] ||
        `student_${authUser.id.slice(0, 6)}`
    );
    const { data: inserted, error: insertError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: authUser.id,
          email: (authUser.email || '').toLowerCase(),
          username: fallbackUsername,
          username_normalized: fallbackUsername.toLowerCase(),
        },
        { onConflict: 'id' }
      )
      .select('id, email, username, created_at')
      .single();

    if (insertError || !inserted) {
      return {
        id: authUser.id,
        email: authUser.email || '',
        username: fallbackUsername,
        createdAt: authUser.created_at || new Date().toISOString(),
      };
    }

    const row = inserted as DbProfileRow;
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      createdAt: row.created_at,
    };
  },

  async checkUsernameAvailable(username: string): Promise<boolean> {
    const supabase = requireClient();
    const clean = normalizeUsernameInput(username);
    if (!clean) {
      return false;
    }
    const { data, error } = await supabase.rpc('is_username_available', {
      candidate: clean,
    });
    if (error) {
      return true;
    }
    return Boolean(data);
  },

  async signUp(input: { email: string; password: string; username: string }): Promise<UserProfile> {
    const supabase = requireClient();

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

    const available = await supabaseBackend.checkUsernameAvailable(cleanUsername);
    if (!available) {
      throw new Error('This username is already taken. Choose another one.');
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: input.password,
      options: {
        data: {
          username: cleanUsername,
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }
    if (!data.user) {
      throw new Error('Could not create user account.');
    }

    if (!data.session) {
      throw new Error(
        'Account created. Check your email inbox to confirm your address before signing in.'
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: data.user.id,
          email: cleanEmail,
          username: cleanUsername,
          username_normalized: cleanUsername.toLowerCase(),
        },
        { onConflict: 'id' }
      )
      .select('id, email, username, created_at')
      .single();

    if (profileError) {
      if (profileError.message.toLowerCase().includes('username')) {
        throw new Error('This username is already taken. Choose another one.');
      }
      throw new Error(profileError.message);
    }

    const row = profile as DbProfileRow;
    return {
      id: row.id,
      email: row.email,
      username: row.username,
      createdAt: row.created_at,
    };
  },

  async signIn(input: { email: string; password: string }): Promise<UserProfile> {
    const supabase = requireClient();
    const emailErr = validateEmailFormat(input.email);
    if (emailErr) {
      throw new Error(emailErr);
    }
    if (!input.password) {
      throw new Error('Enter your password.');
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: input.email.trim().toLowerCase(),
      password: input.password,
    });

    if (error) {
      throw new Error(error.message);
    }

    const profile = await supabaseBackend.getCurrentSessionUser();
    if (!profile) {
      throw new Error('Signed in, but could not load user profile.');
    }
    return profile;
  },

  async signOut(): Promise<void> {
    const supabase = requireClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
  },

  async listPosts(section?: PostSection): Promise<Post[]> {
    const supabase = requireClient();
    let query = supabase
      .from('posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (section) {
      query = query.eq('section', section);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message);
    }
    return ((data || []) as DbPostRow[]).map(mapPost);
  },

  async getPostById(postId: string): Promise<Post | null> {
    const supabase = requireClient();
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('id', postId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }
    return mapPost(data as DbPostRow);
  },

  async createPost(user: UserProfile, input: CreatePostInput): Promise<Post> {
    const supabase = requireClient();
    const uploadedUrls: string[] = [];

    for (let idx = 0; idx < input.imageFiles.length; idx += 1) {
      const publicUrl = await uploadImageToItemImagesBucket(
        user.id,
        input.imageFiles[idx],
        `post-${idx}`
      );
      uploadedUrls.push(publicUrl);
    }

    const { data, error } = await supabase
      .from('posts')
      .insert({
        author_id: user.id,
        author_username: user.username,
        section: input.section,
        title: input.title.trim(),
        body: input.body.trim(),
        location: input.location,
        category: input.category ?? null,
        image_urls: uploadedUrls,
        status: 'open',
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to publish post.');
    }

    return mapPost(data as DbPostRow);
  },

  async updatePostStatus(user: UserProfile, postId: string, status: PostStatus): Promise<Post> {
    const supabase = requireClient();
    const { data, error } = await supabase
      .from('posts')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', postId)
      .eq('author_id', user.id)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Could not update post status.');
    }
    return mapPost(data as DbPostRow);
  },

  async deletePost(user: UserProfile, postId: string): Promise<void> {
    const supabase = requireClient();
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', postId)
      .eq('author_id', user.id);

    if (error) {
      throw new Error(error.message);
    }
  },

  async createOrGetFulfillment(
    finder: UserProfile,
    post: Post,
    initialNote?: string
  ): Promise<Fulfillment> {
    const supabase = requireClient();
    if (finder.id === post.authorId) {
      throw new Error('You cannot fulfill your own post.');
    }

    const { data: existingRow } = await supabase
      .from('fulfillments')
      .select('*')
      .eq('post_id', post.id)
      .eq('finder_id', finder.id)
      .maybeSingle();

    const trimmedNote = initialNote?.trim() || '';

    if (existingRow) {
      const existing = mapFulfillment(existingRow as DbFulfillmentRow);
      if (trimmedNote) {
        await supabaseBackend.sendMessage(finder, existing, post, trimmedNote, null);
      }
      return existing;
    }

    const { data: createdRow, error: createError } = await supabase
      .from('fulfillments')
      .insert({
        post_id: post.id,
        post_owner_id: post.authorId,
        finder_id: finder.id,
        owner_username: post.authorUsername,
        finder_username: finder.username,
        initial_note: trimmedNote || null,
        status: 'active',
      })
      .select('*')
      .single();

    if (createError || !createdRow) {
      throw new Error(createError?.message || 'Could not start fulfillment request.');
    }

    const fulfillment = mapFulfillment(createdRow as DbFulfillmentRow);
    const starterBody =
      trimmedNote ||
      `Hi u/${post.authorUsername}, I found your item ("${post.title}") and opened this thread to coordinate returning it.`;

    await supabase.from('messages').insert({
      fulfillment_id: fulfillment.id,
      sender_id: finder.id,
      sender_username: finder.username,
      body: starterBody,
      image_url: null,
      is_system: false,
    });

    await setChatReadTimestamp(finder.id, fulfillment.id, new Date().toISOString());

    await supabase.from('notifications').insert({
      recipient_id: post.authorId,
      sender_id: finder.id,
      sender_username: finder.username,
      post_id: post.id,
      fulfillment_id: fulfillment.id,
      kind: 'fulfill_request',
      post_title: post.title,
      post_thumbnail: post.imageUrls[0] ?? null,
      preview_text: starterBody,
      is_read: false,
    });

    return fulfillment;
  },

  async getFulfillmentContext(
    _user: UserProfile,
    fulfillmentId: string
  ): Promise<{ fulfillment: Fulfillment; post: Post | null } | null> {
    const supabase = requireClient();
    const { data: fulfillmentRow, error } = await supabase
      .from('fulfillments')
      .select('*')
      .eq('id', fulfillmentId)
      .maybeSingle();

    if (error || !fulfillmentRow) {
      return null;
    }

    const fulfillment = mapFulfillment(fulfillmentRow as DbFulfillmentRow);
    const post = await supabaseBackend.getPostById(fulfillment.postId);
    return { fulfillment, post };
  },

  async listChatThreads(user: UserProfile): Promise<ChatThreadSummary[]> {
    const supabase = requireClient();
    const { data: fulfillmentRows, error } = await supabase
      .from('fulfillments')
      .select('*')
      .or(`post_owner_id.eq.${user.id},finder_id.eq.${user.id}`)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    const fulfillments = ((fulfillmentRows || []) as DbFulfillmentRow[]).map(mapFulfillment);
    if (fulfillments.length === 0) {
      return [];
    }

    const postIds = Array.from(new Set(fulfillments.map((f) => f.postId)));
    const fulfillmentIds = fulfillments.map((f) => f.id);

    const [{ data: postRows }, { data: messageRows }, readMap] = await Promise.all([
      supabase.from('posts').select('*').in('id', postIds),
      supabase
        .from('messages')
        .select('*')
        .in('fulfillment_id', fulfillmentIds)
        .order('created_at', { ascending: true }),
      getChatReadMap(user.id),
    ]);

    const posts = ((postRows || []) as DbPostRow[]).map(mapPost);
    const messages = ((messageRows || []) as DbMessageRow[]).map(mapMessage);

    return buildChatThreadSummaries(user, fulfillments, posts, messages, readMap);
  },

  async markChatRead(userId: string, fulfillmentId: string): Promise<void> {
    await setChatReadTimestamp(userId, fulfillmentId, new Date().toISOString());
  },

  async listNotifications(userId: string): Promise<NotificationItem[]> {
    const supabase = requireClient();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('recipient_id', userId)
      .in('kind', ['fulfill_request', 'item_returned'])
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }
    return ((data || []) as DbNotificationRow[]).map(mapNotification);
  },

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    const supabase = requireClient();
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('recipient_id', userId);
  },

  async markAllNotificationsRead(userId: string): Promise<void> {
    const supabase = requireClient();
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('recipient_id', userId)
      .eq('is_read', false);
  },

  async listMessages(fulfillmentId: string): Promise<ChatMessage[]> {
    const supabase = requireClient();
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('fulfillment_id', fulfillmentId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }
    return ((data || []) as DbMessageRow[]).map(mapMessage);
  },

  async sendMessage(
    sender: UserProfile,
    fulfillment: Fulfillment,
    _post: Post | null,
    body: string,
    image?: LocalImageInput | null
  ): Promise<ChatMessage> {
    const supabase = requireClient();
    const trimmed = body.trim();
    if (!trimmed && !image) {
      throw new Error('Enter a message or attach a photo.');
    }

    const uploadedImageUrl = image
      ? await uploadImageToItemImagesBucket(sender.id, image, `chat-${fulfillment.id}`)
      : null;

    const nowIso = new Date().toISOString();
    const { data: msgRow, error: msgError } = await supabase
      .from('messages')
      .insert({
        fulfillment_id: fulfillment.id,
        sender_id: sender.id,
        sender_username: sender.username,
        body: trimmed,
        image_url: uploadedImageUrl,
        is_system: false,
      })
      .select('*')
      .single();

    if (msgError || !msgRow) {
      throw new Error(msgError?.message || 'Could not send message.');
    }

    await supabase
      .from('fulfillments')
      .update({ updated_at: nowIso })
      .eq('id', fulfillment.id);

    await setChatReadTimestamp(sender.id, fulfillment.id, nowIso);

    return mapMessage(msgRow as DbMessageRow);
  },

  async markItemReturned(
    owner: UserProfile,
    fulfillment: Fulfillment,
    post: Post | null
  ): Promise<{ fulfillment: Fulfillment; post: Post | null; systemMessage: ChatMessage }> {
    const supabase = requireClient();
    if (owner.id !== fulfillment.postOwnerId) {
      throw new Error('Only the post owner can mark the item as returned.');
    }

    const nowIso = new Date().toISOString();

    const { data: updatedFulfillmentRow, error: fulfillmentError } = await supabase
      .from('fulfillments')
      .update({ status: 'returned', updated_at: nowIso })
      .eq('id', fulfillment.id)
      .select('*')
      .single();

    if (fulfillmentError || !updatedFulfillmentRow) {
      throw new Error(fulfillmentError?.message || 'Could not update fulfillment status.');
    }

    const { data: updatedPostRow } = await supabase
      .from('posts')
      .update({ status: 'resolved', updated_at: nowIso })
      .eq('id', fulfillment.postId)
      .eq('author_id', owner.id)
      .select('*')
      .maybeSingle();

    const systemText = `u/${owner.username} marked this item as returned. Post status updated to Resolved.`;
    const { data: sysMsgRow, error: sysMsgError } = await supabase
      .from('messages')
      .insert({
        fulfillment_id: fulfillment.id,
        sender_id: owner.id,
        sender_username: owner.username,
        body: systemText,
        is_system: true,
      })
      .select('*')
      .single();

    if (sysMsgError || !sysMsgRow) {
      throw new Error(sysMsgError?.message || 'Could not log return confirmation.');
    }

    const resolvedPost = updatedPostRow ? mapPost(updatedPostRow as DbPostRow) : post;

    await setChatReadTimestamp(owner.id, fulfillment.id, nowIso);

    await supabase.from('notifications').insert({
      recipient_id: fulfillment.finderId,
      sender_id: owner.id,
      sender_username: owner.username,
      post_id: fulfillment.postId,
      fulfillment_id: fulfillment.id,
      kind: 'item_returned',
      post_title: resolvedPost?.title || 'Lost Item',
      post_thumbnail: resolvedPost?.imageUrls[0] ?? null,
      preview_text: `u/${owner.username} marked the item as returned.`,
      is_read: false,
    });

    return {
      fulfillment: mapFulfillment(updatedFulfillmentRow as DbFulfillmentRow),
      post: resolvedPost,
      systemMessage: mapMessage(sysMsgRow as DbMessageRow),
    };
  },

  subscribeToNotifications(userId: string, onUpdate: () => void): () => void {
    const supabase = requireClient();
    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${userId}`,
        },
        () => {
          onUpdate();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },

  subscribeToChats(userId: string, onUpdate: () => void): () => void {
    const supabase = requireClient();
    const channel = supabase
      .channel(`chats:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        () => {
          onUpdate();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${userId}`,
        },
        () => {
          onUpdate();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },

  subscribeToMessages(
    fulfillmentId: string,
    onNewMessage: (msg: ChatMessage) => void,
    onThreadUpdated: () => void
  ): () => void {
    const supabase = requireClient();
    const channel = supabase
      .channel(`messages:${fulfillmentId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `fulfillment_id=eq.${fulfillmentId}`,
        },
        (payload) => {
          if (payload.new) {
            onNewMessage(mapMessage(payload.new as DbMessageRow));
          }
          onThreadUpdated();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  },
};
