// Turns this checkout into one that holds only the free movements, for a public release: the files of Ubisoft (LAFAN1) and Mixamo go,
// the free set of 29 December takes their places and names, and the credits say so. docs/MOVES-SOURCES.md says why.
//   node scripts/release-moves.mjs --yes        on a branch of its own, never on duet/game; afterwards both fingerprints (menu, movement) with the map
import {copyFileSync, cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs'; import {dirname, join} from 'node:path'; import {fileURLToPath} from 'node:url';
import {APART} from '../src/movement/real.mjs';
if (!process.argv.includes('--yes')) throw Error('This takes files out of the checkout. On a release branch: node scripts/release-moves.mjs --yes');
const app = join(dirname(fileURLToPath(import.meta.url)), '..'), source = join(app, '../assets/source'), full = join(source, 'moves-2026-12-28'), free = join(source, 'moves-free-2026-12-29');
if (!existsSync(free)) throw Error('Already done: the free set is the only one here');
// the files: whatever the two sets do not share, and everything recorded for walking, jumping and climbing
rmSync(join(full, 'real'), {recursive: true}); cpSync(join(free, 'real'), join(full, 'real'), {recursive: true});
for (const p of APART) copyFileSync(join(free, p + '.move'), join(full, p + '.move'));
for (const n of ['laf-b', 'rb', 'sa']) rmSync(join(full, 'ways', n + '.move'), {force: true}); // the walks that stood there for choosing
copyFileSync(join(free, 'README.md'), join(full, 'README-free.md')); rmSync(free, {recursive: true});
/** Each change has to find its place exactly once, or nothing is written. */
const change = (path, list) => { const file = join(app, path); let s = readFileSync(file, 'utf8'); for (const [from, to] of list) { if (s.split(from).length !== 2) throw Error(path + ': not found once: ' + from.slice(0, 60)); s = s.replace(from, () => to); } writeFileSync(file, s); };
const air = readFileSync(join(app, 'src/movement/real.mjs'), 'utf8').match(/\n {2}free: (\{.*\}),/)[1];
change('src/movement/real.mjs', [
  ["SETS = ['chosen', 'free']", "SETS = ['chosen']"], [readFileSync(join(app, 'src/movement/real.mjs'), 'utf8').match(/\n {2}chosen: (\{.*\}),/)[1], air], ['\n  free: ' + air + ',', ''],
  ['// The recorded moves that Paul chose by eye on 28 December 2026: the standard of everybody who walks on the kit.', '// The recorded moves of everybody who walks on the kit, all made from free recordings and free tools (assets/source/moves-2026-12-28/README-free.md).'],
  ['// There are two sets with the same names: the chosen one, and one made only from free recordings and free tools, to compare\n// (assets/source/moves-free-2026-12-29/README.md). STANDARD is the one place that says which of them the game plays.', '// A second set can stand beside them to compare; this checkout holds one.']]);
change('src/movement/ways.mjs', [['100STYLE by Ian Mason (CC BY 4.0) and Mixamo, made by scripts/movement/styles.mjs.', '100STYLE by Ian Mason (CC BY 4.0) and the free set, listed in LICENCES.md.']]);
change('../docs/MOVES-SOURCES.md', [['Written on 29 December 2026 for a later decision. Nothing has been taken out, deleted or rewritten.', `> **On this branch it is done:** \`app/scripts/release-moves.mjs\` has taken the bound files out and put the free set in their places. The rest of
> this page describes \`duet/game\`, where both sets lie side by side.

Written on 29 December 2026 for a later decision.`]]);
change('src/menu/credits.mjs', [
  ["{what:'Walk, run, sprint, recorded jumps and climbs', who:'LAFAN1 by Ubisoft La Forge', terms:'CC BY-NC-ND 4.0, not for commercial use'}", "{what:'In-betweens of walks, jumps and climbs', who:'MotionBricks by NVIDIA', terms:'NVIDIA Open Model Agreement'}"],
  ["{what:'Many activities', who", "{what:'Walk, run, sprint, jumps and many activities', who"], ["  {what:'Other activities', who:'Mixamo by Adobe', terms:'Used inside the game'},\n", '']]);
change('src/movement/LICENCES.md', [
  ['They are not free for every use:', 'All of them may be used in a sold game:'],
  ['- Walk, run, sprint, and the recorded jumps, vaults and climbs: LAFAN1, Ubisoft La Forge, CC BY-NC-ND 4.0 (not for commercial use, no changed versions passed on).\n', '- Walk, run, sprint, and the recorded jumps, vaults and climbs: Carnegie Mellon, as below, and poses set by hand, with NVIDIA\'s MotionBricks between them (`assets/source/moves-2026-12-28/README-free.md`).\n'],
  ['- Other activities (40 of `acts`, and the ways `mx-*`), and the clips behind the hanging and climbing moves: Mixamo, Adobe. Free to use in a game, also a sold one; the animation files themselves may not be given away.\n', ''],
  ["Beside them stands a free set with the same names, made from Carnegie Mellon's recordings and with NVIDIA's MotionBricks (`assets/source/moves-free-2026-12-29/README.md`). `STANDARD` in `real.mjs` says which of the two the game plays.\n\n", '']]);
change('../assets/source/moves-2026-12-28/README.md', [['- Other activities, `mx-*`: Mixamo.\n- Walk, run, sprint and recorded jumps and climbs: LAFAN1, Ubisoft La Forge, CC BY-NC-ND 4.0 (non-commercial).', '- Walk, run, sprint, recorded jumps and climbs, the other activities and `mx-*` (only the name is old): Carnegie Mellon and MotionBricks, listed in `README-free.md`.']]);
console.log(readdirSync(join(full, 'real')).length + ' recorded files, ' + APART.length + ' activities and ways replaced, one set left');
