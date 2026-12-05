import type { Session, User } from '@supabase/supabase-js';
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
import { supabase } from '@/lib/supabase';
import type { AdminRole, IdentityProfile, Profile, VerificationRequest } from '@/lib/types';

interface AuthContextValue {
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  identity: IdentityProfile | null;
  verification: VerificationRequest | null;
  adminRole: AdminRole | null;
  isAdmin: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, meta?: { first_name?: string; last_name?: string }) => Promise<{ needsEmailConfirm: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refresh: () => Promise<void>;
  displayName: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [identity, setIdentity] = useState<IdentityProfile | null>(null);
  const [verification, setVerification] = useState<VerificationRequest | null>(null);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const mounted = useRef(true);

  const loadUserData = useCallback(async (uid: string) => {
    const [profileRes, identityRes, verificationRes, adminRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase.from('identity_profiles').select('*').eq('user_id', uid).maybeSingle(),
      supabase
        .from('verification_requests')
        .select('*')
        .eq('user_id', uid)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase.from('admin_roles').select('role').eq('user_id', uid).maybeSingle(),
    ]);
    if (!mounted.current) return;
    setProfile((profileRes.data as Profile) ?? null);
    setIdentity((identityRes.data as IdentityProfile) ?? null);
    setVerification((verificationRes.data as VerificationRequest) ?? null);
    setAdminRole(((adminRes.data as { role?: AdminRole } | null)?.role as AdminRole) ?? null);
  }, []);

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;

    const bootstrap = async () => {
      const { data } = await supabase.auth.getSession();
      if (cancelled) return;
      setSession(data.session);
      if (data.session?.user) await loadUserData(data.session.user.id);
      setLoading(false);
    };
    bootstrap();

    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        // Defer to avoid deadlocks inside the auth callback
        setTimeout(() => loadUserData(nextSession.user.id), 0);
      } else {
        setProfile(null);
        setIdentity(null);
        setVerification(null);
        setAdminRole(null);
      }
      if (event === 'SIGNED_OUT') setLoading(false);
    });

    return () => {
      cancelled = true;
      mounted.current = false;
      sub.subscription.unsubscribe();
    };
  }, [loadUserData]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, meta?: { first_name?: string; last_name?: string }) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: meta ?? {},
          emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
        },
      });
      if (error) throw error;
      return { needsEmailConfirm: !data.session };
    },
    [],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setIdentity(null);
    setVerification(null);
    setAdminRole(null);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}auth?mode=reset`,
    });
    if (error) throw error;
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    setSession(data.session);
    if (data.session?.user) await loadUserData(data.session.user.id);
  }, [loadUserData]);

  // A review decision can happen in another tab (or while this one is open), so
  // re-read the profile when the window regains focus instead of asking the user
  // for a hard refresh.
  useEffect(() => {
    let last = 0;
    const reload = () => {
      const now = Date.now();
      if (now - last < 5000) return;
      last = now;
      void refresh();
    };
    const onVisible = () => {
      if (!document.hidden) reload();
    };
    window.addEventListener('focus', reload);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', reload);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  const displayName = useMemo(() => {
    const name = [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim();
    if (name) return name;
    return session?.user?.email?.split('@')[0] ?? 'کاربر پیمانو';
  }, [profile, session]);

  const value: AuthContextValue = {
    loading,
    session,
    user: session?.user ?? null,
    profile,
    identity,
    verification,
    adminRole,
    isAdmin: Boolean(adminRole),
    signIn,
    signUp,
    signOut,
    resetPassword,
    refresh,
    displayName,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
