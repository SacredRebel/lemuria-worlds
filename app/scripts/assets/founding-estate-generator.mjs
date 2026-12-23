// The founding estates of the Black Mountain Ranch proposal, compiled from the project's own drawings: every wall,
// door, window, roof plane, room and piece of furniture is where the drawings put it.
// Five one-level estates use the same compiler as the other drawn buildings (assets/source/l61/founding-estates.json);
// the three with two levels and the curved one use storeyed-estate-generator.mjs (storeyed-estates.json).
// DESIGN DRAWINGS ONLY: not surveyed, engineered, approved, placed or entitled.
// Usage: node scripts/assets/founding-estate-generator.mjs [--check]
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {compileDrawn} from './drawn-building-generator.mjs';
import {compileStoreyed, STOREYED} from './storeyed-estate-generator.mjs';

const SOURCE = JSON.parse(readFileSync(new URL('../../../assets/source/l61/founding-estates.json', import.meta.url), 'utf8'));
const covered = new Set(STOREYED.map((b) => b.id));
export const ESTATES = SOURCE.buildings, ESTATES_LEFT = SOURCE.skipped.filter((b) => !covered.has(b.id)), ESTATE_SOURCE = SOURCE.source;
const as = {revision: SOURCE.source.revision, budget: {lod0: {triangles: 14000, drawCalls: 14, bytes: 2_100_000}, lod1: {triangles: 1600, drawCalls: 2, bytes: 180_000}},
  family: {generator: 'Lemuria founding estates v1', provenance: 'compiled from the project\'s own L60 and L61 drawings (founding-estate-generator.mjs)'}};
export const compileEstate = (b, lod) => (covered.has(b.id) ? compileStoreyed(b, lod) : compileDrawn(b, lod, as));

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = new URL('../../../assets/export/worlds/estates/', import.meta.url), check = process.argv.includes('--check');
  mkdirSync(root, {recursive: true});
  const manifest = {generator: 'founding-estate-generator.mjs', status: SOURCE.status, source: ESTATE_SOURCE, notCovered: ESTATES_LEFT.map(({id, name, area, reason}) => ({id, name, area, reason})), assets: []};
  for (const b of [...ESTATES, ...STOREYED]) for (const lod of [0, 1]) {
    const r = compileEstate(b, lod), id = r.id + (lod ? '-lod1' : ''), file = id + '.glb', path = new URL(file, root);
    if (check) { if (!Buffer.from(r.bytes).equals(readFileSync(path))) throw Error('Non-reproducible estate: ' + file); } else writeFileSync(path, r.bytes);
    manifest.assets.push({id, concept: r.id, name: b.name, lod, file, triangles: r.triangles, drawCalls: r.drawCalls, bytes: r.bytes.length, colliders: r.colliders, doors: r.doors, rooms: r.rooms, stairs: r.stairs, ...(lod ? {} : {area: b.area, ...r.summary})});
    console.log(file, r.triangles, r.drawCalls, r.bytes.length);
  }
  if (!check) writeFileSync(new URL('manifest.json', root), JSON.stringify(manifest, null, 2) + '\n');
}
