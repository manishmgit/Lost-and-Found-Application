import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { FulfillRequestModal } from '../../src/components/FulfillRequestModal';
import { ImageLightboxModal } from '../../src/components/ImageLightboxModal';
import { PostActionsMenu } from '../../src/components/PostActionsMenu';
import { PostMediaGallery } from '../../src/components/PostMediaGallery';
import { ResponsiveShell } from '../../src/components/ResponsiveShell';
import { useAppData } from '../../src/context/AppDataContext';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { dataBackend } from '../../src/data/backend';
import { FONTS, RADII } from '../../src/theme/tokens';
import { Post } from '../../src/types/models';
import { formatRelativeTime } from '../../src/utils/time';

export default function PostDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const { colors } = useTheme();
  const { user } = useAuth();
  const { posts, updatePostStatus, deletePost, fulfillPost } = useAppData();

  const [fetchedPost, setFetchedPost] = useState<Post | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fulfillOpen, setFulfillOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const postFromContext = posts.find((p) => p.id === id) ?? null;
  const post = postFromContext ?? fetchedPost;

  useEffect(() => {
    let active = true;
    if (!id) {
      setIsLoading(false);
      return;
    }

    if (postFromContext) {
      setIsLoading(false);
      return;
    }

    dataBackend
      .getPostById(id)
      .then((loaded) => {
        if (active) {
          setFetchedPost(loaded);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, postFromContext]);

  const handleSubmitFulfill = async (target: Post, note: string) => {
    const fulfillment = await fulfillPost(target, note);
    setFulfillOpen(false);
    router.push(`/chat/${fulfillment.id}`);
  };

  return (
    <ResponsiveShell>
      <ScrollView
        style={styles.flexOne}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: isDesktop ? 32 : 16,
            paddingTop: isDesktop ? 24 : 16,
            paddingBottom: 48,
          },
        ]}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/(tabs)/lost')
            }
            style={[
              styles.backBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <Feather name="arrow-left" size={16} color={colors.textPrimary} />
            <Text style={[styles.backText, { color: colors.textPrimary, fontFamily: FONTS.medium }]}>
              Back to feed
            </Text>
          </Pressable>
        </View>

        {isLoading ? (
          <View style={[styles.stateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <ActivityIndicator color={colors.accent} />
            <Text style={[styles.stateText, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
              Loading post details...
            </Text>
          </View>
        ) : !post ? (
          <View style={[styles.stateCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.notFoundTitle, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
              Post not found
            </Text>
            <Text style={[styles.stateText, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
              This post may have been deleted by its author.
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.detailCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={styles.topRow}>
              <View style={styles.metaGroup}>
                <View
                  style={[
                    styles.sectionBadge,
                    { backgroundColor: colors.panel, borderColor: colors.border },
                  ]}
                >
                  <Text
                    style={[
                      styles.sectionBadgeText,
                      { color: colors.textPrimary, fontFamily: FONTS.medium },
                    ]}
                  >
                    {post.section === 'lost' ? 'Lost Item Request' : 'Bulletin Board'}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.authorText,
                    { color: colors.textPrimary, fontFamily: FONTS.semiBold },
                  ]}
                >
                  u/{post.authorUsername}
                </Text>
                <Text style={[styles.dotText, { color: colors.textSecondary }]}>·</Text>
                <Text
                  style={[
                    styles.timeText,
                    { color: colors.textSecondary, fontFamily: FONTS.regular },
                  ]}
                >
                  {formatRelativeTime(post.createdAt)}
                </Text>

                <View
                  style={[
                    styles.statusBadge,
                    {
                      backgroundColor:
                        post.status === 'resolved' ? colors.resolvedBg : colors.accentTint,
                      borderColor:
                        post.status === 'resolved' ? colors.resolvedBorder : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      {
                        color: post.status === 'resolved' ? colors.resolvedText : colors.accent,
                        fontFamily: FONTS.medium,
                      },
                    ]}
                  >
                    {post.status === 'resolved' ? 'Resolved' : 'Open'}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => setMenuOpen(true)}
                hitSlop={10}
                accessibilityLabel="Open post options"
                style={[
                  styles.menuBtn,
                  { backgroundColor: colors.panel, borderColor: colors.border },
                ]}
              >
                <Feather name="more-horizontal" size={18} color={colors.textPrimary} />
              </Pressable>
            </View>

            <Text style={[styles.title, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
              {post.title}
            </Text>

            <View style={styles.locationRow}>
              <Feather name="map-pin" size={15} color={colors.accent} />
              <Text
                style={[
                  styles.locationText,
                  { color: colors.textPrimary, fontFamily: FONTS.medium },
                ]}
              >
                {post.section === 'lost' ? 'Last seen at:' : 'Found at:'} {post.location}
              </Text>
              {post.category ? (
                <View
                  style={[
                    styles.categoryTag,
                    { backgroundColor: colors.panel, borderColor: colors.border },
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      { color: colors.textSecondary, fontFamily: FONTS.medium },
                    ]}
                  >
                    {post.category}
                  </Text>
                </View>
              ) : null}
            </View>

            <Text style={[styles.body, { color: colors.textPrimary, fontFamily: FONTS.regular }]}>
              {post.body}
            </Text>

            {post.imageUrls.length > 0 ? (
              <View style={styles.mediaBox}>
                <PostMediaGallery
                  images={post.imageUrls}
                  maxHeight={480}
                  onOpenLightbox={(idx) => setLightboxIndex(idx)}
                />
                <Text
                  style={[
                    styles.photoHint,
                    { color: colors.textSecondary, fontFamily: FONTS.regular },
                  ]}
                >
                  Tap photo to open full-screen view
                </Text>
              </View>
            ) : null}

            {user && post.authorId !== user.id && post.status === 'open' ? (
              <View style={[styles.actionBar, { borderTopColor: colors.border }]}>
                <Pressable
                  onPress={() => setFulfillOpen(true)}
                  style={[styles.fulfillBtn, { backgroundColor: colors.accent }]}
                >
                  <Feather name="check-square" size={16} color={colors.accentTextOnFill} />
                  <Text
                    style={[
                      styles.fulfillBtnText,
                      { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
                    ]}
                  >
                    {post.section === 'lost' ? 'Fulfill Request' : 'Claim This Found Item'}
                  </Text>
                </Pressable>
                <Text
                  style={[
                    styles.actionNote,
                    { color: colors.textSecondary, fontFamily: FONTS.regular },
                  ]}
                >
                  Sends a notification to u/{post.authorUsername} and opens a post-linked chat thread.
                </Text>
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>

      <PostActionsMenu
        visible={menuOpen}
        post={post}
        currentUserId={user?.id || ''}
        onClose={() => setMenuOpen(false)}
        onFulfillRequest={() => setFulfillOpen(true)}
        onViewDetails={() => undefined}
        onToggleResolved={async (p) => {
          await updatePostStatus(p.id, p.status === 'resolved' ? 'open' : 'resolved');
        }}
        onDeletePost={async (p) => {
          await deletePost(p.id);
          router.replace(p.section === 'lost' ? '/(tabs)/lost' : '/(tabs)/bulletin');
        }}
      />

      <FulfillRequestModal
        visible={fulfillOpen}
        post={post}
        onClose={() => setFulfillOpen(false)}
        onSubmit={handleSubmitFulfill}
      />

      <ImageLightboxModal
        visible={lightboxIndex !== null}
        images={post?.imageUrls || []}
        initialIndex={lightboxIndex ?? 0}
        title={post?.title}
        onClose={() => setLightboxIndex(null)}
      />
    </ResponsiveShell>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 860,
    gap: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  backText: {
    fontSize: 13,
  },
  stateCard: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 20,
    gap: 8,
  },
  notFoundTitle: {
    fontSize: 18,
  },
  stateText: {
    fontSize: 14,
  },
  detailCard: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 20,
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  metaGroup: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  sectionBadge: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  sectionBadgeText: {
    fontSize: 12,
  },
  authorText: {
    fontSize: 13,
  },
  dotText: {
    fontSize: 13,
  },
  timeText: {
    fontSize: 13,
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 12,
  },
  menuBtn: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 22,
    lineHeight: 29,
    textAlign: 'left',
  },
  locationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  locationText: {
    fontSize: 14,
  },
  categoryTag: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  categoryText: {
    fontSize: 12,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    textAlign: 'left',
  },
  mediaBox: {
    gap: 6,
    marginTop: 4,
  },
  photoHint: {
    fontSize: 12,
  },
  actionBar: {
    borderTopWidth: 1,
    paddingTop: 14,
    gap: 8,
    alignItems: 'flex-start',
  },
  fulfillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: RADII.sm,
  },
  fulfillBtnText: {
    fontSize: 14,
  },
  actionNote: {
    fontSize: 12,
    lineHeight: 17,
  },
});
