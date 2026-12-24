// L66-04 masterworks: models and drawings built in the public black-mountain-spatial repository from its own Blender source.
// Fetched at a pinned commit; every file must match the hash in the pinned manifest, and the manifest the hash below.
//   node scripts/assets/import-masterworks.mjs
// To move the pin: change `commit` and `manifest` in masterworks.json (sha256sum of manifest-l66-04.json).
import {download} from './download.mjs';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), sha = (b) => createHash('sha256').update(b).digest('hex');
export async function importMasterworks({out = join(here, '../../../assets/export/worlds/masterworks')} = {}) {
  const pin = JSON.parse(readFileSync(join(here, 'masterworks.json'), 'utf8')), base = `https://raw.githubusercontent.com/${pin.repository}/${pin.commit}/${pin.folder}/`;
  mkdirSync(out, {recursive: true});
  const get = async (file, hash, to) => {
    const at = join(out, to); if (existsSync(at)) { const b = readFileSync(at); if (sha(b) === hash) return b; }
    const res = await download(base + file); if (!res.ok) throw Error(`Download failed (${res.status}): ${base + file}`);
    const b = Buffer.from(await res.arrayBuffer()); if (sha(b) !== hash) throw Error('Pinned source hash mismatch for ' + file); writeFileSync(at, b); return b;
  };
  const m = JSON.parse((await get('manifest-l66-04.json', pin.manifest, 'manifest.json')).toString());
  await Promise.all(m.spaces.flatMap((s) => [get(s.lod0.file, s.lod0.sha256, s.slug + '.glb'), get(s.plan.file, s.plan.sha256, s.slug + '-plan.svg'), get(s.section.file, s.section.sha256, s.slug + '-section.svg')]));
  return m.spaces.length;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) console.log(await importMasterworks(), 'masterworks');
