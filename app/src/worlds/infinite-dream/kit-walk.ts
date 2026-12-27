// The dream on the movement kit (src/movement): its floors, and how its camera stays clear of the big roots. Pure numbers.
import type {Place as Floor} from '../../movement/index.mjs';

/** A step this high was always walked up here (stones, bridge ends): it is taken in a few small ones. Under a bridge the bridge is no floor. */
const HIGH = 1.3, LIFT = .4;
export function floorOf(place: () => {height: (x: number, z: number, y?: number) => number}, out: (x: number, z: number) => {x: number; z: number}): Floor {
  return {
    ground: (x, z, y) => { const h = place().height(x, z, y); if (h - y <= LIFT) return h; return h - y <= HIGH ? y + LIFT : place().height(x, z, -1e3) <= y + LIFT ? place().height(x, z, -1e3) : h; },
    move: (from, by) => { const q = out(from.x + by.x, from.z + by.z); return {x: q.x - from.x, z: q.z - from.z}; },
  };
}

/** How far from the traveller's head the camera may stand on the line to where it wants to be: 0 to 1. Big roots end the line. */
export function clearTo(from: {x: number; y: number; z: number}, to: {x: number; y: number; z: number}, over: readonly {x: number; y: number; z: number; r: number}[], room = .3): number {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, l2 = dx * dx + dy * dy + dz * dz; if (!over.length || l2 < 1e-6) return 1; let best = 1;
  for (const s of over) {
    const ox = s.x - from.x, oy = s.y - from.y, oz = s.z - from.z, r = s.r + room, b = ox * dx + oy * dy + oz * dz, c = ox * ox + oy * oy + oz * oz - r * r; if (c < 0 || b <= 0) continue; // the head itself is inside: it decides nothing
    const q = b * b - l2 * c; if (q <= 0) continue; const t = (b - Math.sqrt(q)) / l2; if (t < best) best = t;
  }
  return Math.max(.12, best);
}
