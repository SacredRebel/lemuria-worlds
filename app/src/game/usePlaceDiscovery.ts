import {useEffect, useMemo, useState} from 'react';
import {useIdentity} from '../plugs/identity';
import type {ResidenceRoom} from '../worlds/residences/residence-walk';
import {freshDiscovery, nextTourStop, placeRecord, placeSummary, readPlaceProgress, recordVisit, settleDiscovery, updatePlaceProgress, wayfindingLine, withUnsaved, type DiscoveryState, type PlaceProgress, type VisitEvent} from './place-interactions';

/** Room discovery, the next guided-tour stop and a wayfinding line for one place, saved on this device for
 * the signed-in traveller (or the guest scope). Feed it the explorer's status and rooms; it never blocks
 * movement and never awards anything. `announce` is the latest discovery, for a toast or a live region.
 * State is keyed by scope: after an account switch nothing from the previous account is shown, announced or
 * written, even when storage is unavailable or identity arrives late. */
export function usePlaceDiscovery(placeId: string, placeName: string, here: {room: string | null; inside: boolean; level: number}, rooms: readonly ResidenceRoom[], at?: {x: number; z: number}) {
  const {session} = useIdentity();
  const scope = session?.user.id ?? 'guest';
  const [state, setState] = useState<DiscoveryState>(() => freshDiscovery(scope, readPlaceProgress));
  // Until the reset below lands, render this scope's own saved copy rather than the previous scope's state.
  const pending = useMemo(() => (state.scope === scope ? null : freshDiscovery(scope, readPlaceProgress)), [state.scope, scope]);
  const view = pending ?? state;
  useEffect(() => { setState((s) => (s.scope === scope ? s : freshDiscovery(scope, readPlaceProgress))); }, [scope]);
  useEffect(() => {
    if (!rooms.length) return;
    // Write once to the latest saved copy (another tab may have written since); the updater stays pure.
    let written: {progress: PlaceProgress; events: VisitEvent[]} | null = null;
    const ok = updatePlaceProgress(scope, (p) => { const r = recordVisit(withUnsaved(state, scope, p), placeId, here, rooms); written = r; return r.progress; });
    const saved = ok ? written : null;
    setState((s) => settleDiscovery(s, scope, () => saved, placeId, here, rooms, readPlaceProgress));
  }, [scope, placeId, here.room, here.inside, rooms]); // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(() => {
    const summary = placeSummary(view.progress, placeId, rooms);
    const next = nextTourStop(rooms, placeRecord(view.progress, placeId)?.rooms ?? [], {level: here.level, x: at?.x ?? 0, z: at?.z ?? 0});
    return {summary, next, line: wayfindingLine(placeName, summary, next), announce: view.announce, seen: (room: ResidenceRoom) => (placeRecord(view.progress, placeId)?.rooms ?? []).includes(room.name)};
  }, [view, placeId, placeName, rooms, here.level, at?.x, at?.z]);
}
