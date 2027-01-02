// Which building designs can be met where: walked into in Lemuria Worlds, standing on the open land of Living Earth, and
// standing on the Black Mountain map (the Spatial repository). The ledger, assets/parity.v1.json, is derived from the
// built models, the land file and the map's own placements; it is never typed.
//   node scripts/parity-check.mjs <placements.json> <Spatial commit>   writes the ledger
//   node scripts/parity-check.mjs <placements.json> --check            fails if a design has left a platform, or the map
//                                                                      points at a model, light copy or page that is not built
// Run after `npm run assets`. A gap is reported, not hidden: "map: false" means the map does not show that design today.
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url)), out = join(root, 'assets/export/worlds'), file = join(root, 'assets/parity.v1.json');
const [placementsPath, second] = process.argv.slice(2), checking = second === '--check';
if (!placementsPath || !second) throw Error('Usage: parity-check.mjs <placements.json> <Spatial commit | --check>');
const {placements} = JSON.parse(readFileSync(placementsPath, 'utf8')), land = JSON.parse(readFileSync(join(out, 'living-earth/world.json'), 'utf8'));
/** Every family of walk-in buildings Worlds builds, and the page that opens one. */
const FAMILIES = {village: '/worlds/village', residences: '/worlds/residences', sacred: '/worlds/sacred', drawn: '/worlds/drawn', estates: '/worlds/estates', resort: '/worlds/resort'};
const onLand = new Set([...land.buildings, ...(land.yard ?? []), ...(land.resort ?? []), ...(land.estates ?? [])].map((b) => b.model)), onMap = new Set(placements.map((p) => p.model));
const designs = Object.keys(FAMILIES).flatMap((family) => readdirSync(join(out, family)).filter((f) => f.endsWith('.glb') && !f.endsWith('-lod1.glb')).sort().map((f) => {
  const id = f.slice(0, -4); return {id, family, page: FAMILIES[family], light: existsSync(join(out, family, id + '-lod1.glb')), land: onLand.has(id), map: onMap.has(id)};
}));
const faults = [], host = /^https:\/\/lemuria-worlds\.vercel\.app\/worlds\//;
for (const p of placements) for (const key of ['file', 'far']) if (p[key] && host.test(p[key]) && !existsSync(join(out, p[key].replace(host, '')))) faults.push(`the map's ${p.model} points at a file Worlds does not build: ${p[key]}`);
// L66-04: a masterwork has its own page and walk mesh (import-masterworks.mjs), so it is not in the ledger; it must still be built here.
for (const p of placements) if (p.type === 'masterwork' && !existsSync(join(out, 'masterworks', p.file.split('/').pop()))) faults.push('the map shows a masterwork Worlds does not build: ' + p.model);
for (const p of placements) if (p.model && p.type !== 'masterwork' && !designs.some((d) => d.id === p.model)) faults.push('the map shows a design Worlds does not have: ' + p.model);
const count = (f) => designs.filter(f).length, totals = {designs: designs.length, land: count((d) => d.land), map: count((d) => d.map), everywhere: count((d) => d.land && d.map)};
if (checking) {
  const was = JSON.parse(readFileSync(file, 'utf8'));
  for (const w of was.designs) {
    const d = designs.find((q) => q.id === w.id); if (!d) { faults.push(w.id + ' is no longer built'); continue; }
    for (const [key, where] of [['light', 'its light copy'], ['land', 'the open land'], ['map', 'the map']]) if (w[key] && !d[key]) faults.push(`${w.id} has lost ${where}`);
  }
  for (const d of designs) { const w = was.designs.find((q) => q.id === d.id); if (!w || ['light', 'land', 'map'].some((k) => d[k] && !w[k])) faults.push(d.id + ' has gained a place: write the ledger again'); }
} else {
  if (!/^[0-9a-f]{40}$/.test(second)) throw Error('Give the full Spatial commit the placements come from.');
  const head = {schema: 'lemuria.parity.v1', meaning: {land: 'stands on the open land of Living Earth', map: 'stands on the Black Mountain map as a labelled concept', light: 'has a light copy for distance and phones'}, spatial: second, totals};
  if (!faults.length) writeFileSync(file, '{\n' + Object.entries(head).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + ',\n "designs": [\n' + designs.map((d) => '  ' + JSON.stringify(d)).join(',\n') + '\n ]\n}\n');
}
console.log(`${totals.designs} walk-in designs; ${totals.land} on the open land, ${totals.map} on the map, ${totals.everywhere} on both.`);
for (const f of faults) console.log((process.env.GITHUB_ACTIONS ? '::error title=Parity::' : 'FAULT ') + f);
if (faults.length) process.exit(1);
