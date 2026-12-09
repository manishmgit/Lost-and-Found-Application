import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { RNSIT_LOCATIONS } from '../constants/campus';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS, RADII } from '../theme/tokens';
import { Post, PostSection } from '../types/models';
import { FulfillRequestModal } from './FulfillRequestModal';
import { ImageLightboxModal } from './ImageLightboxModal';
import { PostActionsMenu } from './PostActionsMenu';
import { PostCard } from './PostCard';

interface FeedScreenProps {
  section: PostSection;
}

type StatusFilter = 'all' | 'open' | 'resolved';

export function FeedScreen({ section }: FeedScreenProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const { colors } = useTheme();
  const { user } = useAuth();
  const {
    posts,
    isLoadingPosts,
    refreshPosts,
    updatePostStatus,
    deletePost,
    fulfillPost,
  } = useAppData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [menuPost, setMenuPost] = useState<Post | null>(null);
  const [fulfillTargetPost, setFulfillTargetPost] = useState<Post | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    visible: boolean;
    images: string[];
    index: number;
    title: string;
  }>({
    visible: false,
    images: [],
    index: 0,
    title: '',
  });

  const sectionPosts = useMemo(
    () => posts.filter((p) => p.section === section),
    [posts, section]
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectionPosts.filter((post) => {
      if (selectedLocation !== 'All' && post.location !== selectedLocation) {
        return false;
      }
      if (statusFilter !== 'all' && post.status !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        post.title.toLowerCase().includes(q) ||
        post.body.toLowerCase().includes(q) ||
        post.location.toLowerCase().includes(q) ||
        post.authorUsername.toLowerCase().includes(q)
      );
    });
  }, [sectionPosts, searchQuery, selectedLocation, statusFilter]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshPosts();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleToggleResolved = async (post: Post) => {
    const nextStatus = post.status === 'resolved' ? 'open' : 'resolved';
    await updatePostStatus(post.id, nextStatus);
  };

  const handleDelete = async (post: Post) => {
    await deletePost(post.id);
  };

  const handleSubmitFulfill = async (post: Post, note: string) => {
    const fulfillment = await fulfillPost(post, note);
    setFulfillTargetPost(null);
    router.push(`/chat/${fulfillment.id}`);
  };

  const headingTitle = section === 'lost' ? 'Lost Item Requests' : 'Bulletin Board';
  const headingSubtitle =
    section === 'lost'
      ? 'Missing items reported by RNSIT students and staff. Use the menu on any post to help return it.'
      : 'Items found across the RNSIT campus. Search by keyword or location before posting.';
  const createLabel = section === 'lost' ? 'Report Lost Item' : 'Post Found Item';

  const hasFilters =
    searchQuery.trim().length > 0 || selectedLocation !== 'All' || statusFilter !== 'all';

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.persistentHeaderWrap,
          {
            paddingHorizontal: isDesktop ? 32 : 16,
            paddingTop: isDesktop ? 24 : 16,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerContainer}>
          <View style={styles.titleRow}>
            <View style={styles.titleCopy}>
              <Text style={[styles.pageTitle, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
                {headingTitle}
              </Text>
              <Text
                style={[
                  styles.pageSubtitle,
                  { color: colors.textSecondary, fontFamily: FONTS.regular },
                ]}
              >
                {headingSubtitle}
              </Text>
            </View>

            <Pressable
              onPress={() => router.push(`/create?section=${section}`)}
              style={({ pressed }) => [
                isDesktop ? styles.desktopCreateBtn : styles.mobileCreateBtn,
                {
                  backgroundColor: colors.accent,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <Feather name="plus" size={16} color={colors.accentTextOnFill} />
              <Text
                style={[
                  styles.mobileCreateBtnText,
                  { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
                ]}
              >
                {isDesktop ? createLabel : 'Create Post'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.searchToolbar}>
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <Feather name="search" size={16} color={colors.textSecondary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search by item, description, block, or u/username..."
                placeholderTextColor={colors.textSecondary}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
                style={[
                  styles.searchInput,
                  {
                    color: colors.textPrimary,
                    fontFamily: FONTS.regular,
                  },
                ]}
              />
              {searchQuery ? (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  hitSlop={8}
                  accessibilityLabel="Clear search"
                >
                  <Feather name="x" size={15} color={colors.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.statusFilterRow}>
              {(['all', 'open', 'resolved'] as StatusFilter[]).map((statusOption) => {
                const active = statusFilter === statusOption;
                const label =
                  statusOption === 'all' ? 'All' : statusOption === 'open' ? 'Open' : 'Resolved';
                return (
                  <Pressable
                    key={statusOption}
                    onPress={() => setStatusFilter(statusOption)}
                    style={[
                      styles.statusChip,
                      {
                        backgroundColor: active ? colors.accentTint : colors.card,
                        borderColor: active ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusChipText,
                        {
                          color: active ? colors.accent : colors.textSecondary,
                          fontFamily: active ? FONTS.semiBold : FONTS.medium,
                        },
                      ]}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <ScrollView
            horizontal
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.locationStripContent}
          >
            {['All', ...RNSIT_LOCATIONS].map((loc) => {
              const active = selectedLocation === loc;
              const label = loc === 'All' ? 'All Locations' : loc;
              return (
                <Pressable
                  key={loc}
                  onPress={() => setSelectedLocation(loc)}
                  style={[
                    styles.locationChip,
                    {
                      backgroundColor: active ? colors.accent : colors.card,
                      borderColor: active ? colors.accent : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.locationChipText,
                      {
                        color: active ? colors.accentTextOnFill : colors.textSecondary,
                        fontFamily: active ? FONTS.semiBold : FONTS.medium,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>

      <FlatList
        style={styles.feedList}
        data={filteredPosts}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListEmptyComponent={
          isLoadingPosts ? (
            <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <ActivityIndicator color={colors.accent} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary, fontFamily: FONTS.medium }]}>
                Loading campus posts...
              </Text>
            </View>
          ) : (
            <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
                {hasFilters
                  ? 'No matching posts found'
                  : section === 'lost'
                    ? 'No lost item requests yet'
                    : 'No found item posts yet'}
              </Text>
              <Text style={[styles.emptyBody, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
                {hasFilters
                  ? 'Try adjusting your search keywords, status filter, or campus location.'
                  : 'Use the Create Post button to share the first item report for RNSIT students.'}
              </Text>
              {hasFilters ? (
                <Pressable
                  onPress={() => {
                    setSearchQuery('');
                    setSelectedLocation('All');
                    setStatusFilter('all');
                  }}
                  style={[
                    styles.clearBtn,
                    { backgroundColor: colors.panel, borderColor: colors.border },
                  ]}
                >
                  <Text style={[styles.clearBtnText, { color: colors.textPrimary, fontFamily: FONTS.medium }]}>
                    Clear filters
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
        contentContainerStyle={[
          styles.listContent,
          {
            paddingHorizontal: isDesktop ? 32 : 16,
            paddingTop: 14,
            paddingBottom: 36,
          },
        ]}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.accent}
          />
        }
        renderItem={({ item, index }) => (
          <PostCard
            post={item}
            index={index}
            onPressPost={(p) => router.push(`/post/${p.id}`)}
            onPressMenu={(p) => setMenuPost(p)}
            onOpenLightbox={(images, startIndex, title) =>
              setLightboxState({ visible: true, images, index: startIndex, title })
            }
          />
        )}
      />

      <PostActionsMenu
        visible={Boolean(menuPost)}
        post={menuPost}
        currentUserId={user?.id || ''}
        onClose={() => setMenuPost(null)}
        onFulfillRequest={(p) => setFulfillTargetPost(p)}
        onViewDetails={(p) => router.push(`/post/${p.id}`)}
        onToggleResolved={handleToggleResolved}
        onDeletePost={handleDelete}
      />

      <FulfillRequestModal
        visible={Boolean(fulfillTargetPost)}
        post={fulfillTargetPost}
        onClose={() => setFulfillTargetPost(null)}
        onSubmit={handleSubmitFulfill}
      />

      <ImageLightboxModal
        visible={lightboxState.visible}
        images={lightboxState.images}
        initialIndex={lightboxState.index}
        title={lightboxState.title}
        onClose={() => setLightboxState((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    width: '100%',
  },
  persistentHeaderWrap: {
    width: '100%',
    maxWidth: 860,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  feedList: {
    flex: 1,
    width: '100%',
  },
  listContent: {
    width: '100%',
    maxWidth: 860,
  },
  headerContainer: {
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  titleCopy: {
    flex: 1,
    minWidth: 220,
    gap: 4,
  },
  pageTitle: {
    fontSize: 24,
    lineHeight: 30,
    textAlign: 'left',
  },
  pageSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'left',
  },
  mobileCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: RADII.sm,
  },
  desktopCreateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.sm,
  },
  mobileCreateBtnText: {
    fontSize: 13,
  },
  searchToolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'center',
  },
  searchBox: {
    flex: 1,
    minWidth: 240,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  statusFilterRow: {
    flexDirection: 'row',
    gap: 6,
  },
  statusChip: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  statusChipText: {
    fontSize: 13,
  },
  locationStripContent: {
    gap: 8,
    paddingVertical: 2,
  },
  locationChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  locationChipText: {
    fontSize: 13,
  },
  separator: {
    height: 12,
  },
  emptyBox: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 20,
    gap: 8,
    alignItems: 'flex-start',
  },
  emptyTitle: {
    fontSize: 16,
    textAlign: 'left',
  },
  emptyBody: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'left',
  },
  clearBtn: {
    marginTop: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  clearBtnText: {
    fontSize: 13,
  },
});
