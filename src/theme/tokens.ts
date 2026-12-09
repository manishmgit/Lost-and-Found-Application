import { ThemeMode } from '../types/models';

export interface ThemeColors {
  mode: ThemeMode;
  background: string;
  card: string;
  panel: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  accent: string;
  accentTextOnFill: string;
  accentTint: string;
  resolvedBg: string;
  resolvedText: string;
  resolvedBorder: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
  warningBg: string;
  warningText: string;
  warningBorder: string;
  overlayScrim: string;
}

export const LIGHT_COLORS: ThemeColors = {
  mode: 'light',
  background: '#FAF8F5',
  card: '#FFFFFF',
  panel: '#F1ECE6',
  textPrimary: '#1C1917',
  textSecondary: '#57534E',
  border: '#E4DDD5',
  accent: '#A0522D',
  accentTextOnFill: '#FFFFFF',
  accentTint: '#F6EAE3',
  resolvedBg: '#EDF3EE',
  resolvedText: '#2E5A36',
  resolvedBorder: '#CFE0D2',
  danger: '#B33225',
  dangerBg: '#FCEEEB',
  dangerBorder: '#F2C8C2',
  warningBg: '#FBF3E4',
  warningText: '#7C4D12',
  warningBorder: '#EAD5B0',
  overlayScrim: 'rgba(28, 25, 23, 0.56)',
};

export const DARK_COLORS: ThemeColors = {
  mode: 'dark',
  background: '#141210',
  card: '#1E1A17',
  panel: '#28231F',
  textPrimary: '#F5F2EE',
  textSecondary: '#A8A29E',
  border: '#342E29',
  accent: '#C97A53',
  accentTextOnFill: '#141210',
  accentTint: '#2E2119',
  resolvedBg: '#1D291F',
  resolvedText: '#8CC496',
  resolvedBorder: '#2D4131',
  danger: '#E37468',
  dangerBg: '#2C1B19',
  dangerBorder: '#4F2D29',
  warningBg: '#2C2316',
  warningText: '#E2B46E',
  warningBorder: '#4B3B22',
  overlayScrim: 'rgba(10, 9, 8, 0.72)',
};

export const FONTS = {
  regular: 'IBMPlexSans_400Regular',
  medium: 'IBMPlexSans_500Medium',
  semiBold: 'IBMPlexSans_600SemiBold',
  bold: 'IBMPlexSans_700Bold',
} as const;

export const RADII = {
  xs: 4,
  sm: 6,
  md: 8,
} as const;

export function getThemeColors(mode: ThemeMode): ThemeColors {
  return mode === 'dark' ? DARK_COLORS : LIGHT_COLORS;
}
