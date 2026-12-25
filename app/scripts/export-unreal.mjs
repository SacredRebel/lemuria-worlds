// An optional package of Living Earth for Unreal Engine: the browser game stays the real one and nothing here is read by it.
// Usage (after `npm run assets`): node scripts/export-unreal.mjs <new folder>
//
// It writes the land as a 16-bit PNG (Unreal assumes that .r16 files are square, and this land is not), paths and roads as
// splines, every plant, lantern and building as an instance list, and the built parts and plant shapes as GLB. Unreal's axes:
// X east, Y south, Z up, centimetres; the game's are x east, z south, y up, metres. The origin is the game's own local origin.
// No coordinates of the real place are in the source files, so none can come out.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync, crc32} from 'node:zlib';
import {build} from 'esbuild';

const app = join(dirname(fileURLToPath(import.meta.url)), '..'), src = join(app, '../assets/export/worlds/living-earth'), out = process.argv[2] && resolve(process.argv[2]);
if (!out) throw Error('Name a folder to write to.');
if (existsSync(out)) throw Error(out + ' exists already. Name a new folder.');
mkdirSync(out, {recursive: true});

// GLTFExporter reads its own Blob through a browser's FileReader.
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then(r => { this.result = r; this.onloadend?.(); }); } readAsDataURL(b) { b.arrayBuffer().then(r => { this.result = 'data:' + b.type + ';base64,' + Buffer.from(r).toString('base64'); this.onloadend?.(); }); } };
const code = await build({stdin: {contents: `export * as THREE from 'three';export {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js';export {Ground,readWorld} from './src/worlds/living-earth/terrain';
export {Channels,plantsIn,brushIn} from './src/worlds/living-earth/scatter';export {lampsOf,LEFT,RIGHT} from './src/worlds/living-earth/ways';export {bridgeKit,wallKit,wallRuns,lanternKit,gardenKit} from './src/worlds/living-earth/ways-models';
export {gardenPlants} from './src/worlds/living-earth/nature/botanical';export {SPECIES_OF,PLANTS} from './src/worlds/living-earth/nature/species';export {floraSteps} from './src/worlds/living-earth/flora';`, resolveDir: app, loader: 'ts'}, resolveExtensions: ['.ts', '.tsx', '.mjs', '.js', '.json'], bundle: true, format: 'esm', write: false, logLevel: 'error'});
const E = await import('data:text/javascript;base64,' + Buffer.from(code.outputFiles[0].text).toString('base64')), {THREE} = E;
const u16 = f => { const b = readFileSync(join(src, f)); return new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const world = E.readWorld(JSON.parse(readFileSync(join(src, 'world.json'), 'utf8'))), ground = new E.Ground(world, u16('overview.bin')), {grid: g, tile: t} = world, keys = [];
for (let i = 0; i < t.cols; i++) for (let k = 0; k < t.rows; k++) if (existsSync(join(src, 'tiles', i + '-' + k + '.bin'))) { ground.add(i + '-' + k, u16('tiles/' + i + '-' + k + '.bin')); keys.push(i + '-' + k); }

/** One-channel 16-bit PNG. */
const png = (w, h, at) => {
  const raw = Buffer.alloc((w * 2 + 1) * h); for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) raw.writeUInt16BE(at(c, r), r * (w * 2 + 1) + 1 + c * 2);
  const part = (type, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(type, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; }, head = Buffer.alloc(13);
  head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 16; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(raw, {level: 7})), part('IEND', Buffer.alloc(0))]);
};
// Whole components of 2 x 2 sections of 63 quads. Past the edge of the land its last row is repeated.
const PART = 126, cx = Math.ceil((g.cols - 1) / PART), cy = Math.ceil((g.rows - 1) / PART), W = cx * PART + 1, H = cy * PART + 1, x1 = g.x0 + (g.cols - 1) * g.cell, z1 = g.z0 + (g.rows - 1) * g.cell;
const spot = (c, r) => [Math.min(x1 - .01, g.x0 + c * g.cell), Math.min(z1 - .01, g.z0 + r * g.cell)], sheets = {};
for (const [name, read] of [['land', (x, z) => ground.land(x, z)], ['recorded', (x, z) => ground.natural(x, z)]]) {
  const y = new Float64Array(W * H); let low = 1e9, high = -1e9; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const v = read(...spot(c, r)); y[r * W + c] = v; low = Math.min(low, v); high = Math.max(high, v); }
  const range = high - low; writeFileSync(join(out, 'heightmap-' + name + '.png'), png(W, H, (c, r) => Math.round((y[r * W + c] - low) / range * 65535)));
  // Unreal: value 32768 is the actor's own height, and a Z scale of 100 spans -256 m to +255.992 m.
  sheets[name] = {file: 'heightmap-' + name + '.png', width: W, height: H, lowestMetres: +low.toFixed(3), highestMetres: +high.toFixed(3), scale: {x: g.cell * 100, y: g.cell * 100, z: +(range * 100 * 65536 / 65535 * .001953125).toFixed(6)}, location: {x: g.x0 * 100, y: g.z0 * 100, z: +((low + range * 32768 / 65535) * 100).toFixed(2)}, sections: '2x2 sections of 63x63 quads, ' + cx + 'x' + cy + ' components'};
}

