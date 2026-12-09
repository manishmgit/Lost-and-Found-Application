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
import { NotificationItem } from '../../src/types/models';
import { formatRelativeTime } from '../../src/utils/time';

export default function NotificationsTab() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const { colors } = useTheme();
  const {
    notifications,
    unreadCount,
    isLoadingNotifications,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAppData();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshNotifications();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleOpenNotification = async (item: NotificationItem) => {
    if (!item.isRead) {
      await markNotificationRead(item.id);
    }
    router.push(`/chat/${item.fulfillmentId}`);
  };

  const getKindLabel = (kind: NotificationItem['kind']) => {
    if (kind === 'fulfill_request') {
      return 'Fulfill Request';
    }
    if (kind === 'item_returned') {
      return 'Item Returned';
    }
    return 'Chat Update';
  };

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.titleRow}>
        <View style={styles.titleCopy}>
          <Text style={[styles.title, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
            Notifications
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
            Fulfill Request pings and handoff chat updates linked to your posts.
          </Text>
        </View>

        {unreadCount > 0 ? (
          <Pressable
            onPress={() => void markAllNotificationsRead()}
            style={[
              styles.markAllBtn,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Feather name="check" size={14} color={colors.accent} />
            <Text style={[styles.markAllText, { color: colors.accent, fontFamily: FONTS.medium }]}>
              Mark all read
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );

  const renderEmpty = () => {
    if (isLoadingNotifications) {
      return (
        <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <ActivityIndicator color={colors.accent} />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary, fontFamily: FONTS.medium }]}>
            Loading notifications...
          </Text>
        </View>
      );
    }

    return (
      <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.emptyTitle, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
          No notifications yet
        </Text>
        <Text style={[styles.emptyBody, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
          When someone selects Fulfill Request on your post or sends an update in a handoff thread, it will appear here.
        </Text>
      </View>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingHorizontal: isDesktop ? 32 : 16,
            paddingTop: isDesktop ? 24 : 16,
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
        renderItem={({ item }) => {
          const unread = !item.isRead;
          return (
            <Pressable
              onPress={() => void handleOpenNotification(item)}
              style={({ pressed }) => [
                styles.card,
                {
                  backgroundColor: unread ? colors.accentTint : colors.card,
                  borderColor: unread ? colors.accent : colors.border,
                  opacity: pressed ? 0.92 : 1,
                },
              ]}
            >
              {item.postThumbnail ? (
                <SafeImage
                  uri={item.postThumbnail}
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
                  <View
                    style={[
                      styles.kindBadge,
                      {
                        backgroundColor: colors.card,
                        borderColor: unread ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.kindText,
                        {
                          color: unread ? colors.accent : colors.textSecondary,
                          fontFamily: FONTS.medium,
                        },
                      ]}
                    >
                      {getKindLabel(item.kind)}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.timeText,
                      { color: colors.textSecondary, fontFamily: FONTS.regular },
                    ]}
                  >
                    {formatRelativeTime(item.createdAt)}
                  </Text>

                  {unread ? (
                    <View style={[styles.unreadTag, { backgroundColor: colors.accent }]}>
                      <Text
                        style={[
                          styles.unreadTagText,
                          { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
                        ]}
                      >
                        New
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Text
                  numberOfLines={1}
                  style={[styles.postTitle, { color: colors.textPrimary, fontFamily: FONTS.bold }]}
                >
                  {item.postTitle}
                </Text>

                <Text
                  numberOfLines={2}
                  style={[styles.previewText, { color: colors.textSecondary, fontFamily: FONTS.regular }]}
                >
                  <Text style={{ color: colors.textPrimary, fontFamily: FONTS.semiBold }}>
                    u/{item.senderUsername}:{' '}
                  </Text>
                  {item.previewText}
                </Text>
              </View>

              <Feather name="chevron-right" size={18} color={colors.textSecondary} />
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
  listContent: {
    width: '100%',
    maxWidth: 860,
  },
  headerBlock: {
    marginBottom: 16,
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
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  markAllText: {
    fontSize: 13,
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
    gap: 8,
  },
  kindBadge: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  kindText: {
    fontSize: 11,
  },
  timeText: {
    fontSize: 12,
  },
  unreadTag: {
    borderRadius: RADII.xs,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  unreadTagText: {
    fontSize: 11,
  },
  postTitle: {
    fontSize: 15,
    textAlign: 'left',
  },
  previewText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'left',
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
