// The game menu is the same files in both games, and its list of worlds too. This writes their fingerprint; a test in each repository compares it.
//   node scripts/menu-fingerprint.mjs [path/to/black-mountain-spatial]     with a path it also copies the menu to twin/menu
import {createHash} from 'node:crypto';
import {cpSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dir = join(dirname(fileURLToPath(import.meta.url)), '../src/menu'), files = ['icons.mjs', 'geometry.mjs', 'keys.mjs', 'worlds.mjs', 'shared.mjs', 'doors.mjs', 'credits.mjs', 'thumbs.mjs', 'menu.mjs', 'menu.css'];
const sha256 = createHash('sha256').update(files.map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')).digest('hex');
writeFileSync(join(dir, 'fingerprint.json'), JSON.stringify({files, sha256}, null, 1) + '\n');
if (process.argv[2]) for (const f of [...files, 'fingerprint.json']) cpSync(join(dir, f), join(process.argv[2], 'twin/menu', f));
console.log(files.length + ' files ' + sha256);
