export type PublicEnv = Readonly<Record<string, string | undefined>>;
export type RuntimeConfig = { mode: 'preview' | 'development' | 'staging' | 'production'; backend: { url: string; publicKey: string } | null; financePages: boolean };
export function readRuntimeConfig(env: PublicEnv): RuntimeConfig {
  const mode = env.VITE_APP_ENV || 'preview';
  if (mode !== 'preview' && mode !== 'development' && mode !== 'staging' && mode !== 'production') throw new Error('Invalid VITE_APP_ENV');
  const url = env.VITE_SUPABASE_URL?.trim() || '';
  const publicKey = env.VITE_SUPABASE_ANON_KEY?.trim() || '';
  if (Boolean(url) !== Boolean(publicKey)) throw new Error('Configure both public Supabase variables or neither');
  if (url) {
    const parsed = new URL(url);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname);
    if (parsed.username || parsed.password || parsed.search || parsed.hash || (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:'))) throw new Error('Invalid public Supabase URL');
    if (!publicKey.startsWith('sb_publishable_')) {
      try {
        const payload = publicKey.split('.')[1];
        const claims = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
        if (claims.role !== 'anon') throw new Error();
      } catch { throw new Error('Only public Supabase keys are allowed'); }
    }
  }
  return { mode, backend: url ? { url, publicKey } : null, financePages: env.VITE_ENABLE_FINANCE_PAGES !== 'false' };
}
