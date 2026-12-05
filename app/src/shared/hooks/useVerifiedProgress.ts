// Verified progress is Playground's. It is read from Playground's get_progress RPC for the signed-in
// account and never computed here. Without sign-in or configuration there are no numbers, not zeros.
import {useEffect, useRef, useState} from 'react';
import {useIdentity} from '../../plugs/identity';
import {playground} from '../../plugs/playground-auth';
import {parseProgress, type VerifiedProgressData} from '../../plugs/community';
export type Progress = {verifiedXp: number; rank: string; badges: string[]; completedCount: number; activeCount: number};
export type VerifiedProgress = VerifiedProgressData;
export function useVerifiedProgress(): {data: VerifiedProgress | null; error: string; connected: boolean; signedIn: boolean} {
  const {session} = useIdentity();
  const uid = session?.user.id ?? null;
  const [data, setData] = useState<VerifiedProgress | null>(null);
  const [error, setError] = useState('');
  const generation = useRef(0);
  useEffect(() => {
    const token = ++generation.current;
    setData(null); setError('');
    if (!playground || !uid) return;
    void Promise.resolve(playground.rpc('get_progress')).then(({data: raw, error: e}) => {
      if (token !== generation.current) return;
      const parsed = e ? null : parseProgress(raw);
      setData(parsed); setError(parsed ? '' : 'Verified progress unavailable');
    }, () => { if (token === generation.current) setError('Verified progress unavailable'); });
    return () => { generation.current++; };
  }, [uid]);
  return {data, error, connected: Boolean(playground && uid && data), signedIn: Boolean(session)};
}
