// L75-10 Lyra: the city, its people and surfaces, built by assets/source/lyra and kept in the public black-mountain-spatial
// repository. Fetched at a pinned commit; every file must match the pinned manifest, and the manifest the hash in lyra.json.
//   node scripts/assets/import-lyra.mjs
import {download} from './download.mjs';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url)), sha = (b) => createHash('sha256').update(b).digest('hex');
export async function importLyra({out = join(here, '../../../assets/export/worlds/lyra')} = {}) {
  const pin = JSON.parse(readFileSync(join(here, 'lyra.json'), 'utf8')), base = `https://raw.githubusercontent.com/${pin.repository}/${pin.commit}/${pin.folder}/`;
  mkdirSync(out, {recursive: true});
  const get = async (file, hash) => {
    if (!/^[a-z0-9.-]+$/.test(file)) throw Error('Unexpected file name in the Lyra manifest: ' + file);
    const at = join(out, file); if (existsSync(at)) { const b = readFileSync(at); if (sha(b) === hash) return b; }
    const res = await download(base + file); if (!res.ok) throw Error(`Download failed (${res.status}): ${base + file}`);
    const b = Buffer.from(await res.arrayBuffer()); if (sha(b) !== hash) throw Error('Pinned source hash mismatch for ' + file); writeFileSync(at, b); return b;
  };
  const m = JSON.parse((await get('manifest.json', pin.manifest)).toString()), files = Object.entries(m.files);
  await Promise.all(files.map(([file, f]) => get(file, f.sha256)));
  return files.length;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) console.log(await importLyra(), 'files for Lyra');
