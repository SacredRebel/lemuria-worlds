// Build every Lemuria Worlds model from source, into assets/export (served at the site root).
// No binary is committed: worlds, Sanctuary, kit, landmarks and props come from the project's own
// deterministic generators; Oak Sanctuary's source is a numpy script; avatars come from pinned MIT Rocketbox sources plus Lemuria's linen and
// motion recipes. Needs Node 20+ and, for the linen textures, python3 with numpy and pillow.
//   node scripts/assets/build-all.mjs            build everything (downloads pinned sources once)
//   node scripts/assets/build-all.mjs --worlds   worlds and Quanta pictures only (no network, no python)
import {download} from './download.mjs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';

const here = fileURLToPath(new URL('.', import.meta.url));
const app = join(here, '../..'), repo = join(app, '..'), out = join(repo, 'assets/export');
const cache = join(app, '.cache/asset-sources');
const step = (name, fn) => { const t = Date.now(); process.stdout.write(name + ' … '); fn(); console.log('ok ' + (Date.now() - t) + 'ms'); };
const node = (script) => execFileSync(process.execPath, [join(here, script)], {stdio: ['ignore', 'ignore', 'inherit']});
const sha = (b) => createHash('sha256').update(b).digest('hex');

step('L84 physical production contract', () => execFileSync(process.execPath, [join(here, 'l84-validate.mjs'), '--dictionary'], {stdio: ['ignore', 'inherit', 'inherit']}));
step('Sanctuary source', () => node('source-sanctuary-generator.mjs'));
step('Sanctuary kit', () => {
  const source = join(out, 'worlds/sanctuary-kit/source-sanctuary.glb');
  copyFileSync(join(out, 'worlds/sanctuary-kit/rebuilt-source/sanctuary.glb'), source);
  // Record which generated source the kit was cut from (V8 maths can differ in the last float digit).
  const manifestPath = join(out, 'worlds/sanctuary-kit/manifest.json'), bytes = readFileSync(source);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  manifest.sourceBlob = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  node('rebuild-sanctuary-kit.mjs');
});
step('Seven worlds', () => node('build-seven-worlds.mjs'));
step('World detail', () => node('build-world-detail.mjs'));
step('Landmarks', () => node('write-landmarks.mjs'));
step('Textured Sanctuary', () => node('build-lemurian-sanctuary.mjs'));
step('Temple and garden', () => node('generate-lemuria-assets.mjs'));
// Founding residence family (Black Mountain proposal, conceptual): 10 houses, LOD0 + LOD1 each.
step('Founding residences', () => node('residence-family-generator.mjs'));
// Lemuria Village (arrival, territory L; Black Mountain proposal, conceptual): 3 buildings on the residence kit.
step('Lemuria Village', () => node('village-family-generator.mjs'));
// Buildings compiled from the L59 architectural drawings (Black Mountain proposal): 30 one-level types.
step('Drawn buildings', () => node('drawn-building-generator.mjs'));
// The founding estates (Black Mountain proposal): the same compiler on the L60 and L61 drawings.
step('Founding estates', () => node('founding-estate-generator.mjs'));
step('Architecture registry', () => execFileSync(process.execPath, [join(here, 'build-architecture-registry.mjs'), '--check'], {stdio: ['ignore', 'ignore', 'inherit']}));
// Sacred Collection (L63-06 sacred architecture; Black Mountain proposal, conceptual): walkable concepts from the L63 source.
step('Sacred Collection', () => node('sacred-collection-generator.mjs'));
// The Lemuria World Resort and International Healing Center (L66): recovered originals and new concepts.
step('Resort and healing center', () => node('resort-generator.mjs'));
// Mark's finished models take the place of the buildings made above (assets/deliveries.v1.json; empty until one arrives).
{
  const {placeDeliveries} = await import('./deliveries.mjs');
  await placeDeliveries({out: join(out, 'worlds'), cache: join(app, '.cache/deliveries')});
}
// Raster pictures listed in assets/quanta.json become .q2 Quanta files (see AGENTS.md → Images).
step('Quanta pictures', () => node('build-quanta.mjs'));
// The Temple of Resonance campus (L72-06): eleven concept buildings round the great temple, pinned by commit and hash. Before the room light, which reads them.
if (!process.argv.includes('--worlds')) {
  const t = Date.now(); process.stdout.write('Temple of Resonance campus … ');
  const {importResonanceCampus} = await import('./import-resonance-campus.mjs');
  await importResonanceCampus({out: join(out, 'worlds/resonance'), cache: join(cache, 'l72-06')});
  console.log('ok ' + (Date.now() - t) + 'ms');
}
// L69-B: Lemuria Signature Estate 1.2.0 takes the place of the compiled 1.1.0 (import-signature.mjs says how to go back).
// It comes before the room light, which is worked out from the finished rooms, and before the ground, which reads how much room the house needs.
{
  const t = Date.now(); process.stdout.write('Signature Estate 1.2.0 … ');
  const {importSignature} = await import('./import-signature.mjs');
  await importSignature();
  console.log('ok ' + (Date.now() - t) + 'ms');
}

