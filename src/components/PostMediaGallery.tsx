import { Feather } from '@expo/vector-icons';
import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  Image,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { FONTS, RADII } from '../theme/tokens';
import { SafeImage } from './SafeImage';

interface PostMediaGalleryProps {
  images: string[];
  onOpenLightbox: (index: number) => void;
  maxHeight?: number;
}

export function PostMediaGallery({
  images,
  onOpenLightbox,
  maxHeight = 360,
}: PostMediaGalleryProps) {
  const { colors } = useTheme();
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [aspectRatio, setAspectRatio] = useState<number>(1.55);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [images]);

  useEffect(() => {
    const firstUri = images[activeIndex] || images[0];
    if (!firstUri) {
      return;
    }

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const img = new window.Image();
      img.onload = () => {
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          const ratio = img.naturalWidth / img.naturalHeight;
          setAspectRatio(Math.min(1.9, Math.max(0.85, ratio)));
        }
      };
      img.src = firstUri;
    } else {
      Image.getSize(
        firstUri,
        (w, h) => {
          if (w > 0 && h > 0) {
            setAspectRatio(Math.min(1.9, Math.max(0.85, w / h)));
          }
        },
        () => {
          setAspectRatio(1.5);
        }
      );
    }
  }, [images, activeIndex]);

  if (!images || images.length === 0) {
    return null;
  }

  const handleLayout = (e: LayoutChangeEvent) => {
    const nextWidth = Math.floor(e.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== containerWidth) {
      setContainerWidth(nextWidth);
    }
  };

  const computedHeight =
    containerWidth > 0
      ? Math.min(maxHeight, Math.max(190, Math.round(containerWidth / aspectRatio)))
      : 260;

  const goToIndex = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(images.length - 1, nextIdx));
    setActiveIndex(clamped);
    if (scrollRef.current && containerWidth > 0) {
      scrollRef.current.scrollTo({ x: clamped * containerWidth, animated: true });
    }
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (containerWidth <= 0) {
      return;
    }
    const idx = Math.round(e.nativeEvent.contentOffset.x / containerWidth);
    setActiveIndex(Math.max(0, Math.min(images.length - 1, idx)));
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.wrapper,
        {
          borderColor: colors.border,
          backgroundColor: colors.panel,
        },
      ]}
    >
      {Platform.OS === 'web' ? (
        <Pressable
          onPress={() => onOpenLightbox(activeIndex)}
          style={{ width: '100%', height: computedHeight }}
        >
          <SafeImage
            uri={images[activeIndex]}
            resizeMode="cover"
            style={{ width: '100%', height: computedHeight }}
            containerStyle={{ width: '100%', height: computedHeight }}
          />
        </Pressable>
      ) : (
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumEnd}
          style={{ width: '100%', height: computedHeight }}
        >
          {images.map((uri, idx) => (
            <Pressable
              key={`${uri}-${idx}`}
              onPress={() => onOpenLightbox(idx)}
              style={{ width: containerWidth || 320, height: computedHeight }}
            >
              <SafeImage
                uri={uri}
                resizeMode="cover"
                style={{ width: containerWidth || 320, height: computedHeight }}
                containerStyle={{ width: containerWidth || 320, height: computedHeight }}
              />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {images.length > 1 ? (
        <>
          <View
            style={[
              styles.counterBadge,
              {
                backgroundColor: 'rgba(20, 18, 16, 0.78)',
                borderColor: 'rgba(255, 255, 255, 0.16)',
              },
            ]}
          >
            <Text style={[styles.counterText, { fontFamily: FONTS.medium }]}>
              {activeIndex + 1} / {images.length}
            </Text>
          </View>

          {activeIndex > 0 ? (
            <Pressable
              onPress={() => goToIndex(activeIndex - 1)}
              accessibilityLabel="Previous photo"
              style={[styles.arrowBtn, styles.arrowLeft]}
            >
              <Feather name="chevron-left" size={18} color="#F5F2EE" />
            </Pressable>
          ) : null}

          {activeIndex < images.length - 1 ? (
            <Pressable
              onPress={() => goToIndex(activeIndex + 1)}
              accessibilityLabel="Next photo"
              style={[styles.arrowBtn, styles.arrowRight]}
            >
              <Feather name="chevron-right" size={18} color="#F5F2EE" />
            </Pressable>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    borderRadius: RADII.sm,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  counterBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.xs,
    borderWidth: 1,
  },
  counterText: {
    color: '#F5F2EE',
    fontSize: 12,
  },
  arrowBtn: {
    position: 'absolute',
    top: '50%',
    marginTop: -17,
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    backgroundColor: 'rgba(20, 18, 16, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowLeft: {
    left: 10,
  },
  arrowRight: {
    right: 10,
  },
});
