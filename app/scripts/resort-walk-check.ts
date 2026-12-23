// Walks every resort building with the game's own walking rules (src/worlds/residences/residence-walk.ts): from the
// arrival point, in at the front door, to every room in turn, and back out. No browser is needed.
// Usage: npx tsx scripts/resort-walk-check.ts [report.json]      (npm run assets first)
import {readFileSync, writeFileSync} from 'node:fs';
import {readInteraction, residenceWorld, restingWalk, roomAt, walkRoute} from '../src/worlds/residences/residence-walk';
import {canWalk} from '../src/worlds/sanctuary/sanctuary';
const root = new URL('../../assets/export/worlds/resort/', import.meta.url), manifest = JSON.parse(readFileSync(new URL('manifest.json', root), 'utf8'));
let bad = 0; const report: unknown[] = [];
for (const a of manifest.assets.filter((v: {lod: number}) => v.lod === 0)) {
  const g = readFileSync(new URL(a.file, root)), ix = readInteraction(JSON.parse(g.subarray(20, 20 + g.readUInt32LE(12)).toString('utf8')))!, w = residenceWorld(ix), [ex, , ez] = ix.markers.entry, missed: string[] = [];
  let state = restingWalk({level: 0, p: {x: ex, z: ez}}), metres = 0;
  if (!canWalk(w.floors[0], {x: ex, z: ez})) missed.push('the arrival point is blocked');
  if (new Set(ix.rooms.map((r) => r.name)).size !== ix.rooms.length) missed.push('two rooms share a name');
  for (const r of [...ix.rooms, null]) {
    const goal = r ? (r.spot ? {level: r.level, p: {x: r.spot[0], z: r.spot[2]}} : null) : {level: 0, p: {x: ex, z: ez}}, label = r ? r.name : 'back outside';
    if (!goal) { missed.push(label + ': no clear standing place'); continue; }
    const walk = walkRoute(w, state, goal, {seconds: 400, run: true});
    for (let i = 1; i < walk.trace.length; i++) metres += Math.hypot(walk.trace[i].x - walk.trace[i - 1].x, walk.trace[i].z - walk.trace[i - 1].z);
    if (!walk.arrived) { missed.push(label + (walk.planned ? ': stopped on the way' : ': no route')); continue; }
    if (r) { const here = roomAt(ix, r.level, walk.state.loco.position)?.name; if (here !== r.name) missed.push(`${label}: ended in ${here}`); }
    state = walk.state;
  }
  bad += missed.length; report.push({id: a.id, rooms: ix.rooms.length, reached: ix.rooms.length - missed.filter((m) => !m.startsWith('back')).length, metres: Math.round(metres), missed});
  console.log(missed.length ? 'FAIL' : 'ok  ', a.id, `${ix.rooms.length} rooms, ${Math.round(metres)} m`, missed.join('; '));
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(report, null, 1));
process.exit(bad ? 1 : 0);
