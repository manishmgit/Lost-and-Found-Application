import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeImage } from '../../src/components/SafeImage';
import { useAppData } from '../../src/context/AppDataContext';
import { useTheme } from '../../src/context/ThemeContext';
import { FONTS, RADII } from '../../src/theme/tokens';
import { ChatThreadSummary } from '../../src/types/models';
import { formatRelativeTime } from '../../src/utils/time';

export default function ChatsTab() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const { colors } = useTheme();
  const {
    chatThreads,
    isLoadingChats,
    refreshChats,
    markChatRead,
  } = useAppData();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshChats();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleOpenThread = async (thread: ChatThreadSummary) => {
    if (thread.unreadCount > 0) {
      await markChatRead(thread.fulfillment.id);
    }
    router.push(`/chat/${thread.fulfillment.id}`);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.headerContainer,
          {
            paddingHorizontal: isDesktop ? 32 : 16,
            paddingTop: isDesktop ? 24 : 16,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
          Chats
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
          Active Fulfill Request conversations linked to campus posts.
        </Text>
      </View>

      <FlatList
        style={styles.list}
        data={chatThreads}
        keyExtractor={(item) => item.fulfillment.id}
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
        ListEmptyComponent={
          isLoadingChats ? (
            <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <ActivityIndicator color={colors.accent} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary, fontFamily: FONTS.medium }]}>
                Loading conversations...
              </Text>
            </View>
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
                No active chats yet
              </Text>
              <Text style={[styles.emptyBody, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
                Start a conversation by selecting Fulfill Request from the three-dots menu on a Lost Item Request or claiming an item on the Bulletin Board.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const hasUnread = item.unreadCount > 0;
          const isReturned =
            item.fulfillment.status === 'returned' || item.post?.status === 'resolved';
          const thumbUri = item.post?.imageUrls[0] || '';

          return (
            <Pressable
              onPress={() => void handleOpenThread(item)}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: hasUnread ? colors.accentTint : colors.card,
                  borderColor: hasUnread ? colors.accent : colors.border,
                  opacity: pressed ? 0.92 : 1,
                },
              ]}
            >
              {thumbUri ? (
                <SafeImage
                  uri={thumbUri}
                  style={styles.thumb}
                  containerStyle={styles.thumb}
                  compactFallback
                />
              ) : (
                <View
                  style={[
                    styles.thumbFallback,
                    { backgroundColor: colors.panel, borderColor: colors.border },
                  ]}
                >
                  <Feather name="package" size={20} color={colors.textSecondary} />
                </View>
              )}

              <View style={styles.cardBody}>
                <View style={styles.topMeta}>
                  <Text
                    style={[
                      styles.otherUser,
                      { color: colors.textPrimary, fontFamily: FONTS.semiBold },
                    ]}
                  >
                    u/{item.otherUsername}
                  </Text>
                  <Text style={[styles.dot, { color: colors.textSecondary }]}>·</Text>
                  <Text
                    style={[
                      styles.timeText,
                      { color: colors.textSecondary, fontFamily: FONTS.regular },
                    ]}
                  >
                    {formatRelativeTime(item.lastMessageAt)}
                  </Text>

                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: isReturned ? colors.resolvedBg : colors.panel,
                        borderColor: isReturned ? colors.resolvedBorder : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color: isReturned ? colors.resolvedText : colors.textSecondary,
                          fontFamily: FONTS.medium,
                        },
                      ]}
                    >
                      {isReturned ? 'Returned' : 'Active'}
                    </Text>
                  </View>
                </View>

                <Text
                  numberOfLines={1}
                  style={[styles.postTitle, { color: colors.textPrimary, fontFamily: FONTS.bold }]}
                >
                  {item.post?.title || 'Linked campus item'}
                </Text>

                <View style={styles.previewRow}>
                  {item.lastMessageIsPhoto ? (
                    <Feather name="image" size={13} color={colors.textSecondary} />
                  ) : null}
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.previewText,
                      {
                        color: hasUnread ? colors.textPrimary : colors.textSecondary,
                        fontFamily: hasUnread ? FONTS.medium : FONTS.regular,
                      },
                    ]}
                  >
                    {item.lastMessageText}
                  </Text>
                </View>
              </View>

              <View style={styles.rightCol}>
                {hasUnread ? (
                  <View style={[styles.unreadBadge, { backgroundColor: colors.accent }]}>
                    <Text
                      style={[
                        styles.unreadText,
                        { color: colors.accentTextOnFill, fontFamily: FONTS.bold },
                      ]}
                    >
                      {item.unreadCount > 99 ? '99+' : item.unreadCount}
                    </Text>
                  </View>
                ) : null}
                <Feather name="chevron-right" size={18} color={colors.textSecondary} />
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    width: '100%',
  },
  headerContainer: {
    width: '100%',
    maxWidth: 860,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 4,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
    textAlign: 'left',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'left',
  },
  list: {
    flex: 1,
    width: '100%',
  },
  listContent: {
    width: '100%',
    maxWidth: 860,
  },
  separator: {
    height: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  thumb: {
    width: 54,
    height: 54,
    borderRadius: RADII.sm,
  },
  thumbFallback: {
    width: 54,
    height: 54,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    gap: 4,
  },
  topMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  otherUser: {
    fontSize: 13,
  },
  dot: {
    fontSize: 13,
  },
  timeText: {
    fontSize: 12,
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  statusText: {
    fontSize: 11,
  },
  postTitle: {
    fontSize: 15,
    textAlign: 'left',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  previewText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'left',
  },
  rightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unreadBadge: {
    minWidth: 22,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADII.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    fontSize: 11,
  },
  emptyCard: {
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
});
