// Every move in every world (docs/MOVEMENT.md). Paul's rule: add, never replace. When this fails, something that a player could choose
// is gone, a world does not offer what the table says, or a new world or a field of the table has been forgotten.
import {existsSync,readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import KEPT from './kept-moves.json';
import {ACTS} from '../src/avatar-pack/acts';
import {anywhere,doing,LISTS,listed,once,startAct,stopAct} from '../src/avatar-pack/doing';
import {ROBE_ACTS,RobeActor,robeWays} from '../src/avatar-pack/robe-acts';
import {isWay,MADE} from '../src/avatar-pack/ways';
import {ACTIVITIES,createMover,Legs,MANNERS,Robe,WAYS} from '../src/movement/index.mjs';
// @ts-expect-error the kit's own files have no types of their own
import {LIBRARY} from '../src/movement/library.mjs';
// @ts-expect-error the same
import {APART} from '../src/movement/real.mjs';
// @ts-expect-error a build script
import {shown,table,text} from '../scripts/moves-table.mjs';
// @ts-expect-error the same
import {text as activities} from '../scripts/movement/activities.mjs';

type Row={id:string;name:string;registry:string[];source:string;walks?:string;repo?:string;still?:boolean;waits?:string;robe?:'legs'|'cloth';cells:Record<string,string>};
const T=table() as {columns:{id:string;name:string}[];worlds:Row[]},root='../',has=(w:Row)=>w.repo?false:existsSync(w.source),walked=T.worlds.filter(w=>!w.still&&!w.waits);
const LIST:Record<string,string>={dance:'Dance',yoga:'Yoga',taichi:'Tai chi',qigong:'Qigong',kungfu:'Kung fu and karate',ninja:'Ninja',breath:'Breathing',train:'Training without equipment',practice:'Practice and breath',music:'Music and gatherings'};

describe('every move in every world',()=>{
 it('no way, no activity and no move of the library has disappeared',()=>{
  const ways=WAYS.map(w=>w.id),acts=ACTS.map(a=>a.id),moves=Object.keys(LIBRARY);
  expect(KEPT.ways.filter(w=>!ways.includes(w))).toEqual([]);expect(KEPT.activities.filter(a=>!acts.includes(a))).toEqual([]);expect(KEPT.moves.filter(m=>!moves.includes(m))).toEqual([]);expect(KEPT.ways.length).toBe(38);
 });
 it('what is new is written down as well, so that it is kept from now on',()=>{
  expect(WAYS.map(w=>w.id).filter(w=>!KEPT.ways.includes(w))).toEqual([]);expect(ACTS.map(a=>a.id).filter(a=>!KEPT.activities.includes(a))).toEqual([]);
 });
 it('every way and every activity has its recorded file, in the chosen set and in the free one while there are two',()=>{
  const chosen=root+'assets/source/moves-2026-12-28/',free=root+'assets/source/moves-free-2026-12-29/',gone:string[]=[];
  for(const w of WAYS)for(const n of[w.walk,w.run,w.idle])if(n&&!existsSync(chosen+'ways/'+n+'.move'))gone.push(w.id+': '+n);
  for(const a of ACTS)if(a.file&&!existsSync(chosen+'acts/'+a.file+'.move'))gone.push(a.id+': '+a.file);
  if(existsSync(free))for(const p of APART as string[])if(!existsSync(free+p+'.move'))gone.push('free: '+p);
  expect(gone).toEqual([]);
 });
 it('the menu lists every activity that can be done on bare ground, each once; the rest stands in its own place',()=>{
  const all=listed.flatMap(l=>l.acts.map(a=>a.id)),groups=LISTS.flatMap(l=>l.groups);expect(new Set(all).size).toBe(all.length);
  expect(ACTS.filter(a=>groups.includes(a.group)&&anywhere(a)).map(a=>a.id).sort()).toEqual([...all].sort());for(const l of listed)expect(l.acts.length,l.name).toBeGreaterThan(4);
 });
 it('"As this world was made" stands beside the 38 ways',()=>{expect(isWay(MADE)).toBe(true);expect(WAYS.some(w=>w.id===MADE)).toBe(false)});
 it('the table has every world and every field, each with a mark or a reason',()=>{
  const empty:string[]=[];for(const w of T.worlds)for(const c of T.columns){const v=w.cells[c.id];if(!v||v!=='works'&&v!=='open'&&v.length<12||v==='open'&&!w.waits)empty.push(w.id+': '+c.id)}expect(empty).toEqual([]);
  // A world that was waited for is here: its fields want filling.
  expect(T.worlds.filter(w=>w.waits&&has(w)).map(w=>w.id)).toEqual([]);
  const reg=root+'assets/world-registry.v1.json';if(existsSync(reg)){const ids=(JSON.parse(readFileSync(reg,'utf8')) as {worlds:{id:string}[]}).worlds.map(w=>w.id),mine=T.worlds.flatMap(w=>w.registry);expect(ids.filter(i=>!mine.includes(i))).toEqual([])}
 });
 it('docs/MOVEMENT.md shows this table (node scripts/moves-table.mjs writes it)',()=>{expect(shown()).toBe(text(T))});
 it('a world offers what the table says',()=>{
  const wrong:string[]=[];for(const w of walked){if(w.repo)continue;expect(has(w),w.id).toBe(true);if(w.walks)expect(readFileSync(w.source,'utf8'),w.id).toMatch(/<Explorer\b/);const s=readFileSync(w.walks??w.source,'utf8');
   const acts=/\bacts:\s*\{/.test(s),ways=/\bways:\s*\{/.test(s);if(!acts)wrong.push(w.id+' offers no activities');if(!ways&&!['sanctuary','start'].includes(w.id)/* built on the shared movement: their first walk is the shared one */)wrong.push(w.id+' says nothing of its first walk');
   if(w.robe){if(!/only:\s*ROBE_ACTS/.test(s)||!new RegExp('only:\\s*robeWays\\('+(w.robe==='legs')+'\\)').test(s))wrong.push(w.id+' offers more than a robe can show')}else if(/\bacts:\s*\{[^}]*only:/.test(s))wrong.push(w.id+' leaves activities out without a word in the table');
   for(const[c,list]of Object.entries(LIST)){const some=listed.find(l=>l.name===list)!.acts.some(a=>!w.robe||ROBE_ACTS.includes(a.id));if(some!==(w.cells[c]==='works'))wrong.push(w.id+': '+c)}}
  expect(wrong).toEqual([]);
 });
 it('the map reads the same list of activities',()=>{expect(readFileSync('src/movement/activities.mjs','utf8')).toBe(activities(listed,once));expect(ACTIVITIES.length).toBe(listed.flatMap(l=>l.acts).length)});
});
describe('a figure in a robe',()=>{
 it('has its own set of ways, and what it cannot show is left out',()=>{const a=robeWays(true),b=robeWays(false);expect(a).toContain('normal');for(const id of a)expect(KEPT.ways).toContain(id);for(const no of['pockets','phone','plane','gorilla','zombie','knees'])expect(a).not.toContain(no);expect(b.every(id=>a.includes(id))).toBe(true);expect(a.length).toBe(Object.keys(MANNERS).length+1);expect(ROBE_ACTS.every(id=>listed.some(l=>l.acts.some(x=>x.id===id)))).toBe(true)});
 it('walks exactly as before without a manner, leans and bobs with one, and its feet still stay where they came down',()=>{
  const run=(id:string|null)=>{const r=new Robe(),l=new Legs({hip:.82,wide:.1,thigh:.39,shin:.35});r.manner=id?MANNERS[id]:null;let lean=0,bob=0,slid=0;const was=[{x:0,z:0,down:false},{x:0,z:0,down:false}];for(let i=0;i<360;i++){const at={x:0,y:0,z:i/60*1.5,ry:0};r.step(at,1/60);l.step(at,r,1/60);if(i>120){lean=Math.max(lean,r.lean);bob=Math.max(bob,r.bob)}l.foot.forEach((f,k)=>{const w=was[k],down=!f.swing&&f.t>=1;if(down&&w.down)slid+=Math.hypot(f.x-w.x,f.z-w.z);was[k]={x:f.x,z:f.z,down}})}return{lean,bob,slid}};
  const plain=run(null),sad=run('sad'),bouncy=run('bouncy');expect(sad.lean).toBeGreaterThan(plain.lean+.1);expect(bouncy.bob).toBeGreaterThan(plain.bob*2);for(const id of[null,...Object.keys(MANNERS)])expect(run(id).slid,String(id)).toBeLessThan(.01);
 });
 it('sits down to breathe, says the word, and gets up with the first step',()=>{
  const a=new RobeActor(),m=createMover();startAct('breath-box');for(let i=0;i<180;i++)a.step(m,1/60);expect(a.sit).toBeGreaterThan(.95);expect(a.breath).toBeGreaterThan(.3);m.want=1;a.step(m,1/60);expect(doing()).toBeNull();for(let i=0;i<120;i++)a.step(m,1/60);expect(a.sit).toBe(0);m.want=0;
  startAct('formal_bow');let most=0;for(let i=0;i<260;i++){a.step(m,1/60);most=Math.max(most,a.bow)}expect(most).toBeGreaterThan(.9);expect(doing()).toBeNull();stopAct();
 });
});
