// The kit is the same files in both games. This writes their fingerprint; a test in each repository compares it.
//   node scripts/movement/fingerprint.mjs [path/to/black-mountain-spatial]     with a path it also copies the kit to twin/movement
import {createHash} from 'node:crypto';
import {cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir = join(dirname(fileURLToPath(import.meta.url)), '../../src/movement'), files = readdirSync(dir).filter((f) => f.endsWith('.mjs') || f === 'LICENCES.md').sort();
const sha256 = createHash('sha256').update(files.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')).digest('hex');
writeFileSync(join(dir, 'fingerprint.json'), JSON.stringify({files, sha256}, null, 1) + '\n');
if (process.argv[2]) { const to = join(process.argv[2], 'twin/movement'); rmSync(to, {recursive: true, force: true}); mkdirSync(to, {recursive: true}); for (const f of [...files, 'fingerprint.json']) cpSync(join(dir, f), join(to, f)); }
console.log(files.length + ' files ' + sha256);
