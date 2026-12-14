// Recover the stills and films that scripts/media-capture.mjs printed into a `media` job log.
// Usage:
//   gh api repos/SacredRebel/lemuria-worlds/actions/jobs/<job-id>/logs > media.log
//   node scripts/media-recover.mjs media.log out/media
// Writes every LEMURIA-MEDIA-BEGIN/END block as its file, checks each byte count against the BEGIN line,
// writes manifest.json from the LEMURIA-MEDIA-MANIFEST line, and prints name, bytes and sha256.
import {createReadStream, mkdirSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {basename, join} from 'node:path';
import {createInterface} from 'node:readline';

const [log, out = 'media'] = process.argv.slice(2);
if (!log) { console.error('usage: node scripts/media-recover.mjs <job log> [out dir]'); process.exit(2); }
mkdirSync(out, {recursive: true});
let name = null, want = 0, parts = [], bad = 0, count = 0;
for await (const raw of createInterface({input: createReadStream(log, 'utf8'), crlfDelay: Infinity})) {
  const line = raw.replace(/^\uFEFF/, '').replace(/^\S+Z /, ''); // GitHub's log has byte-order marks where its chunks join
  if (line.startsWith('LEMURIA-MEDIA-BEGIN ')) { const [, n, b] = line.split(/\s+/); name = basename(n); want = Number(b); parts = []; continue; }
  if (line.startsWith('LEMURIA-MEDIA-END')) {
    const data = Buffer.from(parts.join(''), 'base64');
    writeFileSync(join(out, name), data); count++;
    const ok = data.length === want; if (!ok) bad++;
    console.log(`${ok ? 'ok ' : 'BAD'} ${name} ${data.length} sha256:${createHash('sha256').update(data).digest('hex')}`);
    name = null; continue;
  }
  // Keep only the standard alphabet: Node would also read - and _ (base64url) from stray log text.
  if (name) { parts.push(line.replace(/[^A-Za-z0-9+/=]/g, '')); continue; }
  if (line.startsWith('LEMURIA-MEDIA-MANIFEST ')) writeFileSync(join(out, 'manifest.json'), JSON.stringify(JSON.parse(line.slice(23)), null, 2) + '\n');
}
console.log(`${count} files, ${bad} with a wrong size`);
process.exit(bad || !count ? 1 : 0);
