// Small level spots around the village for the game's community projects. They are places in a game: none is a site on
// the ranch, a plan or a permission. Chosen by the same level-ground rule as the garden, clear of every map footprint.
import {levelSpot} from './living-earth-pack.mjs';
/** Community projects and the shared frame, with the ground each needs. Ids match src/worlds/living-earth/civic.ts. */
export const CIVIC = [['commons', 7], ['open-kitchen', 5], ['rain-tanks', 5], ['solar-roof', 5], ['battery', 4], ['seed-library', 4], ['makers', 5], ['earth-home', 7], ['reed-bed', 5], ['food-forest', 8], ['hedgerow', 6]];
/** `channels`: drainage lines as [x, z] points. The planted water line stands on the nearest one and is never levelled. */
export function civicSites({height, footprints, taken, channels}) {
  const sites = [], held = [...taken];
  let line = null;
  for (const c of channels) for (const [x, z] of c) {
    const d = Math.hypot(x, z);
    if (d < 60 || footprints.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + 12) || taken.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + 12)) continue;
    if (!line || d < line.d) line = {x, z, d, c};
  }
  if (!line) throw Error('No drainage line near the village');
  const i = line.c.findIndex(([x, z]) => x === line.x && z === line.z), a = line.c[Math.max(0, i - 1)], b = line.c[Math.min(line.c.length - 1, i + 1)];
  const creek = {id: 'creek', x: line.x, z: line.z, r: 6, pad: null, yaw: Math.round(Math.atan2(b[0] - a[0], b[1] - a[1]) * 1000) / 1000};
  held.push(creek);
  for (const [id, r] of CIVIC) {
    const s = levelSpot({height, footprints, near: {x: 0, z: 0}, min: 24, max: 150, clear: 4, radius: r, taken: held});
    held.push(s); sites.push({id, ...s, yaw: Math.round(Math.atan2(-s.x, -s.z) * 1000) / 1000});
  }
  return [...sites, creek];
}
