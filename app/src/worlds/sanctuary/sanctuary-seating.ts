import type {Point,SanctuaryManifest} from './sanctuary';

// Places to rest in the village, generated with the Sanctuary model (manifest `seats`). Each maps
// to a standard character clip, so any character from the shared kit can sit or meditate there.
export type SeatAction = 'Sit' | 'Meditation';
export type Seat = Point & {id: string; label: string; action: SeatAction};
export const SEAT_RANGE = 1.4;

export function nearestSeat(m: SanctuaryManifest, p: Point, range = SEAT_RANGE): Seat | undefined {
  let best: Seat | undefined, bestD = range;
  for (const s of m.seats ?? []) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d <= bestD) { best = s; bestD = d; } }
  return best;
}
