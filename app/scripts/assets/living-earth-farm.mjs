// Regenerative plots for the game, near the area the map calls the regenerative farm. They are places in a game: none is
// a site on the ranch, a plan or a permission. Chosen by the same level-ground rule as the garden, clear of every map
// footprint, and well away from the ceremonial proposal (nothing is ever placed there) and from the conservation area.
import {levelSpot} from './living-earth-pack.mjs';
/** Ids and radii match src/worlds/living-earth/nature/plots.ts. */
export const FARM = [['orchard', 17], ['field', 14], ['forest', 13], ['herbs', 9]];
/** Metres kept clear around the points in `keep`. */
export const KEEP = 280;
/** `near`: the farm area. `keep`: points to stay away from. `channels`: drainage lines as [x, z] points; the restoration ground lies beside one and is never levelled. */
export function farmSites({height, footprints, taken, channels, near, keep}) {
  const sites = [], held = [...taken, ...keep.map((k) => ({x: k.x, z: k.z, r: KEEP}))];
  for (const [id, r] of FARM) {
    const at = sites[0] ?? near, s = levelSpot({height, footprints, near: at, min: sites.length ? 24 : 30, max: 340, clear: 5, radius: r, taken: held});
    held.push(s); sites.push({id, ...s});
  }
  const r = 14, home = sites[0]; let best = null;
  for (const c of channels) for (let i = 1; i < c.length; i++) {
    const [ax, az] = c[i - 1], [bx, bz] = c[i], l = Math.hypot(bx - ax, bz - az); if (l < 1) continue;
    for (const side of [-1, 1]) {
      const x = (ax + bx) / 2 - (bz - az) / l * side * (r + 4), z = (az + bz) / 2 + (bx - ax) / l * side * (r + 4), d = Math.hypot(x - home.x, z - home.z);
      if (d > 700 || footprints.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + r + 6) || held.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + r + 6)) continue;
      const hs = [[-r, -r], [r, -r], [-r, r], [r, r], [0, 0]].map(([p, q]) => height(x + p, z + q)), rise = Math.max(...hs) - Math.min(...hs);
      if (!Number.isFinite(rise) || rise > 7) continue; const cost = d + rise * 25; if (!best || cost < best.cost) best = {x, z, cost};
    }
  }
  if (!best) throw Error('No ground beside a drainage line for the restoration plot');
  return [...sites, {id: 'restore', x: Math.round(best.x), z: Math.round(best.z), r, pad: null}];
}
