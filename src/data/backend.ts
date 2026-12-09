import { isSupabaseConfigured } from './supabaseClient';
import { localBackend } from './localStore';
import { supabaseBackend } from './supabaseStore';

export const dataBackend = isSupabaseConfigured ? supabaseBackend : localBackend;
export { isSupabaseConfigured };
