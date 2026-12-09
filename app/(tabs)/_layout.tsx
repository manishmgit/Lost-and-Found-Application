import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DesktopSidebar } from '../../src/components/DesktopSidebar';
import { useAppData } from '../../src/context/AppDataContext';
import { useTheme } from '../../src/context/ThemeContext';
import { FONTS, RADII } from '../../src/theme/tokens';

type CustomTabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

const TAB_CONFIG: Record<
  string,
  { label: string; icon: keyof typeof Feather.glyphMap }
> = {
  lost: { label: 'Lost Items', icon: 'search' },
  bulletin: { label: 'Bulletin', icon: 'clipboard' },
  chats: { label: 'Chats', icon: 'message-square' },
  notifications: { label: 'Notifications', icon: 'bell' },
  profile: { label: 'Profile', icon: 'user' },
};

function MobileBottomTabBar({ state, emitter, navigateToTab }: CustomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { unreadCount, unreadChatsCount } = useAppData();

  return (
    <View
      style={[
        styles.mobileBar,
        {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, 8),
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const cfg = TAB_CONFIG[route.name] || {
          label: route.name,
          icon: 'circle' as const,
        };
        const tint = focused ? colors.accent : colors.textSecondary;
        const badgeCount =
          route.name === 'notifications'
            ? unreadCount
            : route.name === 'chats'
              ? unreadChatsCount
              : 0;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            style={styles.mobileTabItem}
          >
            <View style={styles.iconWrap}>
              <Feather name={cfg.icon} size={19} color={tint} />
              {badgeCount > 0 ? (
                <View
                  style={[
                    styles.mobileUnreadBadge,
                    { backgroundColor: colors.accent },
                  ]}
                >
                  <Text
                    style={[
                      styles.mobileUnreadText,
                      { color: colors.accentTextOnFill, fontFamily: FONTS.bold },
                    ]}
                  >
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              style={[
                styles.mobileTabLabel,
                {
                  color: tint,
                  fontFamily: focused ? FONTS.semiBold : FONTS.medium,
                },
              ]}
            >
              {cfg.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const { colors } = useTheme();

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      {isDesktop ? <DesktopSidebar /> : null}

      <View style={[styles.contentPane, { backgroundColor: colors.background }]}>
        <Tabs
          tabBar={(props) => (isDesktop ? null : <MobileBottomTabBar {...props} />)}
          screenOptions={{
            headerShown: false,
            sceneStyle: { backgroundColor: colors.background },
          }}
        >
          <Tabs.Screen name="lost" options={{ title: 'Lost Items' }} />
          <Tabs.Screen name="bulletin" options={{ title: 'Bulletin' }} />
          <Tabs.Screen name="chats" options={{ title: 'Chats' }} />
          <Tabs.Screen name="notifications" options={{ title: 'Notifications' }} />
          <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
        </Tabs>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    flexDirection: 'row',
  },
  contentPane: {
    flex: 1,
  },
  mobileBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 2,
  },
  mobileTabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  iconWrap: {
    position: 'relative',
    paddingHorizontal: 6,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileUnreadBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 3,
    borderRadius: RADII.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileUnreadText: {
    fontSize: 10,
    lineHeight: 12,
  },
  mobileTabLabel: {
    fontSize: 10,
    lineHeight: 13,
  },
});
