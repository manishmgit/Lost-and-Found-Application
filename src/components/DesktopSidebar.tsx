import { Feather } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppData } from '../context/AppDataContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { FONTS, RADII } from '../theme/tokens';
import { PostSection } from '../types/models';

interface NavItem {
  key: 'lost' | 'bulletin' | 'chats' | 'notifications' | 'profile';
  label: string;
  route: string;
  icon: keyof typeof Feather.glyphMap;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'lost', label: 'Lost Item Requests', route: '/(tabs)/lost', icon: 'search' },
  { key: 'bulletin', label: 'Bulletin Board', route: '/(tabs)/bulletin', icon: 'clipboard' },
  { key: 'chats', label: 'Chats', route: '/(tabs)/chats', icon: 'message-square' },
  { key: 'notifications', label: 'Notifications', route: '/(tabs)/notifications', icon: 'bell' },
  { key: 'profile', label: 'Profile', route: '/(tabs)/profile', icon: 'user' },
];

export function DesktopSidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const { colors, mode, toggleTheme } = useTheme();
  const { user, isSupabaseMode } = useAuth();
  const { unreadCount, unreadChatsCount } = useAppData();

  const currentSection: PostSection = pathname.includes('bulletin') ? 'found' : 'lost';

  const isNavActive = (item: NavItem) => {
    if (item.key === 'lost') {
      return pathname === '/lost' || pathname === '/(tabs)/lost' || pathname === '/';
    }
    if (item.key === 'bulletin') {
      return pathname.includes('bulletin');
    }
    if (item.key === 'chats') {
      return pathname.includes('chats') || pathname.includes('/chat/');
    }
    if (item.key === 'notifications') {
      return pathname.includes('notifications');
    }
    if (item.key === 'profile') {
      return pathname.includes('profile');
    }
    return false;
  };

  return (
    <View
      style={[
        styles.sidebar,
        {
          backgroundColor: colors.card,
          borderRightColor: colors.border,
        },
      ]}
    >
      <View style={styles.topSection}>
        <Pressable onPress={() => router.navigate('/(tabs)/lost')} style={styles.brandRow}>
          <View style={[styles.brandMark, { backgroundColor: colors.accent }]}>
            <Feather name="compass" size={18} color={colors.accentTextOnFill} />
          </View>
          <View style={styles.brandCopy}>
            <Text style={[styles.brandTitle, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
              RNSIT Lost & Found
            </Text>
            <Text
              style={[
                styles.brandSub,
                { color: colors.textSecondary, fontFamily: FONTS.regular },
              ]}
            >
              Channasandra Campus
            </Text>
          </View>
        </Pressable>

        <Pressable
          onPress={() => router.push(`/create?section=${currentSection}`)}
          style={({ pressed }) => [
            styles.createButton,
            {
              backgroundColor: colors.accent,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Feather name="plus" size={16} color={colors.accentTextOnFill} />
          <Text
            style={[
              styles.createButtonText,
              { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
            ]}
          >
            Create Post
          </Text>
        </Pressable>

        <View style={styles.navList}>
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item);
            return (
              <Pressable
                key={item.key}
                onPress={() => router.navigate(item.route as never)}
                style={({ pressed }) => [
                  styles.navItem,
                  {
                    backgroundColor: active
                      ? colors.accentTint
                      : pressed
                        ? colors.panel
                        : 'transparent',
                    borderColor: active ? colors.accent : 'transparent',
                  },
                ]}
              >
                <Feather
                  name={item.icon}
                  size={17}
                  color={active ? colors.accent : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.navLabel,
                    {
                      color: active ? colors.accent : colors.textPrimary,
                      fontFamily: active ? FONTS.semiBold : FONTS.medium,
                    },
                  ]}
                >
                  {item.label}
                </Text>

                {((item.key === 'notifications' && unreadCount > 0) ||
                  (item.key === 'chats' && unreadChatsCount > 0)) ? (
                  <View
                    style={[
                      styles.unreadBadge,
                      {
                        backgroundColor: colors.accent,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.unreadText,
                        { color: colors.accentTextOnFill, fontFamily: FONTS.bold },
                      ]}
                    >
                      {(item.key === 'chats' ? unreadChatsCount : unreadCount) > 99
                        ? '99+'
                        : item.key === 'chats'
                          ? unreadChatsCount
                          : unreadCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.bottomBox, { borderTopColor: colors.border }]}>
        {user ? (
          <View style={styles.userRow}>
            <View style={[styles.avatarBox, { backgroundColor: colors.panel, borderColor: colors.border }]}>
              <Text style={[styles.avatarLetter, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
                {user.username.slice(0, 1).toUpperCase()}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text
                numberOfLines={1}
                style={[styles.userName, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}
              >
                u/{user.username}
              </Text>
              <Text
                numberOfLines={1}
                style={[styles.modeHint, { color: colors.textSecondary, fontFamily: FONTS.regular }]}
              >
                {isSupabaseMode ? 'Supabase connected' : 'Local campus store'}
              </Text>
            </View>
            <Pressable
              onPress={() => void toggleTheme()}
              accessibilityLabel="Switch color theme"
              style={[
                styles.themeBtn,
                { backgroundColor: colors.panel, borderColor: colors.border },
              ]}
            >
              <Feather
                name={mode === 'dark' ? 'sun' : 'moon'}
                size={15}
                color={colors.textPrimary}
              />
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 240,
    borderRightWidth: 1,
    justifyContent: 'space-between',
    paddingVertical: 20,
    paddingHorizontal: 14,
  },
  topSection: {
    gap: 18,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandCopy: {
    flex: 1,
    gap: 1,
  },
  brandTitle: {
    fontSize: 15,
  },
  brandSub: {
    fontSize: 12,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: RADII.sm,
  },
  createButtonText: {
    fontSize: 14,
  },
  navList: {
    gap: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  navLabel: {
    flex: 1,
    fontSize: 14,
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
  bottomBox: {
    borderTopWidth: 1,
    paddingTop: 14,
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  avatarBox: {
    width: 32,
    height: 32,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontSize: 14,
  },
  userInfo: {
    flex: 1,
    gap: 1,
  },
  userName: {
    fontSize: 13,
  },
  modeHint: {
    fontSize: 11,
  },
  themeBtn: {
    width: 32,
    height: 32,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
