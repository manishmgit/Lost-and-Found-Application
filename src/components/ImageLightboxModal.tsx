import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { FONTS, RADII } from '../theme/tokens';
import { SafeImage } from './SafeImage';

interface ImageLightboxModalProps {
  visible: boolean;
  images: string[];
  initialIndex?: number;
  title?: string;
  onClose: () => void;
}

export function ImageLightboxModal({
  visible,
  images,
  initialIndex = 0,
  title,
  onClose,
}: ImageLightboxModalProps) {
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(initialIndex);

  useEffect(() => {
    if (visible) {
      setIndex(Math.min(Math.max(0, initialIndex), Math.max(0, images.length - 1)));
    }
  }, [visible, initialIndex, images.length]);

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') {
      return undefined;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && images.length > 1) {
        setIndex((prev) => (prev + 1) % images.length);
      } else if (e.key === 'ArrowLeft' && images.length > 1) {
        setIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, images.length, onClose]);

  if (!visible || images.length === 0) {
    return null;
  }

  const currentUri = images[index] || images[0];
  const maxImgWidth = Math.min(width - 32, 980);
  const maxImgHeight = Math.min(height - 140, 720);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.topBar}>
          <View style={styles.titleBlock}>
            {title ? (
              <Text numberOfLines={1} style={[styles.titleText, { fontFamily: FONTS.semiBold }]}>
                {title}
              </Text>
            ) : null}
            {images.length > 1 ? (
              <Text style={[styles.counterText, { fontFamily: FONTS.regular }]}>
                Photo {index + 1} of {images.length}
              </Text>
            ) : null}
          </View>
          <Pressable
            onPress={onClose}
            accessibilityLabel="Close photo viewer"
            style={styles.closeBtn}
          >
            <Feather name="x" size={20} color="#F5F2EE" />
          </Pressable>
        </View>

        <View style={styles.stage}>
          {images.length > 1 ? (
            <Pressable
              onPress={() => setIndex((prev) => (prev - 1 + images.length) % images.length)}
              accessibilityLabel="Previous photo"
              style={[styles.navBtn, styles.navLeft]}
            >
              <Feather name="chevron-left" size={22} color="#F5F2EE" />
            </Pressable>
          ) : null}

          <View style={{ width: maxImgWidth, height: maxImgHeight, justifyContent: 'center' }}>
            <SafeImage
              uri={currentUri}
              resizeMode="contain"
              style={{ width: maxImgWidth, height: maxImgHeight }}
              containerStyle={{ width: maxImgWidth, height: maxImgHeight }}
            />
          </View>

          {images.length > 1 ? (
            <Pressable
              onPress={() => setIndex((prev) => (prev + 1) % images.length)}
              accessibilityLabel="Next photo"
              style={[styles.navBtn, styles.navRight]}
            >
              <Feather name="chevron-right" size={22} color="#F5F2EE" />
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 16, 14, 0.94)',
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 12,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  titleText: {
    color: '#F5F2EE',
    fontSize: 15,
  },
  counterText: {
    color: '#A8A29E',
    fontSize: 13,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: RADII.sm,
    backgroundColor: '#28231F',
    borderWidth: 1,
    borderColor: '#3D352E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  navBtn: {
    position: 'absolute',
    zIndex: 10,
    width: 42,
    height: 42,
    borderRadius: RADII.sm,
    backgroundColor: 'rgba(30, 26, 23, 0.88)',
    borderWidth: 1,
    borderColor: '#4A4038',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLeft: {
    left: 8,
  },
  navRight: {
    right: 8,
  },
});
