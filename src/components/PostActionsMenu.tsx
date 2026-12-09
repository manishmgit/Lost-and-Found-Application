import { Feather } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { FONTS, RADII } from '../theme/tokens';
import { Post } from '../types/models';

interface PostActionsMenuProps {
  visible: boolean;
  post: Post | null;
  currentUserId: string;
  onClose: () => void;
  onFulfillRequest: (post: Post) => void;
  onViewDetails: (post: Post) => void;
  onToggleResolved: (post: Post) => Promise<void>;
  onDeletePost: (post: Post) => Promise<void>;
}

export function PostActionsMenu({
  visible,
  post,
  currentUserId,
  onClose,
  onFulfillRequest,
  onViewDetails,
  onToggleResolved,
  onDeletePost,
}: PostActionsMenuProps) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const animProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setConfirmingDelete(false);
      setActionError(null);
      setIsBusy(false);
      animProgress.setValue(0);
      Animated.timing(animProgress, {
        toValue: 1,
        duration: 180,
        useNativeDriver: false,
      }).start();
    }
  }, [visible, post?.id, animProgress]);

  if (!visible || !post) {
    return null;
  }

  const isOwner = post.authorId === currentUserId;
  const isResolved = post.status === 'resolved';

  const translateY = animProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [isDesktop ? 10 : 48, 0],
  });

  const handleToggle = async () => {
    setIsBusy(true);
    setActionError(null);
    try {
      await onToggleResolved(post);
      onClose();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update post.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleDelete = async () => {
    setIsBusy(true);
    setActionError(null);
    try {
      await onDeletePost(post);
      onClose();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete post.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={[
          styles.backdrop,
          {
            backgroundColor: colors.overlayScrim,
            justifyContent: isDesktop ? 'center' : 'flex-end',
            alignItems: isDesktop ? 'center' : 'stretch',
            padding: isDesktop ? 24 : 0,
          },
        ]}
      >
        <Animated.View
          style={{
            transform: [{ translateY }],
            width: isDesktop ? 420 : '100%',
          }}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: isDesktop ? RADII.md : 0,
                borderTopLeftRadius: RADII.md,
                borderTopRightRadius: RADII.md,
              },
            ]}
          >
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <View style={styles.headerText}>
                <Text numberOfLines={1} style={[styles.postTitle, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
                  {post.title}
                </Text>
                <Text style={[styles.postMeta, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
                  Posted by u/{post.authorUsername}
                </Text>
              </View>
              <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
                <Feather name="x" size={18} color={colors.textSecondary} />
              </Pressable>
            </View>

            {actionError ? (
              <View
                style={[
                  styles.errorBox,
                  {
                    backgroundColor: colors.dangerBg,
                    borderColor: colors.dangerBorder,
                  },
                ]}
              >
                <Text style={[styles.errorText, { color: colors.danger, fontFamily: FONTS.medium }]}>
                  {actionError}
                </Text>
              </View>
            ) : null}

            <View style={styles.actionsList}>
              {!isOwner ? (
                <>
                  {!isResolved ? (
                    <Pressable
                      onPress={() => {
                        onClose();
                        onFulfillRequest(post);
                      }}
                      style={({ pressed }) => [
                        styles.actionItem,
                        {
                          backgroundColor: pressed ? colors.accentTint : colors.panel,
                          borderColor: colors.accent,
                        },
                      ]}
                    >
                      <View style={styles.actionIconWrap}>
                        <Feather name="check-square" size={18} color={colors.accent} />
                      </View>
                      <View style={styles.actionCopy}>
                        <Text
                          style={[
                            styles.actionTitle,
                            { color: colors.accent, fontFamily: FONTS.semiBold },
                          ]}
                        >
                          {post.section === 'lost' ? 'Fulfill Request' : 'Claim This Found Item'}
                        </Text>
                        <Text
                          style={[
                            styles.actionSubtext,
                            { color: colors.textSecondary, fontFamily: FONTS.regular },
                          ]}
                        >
                          {post.section === 'lost'
                            ? 'Notifies the owner that you have their item and opens a handoff chat.'
                            : 'Notifies the finder that this item is yours and opens a handoff chat.'}
                        </Text>
                      </View>
                    </Pressable>
                  ) : (
                    <View
                      style={[
                        styles.infoNote,
                        { backgroundColor: colors.panel, borderColor: colors.border },
                      ]}
                    >
                      <Feather name="check-circle" size={16} color={colors.resolvedText} />
                      <Text
                        style={[
                          styles.infoNoteText,
                          { color: colors.textSecondary, fontFamily: FONTS.regular },
                        ]}
                      >
                        This item has already been marked as resolved.
                      </Text>
                    </View>
                  )}

                  <Pressable
                    onPress={() => {
                      onClose();
                      onViewDetails(post);
                    }}
                    style={({ pressed }) => [
                      styles.actionItem,
                      {
                        backgroundColor: pressed ? colors.panel : colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.actionIconWrap}>
                      <Feather name="file-text" size={18} color={colors.textPrimary} />
                    </View>
                    <View style={styles.actionCopy}>
                      <Text
                        style={[
                          styles.actionTitle,
                          { color: colors.textPrimary, fontFamily: FONTS.medium },
                        ]}
                      >
                        View full post
                      </Text>
                      <Text
                        style={[
                          styles.actionSubtext,
                          { color: colors.textSecondary, fontFamily: FONTS.regular },
                        ]}
                      >
                        Read the complete description and inspect all photos.
                      </Text>
                    </View>
                  </Pressable>
                </>
              ) : (
                <>
                  <Pressable
                    disabled={isBusy}
                    onPress={handleToggle}
                    style={({ pressed }) => [
                      styles.actionItem,
                      {
                        backgroundColor: pressed ? colors.panel : colors.card,
                        borderColor: colors.border,
                        opacity: isBusy ? 0.6 : 1,
                      },
                    ]}
                  >
                    <View style={styles.actionIconWrap}>
                      <Feather
                        name={isResolved ? 'rotate-ccw' : 'check-circle'}
                        size={18}
                        color={isResolved ? colors.textPrimary : colors.resolvedText}
                      />
                    </View>
                    <View style={styles.actionCopy}>
                      <Text
                        style={[
                          styles.actionTitle,
                          { color: colors.textPrimary, fontFamily: FONTS.semiBold },
                        ]}
                      >
                        {isResolved ? 'Reopen Post' : 'Mark as Resolved'}
                      </Text>
                      <Text
                        style={[
                          styles.actionSubtext,
                          { color: colors.textSecondary, fontFamily: FONTS.regular },
                        ]}
                      >
                        {isResolved
                          ? 'Move this post back to Open status.'
                          : 'Update status to Resolved once the item is returned.'}
                      </Text>
                    </View>
                  </Pressable>

                  <Pressable
                    disabled={isBusy}
                    onPress={() => {
                      onClose();
                      onViewDetails(post);
                    }}
                    style={({ pressed }) => [
                      styles.actionItem,
                      {
                        backgroundColor: pressed ? colors.panel : colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <View style={styles.actionIconWrap}>
                      <Feather name="file-text" size={18} color={colors.textPrimary} />
                    </View>
                    <View style={styles.actionCopy}>
                      <Text
                        style={[
                          styles.actionTitle,
                          { color: colors.textPrimary, fontFamily: FONTS.medium },
                        ]}
                      >
                        View full post
                      </Text>
                    </View>
                  </Pressable>

                  {!confirmingDelete ? (
                    <Pressable
                      disabled={isBusy}
                      onPress={() => setConfirmingDelete(true)}
                      style={({ pressed }) => [
                        styles.actionItem,
                        {
                          backgroundColor: pressed ? colors.dangerBg : colors.card,
                          borderColor: colors.dangerBorder,
                        },
                      ]}
                    >
                      <View style={styles.actionIconWrap}>
                        <Feather name="trash-2" size={18} color={colors.danger} />
                      </View>
                      <View style={styles.actionCopy}>
                        <Text
                          style={[
                            styles.actionTitle,
                            { color: colors.danger, fontFamily: FONTS.semiBold },
                          ]}
                        >
                          Delete Post
                        </Text>
                        <Text
                          style={[
                            styles.actionSubtext,
                            { color: colors.textSecondary, fontFamily: FONTS.regular },
                          ]}
                        >
                          Remove this post and any linked notifications.
                        </Text>
                      </View>
                    </Pressable>
                  ) : (
                    <View
                      style={[
                        styles.confirmDeleteBox,
                        {
                          backgroundColor: colors.dangerBg,
                          borderColor: colors.dangerBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.confirmDeleteText,
                          { color: colors.danger, fontFamily: FONTS.medium },
                        ]}
                      >
                        Delete this post permanently?
                      </Text>
                      <View style={styles.confirmRow}>
                        <Pressable
                          disabled={isBusy}
                          onPress={() => setConfirmingDelete(false)}
                          style={[
                            styles.confirmBtn,
                            {
                              backgroundColor: colors.card,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.confirmBtnText,
                              { color: colors.textPrimary, fontFamily: FONTS.medium },
                            ]}
                          >
                            Cancel
                          </Text>
                        </Pressable>
                        <Pressable
                          disabled={isBusy}
                          onPress={handleDelete}
                          style={[
                            styles.confirmBtn,
                            {
                              backgroundColor: colors.danger,
                              borderColor: colors.danger,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.confirmBtnText,
                              { color: '#FFFFFF', fontFamily: FONTS.semiBold },
                            ]}
                          >
                            {isBusy ? 'Deleting...' : 'Confirm Delete'}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  )}
                </>
              )}
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  sheet: {
    borderWidth: 1,
    overflow: 'hidden',
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  postTitle: {
    fontSize: 15,
  },
  postMeta: {
    fontSize: 12,
  },
  closeBtn: {
    padding: 4,
  },
  errorBox: {
    marginHorizontal: 16,
    marginTop: 12,
    padding: 10,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 13,
  },
  actionsList: {
    padding: 16,
    gap: 10,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  actionIconWrap: {
    paddingTop: 2,
  },
  actionCopy: {
    flex: 1,
    gap: 3,
  },
  actionTitle: {
    fontSize: 14,
  },
  actionSubtext: {
    fontSize: 13,
    lineHeight: 18,
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  infoNoteText: {
    fontSize: 13,
    flex: 1,
  },
  confirmDeleteBox: {
    padding: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
    gap: 10,
  },
  confirmDeleteText: {
    fontSize: 13,
  },
  confirmRow: {
    flexDirection: 'row',
    gap: 10,
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  confirmBtnText: {
    fontSize: 13,
  },
});