// Material library as KTX2 texture arrays, and the stored light of every walk-in building. Both keep what has not changed.
step('Material library', () => node('build-surfaces.mjs'));
step('Room light', () => node('build-room-light.mjs'));
if (process.argv.includes('--worlds')) process.exit(0);

// The Sanctuary city's stone, paving, grass, leaves and clouds, drawn from numbers; drawn again only when their script has changed.
step('City pictures', () => {
  const script = join(here, 'city-pictures.py'), to = join(out, 'worlds/city'), mark = join(app, '.cache/city-pictures.txt'), now = sha(readFileSync(script)), names = ['bark', 'grass', 'paving', 'stone'].flatMap((n) => [n, n + '-relief']).concat('clouds', 'leaves', 'leaves-small');
  if (existsSync(mark) && readFileSync(mark, 'utf8') === now && names.every((n) => existsSync(join(to, n + '.webp')))) return;
  execFileSync(process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'), ['-B', script, to], {stdio: ['ignore', 'ignore', 'inherit']}); mkdirSync(join(app, '.cache'), {recursive: true}); writeFileSync(mark, now);
});

// Oak Sanctuary: the project's own published Oak source, run with python3 and numpy, then fitted to the browser.
step('Oak Sanctuary', () => node('oak-sanctuary-generator.mjs'));

// World Portal artwork (Mark's, from the public playground-app repository), pinned by hash like the avatars.
const art = 'https://raw.githubusercontent.com/SacredRebel/playground-app/31a82fede53f63a5cd89ab19a6483a09d63bab05/public/assets/lemuria/';
mkdirSync(join(out, 'portal'), {recursive: true});
for (const [name, hash] of [['portal-sanctuary.webp', 'b8c47a568e58f5b38cbd847198c13eb7b1424781abd5ecde5c72bb3e865fb803'], ['portal-traveler.webp', 'b785fd49a2ee7be4a7765b0dc2d4969078978424fc53b4a59096f89e4cac412c'], ['portal-earth.webp', '4b6acc8cfa8cc2bb9637e2efb20c1de94c1ca420936df1d33d6f212c32b8b874']]) {
  const file = join(out, 'portal', name);
  if (existsSync(file) && sha(readFileSync(file)) === hash) continue;
  const res = await download(art + name);
  if (!res.ok) throw Error('Download failed: ' + art + name);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (sha(bytes) !== hash) throw Error('Pinned source hash mismatch for ' + name);
  writeFileSync(file, bytes);
}

// The pictures of the game menu, the village paving, Lyra's models and the two newest signs: from the map's public repository, pinned by commit and hash (menu.json, paving.json, lyra.json, signs.json).
for (const [list, to] of [['menu', 'menu'], ['paving', 'worlds/earth-kit/paving'], ['lyra', 'worlds/lyra'], ['signs', 'menu']]) {
  const menu = JSON.parse(readFileSync(new URL(list + '.json', import.meta.url), 'utf8')), dir = join(out, to), from = `https://raw.githubusercontent.com/${menu.repository}/${menu.commit}/${menu.folder}/`;
  mkdirSync(dir, {recursive: true});
  await Promise.all(Object.entries(menu.files).map(async ([name, hash]) => {
    const file = join(dir, name); if (existsSync(file) && sha(readFileSync(file)) === hash) return;
    const res = await download(from + name); if (!res.ok) throw Error('Download failed: ' + from + name);
    const bytes = Buffer.from(await res.arrayBuffer()); if (sha(bytes) !== hash) throw Error('Pinned source hash mismatch for ' + name);
    writeFileSync(file, bytes);
  }));
}

// Living Earth ground from the pinned Black Mountain geographic pack (heights, streams and where named places sit).
{
  const t = Date.now(); process.stdout.write('Living Earth ground … ');
  const {buildLivingEarth} = await import('./build-living-earth.mjs');
  await buildLivingEarth({cache, out});
  console.log('ok ' + (Date.now() - t) + 'ms');
}

// L66-04 masterworks: ten concept spaces from the public black-mountain-spatial repository, pinned by commit and hash.
{
  const t = Date.now(); process.stdout.write('Masterworks … ');
  const {importMasterworks} = await import('./import-masterworks.mjs');
  await importMasterworks({out: join(out, 'worlds/masterworks')});
  // The Temple of Resonance (L71-01) joins their list: a concept without a place on the land.
  const {buildResonance} = await import('./resonance-temple-generator.mjs');
  buildResonance({out: join(out, 'worlds/masterworks')});
  console.log('ok ' + (Date.now() - t) + 'ms');
}

// The colour masks of the two stock people (Playground's), at the commit and with the hashes that src/avatar-pack/dye.ts names.
{
  const dye = readFileSync(join(app, 'src/avatar-pack/dye.ts'), 'utf8'), from = /MASKS='([^']+)'/.exec(dye)[1], dir = join(out, 'assets/avatars/masks'); mkdirSync(dir, {recursive: true});
  const masks = [...dye.matchAll(/'((?:aarav|ananya)-(?:head|body))':'([0-9a-f]{64})'/g)]; if (masks.length !== 4) throw Error('The colour masks were not found in dye.ts');
  for (const [, name, hash] of masks) {
    const file = join(dir, name + '.png'); if (existsSync(file) && sha(readFileSync(file)) === hash) continue;
    const res = await download(from + name + '.png'); if (!res.ok) throw Error('Download failed: ' + from + name + '.png');
    const bytes = Buffer.from(await res.arrayBuffer()); if (sha(bytes) !== hash) throw Error('Pinned source hash mismatch for ' + name); writeFileSync(file, bytes);
  }
}