const cm = v => Math.round(v * 100), deg = v => +(-v * 180 / Math.PI).toFixed(2), rows = ['Name,Kind,X,Y,Z,Yaw,Scale'], channels = new E.Channels(world.channels), count = {}; let n = 0;
const put = (kind, p, y = p.y) => { rows.push([n++, kind, cm(p.x), cm(p.z), cm(y), deg(p.yaw), +p.size.toFixed(3)].join()); count[kind] = (count[kind] ?? 0) + 1; };
for (const key of keys) for (const p of [...E.plantsIn(ground, channels, key, 1), ...E.brushIn(ground, channels, key, 1)]) put(p.kind, p);
const garden = world.ways?.botanical; if (garden) for (const p of E.gardenPlants(garden)) put(p.kind, p, garden.pad);
writeFileSync(join(out, 'plants.csv'), rows.join('\n') + '\n');
const lamps = E.lampsOf(ground.ways); writeFileSync(join(out, 'lanterns.csv'), ['Name,X,Y,Z,Yaw', ...lamps.map((l, i) => [i, cm(l.x), cm(l.z), cm(ground.land(l.x, l.z)), deg(l.yaw)].join())].join('\n') + '\n');
const line = (p, step, y) => { const q = []; for (let i = 0; i < p.length; i += step) q.push([cm(p[i]), cm(p[i + 1]), cm(y(p, i))]); return q; };
writeFileSync(join(out, 'splines.json'), JSON.stringify({units: 'centimetres', axes: 'X east, Y south, Z up', footpaths: world.ways.paths.map(p => ({id: p.id, name: p.name, width: cm(p.half * 2), standing: 'concept', points: line(p.points, 4, (q, i) => q[i + 2])})),
  recorded: world.ways.recorded.map((r, i) => ({id: 'recorded-' + i, kind: r.kind, width: cm(r.half * 2), standing: 'recorded on OpenStreetMap; access not verified', points: line(r.line, 2, (q, k) => ground.inside(q[k], q[k + 1], 0) ? ground.land(q[k], q[k + 1]) : 0)})),
  channels: world.channels.map(l => line(l, 2, (q, i) => ground.land(q[i], q[i + 1]))), water: (world.waters ?? []).map(w => ({id: w.id, name: w.name, level: cm(w.level), shore: line(w.ring, 2, () => w.level)}))}));
writeFileSync(join(out, 'buildings.json'), JSON.stringify(world.buildings.map(b => ({id: b.id, name: b.name, model: 'worlds/' + b.folder + '/' + b.model + '.glb', basis: b.basis, x: cm(b.x), y: cm(b.z), z: cm(b.pad), yaw: deg(b.yaw)})), null, 1));

