import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getCurrentFirebaseIdToken } from './firebase';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

let cachedClient: SupabaseClient | null = null;

/**
 * Returns the Supabase client authenticated via Firebase Third-Party Auth JWT.
 * - Fails closed when signed out (`accessToken` returns `null`, and `anon` has ZERO DB grants).
 * - NEVER call `supabase.auth.*` methods on this client — all Auth lives in Firebase.
 */
export function getSupabaseClient(): SupabaseClient {
  if (cachedClient) return cachedClient;
  if (!supabaseUrl || !supabasePublishableKey) {
    throw new Error(
      'Supabase environment variables missing: set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local'
    );
  }

  cachedClient = createClient(supabaseUrl, supabasePublishableKey, {
    accessToken: async () => {
      return getCurrentFirebaseIdToken(false);
    },
  });

  return cachedClient;
}
