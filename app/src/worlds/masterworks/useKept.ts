// What a traveller found in the masterworks: read for the signed-in account or the guest, written on every find. The
// account's own copy travels through the existing game save (plugs/account-save.tsx), which reads the place record.
import {useCallback, useMemo, useRef, useState} from 'react';
import {useIdentity} from '../../plugs/identity';
import {useAccountSave} from '../../plugs/account-save';
import {readPlaceProgress} from '../../game/place-interactions';
import {change, decodeKept, keep, keptKey, withAccount, type Change, type Kept} from './sanctuary';
import type {Space} from './spaces';

const NONE: readonly Space[] = [];
const read = (scope: string) => { try { return decodeKept(localStorage.getItem(keptKey(scope))); } catch { return decodeKept(null); } };
export type Keeper = {scope: string; kept: Kept; /** False once this browser refused to save: finds then last until the page closes. */ saving: boolean; mark: (slug: string, c: Change) => void};
export function useKept(spaces: readonly Space[] = NONE): Keeper {
  const {session} = useIdentity(), scope = session?.user.id ?? 'guest', {revision} = useAccountSave(), [turn, setTurn] = useState(0);
  // Only when storage refuses a write, and only for the scope it belongs to: one account's finds never show for another.
  const memory = useRef<{scope: string; kept: Kept} | null>(null);
  const kept = useMemo(() => withAccount(memory.current?.scope === scope ? memory.current.kept : read(scope), readPlaceProgress(scope), spaces), [scope, revision, turn, spaces]); // eslint-disable-line react-hooks/exhaustive-deps
  const now = useRef(kept); now.current = kept;
  const mark = useCallback((slug: string, c: Change) => { if (!keep(scope, slug, c, spaces)) memory.current = {scope, kept: change(now.current, slug, c)}; setTurn((n) => n + 1); }, [scope, spaces]);
  return {scope, kept, saving: memory.current?.scope !== scope, mark};
}