const glb = async (name, group) => { const b = await new E.GLTFExporter().parseAsync(group, {binary: true}); writeFileSync(join(out, name), Buffer.from(b)); let faces = 0; group.traverse(o => { if (o.isMesh) faces += (o.geometry.index?.count ?? o.geometry.getAttribute('position').count) / 3; }); return Math.round(faces); };
const named = (id, x) => { x.name = id; return x; }, built = new THREE.Group(), faces = {};
ground.ways.bridges.forEach((b, i) => built.add(named('bridge-' + i, E.bridgeKit(ground, b).group())));
for (const p of ground.ways.paths) for (const side of [E.LEFT, E.RIGHT]) for (const [a, b] of E.wallRuns(p, side)) built.add(named('wall-' + p.id + '-' + side + '-' + a, E.wallKit(ground, p, side, a, b).group()));
if (garden) built.add(named('botanical-garden', E.gardenKit(garden, []).group()));
faces['built.glb'] = await glb('built.glb', built); faces['lantern.glb'] = await glb('lantern.glb', E.lanternKit().group());
const steps = E.floraSteps(true), plants = new THREE.Group(), skin = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .9, side: THREE.DoubleSide});
for (const kind of E.PLANTS) steps.levels[kind].forEach((all, lod) => plants.add(named(kind + '_LOD' + lod, new THREE.Mesh(all[0], skin))));
faces['plants.glb'] = await glb('plants.glb', plants);

const files = ['heightmap-land.png', 'heightmap-recorded.png', 'plants.csv', 'lanterns.csv', 'splines.json', 'buildings.json', 'built.glb', 'lantern.glb', 'plants.glb'];
const manifest = {format: 'lemuria.living-earth.unreal.v1', standing: world.status, credit: world.credit, ways: {note: world.ways.note, credit: world.ways.credit}, axes: 'X east, Y south, Z up, centimetres; yaw in degrees', heightmaps: sheets, plants: {total: n, kinds: Object.fromEntries(Object.entries(count).map(([k, v]) => [k, {instances: v, name: E.SPECIES_OF[k].name}]))}, lanterns: lamps.length, buildings: world.buildings.length, triangles: faces,
  notTested: 'No Unreal Engine was available where this was made. The sizes and scales follow its Landscape documentation; the import itself still has to be tried.',
  files: Object.fromEntries(files.map(f => { const b = readFileSync(join(out, f)); return [f, {bytes: b.length, sha256: createHash('sha256').update(b).digest('hex')}]; }))};
writeFileSync(join(out, 'manifest.json'), JSON.stringify(manifest, null, 1));
writeFileSync(join(out, 'README.md'), `# Living Earth for Unreal Engine (optional)

${world.status}. ${world.ways.note}

${world.credit}. ${world.ways.credit} (keep this credit wherever the roads are shown).

1. Landscape mode > Import from File > \`heightmap-land.png\` (${W} x ${H}, ${sheets.land.sections}). Scale X ${sheets.land.scale.x}, Y ${sheets.land.scale.y}, Z ${sheets.land.scale.z}; location X ${sheets.land.location.x}, Y ${sheets.land.location.y}, Z ${sheets.land.location.z}. \`heightmap-recorded.png\` is the same land before pads and paths; its own numbers are in \`manifest.json\`.
2. Import \`built.glb\` at the origin: its pieces already stand where they belong. A glTF importer turns metres and Y-up into centimetres and Z-up itself; check one bridge against \`splines.json\`.
3. Import \`plants.glb\` and \`lantern.glb\`. Place them from \`plants.csv\` and \`lanterns.csv\` (centimetres) as hierarchical instances, for example with PCG. A mesh named \`kind_LOD0\` is the nearest. Trees are one metre tall before Scale.
4. \`splines.json\` has footpaths, recorded roads, drainage lines and the shore. \`buildings.json\` names the game's own models, built by \`npm run assets\`; they are not copied here.

The meshes have colours per corner, not textures. Not tried in Unreal yet.
`);
console.log(JSON.stringify({out, heightmap: [W, H], plants: n, lanterns: lamps.length, buildings: world.buildings.length, faces}));