const stock = JSON.parse(readFileSync(join(app, 'src/avatar-pack/data/stock-human-avatars.v1.json'), 'utf8'));
mkdirSync(cache, {recursive: true});
for (const a of stock.assets) {
  const file = join(cache, a.name);
  if (existsSync(file) && sha(readFileSync(file)) === a.sha256) continue;
  process.stdout.write('download ' + a.name + ' … ');
  const res = await download(a.url);
  if (!res.ok) throw Error('Download failed: ' + a.url);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (sha(bytes) !== a.sha256) throw Error('Pinned source hash mismatch for ' + a.name);
  writeFileSync(file, bytes);
  console.log('verified');
}
const {buildAvatars} = await import('./build-avatars.mjs');
await buildAvatars({cache, out, app, repo});
// Our own copy of the stock bodies (verified above): the app asks this site first, then the pinned address.
// Beside each stands the same file packed (`.glbz`, gzip): 2 MB instead of 4.7, unpacked and hash-checked by stock-avatars.ts.
for (const a of stock.assets) { copyFileSync(join(cache, a.name), join(out, 'assets/avatars', a.name)); writeFileSync(join(out, 'assets/avatars', a.name + 'z'), gzipSync(readFileSync(join(cache, a.name)), {level: 9})); }

// Body moves (Microsoft Rocketbox, MIT, and Quaternius, CC0) for the four humans, loaded on demand by motion-kit.ts.
{
  const t = Date.now(); process.stdout.write('Motion kit … ');
  const {buildMotionKit} = await import('./build-motion-kit.mjs');
  await buildMotionKit({cache, out});
  console.log('ok ' + (Date.now() - t) + 'ms');
}

// The movement library (src/movement/library.mjs): one small file per move, for every person in every world and on the map.
{
  const t = Date.now(); process.stdout.write('Movement library … ');
  const {buildMoves} = await import('../movement/build-moves.mjs');
  await buildMoves({cache, out});
  console.log('ok ' + (Date.now() - t) + 'ms');
}

// Lemuria's people (Microsoft Rocketbox, MIT): ten bodies with speaking faces and lighter copies for a distance (people.ts).
{
  const t = Date.now(); process.stdout.write('People … ');
  const {buildPeople} = await import('./rocketbox-people.mjs');
  await buildPeople({cache, out});
  console.log('ok ' + (Date.now() - t) + 'ms');
}

// World life and sound (CC0): Quaternius farm animals and Kenney footsteps / jump / land, loaded lazily by kit/Life.tsx and kit/Sound.tsx.
{
  const t = Date.now(); process.stdout.write('Life and sound kit … ');
  const {buildLifeKit} = await import('./build-life-kit.mjs');
  await buildLifeKit({cache, out});
  console.log('ok ' + (Date.now() - t) + 'ms');
}

// Gym and training equipment (Poly Pizza, CC0 and CC BY), pinned by hash: assets/gym/*.glb (avatar-pack/gym.tsx).
step('Gym equipment', () => execFileSync(process.execPath, [join(app, 'scripts/gym/pack.mjs')], {stdio: ['ignore', 'ignore', 'inherit']}));
