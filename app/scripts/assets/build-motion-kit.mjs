// Ready Player Me animation library (free to use, see its LICENSE.md): mocap clips for the four humans.
// Files are pinned to one commit and hash-checked; the clip GLBs carry no mesh, so they are copied as they are.
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {QCOMMIT, QPLAN, QSOURCE, clipGlb, loadQuaternius} from './quaternius-clips.mjs';
import {MHASH, MPLAN, MSOURCE, loadMixamo, mixamoClip} from './mixamo-clips.mjs';

export const COMMIT = 'c841f8ba6f290b62fa0a3c19dddd0e5e8444f1e5';
export const SOURCE = 'https://github.com/readyplayerme/animation-library';
const here = dirname(fileURLToPath(import.meta.url));
export const MANIFEST = join(here, '../../src/avatar-pack/data/motion-kit.v1.json');
const sha = b => createHash('sha256').update(b).digest('hex');

// move -> [masculine path, feminine path] under glb/. RPM has no wave clip, so an expression with a raised hand stands in (see `note`).
// Punch, hit, crouch idle, sit, talk and jump-land come from Quaternius (quaternius-clips.mjs), kick and block from Mixamo (mixamo-clips.mjs).
// `hold` freezes a clip on its first pose.
const L = 'masculine/glb/locomotion/', FL = 'feminine/glb/locomotion/';
export const PLAN = {
  idle: [L.replace('locomotion', 'idle') + 'M_Standing_Idle_Variations_002', FL.replace('locomotion', 'idle') + 'F_Standing_Idle_Variations_001'],
  walk: [L + 'M_Walk_001', FL + 'F_Walk_002'],
  jog: [L + 'M_Jog_001', FL + 'F_Jog_001'],
  run: [L + 'M_Run_001', FL + 'F_Run_001'],
  jumpStart: [L + 'M_Jog_Jump_002', FL + 'F_Jog_Jump_Small_001'],
  jumpAir: [L + 'M_Falling_Idle_002', FL + 'F_Falling_Idle_001'],
  crouchWalk: [L + 'M_Crouch_Walk_003', FL + 'F_Crouch_Walk_001'],
  wave: ['masculine/glb/expression/M_Standing_Expressions_013', 'feminine/glb/expression/M_Standing_Expressions_013', 'RPM has no wave: the expression with a hand raised over the head'],
  dance1: ['masculine/glb/dance/M_Dances_003', 'masculine/glb/dance/F_Dances_001'],
  dance2: ['masculine/glb/dance/M_Dances_001', 'masculine/glb/dance/F_Dances_005'],
  dance3: ['masculine/glb/dance/M_Dances_005', 'masculine/glb/dance/F_Dances_006'],
  dance4: ['masculine/glb/dance/M_Dances_011', 'masculine/glb/dance/F_Dances_007'],
};
export const fileName = (sex, move) => `${sex}-${move}.glb`;

/** The clips' own node poses are just their first frame, so the loader needs RPM's T-pose as the rest pose: bone -> local {p, q}. */
function restOf(glb) {
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  return Object.fromEntries(json.nodes.filter((n) => n.rotation).map((n) => [n.name, {p: n.translation, q: n.rotation}]));
}

async function fetchPinned(path) {
  const res = await fetch(`https://raw.githubusercontent.com/readyplayerme/animation-library/${COMMIT}/${path}.glb`);
  if (!res.ok) throw Error('Download failed: ' + path);
  return Buffer.from(await res.arrayBuffer());
}

export async function buildMotionKit({cache, out}) {
  const dir = join(out, 'assets/motion'); mkdirSync(dir, {recursive: true});
  mkdirSync(join(cache, 'rpm'), {recursive: true});
  const old = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {moves: {}};
  const moves = {};
  for (const [move, [m, f, note, hold]] of Object.entries(PLAN)) {
    moves[move] = {rig: 'rpm', ...(note && {note}), ...(hold && {hold: true})};
    for (const [sex, path] of [['masculine', m], ['feminine', f]]) {
      const want = old.moves[move]?.[sex], file = join(cache, 'rpm', path.replaceAll('/', '__') + '.glb');
      let bytes = existsSync(file) ? readFileSync(file) : null;
      if (!bytes || (want?.sha256 && sha(bytes) !== want.sha256)) {
        bytes = await fetchPinned(path);
        if (want?.sha256 && sha(bytes) !== want.sha256) throw Error('Pinned source hash mismatch for ' + path);
        writeFileSync(file, bytes);
      }
      moves[move][sex] = {path, size: bytes.length, sha256: sha(bytes)};
      writeFileSync(join(dir, fileName(sex, move)), bytes);
    }
  }
  // Quaternius: the same move names, one clip for both sexes (a second copy keeps the manifest's both-sexes shape)
  const q = await loadQuaternius(cache), qRest = {};
  for (const [move, spec] of Object.entries(QPLAN)) {
    const {glb, rest} = clipGlb(q, move, spec); Object.assign(qRest, rest);
    const file = {path: spec.src, size: glb.length, sha256: sha(glb)};
    moves[move] = {rig: 'quaternius', ...(spec.note && {note: spec.note}), ...(spec.end && {hold: true}), masculine: file, feminine: file};
    for (const sex of ['masculine', 'feminine']) writeFileSync(join(dir, fileName(sex, move)), glb);
  }
  // Mixamo: the same, from the owner's library
  const mx = loadMixamo(cache), mRest = {};
  for (const [move, spec] of Object.entries(MPLAN)) {
    const {glb, rest} = mixamoClip(mx, move, spec); Object.assign(mRest, rest);
    const file = {path: spec.src, size: glb.length, sha256: sha(glb)};
    moves[move] = {rig: 'mixamo', ...(spec.note && {note: spec.note}), ...(spec.holdAt !== undefined && {hold: true}), masculine: file, feminine: file};
    for (const sex of ['masculine', 'feminine']) writeFileSync(join(dir, fileName(sex, move)), glb);
  }
  const rest = {}, restOut = {};
  for (const sex of ['masculine', 'feminine']) {
    const path = `${sex}/glb/${sex[0].toUpperCase() + sex.slice(1)}_TPose`, want = old.rest?.[sex];
    const bytes = await fetchPinned(path);
    if (want?.sha256 && sha(bytes) !== want.sha256) throw Error('Pinned source hash mismatch for ' + path);
    rest[sex] = {path, size: bytes.length, sha256: sha(bytes)}; restOut[sex] = restOf(bytes);
  }
  writeFileSync(join(dir, 'rest.json'), JSON.stringify({...restOut, quaternius: qRest, mixamo: mRest}));
  const manifest = {schemaVersion: 1, source: SOURCE, commit: COMMIT, license: 'Ready Player Me Animation Library License (free to use in projects)', rest, quaternius: {source: QSOURCE, commit: QCOMMIT, license: 'CC0 1.0 (Quaternius Universal Animation Library)'}, mixamo: {source: MSOURCE, sha256: MHASH, license: 'Mixamo clips as supplied in the owner\'s library (no licence text in the zip)'}, moves};
  const text = JSON.stringify(manifest, null, 2) + '\n';
  if (!existsSync(MANIFEST) || readFileSync(MANIFEST, 'utf8') !== text) writeFileSync(MANIFEST, text);
  return manifest;
}
