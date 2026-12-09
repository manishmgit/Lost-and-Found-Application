import { Feather } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FULFILL_SUGGESTIONS } from '../constants/campus';
import { useTheme } from '../context/ThemeContext';
import { FONTS, RADII } from '../theme/tokens';
import { Post } from '../types/models';

interface FulfillRequestModalProps {
  visible: boolean;
  post: Post | null;
  onClose: () => void;
  onSubmit: (post: Post, note: string) => Promise<void>;
}

export function FulfillRequestModal({
  visible,
  post,
  onClose,
  onSubmit,
}: FulfillRequestModalProps) {
  const { colors } = useTheme();
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const animValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setNote('');
      setErrorMsg(null);
      setIsSubmitting(false);
      animValue.setValue(0);
      Animated.timing(animValue, {
        toValue: 1,
        duration: 180,
        useNativeDriver: false,
      }).start();
    }
  }, [visible, post?.id, animValue]);

  if (!visible || !post) {
    return null;
  }

  const isLostPost = post.section === 'lost';

  const handleConfirm = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit(post, note.trim());
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send request.');
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flexOne}
      >
        <Pressable
          onPress={onClose}
          style={[styles.backdrop, { backgroundColor: colors.overlayScrim }]}
        >
          <Animated.View
            style={{
              transform: [
                {
                  translateY: animValue.interpolate({
                    inputRange: [0, 1],
                    outputRange: [12, 0],
                  }),
                },
              ],
              width: '100%',
              maxWidth: 480,
            }}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={[
                styles.dialog,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={[styles.header, { borderBottomColor: colors.border }]}>
                <View style={styles.headerLeft}>
                  <Text style={[styles.title, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
                    {isLostPost ? 'Fulfill Request' : 'Claim Found Item'}
                  </Text>
                  <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
                    {isLostPost
                      ? `Notify u/${post.authorUsername} about "${post.title}"`
                      : `Message u/${post.authorUsername} about "${post.title}"`}
                  </Text>
                </View>
                <Pressable onPress={onClose} hitSlop={8}>
                  <Feather name="x" size={18} color={colors.textSecondary} />
                </Pressable>
              </View>

              <View style={styles.body}>
                {isLostPost ? (
                  <View style={styles.sectionBlock}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: colors.textPrimary, fontFamily: FONTS.medium },
                      ]}
                    >
                      Quick drop-off suggestions
                    </Text>
                    <View style={styles.suggestionsCol}>
                      {FULFILL_SUGGESTIONS.map((suggestion) => {
                        const selected = note.trim() === suggestion;
                        return (
                          <Pressable
                            key={suggestion}
                            onPress={() => setNote(suggestion)}
                            style={[
                              styles.suggestionBtn,
                              {
                                backgroundColor: selected ? colors.accentTint : colors.panel,
                                borderColor: selected ? colors.accent : colors.border,
                              },
                            ]}
                          >
                            <Feather
                              name={selected ? 'check-circle' : 'map-pin'}
                              size={14}
                              color={selected ? colors.accent : colors.textSecondary}
                            />
                            <Text
                              style={[
                                styles.suggestionText,
                                {
                                  color: selected ? colors.accent : colors.textPrimary,
                                  fontFamily: selected ? FONTS.medium : FONTS.regular,
                                },
                              ]}
                            >
                              {suggestion}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ) : null}

                <View style={styles.sectionBlock}>
                  <Text
                    style={[
                      styles.fieldLabel,
                      { color: colors.textPrimary, fontFamily: FONTS.medium },
                    ]}
                  >
                    Optional handoff note
                  </Text>
                  <TextInput
                    value={note}
                    onChangeText={setNote}
                    multiline
                    numberOfLines={3}
                    placeholder={
                      isLostPost
                        ? 'Add details on where you found it or when they can pick it up...'
                        : 'Describe an identifying detail so the finder can verify ownership...'
                    }
                    placeholderTextColor={colors.textSecondary}
                    style={[
                      styles.textArea,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                        color: colors.textPrimary,
                        fontFamily: FONTS.regular,
                      },
                    ]}
                  />
                </View>

                {errorMsg ? (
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
                      {errorMsg}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.footerRow}>
                  <Pressable
                    disabled={isSubmitting}
                    onPress={onClose}
                    style={[
                      styles.btnSecondary,
                      {
                        backgroundColor: colors.panel,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.btnSecondaryText,
                        { color: colors.textPrimary, fontFamily: FONTS.medium },
                      ]}
                    >
                      Cancel
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={isSubmitting}
                    onPress={handleConfirm}
                    style={[
                      styles.btnPrimary,
                      {
                        backgroundColor: colors.accent,
                        opacity: isSubmitting ? 0.65 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.btnPrimaryText,
                        { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
                      ]}
                    >
                      {isSubmitting ? 'Sending...' : 'Notify Owner and Open Chat'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            </Pressable>
          </Animated.View>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialog: {
    width: '100%',
    borderWidth: 1,
    borderRadius: RADII.md,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  headerLeft: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: 17,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
  },
  body: {
    padding: 18,
    gap: 16,
  },
  sectionBlock: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 13,
  },
  suggestionsCol: {
    gap: 8,
  },
  suggestionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  suggestionText: {
    fontSize: 13,
    flex: 1,
  },
  textArea: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    padding: 12,
    minHeight: 84,
    textAlignVertical: 'top',
    fontSize: 14,
    lineHeight: 20,
  },
  errorBox: {
    padding: 10,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 13,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  btnSecondary: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
  },
  btnSecondaryText: {
    fontSize: 14,
  },
  btnPrimary: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    alignItems: 'center',
  },
  btnPrimaryText: {
    fontSize: 14,
  },
});
