// The body moves of the four humans. Two sources, both free to change and pass on: Microsoft Rocketbox motion capture (MIT),
// made for these very bodies, and Quaternius' Universal Animation Library (CC0) for what Rocketbox lacks. Files are pinned to
// one commit and hash-checked. (Until December 2026 most moves came from the Ready Player Me library; its licence allows them
// on Ready Player Me avatars only and forbids passing them on, so none of it may be used here.)
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {QCOMMIT, QPLAN, QSOURCE, clipGlb, loadQuaternius} from './quaternius-clips.mjs';
import {RCOMMIT, RSOURCE, rocketboxClips} from './rocketbox-clips.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const MANIFEST = join(here, '../../src/avatar-pack/data/motion-kit.v1.json');
const sha = b => createHash('sha256').update(b).digest('hex');
export const fileName = (sex, move) => `${sex}-${move}.glb`;

export async function buildMotionKit({cache, out}) {
  const dir = join(out, 'assets/motion'); mkdirSync(dir, {recursive: true});
  for (const f of readdirSync(dir)) if (/^(masculine|feminine)-\w+\.glb$/.test(f)) rmSync(join(dir, f)); // generated files only
  const old = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {moves: {}};
  const {moves, rest: restOut, restFiles: rest} = await rocketboxClips({cache, old, write: (sex, move, glb) => writeFileSync(join(dir, fileName(sex, move)), glb)});
  // Quaternius: the same move names, one clip for both bodies (a second copy keeps the manifest's both-bodies shape)
  const q = await loadQuaternius(cache), qRest = {};
  for (const [move, spec] of Object.entries(QPLAN)) {
    const {glb, rest} = clipGlb(q, move, spec); Object.assign(qRest, rest);
    const file = {path: spec.src, size: glb.length, sha256: sha(glb)};
    moves[move] = {rig: 'quaternius', ...(spec.note && {note: spec.note}), ...(spec.end && {hold: true}), masculine: file, feminine: file};
    for (const sex of ['masculine', 'feminine']) writeFileSync(join(dir, fileName(sex, move)), glb);
  }
  writeFileSync(join(dir, 'rest.json'), JSON.stringify({...restOut, quaternius: qRest}));
  const manifest = {schemaVersion: 1, source: RSOURCE, commit: RCOMMIT, license: 'MIT (Microsoft Rocketbox, Copyright (c) 2020 Microsoft)', rest, quaternius: {source: QSOURCE, commit: QCOMMIT, license: 'CC0 1.0 (Quaternius Universal Animation Library)'}, moves};
  const text = JSON.stringify(manifest, null, 2) + '\n';
  if (!existsSync(MANIFEST) || readFileSync(MANIFEST, 'utf8') !== text) writeFileSync(MANIFEST, text);
  return manifest;
}
