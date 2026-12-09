import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { dataBackend, isSupabaseConfigured } from '../data/backend';
import { getSupabaseClient } from '../data/supabaseClient';
import { UserProfile } from '../types/models';

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isSupabaseMode: boolean;
  signIn: (email: string, password: string) => Promise<UserProfile>;
  signUp: (email: string, password: string, username: string) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  checkUsernameAvailable: (username: string) => Promise<boolean>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const current = await dataBackend.getCurrentSessionUser();
      setUser(current);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();

    if (isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data } = supabase.auth.onAuthStateChange((_event, session) => {
          if (!session) {
            setUser(null);
            setIsLoading(false);
          } else {
            void refreshSession();
          }
        });
        return () => {
          data.subscription.unsubscribe();
        };
      }
    }
    return undefined;
  }, [refreshSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    const loggedIn = await dataBackend.signIn({ email, password });
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const signUp = useCallback(async (email: string, password: string, username: string) => {
    const created = await dataBackend.signUp({ email, password, username });
    setUser(created);
    return created;
  }, []);

  const signOut = useCallback(async () => {
    await dataBackend.signOut();
    setUser(null);
  }, []);

  const checkUsernameAvailable = useCallback(async (username: string) => {
    return dataBackend.checkUsernameAvailable(username);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isSupabaseMode: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      checkUsernameAvailable,
      refreshSession,
    }),
    [user, isLoading, signIn, signUp, signOut, checkUsernameAvailable, refreshSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
