import {createHash} from 'node:crypto';
import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {Bone,Group} from 'three';
import {describe,expect,it} from 'vitest';
import {ACTS} from '../src/avatar-pack/acts';
import {COURSE,courseHeight,SPOTS} from '../src/avatar-pack/course-land';
// @ts-expect-error the kit's own files have no types of their own
import {AIR,CHOSEN,FIRST,JUMPS,LATER,PATHS} from '../src/movement/real.mjs';
import {createClimber,createMover,createPerson,stepMover,stepPerson,WAYS,wearWay,type Person} from '../src/movement/index.mjs';
// @ts-expect-error a build script
import {bundle} from '../scripts/movement/build-moves.mjs';
// @ts-expect-error the same
import {CORE} from '../src/movement/core.mjs';
const real='../assets/source/moves-2026-12-28/real/',file=(n:string)=>readFileSync(real+n+'.move'),buf=(b:Buffer)=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length) as ArrayBuffer;
/** What the build writes, from the recorded files alone: the library's own moves are not needed for this. */
const served:Record<string,()=>ArrayBuffer>={'core-m.moves':()=>buf(bundle(FIRST.map((n:string)=>[n,file(n)]))),'recorded.moves':()=>buf(bundle(LATER.map((n:string)=>[n,file(n)]))),'real/real.json':()=>buf(readFileSync(real+'real.json'))};
const asked:string[]=[],get=async(u:string)=>{const n=u.replace('/lab/','');asked.push(n);const f=served[n];if(!f)throw Error('not served: '+n);return f()};
/** A bare skeleton of a grown person, bones along simple lines. */
function body(){const at:[string,string|null,number,number,number][]=[['Hips',null,0,.95,0],['Spine','Hips',0,.1,0],['Spine1','Spine',0,.12,0],['Spine2','Spine1',0,.13,0],['Neck','Spine2',0,.17,0],['Head','Neck',0,.1,.02]];
 for(const[s,k]of[['Left',1],['Right',-1]] as const)at.push([s+'Shoulder','Spine2',.06*k,.12,0],[s+'Arm',s+'Shoulder',.12*k,0,0],[s+'ForeArm',s+'Arm',.27*k,0,0],[s+'Hand',s+'ForeArm',.25*k,0,0],[s+'UpLeg','Hips',.09*k,-.03,0],[s+'Leg',s+'UpLeg',0,-.42,0],[s+'Foot',s+'Leg',0,-.42,-.02],[s+'ToeBase',s+'Foot',0,-.06,.13]);
 const g=new Group(),all=new Map<string,Bone>();for(const[n,p,x,y,z]of at){const b=new Bone();b.name=n;b.position.set(x,y,z);(p?all.get(p)!:g).add(b);all.set(n,b)}g.updateMatrixWorld(true);return g}
const person=(classic=false)=>createPerson(body(),{sex:'masculine',base:classic?'/none/':'/lab/',classic,get}) as Person;
describe('the recorded moves are everybody’s',()=>{
 it('his list, and nothing else: walk laf-b, jog rb, sprint sa; the earlier slide and ladder stay',()=>{
  expect(CHOSEN).toMatchObject({walk:'laf-b',stroll:'laf-b',jog:'rb',run:'sa'});const all=[...FIRST,...LATER];for(const n of['hi','sh','gr','hu','hr','hc','wc','jr','jh','jg','js','jl','jb','jm','vt','vh','up','br','rl','bm'])expect(all).toContain(n);for(const n of['ld','sl','su'])expect(all).not.toContain(n);
  for(const l of Object.values(JUMPS) as string[][])for(const n of l)expect(FIRST).toContain(n);const d=JSON.parse(readFileSync(real+'real.json','utf8'));for(const[n,[a,b]]of Object.entries(AIR) as [string,number[]][]){expect(a).toBeCloseTo(d[n].t0,5);expect(b).toBeCloseTo(d[n].t1,5)}
  for(const n of['walk','stroll','jog','run'])expect(CORE).not.toContain(n)});
 it('the first file brings them; a mover then goes as fast as the feet do',async()=>{
  const p=person();expect(p.moves.get('walk')).toBeNull();await p.ready;expect(p.moves.get('walk').name).toBe('walk');expect(p.moves.get('jog').name).toBe('jog');expect(asked.filter(n=>n==='core-m.moves').length).toBe(1);expect(asked).not.toContain('recorded.moves');
  const m=createMover(0,0,0,0),go=(o:object,s:number)=>{for(let i=0;i<s*60;i++){stepMover(m,{x:0,z:1,...o},{ground:()=>0},1/60);p.update(m,1/60,{ground:()=>0})}return m.speed};
  const walk=p.moves.get('walk').pace*p.body.size;expect(go({},3)).toBeCloseTo(walk,1);expect(walk).toBeGreaterThan(1.1);expect(walk).toBeLessThan(1.45);expect(p.body.report.move).toBe('walk');expect(go({sprint:true},4)).toBeGreaterThan(6)});
 it('the climbs come once, when somebody first needs them',async()=>{const p=person();await p.ready;await Promise.all([p.moves.more!(),p.moves.more!()]);expect(asked.filter(n=>n==='recorded.moves').length).toBe(1);expect(p.body.real.m.vt.name).toBeTruthy();expect(p.body.real.m.rl.low).toBe(true)});
 it('a classic body keeps the library’s own steps',()=>{const p=person(true);p.ready.catch(()=>{});expect(p.moves.real).toBeNull();expect(p.body.real).toBeNull();expect(createMover().table).toBeUndefined()});
 it('the first way of moving is the chosen standard itself: nothing more to fetch',async()=>{expect(WAYS[0]).toMatchObject({id:'normal',walk:null,run:null,idle:null});const p=person();await p.ready;expect(await wearWay(p,'normal')).toBe(true);expect(p.body.own.has('walk')).toBe(false)});
});

