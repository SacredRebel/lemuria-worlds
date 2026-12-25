// Builds assets/structures.v1.json: one register of every structure the project knows, joined by stable id.
//   node scripts/structures.mjs <path to a black-mountain-spatial checkout>      (writes)
//   node scripts/structures.mjs <path> --check                                   (fails if the file is out of date)
// Reads the map's 199 records, its 60 concept sites and this repository's generated models (npm run assets first).
// Leaves out on purpose: coordinates, parcels, archaeology and land-check notes. Counts a building as walkable only
// when its model has rooms and colliders; a massing box or a preview shell is never counted.
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const from = process.argv[2], check = process.argv.includes('--check');
if (!from) { console.error('Give the path of a black-mountain-spatial checkout.'); process.exit(2); }
const repo = fileURLToPath(new URL('../../', import.meta.url)), out = join(repo, 'assets/structures.v1.json');
const text = (p) => readFileSync(join(from, p), 'utf8'), sha = (b) => createHash('sha256').update(b).digest('hex');
const twinText = text('twin/data/twin.json'), siteText = text('twin/data/concept-sites.json'), registryText = text('structure-registry.json');
const twin = JSON.parse(twinText), sites = JSON.parse(siteText), registry = JSON.parse(registryText);
const designs = JSON.parse(readFileSync(join(repo, 'assets/architecture.v1.json'), 'utf8')).designs;
const world = JSON.parse(readFileSync(join(repo, 'assets/export/worlds/living-earth/world.json'), 'utf8'));
const MADE = {residences: 'Design study built from code (scripts/assets/residence-generator.mjs)', village: 'Built from code to the map’s own size (scripts/assets/village-generator.mjs)', drawn: 'Compiled from the L59 drawing', sacred: 'Compiled from the L63 full building set', resort: 'Compiled from the L59 drawing, the L63 concept or the L66 design (scripts/assets/resort-design.mjs)', resonance: 'L72-06 concept building from black-mountain-spatial, pinned (scripts/assets/import-resonance-campus.mjs)'};
const models = [];
for (const folder of Object.keys(MADE)) {
  const manifest = JSON.parse(readFileSync(join(repo, 'assets/export/worlds', folder, 'manifest.json'), 'utf8'));
  for (const a of manifest.assets.filter((v) => v.lod === 0)) {
    const design = designs.find((d) => d.worlds?.model?.endsWith('/' + a.id + '.glb')), inWorld = world.buildings.filter((b) => b.model === a.id);
    models.push({
      id: a.id, name: a.name, family: folder, idea: a.idea, made: MADE[folder], license: 'Original to this project; see assets/LICENSES.md',
      size: [a.footprint.width, a.footprint.depth, a.footprint.height ?? a.height], levels: a.floors ?? 1, rooms: a.roomNames ?? [], doorways: a.doorways ?? a.doors, stairs: a.stairs ?? 0, colliders: a.colliders, materials: (a.materials ?? []).map((m) => m.name),
      model: '/worlds/' + folder + '/' + a.file, sha256: sha(readFileSync(join(repo, 'assets/export/worlds', folder, a.file))), triangles: a.triangles,
      walkable: a.rooms > 0 && a.colliders > 0, drawing: a.drawing?.id ?? design?.id ?? (a.l63 ? 'l63/' + a.l63 : /^L63-/.test(a.record ?? '') ? 'l63/' + a.record : a.id === 'resort-retreat-lodge' ? 'bm-program/c-retreat/lodge-r1' : null), blender: null,
      placed: inWorld.map((b) => ({record: b.id, basis: b.basis ?? 'recorded'})),
    });
  }
}
const used = new Map(models.flatMap((m) => m.placed.map((p) => [p.record, m.id])));
const phase = {phase1: 1, phase2: 2, phase3: 3};
const records = registry.records.map((r) => { const b = twin.buildings.find((v) => v.id === r.id); if (!b) throw Error('Record without a map building: ' + r.id); return {id: r.id, label: r.label, type: r.type, kind: r.kind, area: r.territory, phase: phase[r.first_scenario] ?? r.first_scenario ?? null, size: r.size_m, model: used.get(r.id) ?? null, candidates: designs.filter((d) => d.spatial.candidates.includes(r.id)).map((d) => d.id)}; });
const concepts = sites.sites.map((s) => ({id: s.asset_id, name: s.name, category: s.category, area: s.territory, rooms: s.rooms, levels: s.levels, size: [s.w, s.d, s.h], model: models.find((m) => m.drawing === 'l63/' + s.asset_id)?.id ?? null}));
if (new Set(records.map((r) => r.id)).size !== records.length || new Set(concepts.map((c) => c.id)).size !== concepts.length || new Set(models.map((m) => m.id)).size !== models.length) throw Error('Duplicate ids');
const register = {
  schema: 'lemuria.structures.v1', status: 'Concepts for a proposal: not surveyed, engineered, approved or entitled',
  sources: {repository: 'SacredRebel/black-mountain-spatial', files: {'twin/data/twin.json': sha(twinText), 'twin/data/concept-sites.json': sha(siteText), 'structure-registry.json': sha(registryText)}},
  meaning: {records: 'Boxes the map shows', concepts: 'L63 ideas with a candidate site', models: 'Buildings with a real 3D model here', placed: '“recorded”: the map names this model. “concept”: our own placement, awaiting approval', blender: 'No editable Blender master has been recovered for any structure'},
  totals: {records: records.length, buildings: records.filter((r) => r.kind === 'building').length, concepts: concepts.length, models: models.length, walkable: models.filter((m) => m.walkable).length, conceptsWithModel: concepts.filter((c) => c.model).length, recordsShowingModel: records.filter((r) => r.model).length, recordsWithCandidateOnly: records.filter((r) => !r.model && r.candidates.length).length, recordsWithNothing: records.filter((r) => !r.model && !r.candidates.length).length, blenderMasters: 0, approved: 0},
  models, concepts, records,
};
const line = (o) => '  ' + JSON.stringify(o), body = '{\n' + Object.entries(register).map(([k, v]) => ' ' + JSON.stringify(k) + ': ' + (Array.isArray(v) ? '[\n' + v.map(line).join(',\n') + '\n ]' : JSON.stringify(v))).join(',\n') + '\n}\n';
if (check) { const now = readFileSync(out, 'utf8'); if (now !== body) { console.error('assets/structures.v1.json is out of date.'); process.exit(1); } console.log('Structures register is current.'); }
else { writeFileSync(out, body); console.log(JSON.stringify(register.totals)); }
