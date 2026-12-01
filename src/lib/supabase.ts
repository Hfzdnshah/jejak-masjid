import './cryptoPolyfill'; // must load before Supabase: gives it SHA-256 for sign-in links
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** False until the .env file is filled in; the app then works offline only. */
export const cloudEnabled = Boolean(url && key && !url.includes('YOUR-PROJECT'));

export const supabase = createClient(url || 'https://placeholder.supabase.co', key || 'placeholder', {
  auth: {
    storage: AsyncStorage as any,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // The emailed sign-in link comes back to the app with a one-time code (PKCE).
    flowType: 'pkce',
  },
});

export const CONTACT_EMAIL = process.env.EXPO_PUBLIC_CONTACT_EMAIL || '';
