// Plug 1 — Sign in with Playground.
// Lemuria Worlds trusts the Playground account. It needs only Playground's public project URL and
// publishable (anon) key; nothing secret ever reaches this app. Tokens never travel in URLs we build.
import {createClient, type SupabaseClient} from '@supabase/supabase-js';

export type PlugConfig = {url: string; publicKey: string; playgroundOrigin: string | null};

// Navigation is independently configurable; a guest return link must not require a database.
export function readPlaygroundOrigin(env: Record<string, string | undefined>): string | null {
  const raw = env.VITE_PLAYGROUND_ORIGIN?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' && parsed.origin === raw && !parsed.username && !parsed.password) return parsed.origin;
  } catch { /* invalid origin */ }
  throw Error('VITE_PLAYGROUND_ORIGIN must be an https origin');
}
export const playgroundOrigin = readPlaygroundOrigin(import.meta.env as Record<string, string | undefined>);
export function readPlugConfig(env: Record<string, string | undefined>): PlugConfig | null {
  const url = env.VITE_PLAYGROUND_SUPABASE_URL?.trim();
  const publicKey = env.VITE_PLAYGROUND_SUPABASE_ANON_KEY?.trim();
  if (!url || !publicKey) return null;
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) throw Error('VITE_PLAYGROUND_SUPABASE_URL must be an https://<ref>.supabase.co URL');
  // Legacy Supabase keys are JWTs: the privileged role is base64url-encoded,
  // so searching the raw string for "service_role" cannot detect a secret key.
  // This checks key type only; Supabase verifies signatures and authorization.
  if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(publicKey)) {
    try {
      const parts = publicKey.split('.');
      if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) throw Error();
      const claims = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (claims?.role !== 'anon') throw Error();
    } catch { throw Error('Only the publishable key may be used in the browser'); }
  }
  const origin = readPlaygroundOrigin(env);
  return {url, publicKey, playgroundOrigin: origin};
}

export const plugConfig = readPlugConfig(import.meta.env as Record<string, string | undefined>);
export const playground: SupabaseClient | null = plugConfig
  ? createClient(plugConfig.url, plugConfig.publicKey, {auth: {persistSession: true, detectSessionInUrl: true, flowType: 'pkce'}})
  : null;

/** Only same-origin paths may be used as a return target after sign-in. */
export function safeReturnPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || /[\r\n]/.test(raw)) return '/';
  return raw.slice(0, 200);
}

export async function sendSignInLink(email: string, returnPath: string) {
  if (!playground) throw Error('Sign in with Playground is not configured for this deployment');
  const clean = email.trim();
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(clean)) throw Error('Enter a valid email address');
  const redirectTo = window.location.origin + '/auth/callback?next=' + encodeURIComponent(safeReturnPath(returnPath));
  const {error} = await playground.auth.signInWithOtp({email: clean, options: {emailRedirectTo: redirectTo, shouldCreateUser: false}});
  if (error) throw Error(error.message);
}
