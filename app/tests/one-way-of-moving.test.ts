// One way of moving (docs/MOVEMENT.md): no world brings its own walker or its own speeds. When this fails for a new world, hand the
// world to the kit in src/movement; do not add it to the lists below.
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {dirname,join,normalize} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe,expect,it} from 'vitest';

const src=fileURLToPath(new URL('../src/',import.meta.url)),kit=join(src,'movement');
const files=(d:string):string[]=>readdirSync(d).flatMap(f=>{const p=join(d,f);return statSync(p).isDirectory()?files(p):/\.tsx?$/.test(f)&&!f.endsWith('.d.ts')?[p]:[]});
const all=files(src).filter(f=>!f.startsWith(kit)).map(f=>({name:f.slice(src.length).replace(/\\/g,'/'),dir:dirname(f),text:readFileSync(f,'utf8')}));
/** Walkers from before the kit, kept only for ?walker=old. */
const OLD=['worlds/living-earth/OldKitPlay.tsx','worlds/living-earth/movement.ts','worlds/living-earth/kit/steady.ts','worlds/sanctuary/sanctuary-locomotion.ts','avatar-pack/character-controller.ts','avatar-pack/motion-kit.ts',/* also the body of a model without a person's skeleton */'avatar-pack/HumanModel.tsx',/* the player's own choice, As this world was made */'avatar-pack/made-walks.ts'];
/** They read the walking keys and move nobody: hands, menus, a globe that turns, a door that opens the world. */
const HANDS=['game/WalkStick.tsx','game/walk-hands.ts','game/new-menu/side.tsx','worlds/living-earth/input.ts','worlds/living-earth/LivingEarth.tsx','worlds/living-earth/tale/pad-menu.ts','worlds/future-earth/FutureEarthExplorer.tsx','avatar-pack/MovementCourse.tsx','worlds/skysea/Skysea.tsx'];
/** For the comparison on the practice course only. */
const COMPARED=['avatar-pack/course-other.ts','avatar-pack/PracticeCourse.tsx'];
const usesKit=(f:typeof all[number],deep=2):boolean=>[...f.text.matchAll(/from\s*'(\.[^']+)'/g)].some(m=>{const p=normalize(join(f.dir,m[1]));if(p.startsWith(kit))return true;if(!deep)return false;const next=all.find(q=>join(src,q.name).replace(/\.tsx?$/,'')===p);return Boolean(next&&/kit|motion|locomotion|\/body\.ts$/i.test(next.name)&&usesKit(next,deep-1))});

describe('one way of moving',()=>{
 it('whoever reads the walking keys or the stick walks on the kit',()=>{
  const own=all.filter(f=>/KeyW|'ArrowUp'|<WalkStick/.test(f.text)&&![...OLD,...HANDS].includes(f.name)&&!usesKit(f)).map(f=>f.name);
  expect(own).toEqual([]);
 });
 it('no other mover is used: no physics walker, no ready-made controller',()=>{
  const own=all.filter(f=>/from\s*'(ecctrl|three-player-controller)[^']*'|import\('(ecctrl|three-player-controller)|KinematicCharacterController/.test(f.text)&&![...OLD,...COMPARED].includes(f.name)).map(f=>f.name);
  expect(own).toEqual([]);
 });
 it('no world has walking speeds of its own: they stand in src/movement/table.mjs',()=>{
  const own:string[]=[];for(const f of all){if(OLD.includes(f.name))continue;for(const m of f.text.matchAll(/\b(WALK|RUN|SPRINT|JOG)(_SPEED|_PACE)?\s*=\s*\d*\.?\d+|\b(walk|run|sprint|jog)(Speed|Pace)\s*[:=]\s*\d*\.?\d+|\{[^{}]*\bwalk:\s*\d*\.?\d+[^{}]*\b(run|jog|sprint):\s*\d*\.?\d+/g))if(!/ride|wildlife/.test(f.name))own.push(f.name+': '+m[0].slice(0,60))}
  expect(own).toEqual([]);
 });
 it('the kit is the files its fingerprint names; the map has the same ones',()=>{
  const f=JSON.parse(readFileSync(join(kit,'fingerprint.json'),'utf8')) as {files:string[];sha256:string};
  expect(readdirSync(kit).filter(n=>n.endsWith('.mjs')||n==='LICENCES.md').sort()).toEqual(f.files);
  expect(createHash('sha256').update(f.files.map(n=>readFileSync(join(kit,n),'utf8')).join('\n')).digest('hex')).toBe(f.sha256);
 });
});
