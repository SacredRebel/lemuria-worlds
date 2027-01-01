// Writes src/movement/canon.mjs: where each bone of the resting man points. Needed again only if the canonical body changes.
//   node scripts/movement/canon.mjs   (needs the Rocketbox body in .cache, as build-moves.mjs leaves it)
import {writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parse, pinned, rBone} from '../assets/rocketbox-clips.mjs';
import {BONES, TOWARDS} from '../../src/movement/bones.mjs';
import {fbxSource, ready} from './convert.mjs';
const app = join(dirname(fileURLToPath(import.meta.url)), '../..'), cache = process.env.CACHE ?? join(app, '.cache/asset-sources'), body = 'Male_Adult_04';
await ready;
const {rest} = fbxSource(await parse(await pinned(cache, `Avatars/Adults/${body}/Export/${body}.fbx`)), rBone);
const towards = BONES.map((b, i) => TOWARDS[i] < 0 ? 0 : rest[BONES[TOWARDS[i]]].p.clone().sub(rest[b].p).normalize().toArray().map((v) => +v.toFixed(4)));
writeFileSync(process.env.TO ?? join(app, 'src/movement/canon.mjs'), `// Where each bone points in the resting body all moves were written for (Rocketbox ${body}, MIT), looking along +z with its left at +x.\n// Another body rests a little differently; its rest is turned onto this one first (rig.mjs). Made once by scripts/movement/canon.mjs.\nexport const CANON = ${JSON.stringify(towards)};\n`);
