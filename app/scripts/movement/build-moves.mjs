// Builds the movement library: every line of src/movement/library.mjs becomes one small file in assets/export/assets/moves.
// Sources are fetched by commit and checked by hash (sources.lock.json); nothing binary is kept in Git.
//   node scripts/movement/build-moves.mjs [--lock]     --lock writes down the hashes of sources that have none yet
import {createHash} from 'node:crypto';
import {cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {download} from '../assets/download.mjs';
import {QCOMMIT, QSOURCE, clipGlb, loadQuaternius} from '../assets/quaternius-clips.mjs';
import {RCOMMIT, RSOURCE, parse, pinned, rBone} from '../assets/rocketbox-clips.mjs';
import {LIBRARY} from '../../src/movement/library.mjs';
import {ANIMALS} from '../../src/movement/animals.mjs';
import {CORE} from '../../src/movement/core.mjs';
import {APART, FIRST, LATER, SETS, STANDARD} from '../../src/movement/real.mjs';
import {fbxSource, glbSource, mBone, ready, toMove} from './convert.mjs';

const here = dirname(fileURLToPath(import.meta.url)), LOCK = join(here, 'sources.lock.json');
export const MCOMMIT = '342da14956893dab0d2a4687588c2ce09f423e01', MSOURCE = 'https://github.com/Mesh2Motion/mesh2motion-app';
const FOLDER = {XY: 'xy', STILL: 'static', TURN: 'xyz'}, BODY = {masculine: 'Male_Adult_04', feminine: 'Female_Adult_07'};
/** Where each set of recorded moves lies under assets/source. */
export const SOURCE = {chosen: 'moves-2026-12-28', free: 'moves-free-2026-12-29'};
const recorded = (set, n) => readFileSync(join(here, '../../../assets/source', SOURCE[set], 'real', n + '.move'));
const sha = (b) => createHash('sha256').update(b).digest('hex');

/** Several moves in one file, so that the first steps need one request: 'LMVP' | u32 head length | [[name, offset], …] | the files. */
export function bundle(files) {
  let at = 0; const list = files.map(([name, b]) => { const o = [name, at]; at += b.length + (4 - b.length % 4) % 4; return o; }), json = JSON.stringify(list), head = Buffer.from(json.padEnd(Math.ceil(json.length / 4) * 4)), long = Buffer.alloc(4); long.writeUInt32LE(head.length);
  return Buffer.concat([Buffer.from('LMVP'), long, head, ...files.map(([, b]) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]))]);
}

