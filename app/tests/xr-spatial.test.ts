// L70-08: hands and eye-and-pinch, pacing, the device report, pointing at buildings, and the land on a table.
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {inputWords,points,PULL,Pulls,stickless,twoHands,type P3} from '../src/shared/spatial/xr-input';
import {BONES,JOINTS} from '../src/shared/spatial/XRHands';
import {chooseFrameRate,EASED,FrameLog,lowerFrameRate,newPace,pace} from '../src/shared/spatial/xr-performance';
import {isNative,makeReport,reportLines,reportText} from '../src/shared/spatial/xr-report';
import {wrap} from '../src/shared/spatial/xr-board';
import {detectPlatform,planSpatialAccess} from '../src/shared/spatial/xr-fallback';
import {factsOf,pointedAt,rayBox,REACH} from '../src/worlds/living-earth/xr-inspect';
import {Ground,readWorld,type Placed} from '../src/worlds/living-earth/terrain';
import {barLength,fitWidth,focuses,items,labels,pick,ratio,relief,tilesFor,WHOLE,within} from '../src/worlds/tabletop/masterplan';
import {groundPixels} from '../src/worlds/tabletop/table-usdz';

const p=(x:number,y=0,z=0):P3=>({x,y,z});
describe('input without a thumbstick',()=>{
 it('knows what points and what has no stick, even when a hand carries a gamepad',()=>{
  expect(points({targetRayMode:'transient-pointer'})).toBe(true);expect(points({targetRayMode:'tracked-pointer'})).toBe(true);expect(points({targetRayMode:'screen'})).toBe(false);
  expect(stickless({targetRayMode:'tracked-pointer',hand:{}})).toBe(true);expect(stickless({targetRayMode:'transient-pointer'})).toBe(true);expect(stickless({targetRayMode:'tracked-pointer'})).toBe(false);
 });
 it('turns once for each pull sideways, away from the hand, and never for a small or forward movement',()=>{
  const u=new Pulls(),k={};u.start(k,p(0),0);expect(u.move(k,p(-PULL*.9),30)).toBe(0);expect(u.move(k,p(0,0,-1),30)).toBe(0);expect(u.turned(k)).toBe(false);
  expect(u.move(k,p(-PULL*1.01,0,-1),30)).toBe(30);expect(u.move(k,p(-PULL*1.2,0,-1),30)).toBe(0);expect(u.move(k,p(-PULL*2.1,0,-1),30)).toBe(30);expect(u.turned(k)).toBe(true);
  u.end(k);expect(u.turned(k)).toBe(false);expect(u.move(k,p(5),30)).toBe(0);
 });
 it('takes sideways from where the head looked: facing −x, a hand moving to −z goes right',()=>{const u=new Pulls(),k={};u.start(k,p(0),Math.PI/2);expect(u.move(k,p(0,0,-PULL*1.1),30)).toBe(-30)});
 it('resizes and turns with two hands, and ignores hands that touch or are lost',()=>{
  const t=twoHands([p(-.1),p(.1)],[p(-.11),p(.11)])!;expect(t.scale).toBeCloseTo(1.1);expect(t.yaw).toBeCloseTo(0);
  const a=10*Math.PI/180;expect(twoHands([p(-.1),p(.1)],[p(-.1*Math.cos(a),0,.1*Math.sin(a)),p(.1*Math.cos(a),0,-.1*Math.sin(a))])!.yaw).toBeCloseTo(10);
  expect(twoHands([p(0),p(.01)],[p(0),p(.3)])).toBeNull();expect(twoHands([p(0),p(NaN)],[p(0),p(.3)])).toBeNull();
 });
 it('says what is in use, and does not call an empty list a fault',()=>{expect(inputWords([])).toMatch(/look and pinch/);expect(inputWords([{targetRayMode:'tracked-pointer',hand:{},gamepad:{}}])).toMatch(/Hands/);expect(inputWords([{targetRayMode:'tracked-pointer',gamepad:{}}])).toMatch(/Controller/)});
 it('joins the 25 joints of a hand with 24 bones, every finger to the wrist',()=>{expect(BONES).toHaveLength(JOINTS-1);expect(BONES.filter(b=>b[1]===0).map(b=>b[0])).toEqual([1,5,10,15,20]);expect(BONES.every(([a,b])=>b<a)).toBe(true)});
});

