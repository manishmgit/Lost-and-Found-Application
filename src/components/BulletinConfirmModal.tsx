import { Feather } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { FONTS, RADII } from '../theme/tokens';
import { KeywordMatchAnalysis, Post, PostSection } from '../types/models';
import { SafeImage } from './SafeImage';

interface BulletinConfirmModalProps {
  visible: boolean;
  section: PostSection;
  draftTitle: string;
  draftLocation: string;
  photoCount: number;
  analysis: KeywordMatchAnalysis | null;
  isPublishing: boolean;
  onGoBackAndEdit: () => void;
  onConfirmPublish: () => Promise<void>;
  onFulfillMatch: (post: Post) => void;
  onViewMatchedPost: (post: Post) => void;
}

export function BulletinConfirmModal({
  visible,
  section,
  draftTitle,
  draftLocation,
  photoCount,
  analysis,
  isPublishing,
  onGoBackAndEdit,
  onConfirmPublish,
  onFulfillMatch,
  onViewMatchedPost,
}: BulletinConfirmModalProps) {
  const { colors } = useTheme();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      anim.setValue(0);
      Animated.timing(anim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: false,
      }).start();
    }
  }, [visible, anim]);

  if (!visible || !analysis) {
    return null;
  }

  const isFoundSection = section === 'found';
  const crossMatches = isFoundSection ? analysis.lostMatches : analysis.foundMatches;
  const duplicates = isFoundSection ? analysis.bulletinDuplicates : analysis.lostDuplicates;
  const hasCrossMatches = crossMatches.length > 0;
  const hasDuplicates = duplicates.length > 0;
  const hasAnyMatches = hasCrossMatches || hasDuplicates;

  const heading = hasCrossMatches
    ? isFoundSection
      ? 'Possible Lost Item Matches Found'
      : 'Possible Found Item Matches on Bulletin Board'
    : hasDuplicates
      ? isFoundSection
        ? 'Similar Found Posts Already Listed'
        : 'Similar Lost Requests Already Listed'
      : isFoundSection
        ? 'Confirm Bulletin Board Post'
        : 'Confirm Lost Item Request';

  const subheading = hasCrossMatches
    ? isFoundSection
      ? 'A student may already be looking for this item. You can fulfill a request directly or post anyway.'
      : 'Someone may have already posted this item on the Bulletin Board. View a match below or post your request anyway.'
    : hasDuplicates
      ? isFoundSection
        ? 'Check whether this found item was already reported on the Bulletin Board.'
        : 'Check whether this missing item was already reported under Lost Item Requests.'
      : isFoundSection
        ? 'Review your post summary before publishing to the campus Bulletin Board.'
        : 'Review your post summary before publishing to Lost Item Requests.';

  const confirmButtonLabel = isPublishing
    ? 'Publishing...'
    : isFoundSection
      ? hasAnyMatches
        ? 'Post Anyway to Bulletin Board'
        : 'Publish to Bulletin Board'
      : hasAnyMatches
        ? 'Post Anyway to Lost Item Requests'
        : 'Publish Lost Item Request';

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onGoBackAndEdit}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlayScrim }]}>
        <Animated.View
          style={{
            transform: [
              {
                translateY: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, 0],
                }),
              },
            ],
            width: '100%',
            maxWidth: 580,
            maxHeight: '88%',
          }}
        >
          <View
            style={[
              styles.dialog,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <View style={styles.headerCopy}>
                <Text style={[styles.heading, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
                  {heading}
                </Text>
                <Text
                  style={[
                    styles.subheading,
                    { color: colors.textSecondary, fontFamily: FONTS.regular },
                  ]}
                >
                  {subheading}
                </Text>
              </View>
              <Pressable onPress={onGoBackAndEdit} hitSlop={8}>
                <Feather name="x" size={18} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView style={styles.scrollArea} contentContainerStyle={styles.scrollContent}>
              {!hasAnyMatches ? (
                <View
                  style={[
                    styles.summaryBox,
                    { backgroundColor: colors.panel, borderColor: colors.border },
                  ]}
                >
                  <View style={styles.summaryRow}>
                    <Text
                      style={[
                        styles.summaryLabel,
                        { color: colors.textSecondary, fontFamily: FONTS.medium },
                      ]}
                    >
                      Item title
                    </Text>
                    <Text
                      style={[
                        styles.summaryValue,
                        { color: colors.textPrimary, fontFamily: FONTS.semiBold },
                      ]}
                    >
                      {draftTitle}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text
                      style={[
                        styles.summaryLabel,
                        { color: colors.textSecondary, fontFamily: FONTS.medium },
                      ]}
                    >
                      {isFoundSection ? 'Found at' : 'Last seen at'}
                    </Text>
                    <Text
                      style={[
                        styles.summaryValue,
                        { color: colors.textPrimary, fontFamily: FONTS.regular },
                      ]}
                    >
                      {draftLocation}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text
                      style={[
                        styles.summaryLabel,
                        { color: colors.textSecondary, fontFamily: FONTS.medium },
                      ]}
                    >
                      Attached photos
                    </Text>
                    <Text
                      style={[
                        styles.summaryValue,
                        { color: colors.textPrimary, fontFamily: FONTS.regular },
                      ]}
                    >
                      {photoCount === 1 ? '1 photo' : `${photoCount} photos`}
                    </Text>
                  </View>
                </View>
              ) : null}

              {hasCrossMatches ? (
                <View style={styles.groupBlock}>
                  <Text
                    style={[
                      styles.groupTitle,
                      { color: colors.textPrimary, fontFamily: FONTS.semiBold },
                    ]}
                  >
                    {isFoundSection
                      ? `Matching open Lost Item Requests (${crossMatches.length})`
                      : `Matching open Bulletin Board posts (${crossMatches.length})`}
                  </Text>

                  {crossMatches.map((match) => (
                    <View
                      key={match.post.id}
                      style={[
                        styles.matchCard,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={styles.matchTop}>
                        {match.post.imageUrls[0] ? (
                          <SafeImage
                            uri={match.post.imageUrls[0]}
                            style={styles.thumb}
                            containerStyle={styles.thumb}
                            compactFallback
                          />
                        ) : (
                          <View
                            style={[
                              styles.thumbPlaceholder,
                              { backgroundColor: colors.panel, borderColor: colors.border },
                            ]}
                          >
                            <Feather name="package" size={20} color={colors.textSecondary} />
                          </View>
                        )}

                        <View style={styles.matchInfo}>
                          <Text
                            style={[
                              styles.matchTitle,
                              { color: colors.textPrimary, fontFamily: FONTS.semiBold },
                            ]}
                          >
                            {match.post.title}
                          </Text>
                          <Text
                            style={[
                              styles.matchMeta,
                              { color: colors.textSecondary, fontFamily: FONTS.regular },
                            ]}
                          >
                            u/{match.post.authorUsername} ·{' '}
                            {match.post.section === 'lost' ? 'Last seen at:' : 'Found at:'}{' '}
                            {match.post.location}
                          </Text>
                          <View style={styles.keywordStrip}>
                            {match.matchedKeywords.slice(0, 4).map((kw) => (
                              <View
                                key={kw}
                                style={[
                                  styles.keywordChip,
                                  {
                                    backgroundColor: colors.accentTint,
                                    borderColor: colors.border,
                                  },
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.keywordText,
                                    { color: colors.accent, fontFamily: FONTS.medium },
                                  ]}
                                >
                                  {kw}
                                </Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      </View>

                      <View style={styles.matchActionsRow}>
                        {isFoundSection ? (
                          <Pressable
                            onPress={() => onFulfillMatch(match.post)}
                            style={[
                              styles.fulfillBtn,
                              {
                                backgroundColor: colors.accent,
                              },
                            ]}
                          >
                            <Feather name="check-square" size={14} color={colors.accentTextOnFill} />
                            <Text
                              style={[
                                styles.fulfillBtnText,
                                { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
                              ]}
                            >
                              Fulfill This Request
                            </Text>
                          </Pressable>
                        ) : (
                          <Pressable
                            onPress={() => onViewMatchedPost(match.post)}
                            style={[
                              styles.fulfillBtn,
                              {
                                backgroundColor: colors.accent,
                              },
                            ]}
                          >
                            <Feather name="external-link" size={14} color={colors.accentTextOnFill} />
                            <Text
                              style={[
                                styles.fulfillBtnText,
                                { color: colors.accentTextOnFill, fontFamily: FONTS.semiBold },
                              ]}
                            >
                              View Found Item
                            </Text>
                          </Pressable>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}

              {hasDuplicates ? (
                <View style={styles.groupBlock}>
                  <Text
                    style={[
                      styles.groupTitle,
                      { color: colors.warningText, fontFamily: FONTS.semiBold },
                    ]}
                  >
                    {isFoundSection
                      ? 'Possible duplicate Bulletin Board posts'
                      : 'Possible duplicate Lost Item Requests'}
                  </Text>
                  {duplicates.map((dup) => (
                    <Pressable
                      key={dup.post.id}
                      onPress={() => onViewMatchedPost(dup.post)}
                      style={[
                        styles.dupCard,
                        {
                          backgroundColor: colors.warningBg,
                          borderColor: colors.warningBorder,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.matchTitle,
                          { color: colors.textPrimary, fontFamily: FONTS.semiBold },
                        ]}
                      >
                        {dup.post.title}
                      </Text>
                      <Text
                        style={[
                          styles.matchMeta,
                          { color: colors.textSecondary, fontFamily: FONTS.regular },
                        ]}
                      >
                        Posted by u/{dup.post.authorUsername} ·{' '}
                        {dup.post.section === 'lost' ? 'Last seen at:' : 'Found at:'}{' '}
                        {dup.post.location}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </ScrollView>

            <View style={[styles.footer, { borderTopColor: colors.border }]}>
              <Pressable
                disabled={isPublishing}
                onPress={onGoBackAndEdit}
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
                  Go Back and Edit
                </Text>
              </Pressable>

              <Pressable
                disabled={isPublishing}
                onPress={() => void onConfirmPublish()}
                style={[
                  styles.btnPrimary,
                  {
                    backgroundColor: hasCrossMatches ? colors.panel : colors.accent,
                    borderColor: hasCrossMatches ? colors.border : colors.accent,
                    borderWidth: 1,
                    opacity: isPublishing ? 0.65 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.btnPrimaryText,
                    {
                      color: hasCrossMatches ? colors.textPrimary : colors.accentTextOnFill,
                      fontFamily: FONTS.semiBold,
                    },
                  ]}
                >
                  {confirmButtonLabel}
                </Text>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialog: {
    width: '100%',
    borderRadius: RADII.md,
    borderWidth: 1,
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
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  heading: {
    fontSize: 17,
  },
  subheading: {
    fontSize: 13,
    lineHeight: 19,
  },
  scrollArea: {
    maxHeight: 420,
  },
  scrollContent: {
    padding: 18,
    gap: 16,
  },
  summaryBox: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    padding: 14,
    gap: 10,
  },
  summaryRow: {
    gap: 2,
  },
  summaryLabel: {
    fontSize: 12,
  },
  summaryValue: {
    fontSize: 14,
  },
  groupBlock: {
    gap: 10,
  },
  groupTitle: {
    fontSize: 14,
  },
  matchCard: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    padding: 12,
    gap: 10,
  },
  matchTop: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: RADII.sm,
  },
  thumbPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchInfo: {
    flex: 1,
    gap: 4,
  },
  matchTitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  matchMeta: {
    fontSize: 12,
    lineHeight: 17,
  },
  keywordStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  keywordChip: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  keywordText: {
    fontSize: 11,
  },
  matchActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  fulfillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: RADII.sm,
    alignSelf: 'flex-start',
  },
  fulfillBtnText: {
    fontSize: 13,
  },
  dupCard: {
    borderWidth: 1,
    borderRadius: RADII.sm,
    padding: 12,
    gap: 4,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  btnSecondary: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADII.sm,
    borderWidth: 1,
  },
  btnSecondaryText: {
    fontSize: 14,
  },
  btnPrimary: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADII.sm,
  },
  btnPrimaryText: {
    fontSize: 14,
  },
});
