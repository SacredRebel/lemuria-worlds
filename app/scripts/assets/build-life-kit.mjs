// World life and sound for Living Earth: MIT farm animals and CC0 sound effects, pinned by commit and sha256.
// - Animals: Microsoft Rocketbox bodies (MIT) with movement made in rocketbox-animals.mjs, one GLB each.
// - Sounds: Kenney's starter kits (sounds CC0, code MIT), copied as they are (small .ogg files).
// Output: assets/export/assets/life/*.glb and assets/export/assets/sound/*.ogg (git-ignored, like the motion kit).
import {download} from './download.mjs';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {buildAnimals} from './rocketbox-animals.mjs';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const KENNEY = 'https://raw.githubusercontent.com/KenneyNL/';
export const SOUNDS = {
  // footsteps on grass (soft) and on paved ground (bright): one recording of several steps each, cut in the browser
  'steps-grass.ogg': [KENNEY + 'Starter-Kit-FPS/185fd2326d74a5cf858cffc616f87cf9696f9cc0/sounds/walking.ogg', '51d44e4ce2e06607f7be1bb7fe60d7630c78fdbcd608e7c65d5a8910cc88680c'],
  'steps-path.ogg': [KENNEY + 'Starter-Kit-3D-Platformer/3fa8a04b1c01ab23db43123d4ce814a34c3fc7f0/sounds/walking.ogg', 'e4043660b7bc15bd1ec208c4193838da5a2618bde6f35e3d76654557268aa221'],
  'jump-a.ogg': [KENNEY + 'Starter-Kit-FPS/185fd2326d74a5cf858cffc616f87cf9696f9cc0/sounds/jump_a.ogg', '8aba76c0bedcbb0eed297d1617500b48fefc674272b168b3f06418a2ab0a940b'],
  'jump-b.ogg': [KENNEY + 'Starter-Kit-FPS/185fd2326d74a5cf858cffc616f87cf9696f9cc0/sounds/jump_b.ogg', '47e6e32edfebfb884b9dfd6116dccf0cda81af09bd36009022cf99464837e59c'],
  'land.ogg': [KENNEY + 'Starter-Kit-3D-Platformer/3fa8a04b1c01ab23db43123d4ce814a34c3fc7f0/sounds/land.ogg', '145a1c17125dc4d344ac135bc5073e35ea12e19700ca30ee6e1e477010b4dca0'],
  'thud.ogg': [KENNEY + 'Starter-Kit-3D-Platformer/3fa8a04b1c01ab23db43123d4ce814a34c3fc7f0/sounds/fall.ogg', 'e5d4c5b36e738eeb55ee9c8deffd526af313623e50580a096302021c4e138268'],
};

/** The horse to ride: Mark's, made for the Black Mountain map (public repository), taken as it is. */
const TWIN = 'https://raw.githubusercontent.com/SacredRebel/black-mountain-spatial/03316c471b7595407bac49a91c17db4dbedf6f8f/twin/assets/';
const RIDDEN = {'horse-ridden.glb': [TWIN + 'horse.glb', 'ceb476024356280d496f74dfc876197c0e6aede573615b9c66ba9db3ef94dd52'], 'HORSE-LICENSE.txt': [TWIN + 'HORSE-LICENSE.txt', '42549491dbdb19ac92ae69c4dd4396706dbc86eab03dddd36e13d6e78e868b1e']};

async function pinned(cache, name, url, want) {
  const file = join(cache, name);
  if (existsSync(file) && sha(readFileSync(file)) === want) return readFileSync(file);
  const res = await download(url);
  if (!res.ok) throw Error('Download failed: ' + url);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (sha(bytes) !== want) throw Error('Pinned source hash mismatch for ' + url);
  writeFileSync(file, bytes);
  return bytes;
}

export async function buildLifeKit({cache, out}) {
  const dir = join(cache, 'life'); mkdirSync(dir, {recursive: true});
  const life = join(out, 'assets/life'), sound = join(out, 'assets/sound'); mkdirSync(life, {recursive: true}); mkdirSync(sound, {recursive: true});
  const report = {};
  for (const f of readdirSync(life)) if (f.endsWith('.glb')) rmSync(join(life, f)); // generated files only
  Object.assign(report, await buildAnimals({cache, dir: life}));
  for (const [name, [url, want]] of Object.entries(SOUNDS)) writeFileSync(join(sound, name), await pinned(dir, 'sound-' + name, url, want));
  for (const [name, [url, want]] of Object.entries(RIDDEN)) writeFileSync(join(life, name), await pinned(dir, name, url, want));
  writeFileSync(join(life, 'LICENSE.txt'), 'Animals: Microsoft Rocketbox, Copyright (c) 2020 Microsoft, MIT (text in ../avatars/ROCKETBOX-LICENSE.txt); movement by Lemuria.\nSounds (../sound): Kenney starter kits, CC0 1.0 (https://kenney.nl).\n');
  return report;
}

if (process.argv[1]?.endsWith('build-life-kit.mjs')) {
  const app = join(import.meta.dirname, '../..');
  console.log(await buildLifeKit({cache: join(app, '.cache/asset-sources'), out: join(app, '../assets/export')}));
}
