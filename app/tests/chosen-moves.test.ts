import {existsSync,readFileSync} from 'node:fs';
import {Bone,Group} from 'three';
import {afterEach,describe,expect,it} from 'vitest';
import {COURSE,courseHeight,SPOTS} from '../src/avatar-pack/course-land';
// @ts-expect-error the kit's own files have no types of their own
import {AIR,APART,CHOSEN,FIRST,JUMPS,LATER,PATHS,SET,SETS,STANDARD} from '../src/movement/real.mjs';
import {createClimber,createMover,createPerson,stepMover,stepPerson,useSet,WAYS,wearWay,type Person} from '../src/movement/index.mjs';
// @ts-expect-error a build script
import {bundle} from '../scripts/movement/build-moves.mjs';
// @ts-expect-error the same
import {CORE} from '../src/movement/core.mjs';
const real='../assets/source/moves-2026-12-28/real/',file=(n:string)=>readFileSync(real+n+'.move'),buf=(b:Buffer)=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length) as ArrayBuffer;
/** What the build writes, from the recorded files alone: the library's own moves are not needed for this. */
const served:Record<string,()=>ArrayBuffer>={'core-m.moves':()=>buf(bundle(FIRST.map((n:string)=>[n,file(n)]))),'recorded.moves':()=>buf(bundle(LATER.map((n:string)=>[n,file(n)]))),'real/real.json':()=>buf(readFileSync(real+'real.json'))};
const free='../assets/source/moves-free-2026-12-29/',light=(n:string)=>readFileSync(free+'real/'+n+'.move');
if(SETS.includes('free'))Object.assign(served,{'set-free/first.moves':()=>buf(bundle(FIRST.map((n:string)=>[n,light(n)]))),'set-free/recorded.moves':()=>buf(bundle(LATER.map((n:string)=>[n,light(n)]))),'set-free/real/real.json':()=>buf(readFileSync(free+'real/real.json'))});
const asked:string[]=[],get=async(u:string)=>{const n=u.replace('/lab/','');asked.push(n);const f=served[n];if(!f)throw Error('not served: '+n);return f()};
/** A bare skeleton of a grown person, bones along simple lines. */
function body(){const at:[string,string|null,number,number,number][]=[['Hips',null,0,.95,0],['Spine','Hips',0,.1,0],['Spine1','Spine',0,.12,0],['Spine2','Spine1',0,.13,0],['Neck','Spine2',0,.17,0],['Head','Neck',0,.1,.02]];
 for(const[s,k]of[['Left',1],['Right',-1]] as const)at.push([s+'Shoulder','Spine2',.06*k,.12,0],[s+'Arm',s+'Shoulder',.12*k,0,0],[s+'ForeArm',s+'Arm',.27*k,0,0],[s+'Hand',s+'ForeArm',.25*k,0,0],[s+'UpLeg','Hips',.09*k,-.03,0],[s+'Leg',s+'UpLeg',0,-.42,0],[s+'Foot',s+'Leg',0,-.42,-.02],[s+'ToeBase',s+'Foot',0,-.06,.13]);
 const g=new Group(),all=new Map<string,Bone>();for(const[n,p,x,y,z]of at){const b=new Bone();b.name=n;b.position.set(x,y,z);(p?all.get(p)!:g).add(b);all.set(n,b)}g.updateMatrixWorld(true);return g}
