import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import i18n from '@/i18n';
import {
  getFirebaseAuth,
  inspectUserClaims,
  isFirebaseConfigured,
  loginWithEmail,
  logoutFirebase,
  onIdTokenChanged,
  type User,
} from '@/lib/firebase';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import type { AppRole, StaffProfile } from '@/types/database';

export type AuthErrorCode = 'missingClaim' | 'inactiveProfile' | 'notConfigured' | null;

export interface AuthContextValue {
  user: User | null;
  profile: StaffProfile | null;
  appRole: AppRole | null;
  hasAuthenticatedClaim: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  isConfigured: boolean;
  authError: AuthErrorCode;
  signIn: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const isConfigured = isFirebaseConfigured && isSupabaseConfigured;
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<StaffProfile | null>(null);
  const [hasAuthenticatedClaim, setHasAuthenticatedClaim] = useState(false);
  const [isLoading, setIsLoading] = useState(isConfigured);
  const [authError, setAuthError] = useState<AuthErrorCode>(isConfigured ? null : 'notConfigured');
  const lastUidRef = useRef<string | null>(null);

  const clearQueryCache = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
  }, [queryClient]);

  const fetchStaffProfile = useCallback(async (firebaseUser: User) => {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('staff_profiles')
      .select('firebase_uid, full_name, email, app_role, preferred_lang, is_active, created_at')
      .eq('firebase_uid', firebaseUser.uid)
      .maybeSingle();

    if (error) {
      console.error('[Auth] Failed to load staff_profiles row:', error.code, error.message);
      setProfile(null);
      setAuthError('inactiveProfile');
      await clearQueryCache();
      return;
    }

    if (!data || !data.is_active) {
      setProfile(null);
      setAuthError('inactiveProfile');
      await clearQueryCache();
      return;
    }

    const staff = data as StaffProfile;
    setProfile(staff);
    setAuthError(null);

    if (staff.preferred_lang && staff.preferred_lang !== i18n.language) {
      void i18n.changeLanguage(staff.preferred_lang);
    }
  }, [clearQueryCache]);

  useEffect(() => {
    if (!isConfigured) {
      setIsLoading(false);
      setAuthError('notConfigured');
      return;
    }

    const auth = getFirebaseAuth();
    const unsubscribe = onIdTokenChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        lastUidRef.current = null;
        setUser(null);
        setProfile(null);
        setHasAuthenticatedClaim(false);
        setAuthError(null);
        await clearQueryCache();
        setIsLoading(false);
        return;
      }

      if (lastUidRef.current && lastUidRef.current !== firebaseUser.uid) {
        await clearQueryCache();
      }
      lastUidRef.current = firebaseUser.uid;

      setIsLoading(true);
      setUser(firebaseUser);
      try {
        const claims = await inspectUserClaims(firebaseUser, false);
        setHasAuthenticatedClaim(claims.hasAuthenticatedClaim);

        if (!claims.hasAuthenticatedClaim) {
          setProfile(null);
          setAuthError('missingClaim');
          await clearQueryCache();
          setIsLoading(false);
          return;
        }

        await fetchStaffProfile(firebaseUser);
      } catch {
        setProfile(null);
        setAuthError('inactiveProfile');
        await clearQueryCache();
      } finally {
        setIsLoading(false);
      }
    });

    return () => unsubscribe();
  }, [clearQueryCache, fetchStaffProfile, isConfigured]);

  const signIn = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      if (!isConfigured) {
        setAuthError('notConfigured');
        throw new Error('notConfigured');
      }
      setAuthError(null);
      await loginWithEmail(email, password, rememberMe);
    },
    [isConfigured]
  );

  const signOut = useCallback(async () => {
    lastUidRef.current = null;
    await logoutFirebase();
    setUser(null);
    setProfile(null);
    setHasAuthenticatedClaim(false);
    setAuthError(null);
    await clearQueryCache();
  }, [clearQueryCache]);

  const refreshProfile = useCallback(async () => {
    if (user && hasAuthenticatedClaim) {
      await fetchStaffProfile(user);
    }
  }, [fetchStaffProfile, hasAuthenticatedClaim, user]);

  const isAuthenticated = Boolean(user && hasAuthenticatedClaim && profile && profile.is_active);
  const appRole = profile?.app_role ?? null;

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      appRole,
      hasAuthenticatedClaim,
      isLoading,
      isAuthenticated,
      isConfigured,
      authError,
      signIn,
      signOut,
      refreshProfile,
    }),
    [
      appRole,
      authError,
      hasAuthenticatedClaim,
      isAuthenticated,
      isConfigured,
      isLoading,
      profile,
      refreshProfile,
      signIn,
      signOut,
      user,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