describe('every recorded move is there, and free for a sold game',()=>{
 const at='../assets/source/moves-2026-12-28/';
 it('nobody asks for a file that is not in the package',()=>{
  const lack:string[]=[],need=(p:string)=>{if(!existsSync(at+p+'.move'))lack.push(p)};for(const n of[...FIRST,...LATER])need('real/'+n);for(const a of ACTS)if(a.file)need('acts/'+a.file);for(const w of WAYS)for(const n of[w.walk,w.run,w.idle])if(n)need('ways/'+n);
  const walk=(d:string)=>{for(const e of readdirSync(d,{withFileTypes:true}))if(e.isDirectory())walk(d+'/'+e.name);else if(/\.(m?[jt]sx?)$/.test(e.name))for(const m of readFileSync(d+'/'+e.name,'utf8').matchAll(/['"`](act-[\w-]+)['"`]/g))need('acts/'+m[1])};walk('src');expect(lack).toEqual([])});
 it('real.json knows every one of them, and holds what the climbs read',()=>{const d=JSON.parse(readFileSync(real+'real.json','utf8'));for(const n of[...FIRST,...LATER].filter(n=>!['laf-b','rb','sa'].includes(n)))expect(d[n],n).toBeTruthy();
  for(const n of['vt','vh'])expect(d[n].over).toBeGreaterThan(.5);expect(d.vt.hands).toHaveLength(2);expect(d.up.hands).toHaveLength(2);for(const k of['edge','done','apart'])expect(d.up[k],k).toBeGreaterThan(0);expect(d.vt.apart).toBeGreaterThan(0)});
 it('no file of the LAFAN1 or Mixamo package has come back',()=>{const gone=new Set(readFileSync('tests/fixtures/moves-taken-out.txt','utf8').split('\n').filter(l=>/^[0-9a-f]{64}$/.test(l)));expect(gone.size).toBe(64);const back:string[]=[];for(const d of['acts','ways','real'])for(const f of readdirSync(at+d))if(gone.has(createHash('sha256').update(readFileSync(at+d+'/'+f)).digest('hex')))back.push(d+'/'+f);expect(back).toEqual([])});
 it('vaults, hops up and pulls itself up on the practice course',async()=>{const p=person();await p.ready;await p.moves.more!();expect(PATHS.vt.f).toBeUndefined();
  for(const[spot,act,top]of[['Low wall','vault',0],['Crate','hop',.95],['Chest-high wall','pull',1.8]] as const){const[x,z,yaw,y=courseHeight(x,z)]=SPOTS[spot],m=createMover(x,y,z,yaw),c=createClimber(),did=new Set<string>();for(let i=0;i<(act==='pull'?200:110);i++){stepPerson(c,m,{x:0,z:-1,run:act!=='pull',hold:act!=='pull',action:act==='pull'&&i===96},COURSE,1/60);p.update(m,1/60,{ground:courseHeight});if(c.doing)did.add(c.doing.act);expect(Number.isFinite(m.x+m.y+m.z)).toBe(true);if(act==='pull'&&did.has('pull')&&!c.doing)break}
   expect([...did],spot).toContain(act);expect(m.y,spot).toBeCloseTo(top,1)}});
});
