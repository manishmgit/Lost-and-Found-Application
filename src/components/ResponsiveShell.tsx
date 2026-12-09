import React from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { DesktopSidebar } from './DesktopSidebar';

export function ResponsiveShell({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const { colors } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {isDesktop ? <DesktopSidebar /> : null}
      <View style={[styles.mainArea, { backgroundColor: colors.background }]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
  },
  mainArea: {
    flex: 1,
    alignItems: 'flex-start',
  },
});
