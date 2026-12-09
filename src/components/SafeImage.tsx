import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Image, ImageResizeMode, ImageStyle, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { FONTS, RADII } from '../theme/tokens';

interface SafeImageProps {
  uri: string;
  style?: StyleProp<ImageStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  resizeMode?: ImageResizeMode;
  fallbackLabel?: string;
  compactFallback?: boolean;
}

export function SafeImage({
  uri,
  style,
  containerStyle,
  resizeMode = 'cover',
  fallbackLabel = 'Photo unavailable offline',
  compactFallback = false,
}: SafeImageProps) {
  const { colors } = useTheme();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [uri]);

  if (!uri || hasError) {
    return (
      <View
        style={[
          styles.fallback,
          {
            backgroundColor: colors.panel,
            borderColor: colors.border,
          },
          containerStyle,
        ]}
      >
        <Feather
          name="image"
          size={compactFallback ? 18 : 26}
          color={colors.textSecondary}
        />
        {!compactFallback ? (
          <Text
            style={[
              styles.fallbackText,
              {
                color: colors.textSecondary,
                fontFamily: FONTS.medium,
              },
            ]}
          >
            {fallbackLabel}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <Image
      source={{ uri }}
      style={style}
      resizeMode={resizeMode}
      onError={() => setHasError(true)}
    />
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: RADII.sm,
    padding: 12,
    gap: 6,
  },
  fallbackText: {
    fontSize: 12,
    textAlign: 'left',
  },
});