const person=(classic=false)=>createPerson(body(),{sex:'masculine',base:classic?'/none/':'/lab/',classic,get}) as Person;
describe('the moves Paul chose are everybody’s',()=>{
 it('his list, and nothing else: walk laf-b, jog rb, sprint sa; the earlier slide and ladder stay',()=>{
  expect(CHOSEN).toMatchObject({walk:'laf-b',stroll:'laf-b',jog:'rb',run:'sa'});const all=[...FIRST,...LATER];for(const n of['hi','sh','gr','hu','hr','hc','wc','jr','jh','jg','js','jl','jb','jm','vt','vh','up','br','rl','bm'])expect(all).toContain(n);for(const n of['ld','sl','su'])expect(all).not.toContain(n);
  for(const l of Object.values(JUMPS) as string[][])for(const n of l)expect(FIRST).toContain(n);const d=JSON.parse(readFileSync(real+'real.json','utf8'));for(const[n,[a,b]]of Object.entries(AIR.chosen) as [string,number[]][]){expect(a).toBeCloseTo(d[n].t0,5);expect(b).toBeCloseTo(d[n].t1,5)}
  for(const n of['walk','stroll','jog','run'])expect(CORE).not.toContain(n)});
 it('the first file brings them; a mover then goes as fast as the feet do',async()=>{
  const p=person();expect(p.moves.get('walk')).toBeNull();await p.ready;expect(p.moves.get('walk').name).toBe('walk');expect(p.moves.get('jog').name).toBe('jog');expect(asked.filter(n=>n==='core-m.moves').length).toBe(1);expect(asked).not.toContain('recorded.moves');
  const m=createMover(0,0,0,0),go=(o:object,s:number)=>{for(let i=0;i<s*60;i++){stepMover(m,{x:0,z:1,...o},{ground:()=>0},1/60);p.update(m,1/60,{ground:()=>0})}return m.speed};
  const walk=p.moves.get('walk').pace*p.body.size;expect(go({},3)).toBeCloseTo(walk,1);expect(walk).toBeGreaterThan(1.1);expect(walk).toBeLessThan(1.45);expect(p.body.report.move).toBe('walk');expect(go({sprint:true},4)).toBeGreaterThan(6)});
 it('the climbs come once, when somebody first needs them',async()=>{const p=person();await p.ready;await Promise.all([p.moves.more!(),p.moves.more!()]);expect(asked.filter(n=>n==='recorded.moves').length).toBe(1);expect(p.body.real.m.vt.name).toBeTruthy();expect(p.body.real.m.rl.low).toBe(true)});
 it('a classic body keeps the library’s own steps',()=>{const p=person(true);p.ready.catch(()=>{});expect(p.moves.real).toBeNull();expect(p.body.real).toBeNull();expect(createMover().table).toBeUndefined()});
 it('the first way of moving is the chosen standard itself: nothing more to fetch',async()=>{expect(WAYS[0]).toMatchObject({id:'normal',walk:null,run:null,idle:null});const p=person();await p.ready;expect(await wearWay(p,'normal')).toBe(true);expect(p.body.own.has('walk')).toBe(false)});
});
// a public release may hold one set only (scripts/release-moves.mjs)
describe.skipIf(!SETS.includes('free'))('the free set stands beside the chosen one',()=>{
 afterEach(async()=>{await useSet('chosen')});
 it('has the same names, and nobody wears it unless it is asked for',()=>{
  expect(STANDARD).toBe('chosen');expect(SET.now).toBe('chosen');for(const n of[...FIRST,...LATER])expect(existsSync(free+'real/'+n+'.move'),n).toBe(true);for(const p of APART)for(const d of[free,'../assets/source/moves-2026-12-28/'])expect(existsSync(d+p+'.move'),d+p).toBe(true);
  const d=JSON.parse(readFileSync(free+'real/real.json','utf8'));for(const n of[...FIRST,...LATER].filter(n=>!['laf-b','rb','sa'].includes(n)))expect(d[n],n).toBeTruthy();for(const[n,[a,b]]of Object.entries(AIR.free) as [string,number[]][]){expect(a,n).toBeCloseTo(d[n].t0,5);expect(b,n).toBeCloseTo(d[n].t1,5)}});
 it('is put on and off in the middle of a walk: no stop, no jump of a limb, the feet still hold',async()=>{
  const p=person();await p.ready;const m=createMover(0,0,0,0),toe=()=>['LeftHand','RightHand','LeftFoot','RightFoot'].flatMap(n=>{const e=p.rig.bones.find((b:{name:string})=>b?.name===n).matrixWorld.elements;return[e[12],e[13],e[14]]});let was:number[]|null=null,most=0;
  const walk=(s:number)=>{for(let i=0;i<s*60;i++){stepMover(m,{x:0,z:1},{ground:()=>0},1/60);p.update(m,1/60,{ground:()=>0});p.rig.bones[0].updateMatrixWorld(true);const now=toe();if(was)for(let k=0;k<now.length;k+=3)most=Math.max(most,Math.hypot(now[k]-was[k],now[k+1]-was[k+1],now[k+2]-was[k+2]));was=now}};
  walk(2);const calm=most,old=p.moves.get('walk'),v=m.speed;most=0;expect(await useSet('free')).toBe(true);expect(p.moves.get('walk')).not.toBe(old);walk(.5);expect(p.body.report.move).toBe('walk');expect(m.speed).toBeGreaterThan(v*.7);expect(most).toBeLessThan(calm*1.6);walk(2);expect(m.speed).toBeCloseTo(p.moves.get('walk').pace*p.body.size,1);
  await useSet('chosen');expect(p.moves.get('walk')).toBe(old);walk(.5);expect(p.body.report.move).toBe('walk')});
 it('vaults, hops up and pulls itself up on the practice course as well',async()=>{
  await useSet('free');const p=person();await p.ready;await p.moves.more!();expect(PATHS.vt.f).toBeUndefined();
  for(const[spot,act,top]of[['Low wall','vault',0],['Crate','hop',.95],['Chest-high wall','pull',1.8]] as const){const[x,z,yaw,y=courseHeight(x,z)]=SPOTS[spot],m=createMover(x,y,z,yaw),c=createClimber(),did=new Set<string>();for(let i=0;i<(act==='pull'?200:110);i++){stepPerson(c,m,{x:0,z:-1,run:act!=='pull',hold:act!=='pull',action:act==='pull'&&i===96},COURSE,1/60);p.update(m,1/60,{ground:courseHeight});if(c.doing)did.add(c.doing.act);expect(Number.isFinite(m.x+m.y+m.z)).toBe(true);if(act==='pull'&&did.has('pull')&&!c.doing)break}
   expect([...did],spot).toContain(act);expect(m.y,spot).toBeCloseTo(top,1)}});
});