describe('pacing',()=>{
 it('asks only for a rate the device lists: 90 at most, 72 for the heavy land, and nothing where there is no choice',()=>{
  const quest=[72,80,90,120];expect(chooseFrameRate(quest,'balanced',72)).toBe(90);expect(chooseFrameRate(quest,'battery',90)).toBe(72);expect(chooseFrameRate(quest,'battery',72)).toBeNull();
  expect(chooseFrameRate(undefined,'balanced',90)).toBeNull();expect(chooseFrameRate([],'balanced')).toBeNull();expect(chooseFrameRate([120],'battery')).toBe(120);
  expect(lowerFrameRate(quest,90)).toBe(80);expect(lowerFrameRate(quest,72)).toBeNull();expect(lowerFrameRate([60,72],72)).toBeNull();
 });
 it('counts missed refreshes and leaves out pauses',()=>{
  const l=new FrameLog();let t=0;for(let i=0;i<=100;i++)l.add(t+=1000/72,72);l.add(t+=3000/72,72);l.pause();l.add(t+=60000,72);l.add(t+=5000,72);
  const s=l.summary();expect(s.frames).toBe(101);expect(l.missed).toBe(2);expect(s.medianMs).toBeCloseTo(13.9,1);expect(s.missedShare).toBeCloseTo(2/103,4);expect(l.lately(50)).toBeCloseTo(2/103,4);expect(l.lately(50)).toBeNull();
 });
 it('eases foveation once when steady, puts it back for good under load, then lowers the rate',()=>{
  let s=newPace('balanced');for(let i=0;i<4;i++)s=pace(s,0).pace;expect(s.foveation).toBe(EASED);
  let r=pace(s,.2);expect(r.pace.foveation).toBe(1);expect(r.lowerRate).toBe(false);r=pace(r.pace,.2);expect(r.lowerRate).toBe(true);
  let q=r.pace;for(let i=0;i<20;i++)q=pace(q,0).pace;expect(q.foveation).toBe(1);
  let b=newPace('battery');for(let i=0;i<20;i++)b=pace(b,0).pace;expect(b.foveation).toBe(1);
 });
});

describe('the device report',()=>{
 const l=new FrameLog();for(let i=0;i<=72;i++)l.add(i*1000/72,72);
 const r=makeReport(l,{mode:'immersive-vr',native:false,refresh:72,rates:[72,90],foveation:1,scale:.8,eyes:[{width:1680,height:1760},{width:1680,height:1760}],inputs:['hands'],passthrough:null});
 it('never lets a scripted runtime pass for a headset',()=>{expect(isNative(Math.max)).toBe(true);expect(isNative(()=>0)).toBe(false);expect(isNative(undefined)).toBe(false);expect(reportText(r)).toMatch(/not a headset or phone/)});
 it('gives rate, frame time, picture and input in plain words, and no address',()=>{const t=reportText(r,'Test');expect(t).toMatch(/72\.0 a second/);expect(t).toMatch(/1680 × 1760 and 1680 × 1760 \(one for each eye\)/);expect(t).not.toMatch(/https?:/);expect(reportLines(r).every(([a,b])=>a&&b)).toBe(true)});
});

it('tells Vision Pro the truth: VR in Safari, no see-through AR',()=>{
 const o=planSpatialAccess({secure:true,vr:false,ar:false,quickLook:true,webgl:true,platform:detectPlatform('Mozilla/5.0 (visionOS) Safari')});
 expect(o.find(x=>x.id==='webxr-ar')!.detail).toMatch(/VR only/);expect(o.find(x=>x.id==='webxr-vr')!.detail).not.toMatch(/feature flag/);
});
it('breaks words into lines and marks what was left out',()=>{const m=(s:string)=>s.length;expect(wrap('one two three',7,3,m)).toEqual(['one two','three']);expect(wrap('one two three four',7,2,m)[1]).toMatch(/…$/);expect(wrap('',7,2,m)).toEqual([])});

describe('pointing at a building',()=>{
 const b={id:'a',model:'none',name:'Hall',folder:'village',district:'D',basis:'concept',x:10,z:0,yaw:Math.PI/2,w:8,d:2,pad:5} as Placed;
 it('meets the turned box from outside, misses beside and above it',()=>{
  expect(rayBox(p(0,6,0),p(1),b,4)).toBeCloseTo(9);expect(rayBox(p(0,6,3.9),p(1),b,4)).toBeCloseTo(9);expect(rayBox(p(0,6,4.1),p(1),b,4)).toBeNull();expect(rayBox(p(0,9.1,0),p(1),b,4)).toBeNull();expect(rayBox(p(0,6,0),p(-1),b,4)).toBeNull();expect(rayBox(p(10,6,0),p(1),b,4)).toBe(0);
 });
 it('takes the nearest, skips the house one is in, and stops at its reach',()=>{
  const c={...b,id:'b',x:30};expect(pointedAt([c,b],p(0,6),p(2))!.at.id).toBe('a');expect(pointedAt([c,b],p(0,6),p(2),'a')!.at.id).toBe('b');expect(pointedAt([{...b,x:REACH+20}],p(0,6),p(1))).toBeNull();expect(pointedAt([b],p(0,6),p(0))).toBeNull();
 });
 it('says it is a concept and not built',()=>{const w=factsOf(b,42);expect(w.foot).toBe('Concept, not built · 40 m away');expect(w.lines.join()).toMatch(/awaiting approval/)});
});

