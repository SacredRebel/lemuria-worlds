// Build every Lemuria Worlds model from source, into assets/export (served at the site root).
// No binary is committed: worlds, Sanctuary, kit, landmarks and props come from the project's own
// deterministic generators; avatars come from pinned MIT Rocketbox sources plus Lemuria's linen and
// motion recipes. Needs Node 20+ and, for the linen textures, python3 with numpy and pillow.
//   node scripts/assets/build-all.mjs            build everything (downloads pinned sources once)
//   node scripts/assets/build-all.mjs --worlds   worlds and Quanta pictures only (no network, no python)
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const app = join(here, '../..'), repo = join(app, '..'), out = join(repo, 'assets/export');
const cache = join(app, '.cache/asset-sources');
const step = (name, fn) => { const t = Date.now(); process.stdout.write(name + ' … '); fn(); console.log('ok ' + (Date.now() - t) + 'ms'); };
const node = (script) => execFileSync(process.execPath, [join(here, script)], {stdio: ['ignore', 'ignore', 'inherit']});
const sha = (b) => createHash('sha256').update(b).digest('hex');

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
// Raster pictures listed in assets/quanta.json become .q2 Quanta files (see AGENTS.md → Images).
step('Quanta pictures', () => node('build-quanta.mjs'));
if (process.argv.includes('--worlds')) process.exit(0);

const stock = JSON.parse(readFileSync(join(app, 'src/avatar-pack/data/stock-human-avatars.v1.json'), 'utf8'));
mkdirSync(cache, {recursive: true});
for (const a of stock.assets) {
  const file = join(cache, a.name);
  if (existsSync(file) && sha(readFileSync(file)) === a.sha256) continue;
  process.stdout.write('download ' + a.name + ' … ');
  const res = await fetch(a.url);
  if (!res.ok) throw Error('Download failed: ' + a.url);
  const bytes = Buffer.from(await res.arrayBuffer());
  if (sha(bytes) !== a.sha256) throw Error('Pinned source hash mismatch for ' + a.name);
  writeFileSync(file, bytes);
  console.log('verified');
}
const {buildAvatars} = await import('./build-avatars.mjs');
await buildAvatars({cache, out, app, repo});
