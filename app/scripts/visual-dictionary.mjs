// Keeps the visual dictionary true, and hands it to whoever makes the next asset.
//   node scripts/visual-dictionary.mjs                      every entry is complete and the code it names is there
//   node scripts/visual-dictionary.mjs --for furniture      the brief for one kind of asset: what to give in numbers
//   node scripts/visual-dictionary.mjs --asset model.glb    size, triangles, draws, pictures, and surfaces nothing describes
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {join} from 'node:path';
const root = fileURLToPath(new URL('../../', import.meta.url));
export const dictionary = () => JSON.parse(readFileSync(join(root, 'docs/art-direction/visual-dictionary.json'), 'utf8'));
export const CATEGORIES = JSON.parse(readFileSync(join(root, 'docs/art-direction/physical-detail.schema.json'), 'utf8')).properties.category.enum;
const TEXT = ['keyword', 'definition', 'sourceGeometry', 'implementation', 'runtimeCost', 'mobileFallback', 'validation', 'evidence', 'source'], STATES = ['in-game', 'not-used', 'elsewhere'];
/** What is wrong with it, in words; empty when nothing is. */
export function faults(d = dictionary(), read = (f) => existsSync(join(root, f)) ? readFileSync(join(root, f), 'utf8') : null) {
  const out = [], seen = new Set(), vague = new RegExp('\\b(' + d.banned.join('|') + ')\\b', 'i');
  for (const e of d.entries) {
    const say = (t) => out.push(e.id + ': ' + t); if (seen.has(e.id)) say('is there twice'); seen.add(e.id);
    for (const k of TEXT) { if (typeof e[k] !== 'string' || !e[k].trim()) say('has no ' + k); else if (vague.test(e[k])) say(k + ' uses a word that says nothing measurable'); else if (/COST_/.test(e[k])) say(k + ' was never filled in'); }
    if (!STATES.includes(e.state)) say('has the unknown state ' + e.state); if (!e.categories?.length || e.categories.some((c) => !CATEGORIES.includes(c))) say('names an unknown kind of asset');
    if (e.state === 'in-game' && (!e.code?.length || !Object.keys(e.parameters ?? {}).length)) say('is said to be in the game, without code or numbers');
    for (const c of e.code ?? []) { const t = read(c.file); if (t === null) say(c.file + ' is gone'); else if (!t.includes(c.has)) say(c.file + ' no longer has "' + c.has + '"'); }
    if (e.evidence !== 'none' && read(e.evidence) === null) say('points to evidence that is not there: ' + e.evidence);
  }
  return out;
}
/** Surfaces the material tables know, by name. */
export function known() { const dir = join(root, 'app/src/worlds/living-earth/render/'), names = new Set(['glass', 'glow', 'water', 'leaf', 'leaf2', 'bark', 'soil', 'sage', 'lavender']); for (const f of ['library.ts', 'response.ts', 'micro.ts', 'wear.ts']) for (const m of readFileSync(join(dir, f), 'utf8').matchAll(/\b([a-z][a-z_0-9]+):(?=[[{A-Zm'])/g)) names.add(m[1]); return names; }
export function inspect(file) {
  const b = readFileSync(file); if (b.toString('latin1', 0, 4) !== 'glTF') throw Error(file + ' is not a GLB'); const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12))), names = known(); let triangles = 0, draws = 0; const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
  for (const m of j.meshes ?? []) for (const p of m.primitives) { const a = j.accessors[p.attributes.POSITION]; triangles += (p.indices === undefined ? a.count : j.accessors[p.indices].count) / 3; draws++; a.min?.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], a.max[i]); }); }
  return {bytes: b.length, triangles: Math.round(triangles), draws, pictures: j.images?.length ?? 0, sizeM: hi.map((v, i) => +(v - lo[i]).toFixed(3)), sizeIs: 'before node transforms', undescribed: (j.materials ?? []).map((m) => m.name ?? '(no name)').filter((n) => !names.has(n.toLowerCase().replace(/^massing_/, '').replace(/ /g, '_')))};
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, value] = process.argv.slice(2), d = dictionary();
  if (mode === '--for') { if (!CATEGORIES.includes(value)) throw Error('Kinds of asset: ' + CATEGORIES.join(', ')); for (const e of d.entries.filter((e) => e.categories.includes(value) && e.state !== 'not-used')) console.log(`${e.keyword} [${e.state}]\n  ${e.definition}\n  Model: ${e.sourceGeometry}\n  Numbers: ${JSON.stringify(e.parameters)}\n  Phone: ${e.mobileFallback}\n  Check: ${e.validation}\n`); }
  else if (mode === '--asset') console.log(JSON.stringify(inspect(value), null, 1));
  else { const bad = faults(d); bad.forEach((t) => console.error(t)); console.log(`${d.entries.length} entries, ${d.entries.filter((e) => e.state === 'in-game').length} in the game, ${bad.length} faults`); if (bad.length) process.exitCode = 1; }
}
