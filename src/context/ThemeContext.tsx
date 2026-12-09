import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dataBackend } from '../data/backend';
import { getThemeColors, ThemeColors } from '../theme/tokens';
import { ThemeMode } from '../types/models';

interface ThemeContextValue {
  mode: ThemeMode;
  colors: ThemeColors;
  isLoaded: boolean;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    dataBackend
      .getThemePreference()
      .then((saved) => {
        if (active) {
          setMode(saved);
          setIsLoaded(true);
        }
      })
      .catch(() => {
        if (active) {
          setIsLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const setThemeMode = useCallback(async (nextMode: ThemeMode) => {
    setMode(nextMode);
    await dataBackend.setThemePreference(nextMode);
  }, []);

  const toggleTheme = useCallback(async () => {
    const nextMode: ThemeMode = mode === 'light' ? 'dark' : 'light';
    setMode(nextMode);
    await dataBackend.setThemePreference(nextMode);
  }, [mode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      colors: getThemeColors(mode),
      isLoaded,
      setThemeMode,
      toggleTheme,
    }),
    [mode, isLoaded, setThemeMode, toggleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
