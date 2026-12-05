import {useCallback, useEffect, useRef, useState} from 'react';
import {playground} from './playground-auth';
import {useIdentity} from './identity';
import {emptyCommunity, loadCommunity, setMembership, type CommunityClient, type CommunityState} from './community';

const client = playground as unknown as CommunityClient | null;

/** Lemuria's community state for the signed-in account. Responses for a previous account are dropped. */
export function useCommunity() {
  const {session} = useIdentity();
  const uid = session?.user.id ?? null;
  const [state, setState] = useState<CommunityState>(() => emptyCommunity(client ? 'signed-out' : 'unconfigured'));
  const [loading, setLoading] = useState(Boolean(client));
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const generation = useRef(0);
  const refresh = useCallback(async () => {
    const token = ++generation.current;
    setLoading(true);
    try {
      const next = await loadCommunity(client, uid);
      if (token === generation.current) setState(next);
    } catch {
      if (token === generation.current) setState({...emptyCommunity(uid ? 'unavailable' : 'signed-out'), errors: ['Playground unavailable. Solo exploration still works.']});
    } finally { if (token === generation.current) setLoading(false); }
  }, [uid]);
  useEffect(() => { setState(emptyCommunity(client ? (uid ? 'unavailable' : 'signed-out') : 'unconfigured')); setNotice(''); void refresh(); return () => { generation.current++; }; }, [refresh, uid]);
  async function change(join: boolean) {
    if (!uid || busy) return;
    setBusy(true); setNotice('');
    const ok = await setMembership(client, join).catch(() => false);
    setNotice(ok ? (join ? 'Joined Lemuria on Playground.' : 'Left Lemuria on Playground.') : 'Playground did not confirm the change. Lemuria may not be a verified community yet.');
    setBusy(false);
    await refresh();
  }
  return {...state, loading, busy, notice, refresh, join: () => change(true), leave: () => change(false)};
}
