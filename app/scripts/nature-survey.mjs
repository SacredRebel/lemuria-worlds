// What the biome generator grows on the real ground: the share of each kind of country, how it changes with slope and side,
// and how many of each plant stand on a sample of tiles. A check of the rules, not a survey of any land.
// Usage: npm run build, then: node scripts/nature-survey.mjs [--dist <folder>] [--json]
import {build} from 'esbuild';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const args = process.argv.slice(2), app = fileURLToPath(new URL('..', import.meta.url)), dist = resolve(args.includes('--dist') ? args[args.indexOf('--dist') + 1] : join(app, 'dist')), dir = join(dist, 'worlds/living-earth');
const src = join(app, 'src/worlds/living-earth'), entry = `export * from '${src}/terrain';export * from '${src}/scatter';export * from '${src}/nature/ecology';`;
const {outputFiles} = await build({stdin: {contents: entry, resolveDir: app, loader: 'ts'}, bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', resolveExtensions: ['.ts', '.tsx']});
const made = join(mkdtempSync(join(tmpdir(), 'nature-survey-')), 'rules.mjs'); writeFileSync(made, outputFiles[0].text); const E = await import(pathToFileURL(made).href); rmSync(dirname(made), {recursive: true});
const u16 = (f) => { const b = readFileSync(f), o = new Uint16Array(b.length / 2); for (let i = 0; i < o.length; i++) o[i] = b.readUInt16LE(i * 2); return o; };
const g = new E.Ground(E.readWorld(JSON.parse(readFileSync(join(dir, 'world.json'), 'utf8')))
, u16(join(dir, 'overview.bin'))), c = new E.Channels(g.world.channels), w = g.world.grid, sum = {}, by = {}, best = {}; let n = 0;
for (let x = w.x0 + 40; x < w.x0 + (w.cols - 1) * 5 - 40; x += 25) for (let z = w.z0 + 40; z < w.z0 + (w.rows - 1) * 5 - 40; z += 25) {
  const s = E.siteOf(g, c, x, z), m = E.countryAt(s, x, z), side = (s.steep < .12 ? 'level' : s.heat > .3 ? 'sunny slope' : s.heat < -.3 ? 'shaded slope' : 'other slope'); n++; by[side] ??= {n: 0}; by[side].n++;
  for (const b of E.BIOMES) { sum[b] = (sum[b] ?? 0) + m[b]; by[side][b] = (by[side][b] ?? 0) + m[b]; const v = m[b] - Math.hypot(x, z) / 9000; if (!best[b] || v > best[b].v) best[b] = {v, x: Math.round(x), z: Math.round(z), steep: +s.steep.toFixed(2), share: +m[b].toFixed(2)}; }
}
const pct = (v, k) => +(100 * v / k).toFixed(1), plants = {}; let tiles = 0, ms = 0, most = 0;
for (let k = 1; k < g.world.tile.rows - 1; k += 3) for (let i = 1; i < g.world.tile.cols - 1; i += 3) { const key = i + '-' + k; g.add(key, u16(join(dir, 'tiles', key + '.bin'))); const t = performance.now(), l = [...E.plantsIn(g, c, key), ...E.brushIn(g, c, key)]; ms += performance.now() - t; most = Math.max(most, l.length); tiles++; for (const p of l) plants[p.kind] = (plants[p.kind] ?? 0) + 1; g.drop(key); }
const out = {points: n, country: Object.fromEntries(Object.entries(sum).map(([k, v]) => [k, pct(v, n)])), bySide: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, {points: v.n, ...Object.fromEntries(E.BIOMES.map((b) => [b, pct(v[b], v.n)]))}])), clearest: best, sample: {tiles, plants, mostOnOneTile: most, msPerTile: +(ms / tiles).toFixed(1)}};
if (args.includes('--json')) console.log(JSON.stringify(out)); else { console.log('Share of the land, %:', out.country); console.table(out.bySide); console.log('Clearest example nearest the village:'); console.table(best); console.log(out.sample); }
