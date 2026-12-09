import { Feather } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { FONTS, RADII } from '../theme/tokens';
import { Post } from '../types/models';
import { formatRelativeTime } from '../utils/time';
import { PostMediaGallery } from './PostMediaGallery';

interface PostCardProps {
  post: Post;
  index?: number;
  onPressPost: (post: Post) => void;
  onPressMenu: (post: Post) => void;
  onOpenLightbox: (images: string[], startIndex: number, title: string) => void;
}

export function PostCard({
  post,
  index = 0,
  onPressPost,
  onPressMenu,
  onOpenLightbox,
}: PostCardProps) {
  const { colors } = useTheme();
  const [isHovered, setIsHovered] = useState(false);

  const entranceOpacity = useRef(new Animated.Value(0)).current;
  const entranceY = useRef(new Animated.Value(10)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const delay = Math.min(index, 6) * 40;
    Animated.parallel([
      Animated.timing(entranceOpacity, {
        toValue: 1,
        duration: 240,
        delay,
        useNativeDriver: false,
      }),
      Animated.timing(entranceY, {
        toValue: 0,
        duration: 240,
        delay,
        useNativeDriver: false,
      }),
    ]).start();
  }, [entranceOpacity, entranceY, index]);

  const handlePressIn = () => {
    Animated.timing(pressScale, {
      toValue: 0.992,
      duration: 90,
      useNativeDriver: false,
    }).start();
  };

  const handlePressOut = () => {
    Animated.timing(pressScale, {
      toValue: 1,
      duration: 120,
      useNativeDriver: false,
    }).start();
  };

  const locationPrefix = post.section === 'lost' ? 'Last seen at:' : 'Found at:';
  const isResolved = post.status === 'resolved';

  return (
    <Animated.View
      style={{
        opacity: entranceOpacity,
        transform: [{ translateY: entranceY }, { scale: pressScale }],
      }}
    >
      <Pressable
        onPress={() => onPressPost(post)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: isHovered ? colors.accent : colors.border,
          },
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.metaGroup}>
            <Text style={[styles.authorText, { color: colors.textPrimary, fontFamily: FONTS.semiBold }]}>
              u/{post.authorUsername}
            </Text>
            <Text style={[styles.dotText, { color: colors.textSecondary }]}>·</Text>
            <Text style={[styles.timeText, { color: colors.textSecondary, fontFamily: FONTS.regular }]}>
              {formatRelativeTime(post.createdAt)}
            </Text>
            <Text style={[styles.dotText, { color: colors.textSecondary }]}>·</Text>
            <View style={styles.locationInline}>
              <Feather name="map-pin" size={12} color={colors.textSecondary} />
              <Text
                numberOfLines={1}
                style={[styles.locationText, { color: colors.textSecondary, fontFamily: FONTS.medium }]}
              >
                {locationPrefix} {post.location}
              </Text>
            </View>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: isResolved ? colors.resolvedBg : colors.accentTint,
                  borderColor: isResolved ? colors.resolvedBorder : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  {
                    color: isResolved ? colors.resolvedText : colors.accent,
                    fontFamily: FONTS.medium,
                  },
                ]}
              >
                {isResolved ? 'Resolved' : 'Open'}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onPressMenu(post);
            }}
            hitSlop={10}
            accessibilityLabel={`Actions for ${post.title}`}
            style={({ pressed }) => [
              styles.menuBtn,
              {
                backgroundColor: pressed ? colors.panel : 'transparent',
                borderColor: pressed ? colors.border : 'transparent',
              },
            ]}
          >
            <Feather name="more-horizontal" size={18} color={colors.textSecondary} />
          </Pressable>
        </View>

        <Text style={[styles.title, { color: colors.textPrimary, fontFamily: FONTS.bold }]}>
          {post.title}
        </Text>

        <Text
          numberOfLines={3}
          style={[styles.bodyPreview, { color: colors.textSecondary, fontFamily: FONTS.regular }]}
        >
          {post.body}
        </Text>

        {post.imageUrls.length > 0 ? (
          <View style={styles.mediaWrap}>
            <PostMediaGallery
              images={post.imageUrls}
              onOpenLightbox={(idx) => onOpenLightbox(post.imageUrls, idx, post.title)}
            />
          </View>
        ) : null}

        {(post.category || post.imageUrls.length > 1) ? (
          <View style={styles.footerRow}>
            {post.category ? (
              <View
                style={[
                  styles.categoryTag,
                  {
                    backgroundColor: colors.panel,
                    borderColor: colors.border,
                  },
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

            {post.imageUrls.length > 1 ? (
              <View style={styles.photoCountWrap}>
                <Feather name="layers" size={12} color={colors.textSecondary} />
                <Text
                  style={[
                    styles.photoCountText,
                    { color: colors.textSecondary, fontFamily: FONTS.regular },
                  ]}
                >
                  {post.imageUrls.length} photos
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: 16,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaGroup: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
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
  locationInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  locationText: {
    fontSize: 13,
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  statusText: {
    fontSize: 12,
  },
  menuBtn: {
    width: 30,
    height: 30,
    borderRadius: RADII.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
    textAlign: 'left',
  },
  bodyPreview: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'left',
  },
  mediaWrap: {
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  categoryTag: {
    borderWidth: 1,
    borderRadius: RADII.xs,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  categoryText: {
    fontSize: 12,
  },
  photoCountWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  photoCountText: {
    fontSize: 12,
  },
});
