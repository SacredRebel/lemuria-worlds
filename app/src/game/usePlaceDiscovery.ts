import {useEffect, useMemo, useState} from 'react';
import {useIdentity} from '../plugs/identity';
import type {ResidenceRoom} from '../worlds/residences/residence-walk';
import {nextTourStop, placeSummary, readPlaceProgress, recordVisit, updatePlaceProgress, wayfindingLine, type PlaceProgress, type VisitEvent} from './place-interactions';

/** Room discovery, the next guided-tour stop and a wayfinding line for one place, saved on this device for
 * the signed-in traveller (or the guest scope). Feed it the explorer's status and rooms; it never blocks
 * movement and never awards anything. `announce` is the latest discovery, for a toast or a live region. */
export function usePlaceDiscovery(placeId: string, placeName: string, here: {room: string | null; inside: boolean; level: number}, rooms: readonly ResidenceRoom[], at?: {x: number; z: number}) {
  const {session} = useIdentity();
  const scope = session?.user.id ?? 'guest';
  const [progress, setProgress] = useState<PlaceProgress>(() => readPlaceProgress(scope));
  const [announce, setAnnounce] = useState<VisitEvent | null>(null);
  useEffect(() => { setProgress(readPlaceProgress(scope)); setAnnounce(null); }, [scope]);
  useEffect(() => {
    if (!rooms.length) return;
    let events: VisitEvent[] = [];
    // Change the latest saved copy (another tab may have written since), then mirror it here.
    const saved = updatePlaceProgress(scope, (p) => { const r = recordVisit(p, placeId, here, rooms); events = r.events; return r.progress; });
    if (!saved) { const r = recordVisit(progress, placeId, here, rooms); events = r.events; if (r.progress !== progress) setProgress(r.progress); }
    else if (events.length) setProgress(readPlaceProgress(scope));
    if (events.length) setAnnounce(events[events.length - 1]);
  }, [scope, placeId, here.room, here.inside, rooms]); // eslint-disable-line react-hooks/exhaustive-deps
  return useMemo(() => {
    const summary = placeSummary(progress, placeId, rooms);
    const next = nextTourStop(rooms, progress[placeId]?.rooms ?? [], {level: here.level, x: at?.x ?? 0, z: at?.z ?? 0});
    return {summary, next, line: wayfindingLine(placeName, summary, next), announce};
  }, [progress, placeId, placeName, rooms, here.level, at?.x, at?.z, announce]);
}
