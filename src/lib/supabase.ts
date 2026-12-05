import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anon);

/**
 * Only the public (anon / publishable) key ever reaches the browser.
 * Every privileged operation is guarded by Row Level Security and SECURITY DEFINER
 * database functions — never by a key that lives in the bundle.
 */
export const supabase = createClient(url ?? 'https://placeholder.supabase.co', anon ?? 'public-anon-key', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
    storageKey: 'peymano.auth',
  },
  global: { headers: { 'x-application-name': 'peymano' } },
});

export const BUCKETS = {
  identity: 'identity-documents',
  videos: 'verification-videos',
  finalized: 'finalized-contracts',
} as const;
