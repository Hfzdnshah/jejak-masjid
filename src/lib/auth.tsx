import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import * as Linking from 'expo-linking';
import { AppState } from 'react-native';

import type { Pair } from './i18n';
import { T } from './i18n';
import { cloudEnabled, supabase } from './supabase';

export type Profile = { id: string; username: string; display_name: string | null };

type Auth = {
  ready: boolean;
  session: Session | null;
  profile: Profile | null; // null until the user picks a username
  signUp: (email: string, password: string) => Promise<Pair | null>; // returns an error message or null
  signIn: (email: string, password: string) => Promise<Pair | null>;
  sendCode: (email: string) => Promise<Pair | null>;
  verifyCode: (email: string, code: string) => Promise<Pair | null>;
  createProfile: (username: string, displayName: string) => Promise<Pair | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!cloudEnabled);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    const { data } = await supabase
      .from('profiles')
      .select('id, username, display_name')
      .eq('id', userId)
      .maybeSingle();
    setProfile(data ?? null);
  }, []);

  useEffect(() => {
    if (!cloudEnabled) return;
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session) await loadProfile(data.session.user.id);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (s) loadProfile(s.user.id);
      else setProfile(null);
    });
    // Refresh the login token only while the app is open.
    const appState = AppState.addEventListener('change', (st) => {
      if (st === 'active') supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });
    return () => {
      sub.subscription.unsubscribe();
      appState.remove();
    };
  }, [loadProfile]);

  const sendCode = useCallback(async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        // The email's sign-in link reopens the app on this screen (allowed in Supabase: URL Configuration).
        emailRedirectTo: Linking.createURL('auth-callback'),
      },
    });
    return error ? ([error.message, 'Tidak dapat menghantar kod. Cuba lagi sebentar.'] as Pair) : null;
  }, []);

  // Email + password: no emails are sent when "Confirm email" is off in Supabase,
  // so there are no email limits and no jumping between apps.
  const signUp = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      if (/already registered|already exists/i.test(error.message)) return T.emailTaken;
      if (/rate limit/i.test(error.message)) return T.tooMany;
      return [error.message, error.message] as Pair;
    }
    if (!data.session) return T.confirmEmailOn;
    return null;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) return null;
    if (/rate limit|too many/i.test(error.message)) return T.tooMany;
    return T.wrongPassword;
  }, []);

  const verifyCode = useCallback(async (email: string, code: string) => {
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
    return error ? T.wrongCode : null;
  }, []);

  const createProfile = useCallback(
    async (username: string, displayName: string) => {
      if (!session) return T.signInFirst;
      const { error } = await supabase.from('profiles').insert({
        id: session.user.id,
        username,
        display_name: displayName || null,
        accepted_terms_at: new Date().toISOString(),
      });
      if (error) return error.code === '23505' ? T.usernameTaken : ([error.message, 'Ralat semasa menyimpan profil.'] as Pair);
      await loadProfile(session.user.id);
      return null;
    },
    [session, loadProfile],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  const value = useMemo(
    () => ({ ready, session, profile, signUp, signIn, sendCode, verifyCode, createProfile, signOut }),
    [ready, session, profile, signUp, signIn, sendCode, verifyCode, createProfile, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): Auth {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
