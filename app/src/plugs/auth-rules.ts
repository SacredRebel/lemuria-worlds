// Pure rules for plug 1 (Sign in with Playground). No network, no import.meta: unit-tested directly.
// Key-type checks are a configuration guard, not authentication. Supabase verifies signatures and
// the database enforces authorization; this file only refuses configurations that must never ship.

export type PlugConfig = {url: string; publicKey: string; playgroundOrigin: string | null};

/** The only hosted Playground project this app may talk to (public project ref, see BLOCKERS P8). */
export const APPROVED_PROJECT_REFS = ['prxxjicrzhfosqggqtup'] as const;
/** Disposable local Supabase stacks used for acceptance tests (never in production builds). */
const LOCAL_URLS = ['http://127.0.0.1:54321', 'http://localhost:54321'];

function decodeClaims(part: string): Record<string, unknown> {
  const padded = part.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (part.length % 4)) % 4);
  const claims = JSON.parse(atob(padded));
  if (!claims || typeof claims !== 'object' || Array.isArray(claims)) throw Error('claims');
  return claims as Record<string, unknown>;
}

export function projectRef(url: string): string | null {
  const m = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/.exec(url);
  return m ? m[1] : null;
}

export function readPlugConfig(env: Record<string, string | undefined> | undefined, mode = env?.VITE_APP_ENV || 'preview'): PlugConfig | null {
  const url = env?.VITE_PLAYGROUND_SUPABASE_URL?.trim() || '';
  const publicKey = env?.VITE_PLAYGROUND_SUPABASE_ANON_KEY?.trim() || '';
  if (!url && !publicKey) return null;
  // Partial configuration fails closed rather than half-enabling sign-in.
  if (!url || !publicKey) throw Error('Configure both VITE_PLAYGROUND_SUPABASE_URL and VITE_PLAYGROUND_SUPABASE_ANON_KEY, or neither');
  const ref = projectRef(url);
  const local = LOCAL_URLS.includes(url) && mode === 'development';
  if (!local && (!ref || !(APPROVED_PROJECT_REFS as readonly string[]).includes(ref))) throw Error('VITE_PLAYGROUND_SUPABASE_URL must be the approved Playground project URL');
  // eslint-disable-next-line no-control-regex -- deliberately strips/refuses control characters (security sanitizer)
  if (/[\s\u0000-\u001f\u007f]/.test(publicKey)) throw Error('Only the publishable key may be used in the browser');
  if (!/^sb_publishable_[A-Za-z0-9_-]{8,}$/.test(publicKey)) {
    try {
      const parts = publicKey.split('.');
      if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) throw Error();
      const claims = decodeClaims(parts[1]);
      if (claims.role !== 'anon') throw Error();
      // Legacy anon keys carry their project ref; a key for another project is a misconfiguration.
      if (!local && claims.ref !== undefined && claims.ref !== ref) throw Error();
      if (!local && claims.ref === undefined) throw Error();
    } catch { throw Error('Only the publishable key may be used in the browser'); }
  }
  const rawOrigin = env?.VITE_PLAYGROUND_ORIGIN?.trim() || null;
  let playgroundOrigin: string | null = null;
  if (rawOrigin) {
    let parsed: URL;
    try { parsed = new URL(rawOrigin); } catch { throw Error('VITE_PLAYGROUND_ORIGIN must be an https origin'); }
    if (parsed.protocol !== 'https:' || parsed.origin !== rawOrigin.replace(/\/$/, '') || parsed.username || parsed.password) throw Error('VITE_PLAYGROUND_ORIGIN must be an https origin');
    playgroundOrigin = parsed.origin;
  }
  return {url, publicKey, playgroundOrigin};
}

/** Routes a sign-in may return to. Auth routes are excluded so a return can never loop. */
const RETURN_ROUTES = ['/', '/sanctuary', '/worlds', '/worlds/future-earth', '/worlds/black-mountain', '/worlds/living-earth', '/worlds/library', '/worlds/village', '/worlds/sacred', '/worlds/masterworks', '/worlds/drawn', '/worlds/estates', '/worlds/residences', '/world-builder', '/portal', '/activities', '/regenerate', '/avatar', '/builder', '/build-future-earth', '/account', '/community'];
const SECRET_PARAMS = /^(code|token|token_hash|access_token|refresh_token|provider_token|error|error_code|error_description|type)$/i;

/** Only allowlisted same-origin app routes may be used as a return target after sign-in. */
export function safeReturnPath(raw: string | null | undefined): string {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 200) return '/';
  // eslint-disable-next-line no-control-regex -- deliberately strips/refuses control characters (security sanitizer)
  if (!raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || /[\u0000-\u001f\u007f\s]/.test(raw)) return '/';
  if (/%(2f|5c|00|0a|0d|09|2e%2e)/i.test(raw)) return '/';
  let url: URL;
  try { url = new URL(raw, 'https://lemuria-worlds.invalid'); } catch { return '/'; }
  if (url.origin !== 'https://lemuria-worlds.invalid' || url.hash) return '/';
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (!RETURN_ROUTES.includes(path) && !/^\/portal\/[a-z-]+$/.test(path)) return '/';
  for (const key of url.searchParams.keys()) if (SECRET_PARAMS.test(key)) return '/';
  return path + url.search;
}

export type PendingFlow = {nonce: string; next: string; at: number};
export const FLOW_KEY = 'lemuria-sign-in-flow-v1';
export const FLOW_TTL_MS = 60 * 60 * 1000;

/** A sign-in callback is honoured only when this browser started a flow recently. */
export function readPendingFlow(raw: string | null, now: number): PendingFlow | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as PendingFlow;
    if (!v || typeof v.nonce !== 'string' || !/^[a-f0-9-]{36}$/.test(v.nonce) || typeof v.at !== 'number' || now - v.at > FLOW_TTL_MS || now < v.at - 60000) return null;
    return {nonce: v.nonce, next: safeReturnPath(v.next), at: v.at};
  } catch { return null; }
}

/** Classifies a callback URL so exactly one exchange owner handles it. */
export type CallbackInput = {code: string | null; error: string | null; flow: string | null};
export type CallbackPlan = {kind: 'exchange'; code: string} | {kind: 'fail'; reason: string};
export function planCallback(input: CallbackInput, pending: PendingFlow | null, used: ReadonlySet<string>): CallbackPlan {
  if (input.error) return {kind: 'fail', reason: 'Playground could not complete sign-in. The link may have expired. Request a new one.'};
  if (!input.code || !/^[A-Za-z0-9_-]{8,512}$/.test(input.code)) return {kind: 'fail', reason: 'This sign-in link is incomplete. Request a new one.'};
  if (used.has(input.code)) return {kind: 'fail', reason: 'This sign-in link was already used. Request a new one.'};
  if (!pending) return {kind: 'fail', reason: 'Open the sign-in link in the same browser where you requested it, or use the 6-digit code instead.'};
  if (input.flow !== pending.nonce) return {kind: 'fail', reason: 'This link belongs to a different sign-in attempt. Use the most recent email.'};
  return {kind: 'exchange', code: input.code};
}

export function validEmail(raw: string): string | null {
  const clean = raw.trim();
  return /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i.test(clean) ? clean : null;
}
export function validCode(raw: string): string | null {
  const clean = raw.replace(/\s+/g, '');
  return /^\d{6,10}$/.test(clean) ? clean : null;
}

/** Local storage keys that hold account-derived data and must not survive sign-out. */
export const ACCOUNT_CACHE_PREFIXES = ['lemuria-account-', 'lemuria-community-'];