const dir=join(__dirname,'../../assets/export/worlds/living-earth'),have=existsSync(join(dir,'world.json'));
describe.skipIf(!have)('the land on a table',()=>{
 const world=readWorld(JSON.parse(readFileSync(join(dir,'world.json'),'utf8'))),raw=readFileSync(join(dir,'overview.bin')),ground=new Ground(world,Uint16Array.from({length:raw.length/2},(_,i)=>raw.readUInt16LE(i*2))),all=focuses(world);
 it('shows every placed building in some district, inside the mapped land',()=>{
  expect(all[0].id).toBe(WHOLE);expect(new Set(all.map(f=>f.id)).size).toBe(all.length);expect(all.slice(1).reduce((n,f)=>n+f.count,0)).toBe(world.buildings.length);
  const g=world.grid;for(const f of all){expect(f.x-f.w/2).toBeGreaterThanOrEqual(g.x0-1e-6);expect(f.z+f.d/2).toBeLessThanOrEqual(g.z0+(g.rows-1)*g.cell+1e-6)}
  for(const b of world.buildings)expect(all.slice(1).some(f=>f.name===b.district&&within(f,b)),b.id).toBe(true);
 });
 it('asks only for tiles that exist',()=>{for(const f of all)for(const k of tilesFor(world,f))expect(existsSync(join(dir,'tiles',k+'.bin')),k).toBe(true);expect(tilesFor(world,all[0])).toEqual([])});
 it('cuts a closed block with true heights and faces that look up',()=>{
  for(const f of [all[0],all[1]]){const r=relief(ground,f),n=r.nx*r.nz;expect(r.position.every(Number.isFinite)).toBe(true);expect(Math.max(...r.index)).toBeLessThan(r.position.length/3);
   let top=0;for(let i=0;i<n;i++)top=Math.max(top,r.position[i*3+1]);expect(top).toBeCloseTo(r.top-r.floor,2);expect(r.top-r.low).toBeLessThanOrEqual(world.grid.range+1e-3);
   const v=(i:number)=>[0,1,2].map(k=>r.position[r.index[i]*3+k]),[a,b,c]=[v(0),v(1),v(2)];expect((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])).toBeGreaterThan(0);
   const edges=new Map<string,number>();for(let i=0;i<r.index.length;i+=3)for(let k=0;k<3;k++){const q=r.index[i+k],w=r.index[i+(k+1)%3],at=(j:number)=>[0,1,2].map(m=>r.position[j*3+m].toFixed(3)).join();const key=[at(q),at(w)].sort().join('|');edges.set(key,(edges.get(key)??0)+1)}
   const open=[...edges].filter(([,c2])=>c2===1);expect(open).toHaveLength(2*(r.nx+r.nz)-4);// only the rim that stands on the table
   expect(groundPixels(r)).toHaveLength(n*4);}
 });
 it('picks the building a ray points at and nothing in the sky',()=>{
  const f=all.find(q=>q.name==='Lemuria Village')!,list=items(ground,f,all),r=relief(ground,f);expect(list).toHaveLength(world.buildings.filter(b=>within(f,b)).length);
  for(const i of list){const got=pick(list,f,r.floor,p(i.x-f.x,i.pad-r.floor+500,i.z-f.z),p(0,-1));expect(got).not.toBeNull();expect(Math.hypot(got!.x-i.x,got!.z-i.z)).toBeLessThan(40)}
  expect(pick(list,f,r.floor,p(0,900),p(0,1))).toBeNull();expect(items(ground,all[0],all)).toHaveLength(all.length-1);
  const n=[...labels(list).values()];expect(new Set(n).size).toBe(n.length);expect(n).toContain('Shop Row 2');
 });
 it('prints a true scale and a round bar',()=>{expect(ratio(all[0],1)).toBe(6250);expect(barLength(all[0])).toBe(1000);expect(fitWidth(9)).toBe(2);expect(fitWidth(NaN)).toBe(.9);for(const f of all)expect(barLength(f)).toBeLessThanOrEqual(f.w/4)});
});
