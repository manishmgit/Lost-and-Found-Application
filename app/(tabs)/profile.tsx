import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { ImageLightboxModal } from '../../src/components/ImageLightboxModal';
import { PostActionsMenu } from '../../src/components/PostActionsMenu';
import { PostCard } from '../../src/components/PostCard';
import { useAppData } from '../../src/context/AppDataContext';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { FONTS, RADII } from '../../src/theme/tokens';
import { Post } from '../../src/types/models';

export default function ProfileTab() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const { colors, mode, setThemeMode } = useTheme();
  const { user, signOut, isSupabaseMode } = useAuth();
  const { posts, updatePostStatus, deletePost } = useAppData();

  const [menuPost, setMenuPost] = useState<Post | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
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

  const myPosts = useMemo(
    () => (user ? posts.filter((p) => p.authorId === user.id) : []),
    [posts, user]
  );

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut();
      router.replace('/login');
    } finally {
      setIsSigningOut(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: isDesktop ? 32 : 16,
            paddingTop: isDesktop ? 24 : 16,
            paddingBottom: 40,
          },
        ]}
      >
        <View style={styles.headerBlock}>
          <Text style={[styles.pageTitle, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
            Profile
          </Text>
          <Text style={[styles.pageSubtitle, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
            Manage your campus account, theme preference, and posted items.
          </Text>
        </View>

        <View
          style={[
            styles.accountCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.accountTop}>
            <View
              style={[
                styles.avatarBox,
                { backgroundColor: colors.accentTint, borderColor: colors.accent },
              ]}
            >
              <Text style={[styles.avatarText, { color: colors.accent, fontFamily: FONTS.bold }]}>
                {user.username.slice(0, 1).toUpperCase()}
              </Text>
            </View>

            <View style={styles.identityCol}>
              <Text
                style={[styles.usernameText, { color: colors.textPrimary, fontFamily: FONTS.bold }]}
              >
                u/{user.username}
              </Text>
              <Text
                style={[
                  styles.emailText,
                  { color: colors.textSecondary, fontFamily: FONTS.regular },
                ]}
              >
                {user.email}
              </Text>
              <Text
                style={[
                  styles.backendNote,
                  { color: colors.textSecondary, fontFamily: FONTS.regular },
                ]}
              >
                {isSupabaseMode
                  ? 'Connected to Supabase cloud backend'
                  : 'Running on local persistent campus store'}
              </Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.preferenceRow}>
            <View style={styles.preferenceCopy}>
              <Text
                style={[styles.prefLabel, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}
              >
                Appearance
              </Text>
              <Text
                style={[
                  styles.prefHint,
                  { color: colors.textSecondary, fontFamily: FONTS.regular },
                ]}
              >
                Switch between Light Mode and Dark Mode.
              </Text>
            </View>

            <View
              style={[
                styles.themeSwitchGroup,
                { backgroundColor: colors.panel, borderColor: colors.border },
              ]}
            >
              <Pressable
                onPress={() => void setThemeMode('light')}
                style={[
                  styles.themeOption,
                  mode === 'light'
                    ? { backgroundColor: colors.card, borderColor: colors.border }
                    : { borderColor: 'transparent' },
                ]}
              >
                <Feather
                  name="sun"
                  size={14}
                  color={mode === 'light' ? colors.accent : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.themeOptionText,
                    {
                      color: mode === 'light' ? colors.textPrimary : colors.textSecondary,
                      fontFamily: mode === 'light' ? FONTS.semiBold : FONTS.medium,
                    },
                  ]}
                >
                  Light
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void setThemeMode('dark')}
                style={[
                  styles.themeOption,
                  mode === 'dark'
                    ? { backgroundColor: colors.card, borderColor: colors.border }
                    : { borderColor: 'transparent' },
                ]}
              >
                <Feather
                  name="moon"
                  size={14}
                  color={mode === 'dark' ? colors.accent : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.themeOptionText,
                    {
                      color: mode === 'dark' ? colors.textPrimary : colors.textSecondary,
                      fontFamily: mode === 'dark' ? FONTS.semiBold : FONTS.medium,
                    },
                  ]}
                >
                  Dark
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.logoutRow}>
            <View style={styles.preferenceCopy}>
              <Text
                style={[styles.prefLabel, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}
              >
                Switch account
              </Text>
              <Text
                style={[
                  styles.prefHint,
                  { color: colors.textSecondary, fontFamily: FONTS.regular },
                ]}
              >
                Log out to sign in with a different RNSIT student account.
              </Text>
            </View>

            <Pressable
              disabled={isSigningOut}
              onPress={() => void handleSignOut()}
              style={[
                styles.logoutBtn,
                {
                  backgroundColor: colors.dangerBg,
                  borderColor: colors.dangerBorder,
                  opacity: isSigningOut ? 0.65 : 1,
                },
              ]}
            >
              <Feather name="log-out" size={15} color={colors.danger} />
              <Text style={[styles.logoutText, { color: colors.danger, fontFamily: FONTS.semiBold }]}>
                {isSigningOut ? 'Logging out...' : 'Log Out'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.myPostsHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
            My Posts ({myPosts.length})
          </Text>
          <Pressable
            onPress={() => router.push('/create?section=lost')}
            style={[styles.newPostBtn, { backgroundColor: colors.accent }]}
          >
            <Feather name="plus" size={15} color={colors.accentTextOnFill} />
            <Text
              style={[
                styles.newPostBtnText,
                { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
              ]}
            >
              Create Post
            </Text>
          </Pressable>
        </View>

        {myPosts.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
              You have not posted any items yet
            </Text>
            <Text
              style={[styles.emptyBody, { color: colors.textSecondary, fontFamily: FONTS.regular }]}
            >
              Posts you create under Lost Item Requests or Bulletin Board will appear here so you can mark them resolved or remove them anytime.
            </Text>
          </View>
        ) : (
          <View style={styles.postsStack}>
            {myPosts.map((post, idx) => (
              <PostCard
                key={post.id}
                post={post}
                index={idx}
                onPressPost={(p) => router.push(`/post/${p.id}`)}
                onPressMenu={(p) => setMenuPost(p)}
                onOpenLightbox={(images, startIndex, title) =>
                  setLightboxState({ visible: true, images, index: startIndex, title })
                }
              />
            ))}
          </View>
        )}
      </ScrollView>

      <PostActionsMenu
        visible={Boolean(menuPost)}
        post={menuPost}
        currentUserId={user.id}
        onClose={() => setMenuPost(null)}
        onFulfillRequest={() => undefined}
        onViewDetails={(p) => router.push(`/post/${p.id}`)}
        onToggleResolved={async (p) => {
          await updatePostStatus(p.id, p.status === 'resolved' ? 'open' : 'resolved');
        }}
        onDeletePost={async (p) => {
          await deletePost(p.id);
        }}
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
  scrollContent: {
    width: '100%',
    maxWidth: 860,
    gap: 18,
  },
  headerBlock: {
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
  accountCard: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 18,
    gap: 16,
  },
  accountTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarBox: {
    width: 52,
    height: 52,
    borderRadius: RADII.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
  },
  identityCol: {
    flex: 1,
    gap: 2,
  },
  usernameText: {
    fontSize: 18,
  },
  emailText: {
    fontSize: 14,
  },
  backendNote: {
    fontSize: 12,
    marginTop: 2,
  },
  divider: {
    height: 1,
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  preferenceCopy: {
    flex: 1,
    minWidth: 200,
    gap: 2,
  },
  prefLabel: {
    fontSize: 14,
  },
  prefHint: {
    fontSize: 13,
  },
  themeSwitchGroup: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: RADII.sm,
    borderWidth: 1,
    gap: 4,
  },
  themeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADII.xs,
    borderWidth: 1,
  },
  themeOptionText: {
    fontSize: 13,
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  logoutText: {
    fontSize: 14,
  },
  myPostsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
  },
  newPostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.sm,
  },
  newPostBtnText: {
    fontSize: 13,
  },
  postsStack: {
    gap: 12,
  },
  emptyBox: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 20,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
  },
  emptyBody: {
    fontSize: 14,
    lineHeight: 20,
  },
});
