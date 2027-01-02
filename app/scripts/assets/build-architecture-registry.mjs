// The one index of Black Mountain architecture: for each building design, its drawing, its box in the Spatial twin,
// its walkable model here, its Blender master and its use on film. It extends assets/canon.v1.json (which stays the
// library's rules and budgets) and is derived, never typed: change the drawings, the generators or the two lists below.
// Usage: node scripts/assets/build-architecture-registry.mjs [--check]
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {CONCEPTS} from './residence-family-generator.mjs';
import {VILLAGE} from './village-family-generator.mjs';
import {drawnId} from './drawn-building-generator.mjs';

const root = new URL('../../../assets/', import.meta.url), read = (p) => JSON.parse(readFileSync(new URL(p, root), 'utf8'));
const src = read('source/l59/drawn-buildings.json');
// Blender masters whose files are in hand, by design id: {file, sha256, where}. None has been recovered.
const BLENDER = {};
// Approved drawing-to-twin placements, by design id: [twin ids]. None has been given.
const PLACED = {};

const film = (page) => (page ? {page, footage: 'can be captured from the walkable model'} : null);
const row = (id, name, area, drawing, twin, worlds) => ({id, name, area, drawing, spatial: {placed: PLACED[id] ?? twin.placed ?? [], candidates: twin.candidates ?? []}, worlds, blender: BLENDER[id] ?? null, film: film(worlds?.page)});
const drawing = (b) => ({revision: src.source.revision, path: `${src.source.path}/${b.id.split('/').slice(1).join('/')}`, sha256: b.source.production});
const letter = (id) => id.split('/')[1][0].toUpperCase(), ids = (b) => b.twinCandidates.map((t) => t.id);
const designs = [
  ...src.buildings.map((b) => row(b.id, b.name, letter(b.id), drawing(b), {candidates: ids(b)}, {model: `worlds/drawn/${drawnId(b.id)}.glb`, page: '/worlds/drawn?building=' + drawnId(b.id).replace(/^drawn-/, ''), made: 'compiled from the drawing'})),
  ...src.skipped.map((b) => ({...row(b.id, b.name, letter(b.id), drawing(b), {candidates: ids(b)}, null), missing: b.reason})),
  // The village studies were sized from named twin boxes when they were designed; the map already opens them there.
  ...VILLAGE.map((c) => row(c.id, c.name, 'L', null, {placed: c.twin.ids}, {model: `worlds/village/${c.id}.glb`, page: '/worlds/village?building=' + c.id.replace(/^village-\d+-/, ''), made: 'design study sized from the twin'})),
  ...CONCEPTS.map((c) => row(c.id, c.name, 'A', null, {}, {model: `worlds/residences/${c.id}.glb`, page: '/worlds/residences?residence=' + c.id.replace(/^residence-\d+-/, ''), made: 'design study'})),
];
const has = (id, key) => designs.filter((d) => d.spatial[key].includes(id)).map((d) => d.id);
const twin = src.twinGroups.map((g) => ({type: g.type, size: [g.w, g.d], territories: g.territories, count: g.ids.length, placed: [...new Set(g.ids.flatMap((i) => has(i, 'placed')))], candidates: [...new Set(g.ids.flatMap((i) => has(i, 'candidates')))]}));
const boxes = src.twinGroups.flatMap((g) => g.ids), count = (f) => boxes.filter(f).length;
const out = {
  schema: 'lemuria.architecture-registry.v1', status: src.status, source: src.source,
  meaning: {placed: 'the twin box opens this design today', candidates: 'same footprint only; nobody has approved the match', blender: 'null means no editable master file has been recovered'},
  totals: {designs: designs.length, drawn: src.buildings.length + src.skipped.length, walkable: designs.filter((d) => d.worlds).length, walkableFromDrawings: src.buildings.length, blenderMasters: Object.keys(BLENDER).length,
    twinBoxes: boxes.length, twinBoxesOpeningADesign: count((i) => has(i, 'placed').length > 0), twinBoxesWithOnlyACandidate: count((i) => !has(i, 'placed').length && has(i, 'candidates').length > 0), twinBoxesWithNothing: count((i) => !has(i, 'placed').length && !has(i, 'candidates').length)},
  designs, twin,
};
const text = '{\n' + Object.entries(out).map(([k, v]) => ` ${JSON.stringify(k)}: ` + (Array.isArray(v) ? '[\n' + v.map((r) => '  ' + JSON.stringify(r)).join(',\n') + '\n ]' : JSON.stringify(v))).join(',\n') + '\n}\n';
const file = fileURLToPath(new URL('architecture.v1.json', root));
if (process.argv.includes('--check')) { if (readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== text) throw Error('assets/architecture.v1.json is out of date: run node scripts/assets/build-architecture-registry.mjs'); }
else writeFileSync(file, text);
console.log(JSON.stringify(out.totals));
