// Lemuria Worlds identity: a read-only view of the Playground account (plug 1).
// Profiles are read, never created or changed here; roles are not elevated by this app.
import {createContext, useContext, useEffect, useRef, useState, type ReactNode} from 'react';
import type {Session} from '@supabase/supabase-js';
import {playground, signOutLocal} from './playground-auth';

export type Profile = {id: string; display_name: string; avatar_url: string | null; region: string; public_opt_in: boolean};
type Identity = {session: Session | null; profile: Profile | null; role: string | null; loading: boolean; error: string; refresh: () => Promise<void>; saveAvatar: (url: string | null) => Promise<void>; signOut: () => Promise<void>};
const Context = createContext<Identity | undefined>(undefined);
/** Work to finish while the account is still signed in, such as a last save. Sign-out waits three seconds at most. */
const leaving = new Set<() => Promise<unknown>>();
export function beforeSignOut(work: () => Promise<unknown>) { leaving.add(work); return () => { leaving.delete(work); }; }

export function IdentityProvider({children}: {children: ReactNode}) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(Boolean(playground));
  const [error, setError] = useState('');
  const active = useRef<string | null>(null);
  useEffect(() => {
    if (!playground) return;
    let mounted = true;
    void playground.auth.getSession().then(({data}) => { if (mounted) { setSession(data.session); active.current = data.session?.user.id ?? null; if (!data.session) setLoading(false); } });
    const {data: {subscription}} = playground.auth.onAuthStateChange((_e, s) => {
      if (!mounted) return;
      const next = s?.user.id ?? null;
      if (active.current !== next) { active.current = next; setProfile(null); }
      setSession(s);
      if (!s) setLoading(false);
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, []);
  async function refresh() {
    const uid = active.current;
    if (!playground || !uid) return;
    const {data, error: e} = await playground.from('profiles').select('id,display_name,avatar_url,region,public_opt_in').eq('id', uid).maybeSingle();
    if (active.current !== uid) return;
    if (e) { setError('Playground profile unavailable'); setProfile(null); }
    else { setError(''); setProfile((data as Profile | null) ?? null); }
    setLoading(false);
  }
  useEffect(() => { void refresh(); }, [session?.user.id]);
  async function saveAvatar() { throw Error('Edit your Playground profile on Playground'); }
  // Local sign-out: clear identity first so no in-flight response can repopulate it, then end this device's session.
  async function signOut() {
    await Promise.race([Promise.allSettled([...leaving].map((w) => w())), new Promise((done) => setTimeout(done, 3000))]);
    active.current = null; setProfile(null); setError(''); setSession(null); await signOutLocal();
  }
  return <Context.Provider value={{session, profile, role: session ? 'participant' : null, loading, error, refresh, saveAvatar, signOut}}>{children}</Context.Provider>;
}
export function useIdentity() {
  const v = useContext(Context);
  if (!v) throw Error('IdentityProvider missing');
  return v;
}
