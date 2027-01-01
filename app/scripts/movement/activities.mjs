// The activities of the menu (avatar-pack/doing.ts) as a plain list for a game without React: the Black Mountain map reads it.
//   node --experimental-transform-types scripts/movement/activities.mjs     writes src/movement/activities.mjs; a test fails when it is old
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
export function text(listed, once) {
  const rows = listed.flatMap((l) => l.acts.map((a) => ({id: a.id, name: a.name, list: l.name, ...(a.breath ? {breath: a.breath} : a.kit ? {kit: a.kit} : {file: a.file}), ...(a.tool ? {tool: a.tool} : {}), ...(once(a) ? {once: true} : {})})));
  return '// Written by scripts/movement/activities.mjs from avatar-pack/doing.ts. Do not change it here.\nexport const LISTS = ' + JSON.stringify(listed.map((l) => ({name: l.name, icon: l.icon}))) + ';\nexport const ACTIVITIES = [\n' + rows.map((r) => '  ' + JSON.stringify(r)).join(',\n') + ',\n];\n';
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const {listed, once} = await import('../../src/avatar-pack/doing.ts'); writeFileSync(new URL('../../src/movement/activities.mjs', import.meta.url), text(listed, once)); }
