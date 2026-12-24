// Puts a new version of a building on the list (assets/deliveries.v1.json), whatever its file is called.
//   node scripts/assets/swap.mjs <file.glb> --commit <sha> --path <path in the repository> [--repository owner/name] [--far <light copy.glb> --far-path <path>] [--for <building id>] [--look]
// Without --for it finds the building itself: by file name, by catalogue number (L63-SG-02), by the words of its name, and it must have the size.
//   node scripts/assets/swap.mjs <file.glb> --light-copy <out.glb>   only makes the light copy (for a model that lies on the map itself)
// It changes nothing when it is not sure; it then lists the nearest. --look only measures and says what it would do.
import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {FAMILIES, lightCopy, LIST, measure, sha} from './deliveries.mjs';
import {parseGlb} from './glb-audit.mjs';

const words = (s) => new Set(String(s).toLowerCase().replace(/\.glb$/, '').split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !/^(the|house|building|final|new|lod\d?|v\d+|\d+k?)$/.test(w)));
const number = (s) => /\bl?\d{0,2}[-_ ]?(sg|le|ev|wr|sa|ce|lp|ag)[-_ ]?(\d{2})\b/i.exec(String(s))?.slice(1).join('-').toLowerCase();
/** The building a file is for. `models`: [{id, name, family, size: [w, d]}]. Returns {id} or {nearest: [...]} when it is not sure. */
export function matchBuilding(file, size, models) {
  const stem = basename(file).replace(/\.glb$/i, '').toLowerCase(), same = models.find((m) => m.id === stem); if (same) return {id: same.id, why: 'same name'};
  const fits = (m) => { const a = [...m.size].sort((x, y) => x - y), b = [size[0], size[2]].sort((x, y) => x - y); return a.every((v, i) => Math.abs(v - b[i]) <= Math.max(1.5, v * .15)); }, no = number(stem);
  if (no) { const hit = models.filter((m) => number(m.id) === no); if (hit.length === 1) return {id: hit[0].id, why: 'same catalogue number', fits: fits(hit[0])}; }
  const w = words(stem), score = models.map((m) => { const q = new Set([...words(m.id), ...words(m.name)]); return {m, n: [...w].filter((x) => q.has(x)).length / Math.max(1, Math.min(w.size, words(m.name).size))}; }).sort((a, b) => b.n - a.n || fits(b.m) - fits(a.m)), [one, two] = score;
  if (one?.n >= .99 && fits(one.m) && !(two?.n >= .99 && fits(two.m))) return {id: one.m.id, why: 'same words and the same size', fits: true};
  return {nearest: score.filter((q) => q.n > 0 || fits(q.m)).slice(0, 5).map((q) => q.m.id)};
}
/** The mean colour of every picture that a surface wears, for the light copy. Needs python3 with pillow, like the other pictures. */
function tones(bytes) {
  const {json: j, bin} = parseGlb(bytes), out = {}; for (const m of j.materials ?? []) { const t = m.pbrMetallicRoughness?.baseColorTexture; if (!t) continue; const x = j.textures[t.index], q = j.images[x.extensions?.EXT_texture_webp?.source ?? x.source], v = j.bufferViews[q.bufferView]; if (!v) continue;
    out[m.name] = JSON.parse(execFileSync('python3', ['-I', '-c', 'import sys,io,json\nfrom PIL import Image\nImage.MAX_IMAGE_PIXELS=None\nr=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert("RGB").resize((1,1),Image.BOX).getpixel((0,0))\nprint(json.dumps([round((c/255/12.92 if c/255<=.04045 else ((c/255+.055)/1.055)**2.4),4) for c in r]))'], {input: bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), maxBuffer: 1 << 28})); }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (k) => { const i = process.argv.indexOf('--' + k); return i < 0 ? null : process.argv[i + 1]; }, file = process.argv[2]; if (!file || !existsSync(file)) throw Error('Name the delivered .glb first.');
  if (arg('light-copy')) { const b = readFileSync(file), t = tones(b), far = lightCopy(b, basename(file, '.glb'), {tone: (q) => t[q.name] ?? null}); writeFileSync(arg('light-copy'), far); console.log(`Light copy: ${measure(far).triangles} triangles, ${(far.length / 1024).toFixed(0)} KB`); process.exit(0); }
  const root = fileURLToPath(new URL('../../../assets/export/worlds/', import.meta.url)), models = FAMILIES.flatMap((family) => JSON.parse(readFileSync(join(root, family, 'manifest.json'), 'utf8')).assets?.filter((a) => !a.lod && a.file && !/-lod\d$/.test(a.id)).map((a) => ({id: a.id, name: a.name, family, get size() { const q = measure(readFileSync(join(root, family, a.id + '.glb'))).size; Object.defineProperty(this, 'size', {value: [q[0], q[2]]}); return this.size; }})) ?? []);
  const bytes = readFileSync(file), m = measure(bytes), hit = arg('for') ? {id: arg('for'), why: 'you said so'} : matchBuilding(file, m.size, models), b = models.find((q) => q.id === hit.id);
  console.log(`${basename(file)}: ${m.triangles} triangles in ${m.draws} draws, ${m.size.join(' x ')} m (width, height, depth), ${(bytes.length / 1048576).toFixed(1)} MB, pictures ${m.pictures.length ? m.pictures.map((p) => p?.join('x') ?? '?').join(', ') : 'none'}, rooms ${m.rooms || 'none'}`);
  if (!b) { console.log('Not sure which building this is. Nearest: ' + (hit.nearest?.join(', ') || 'none') + '. Say it with --for <id>.'); process.exit(2); }
  console.log(`For ${b.id} (${b.name}), ${hit.why}. The one before is ${b.size.join(' x ')} m.`);
  const bad = [...m.unread.map((e) => `the browser cannot read ${e}`), ...(m.outside ? ['parts of it lie in other files'] : []), ...(Math.abs(m.low[1]) > 1.5 ? ['its floor is not at height 0'] : [])], mind = [...(bytes.length > 26214400 ? ['over 25 MB: slow to open on a phone line'] : []), ...(m.draws > 60 ? [`${m.draws} draws; under 40 is better`] : []), ...(m.rooms ? [] : ['no rooms in it, so it is walked by the rooms the old one had: walk it once']), ...(b.size[0] && (Math.abs(m.size[0] - b.size[0]) > 1.5 || Math.abs(m.size[2] - b.size[1]) > 1.5) ? ['another size than before: set `footprint` on the map as well'] : [])];
  for (const t of mind) console.log('Mind: ' + t); if (bad.length) { console.log('Stop: ' + bad.join('; ') + '. Ask for a new export.'); process.exit(1); } if (process.argv.includes('--look')) process.exit(0);
  if (!arg('commit') || !arg('path')) throw Error('Say where it lies: --commit <sha> --path <path in the repository>.'); const far = arg('far') && readFileSync(arg('far')), list = JSON.parse(readFileSync(LIST, 'utf8')), t = tones(bytes);
  const entry = {for: b.id, family: b.family, repository: arg('repository') ?? 'SacredRebel/black-mountain-spatial', commit: arg('commit'), path: arg('path'), sha256: sha(bytes), ...(far ? {far: {path: arg('far-path'), sha256: sha(far)}} : {}), ...(Object.keys(t).length ? {tones: t} : {})}, i = list.models.findIndex((q) => q.for === b.id); if (i < 0) list.models.push(entry); else list.models[i] = entry;
  writeFileSync(LIST, JSON.stringify(list, null, 1) + '\n'); console.log('On the list. Next: npm run assets, then the steps in docs/design/new-version-of-an-asset.md');
}