export async function buildMoves({cache, out, lock: writeLock = false, only, log = () => {}}) {
  await ready; const dir = join(out, 'assets/moves'); if (!only) rmSync(dir, {recursive: true, force: true}); mkdirSync(join(dir, 'animals'), {recursive: true});
  const old = existsSync(LOCK) ? JSON.parse(readFileSync(LOCK, 'utf8')) : {}, now = {};
  const check = (key, bytes) => { const h = sha(bytes); if (old[key] && old[key] !== h) throw Error('Pinned source hash mismatch for ' + key); if (!old[key] && !writeLock) throw Error('No hash on record for ' + key + ' (build-moves.mjs --lock)'); now[key] = h; return bytes; };
  const rocket = async (path) => check('rocketbox/' + path, await pinned(cache, path, old['rocketbox/' + path]));
  const mesh = async (path) => {
    const d = join(cache, 'mesh2motion'), file = join(d, path.replaceAll('/', '__')); mkdirSync(d, {recursive: true}); let b = existsSync(file) ? readFileSync(file) : null;
    if (!b || (old['mesh2motion/' + path] && sha(b) !== old['mesh2motion/' + path])) { const r = await download(`https://raw.githubusercontent.com/Mesh2Motion/mesh2motion-app/${MCOMMIT}/static/assets/${path}`); if (!r.ok) throw Error('Download failed: ' + path); b = Buffer.from(await r.arrayBuffer()); writeFileSync(file, b); }
    return check('mesh2motion/' + path, b);
  };
  const rest = {}; for (const [sex, body] of Object.entries(BODY)) rest[sex] = fbxSource(await parse(await rocket(`Avatars/Adults/${body}/Export/${body}.fbx`)), rBone).rest;
  const mRest = glbSource(await mesh('human/animations/rest-pose.glb'), mBone).rest, quaternius = await loadQuaternius(cache), made = {}, facts = {};
  const jobs = Object.entries(LIBRARY).filter(([n]) => !only || only.includes(n));
  const one = async ([name, line]) => {
    const opts = {name, fps: line.fps, kind: line.kind === 'lift' ? 'path' : line.kind, lift: line.kind === 'lift', loop: !!line.loop, from: line.start, to: line.end, hold: !!line.hold};
    if (line.from === 'R') for (const sex of Object.keys(BODY)) {
      const [folder, clip] = line.src.split('/'), m = toMove(fbxSource(await parse(await rocket(`Animations/all_animations_max_motextr_${FOLDER[folder]}/${sex[0]}_${clip}.max.fbx`)), rBone, rest[sex]), rest.masculine, opts);
      made[`${sex[0]}-${name}`] = Buffer.from(m.bytes); facts[name] = {seconds: +m.seconds.toFixed(2)};
    } else {
      let source; if (line.from === 'M') source = glbSource(await mesh(`human/animations/${line.src ?? name}.glb`), mBone, mRest);
      else source = glbSource(clipGlb(quaternius, name, {src: line.src}).glb, (n) => n, 'nodes'); // that library rests in its own nodes
      const m = toMove(source, rest.masculine, opts); made[name] = Buffer.from(m.bytes); facts[name] = {seconds: +m.seconds.toFixed(2)};
    }
  };
  for (let i = 0; i < jobs.length; i += 6) await Promise.all(jobs.slice(i, i + 6).map(one));
  for (const [n, b] of Object.entries(made)) writeFileSync(join(dir, n + '.move'), b);
  if (!only) { // the full package of 28 December, finished files: activities, ways of moving, recorded jumps and climbs, and the bodies of the flying animals
    const full = join(here, '../../../assets/source/moves-2026-12-28'); for (const d of ['acts', 'ways', 'real']) cpSync(join(full, d), join(dir, d), {recursive: true}); 
    mkdirSync(join(out, 'assets/beasts'), {recursive: true}); for (const [name, path] of [['dragon', 'dragon/model.glb'], ['eagle', 'bird/variations/eagle.glb']]) writeFileSync(join(out, 'assets/beasts', name + '.glb'), await mesh(path));
    // the two sets of recorded moves (real.mjs): the standard in its place, the other one beside it
    for (const set of SETS) { const from = join(here, '../../../assets/source', SOURCE[set]), to = set === STANDARD ? dir : join(dir, 'set-' + set); for (const d of ['acts', 'ways', 'real']) mkdirSync(join(to, d), {recursive: true}); for (const p of APART) cpSync(join(from, p + '.move'), join(to, p + '.move')); cpSync(join(from, 'real'), join(to, 'real'), {recursive: true}); if (set !== STANDARD) { writeFileSync(join(to, 'first.moves'), bundle(FIRST.map((n) => [n, recorded(set, n)]))); writeFileSync(join(to, 'recorded.moves'), bundle(LATER.map((n) => [n, recorded(set, n)]))); } }
  }
  if (!only) {
    for (const s of ['m', 'f']) writeFileSync(join(dir, `core-${s}.moves`), bundle([...CORE.map((n) => [n, made[`${s}-${n}`] ?? made[n]]), ...FIRST.map((n) => [n, recorded(STANDARD, n)])]));
    writeFileSync(join(dir, 'recorded.moves'), bundle(LATER.map((n) => [n, recorded(STANDARD, n)])));
    for (const [animal, moves] of Object.entries(ANIMALS)) for (const m of ['rest-pose', ...Object.keys(moves)]) writeFileSync(join(dir, 'animals', `${animal}-${m}.glb`), await mesh(`${animal}/animations/${m}.glb`));
    check('mesh2motion/LICENSE-CC0.MD', await (async () => { const f = join(cache, 'mesh2motion', 'LICENSE-CC0.MD'); if (!existsSync(f)) { const r = await download(`https://raw.githubusercontent.com/Mesh2Motion/mesh2motion-app/${MCOMMIT}/LICENSE-CC0.MD`); writeFileSync(f, Buffer.from(await r.arrayBuffer())); } return readFileSync(f); })());
    if (writeLock) writeFileSync(LOCK, JSON.stringify(Object.fromEntries(Object.entries(now).sort()), null, 1) + '\n');
    writeFileSync(join(dir, 'moves.json'), JSON.stringify({sources: {R: {from: RSOURCE, commit: RCOMMIT, licence: 'MIT'}, M: {from: MSOURCE, commit: MCOMMIT, licence: 'CC0 1.0'}, Q: {from: QSOURCE, commit: QCOMMIT, licence: 'CC0 1.0'}}, moves: facts}));
  }
  log(`${Object.keys(made).length} files, ${(Object.values(made).reduce((s, b) => s + b.length, 0) / 1e6).toFixed(1)} MB`); return {made, facts};
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const app = join(here, '../..'), out = process.env.OUT ?? join(app, '../assets/export'), cache = process.env.CACHE ?? join(app, '.cache/asset-sources');
  await buildMoves({cache, out, lock: process.argv.includes('--lock'), only: process.env.ONLY?.split(','), log: console.log});
}
