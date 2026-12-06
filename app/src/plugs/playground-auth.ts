// Plug 1 — Sign in with Playground.
// Lemuria Worlds trusts the Playground account. It needs only Playground's public project URL and
// publishable (anon) key; nothing secret ever reaches this app. Tokens never travel in URLs we build.
// This is same-account sign-in (email code or link per origin), not cross-app single sign-on:
// Playground and Lemuria Worlds keep separate browser storage.
import {createClient, type SupabaseClient} from '@supabase/supabase-js';
import {ACCOUNT_CACHE_PREFIXES, FLOW_KEY, readPendingFlow, readPlugConfig, safeReturnPath, validCode, validEmail, type PendingFlow, type PlugConfig} from './auth-rules';

export {readPlugConfig, safeReturnPath};
export type {PlugConfig};// Navigation is independently configurable; a guest return link must not require a database.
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


const env = import.meta.env as Record<string, string | undefined>;
export const plugConfig = readPlugConfig(env, env.VITE_APP_ENV || (import.meta.env.DEV ? 'development' : 'preview'));
// detectSessionInUrl is off: the callback page is the single owner of the PKCE code exchange.
export const playground: SupabaseClient | null = plugConfig
  ? createClient(plugConfig.url, plugConfig.publicKey, {auth: {persistSession: true, detectSessionInUrl: false, flowType: 'pkce', autoRefreshToken: true}})
  : null;

function storage(): Storage | null { try { return window.sessionStorage; } catch { return null; } }
export function beginSignInFlow(returnPath: string): PendingFlow {
  const flow = {nonce: crypto.randomUUID(), next: safeReturnPath(returnPath), at: Date.now()};
  storage()?.setItem(FLOW_KEY, JSON.stringify(flow));
  return flow;
}
export function currentSignInFlow(): PendingFlow | null { return readPendingFlow(storage()?.getItem(FLOW_KEY) ?? null, Date.now()); }
export function endSignInFlow() { storage()?.removeItem(FLOW_KEY); }

export async function sendSignInLink(email: string, returnPath: string) {
  if (!playground) throw Error('Sign in with Playground is not configured for this deployment');
  const clean = validEmail(email);
  if (!clean) throw Error('Enter a valid email address');
  const flow = beginSignInFlow(returnPath);
  // The callback carries only the flow nonce; the return path stays in this browser's session storage.
  const redirectTo = window.location.origin + '/auth/callback?flow=' + flow.nonce;
  const {error} = await playground.auth.signInWithOtp({email: clean, options: {emailRedirectTo: redirectTo, shouldCreateUser: false}});
  if (error) throw Error('Sign-in email could not be sent. Check the address of your invited Playground account.');
}

/** 6-digit email code: needs no redirect URL, so it works before BLOCKERS P4 is done. */
export async function verifyEmailCode(email: string, code: string) {
  if (!playground) throw Error('Sign in with Playground is not configured for this deployment');
  const cleanEmail = validEmail(email), cleanCode = validCode(code);
  if (!cleanEmail || !cleanCode) throw Error('Enter your email and the code from the message');
  const {data, error} = await playground.auth.verifyOtp({email: cleanEmail, token: cleanCode, type: 'email'});
  if (error || !data.session) throw Error('That code is wrong or expired. Request a new one.');
  return data.session;
}

/** Remove account-derived local caches. The solo Higher Self and look stay: they are device preferences. */
export function clearAccountCaches() {
  try {
    for (const store of [window.localStorage, window.sessionStorage]) {
      const keys: string[] = [];
      for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k && ACCOUNT_CACHE_PREFIXES.some(p => k.startsWith(p))) keys.push(k); }
      keys.forEach(k => store.removeItem(k));
    }
  } catch { /* storage unavailable */ }
}

/** Sign out of Lemuria Worlds on this device only. Playground's own session is untouched. */
export async function signOutLocal() {
  clearAccountCaches();
  endSignInFlow();
  if (playground) await playground.auth.signOut({scope: 'local'});
}
