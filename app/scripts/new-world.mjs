// A new world in one line. It is a copy of src/worlds/start that one can walk in at once: nothing is asked and nothing is downloaded.
//   npm run new-world tea-garden "Tea garden"      then open /worlds/try/tea-garden
import {cpSync, existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

/** Writes the folder and the one line in the list of worlds. Returns what is wrong, or null. */
export function newWorld(id, name, app) {
  if (!/^[a-z][a-z0-9-]{1,40}$/.test(id ?? '')) return 'A world needs a short name in small letters, like tea-garden.';
  if (!name || /["\\<>{}`]/.test(name) || name.length > 60) return 'And the name players will read, in quotes: "Tea garden".';
  const list = join(app, '../assets/world-registry.v1.json'), text = readFileSync(list, 'utf8'), known = JSON.parse(text), to = join(app, 'src/worlds', id);
  if (existsSync(to) || [...known.worlds, ...known.wishes].some((w) => w.id === id)) return `There is already a world called ${id}.`;
  cpSync(join(app, 'src/worlds/start'), to, {recursive: true});
  for (const f of readdirSync(to)) { const p = join(to, f); writeFileSync(p, readFileSync(p, 'utf8').replace("world:'start'", `world:'${id}'`).replace('name="A new world"', `name=${JSON.stringify(name)}`)); }
  const line = `  {"id": "${id}", "name": ${JSON.stringify(name)}, "state": "in the making", "path": "/worlds/try/${id}", "source": "app/src/worlds/${id}", "door": "draft", "live": false, "together": "no", "moves_by": "app/src/world-kit/WorldView.tsx"}`;
  writeFileSync(list, text.replace(/\}(\s*)\],(\s*)"wishes"/, (_, a, b) => `},\n${line}${a}],${b}"wishes"`)); return null;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [id, name] = process.argv.slice(2), wrong = newWorld(id, name, fileURLToPath(new URL('..', import.meta.url)));
  if (wrong) { console.error(wrong); process.exit(1); }
  console.log(`${name} is there. Open /worlds/try/${id} and walk.\nIts land: app/src/worlds/${id}/land.ts, how it looks: World.tsx. Test it: npm run check:movement`);
}
