import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const rawSupabaseUrl =
  typeof process !== 'undefined' && process.env
    ? process.env.EXPO_PUBLIC_SUPABASE_URL
    : '';
const rawSupabaseAnonKey =
  typeof process !== 'undefined' && process.env
    ? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
    : '';

const supabaseUrl = (rawSupabaseUrl || '').trim();
const supabaseAnonKey = (rawSupabaseAnonKey || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    (supabaseUrl.startsWith('https://') || supabaseUrl.startsWith('http://'))
);

let clientInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) {
    return null;
  }
  if (clientInstance) {
    return clientInstance;
  }

  clientInstance = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: Platform.OS === 'web' ? undefined : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: Platform.OS === 'web',
    },
  });

  return clientInstance;
}
