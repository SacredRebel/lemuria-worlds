import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {bottomAt,carveWater,DEEPEST,insideBy,openBank} from '../scripts/assets/living-earth-pack.mjs';
import type {Climate} from '../src/worlds/living-earth/climate';
import {feeding,FISH,LIGHT_FISH,RICH_FISH,Shoal,type Bather} from '../src/worlds/living-earth/fish';
import {standing,stepBody,type Land,type Move} from '../src/worlds/living-earth/movement';
import {Channels,plantsIn} from '../src/worlds/living-earth/scatter';
import {levels,type Hearing} from '../src/worlds/living-earth/sound';
import {Ground,type EarthWorld} from '../src/worlds/living-earth/terrain';
import {growTree,leafPixels} from '../src/worlds/living-earth/tree';
import {depthAt,FLOAT,footing,footingSlope,overWater,Rings,RINGS,shore,toShore,wading,waterAt,type Water} from '../src/worlds/living-earth/water';
import {reedsOf} from '../src/worlds/living-earth/water-look';

const noon:Climate={hour:12,season:'spring',rain:0,wind:.3,cloud:.2,life:.8},nobody:Bather={x:900,z:900,depth:0,speed:0};
/** A round pond of radius 40 at height 10, in ground that rises gently away from it and falls off behind the north bank. */
const ring=Array.from({length:32},(_,i)=>[Math.cos(i/16*Math.PI)*40,Math.sin(i/16*Math.PI)*40]),pond:Water={id:'pond',name:'The Lake',level:10,ring:ring.flat(),bank:{x:0,z:47,yaw:0},acres:1.2,note:''};
const h=(x:number,z:number)=>{const d=40-Math.hypot(x,z);return d>0?10.06-bottomAt(d):z<-52?4:10.06-d*.06},land={world:{waters:[pond]},height:h,slope:(x:number,z:number,s=.8)=>({x:(h(x+s,z)-h(x-s,z))/(2*s),z:(h(x,z+s)-h(x,z-s))/(2*s)})};

describe('the lake: shore and depth',()=>{
 it('measures from the shore, inside and out',()=>{expect(shore(pond.ring,0,0)).toBeGreaterThan(39);expect(shore(pond.ring,60,0)).toBeCloseTo(-20,0);expect(insideBy(ring,0,0)).toBeCloseTo(shore(pond.ring,0,0),6)});
 it('is wet inside the shore only, even where the land beyond the bank is lower',()=>{expect(depthAt(land,0,0)).toBeGreaterThan(2.5);expect(depthAt(land,0,45)).toBe(0);expect(h(0,-60)).toBeLessThan(pond.level);expect(waterAt(land,0,-60)).toBeNull();expect(depthAt({world:{},height:h},0,0)).toBe(0)});
 it('knows how far the water is',()=>{expect(toShore(land,0,0)).toBe(0);expect(toShore(land,0,50)).toBeCloseTo(10,0);expect(toShore(land,0,400)).toBe(60)});
 it('carries a swimmer at the shoulders and lets a wader stand',()=>{
  expect(footing(land,0,0)).toBeCloseTo(pond.level-FLOAT);expect(footingSlope(land,0,0)).toEqual({x:0,z:0});expect(footing(land,38,0)).toBeCloseTo(h(38,0));expect(overWater(land,0,0)).toBeCloseTo(pond.level-.08);expect(overWater(land,0,60)).toBeCloseTo(h(0,60));
  expect([wading(0),wading(.6),wading(2)]).toEqual(['dry','wade','swim']);
 });
 it('lets a player walk in, swim across and walk out, without a jolt',()=>{
  const l:Land={height:(x,z)=>footing(land,x,z),slope:(x,z)=>footingSlope(land,x,z),ready:()=>true,solids:()=>[]},go:Move={x:0,z:-1,sprint:false,crouch:false,walk:true,jump:false};let b=standing(0,h(0,46),46),low=99,jolt=0,air=0;
  for(let i=0;i<42*60;i++){const n=stepBody(l,b,go,1/60);jolt=Math.max(jolt,Math.abs(n.y-b.y));if(!n.grounded)air++;b=n;low=Math.min(low,b.y)}
  expect(b.z).toBeLessThan(-41);expect(low).toBeCloseTo(pond.level-FLOAT,1);expect(jolt).toBeLessThan(.05);expect(air).toBe(0);
 });
 it('keeps ten rings and replaces the oldest',()=>{const r=new Rings();for(let i=0;i<RINGS+3;i++)r.add(i,0,i,1);expect(r.data).toHaveLength(RINGS*4);expect(r.data[0]).toBe(RINGS);expect(r.data[12]).toBe(3)});
});

describe('the lake: how the land file shapes it',()=>{
 const n=41,unit=.01,flat=1000,grid={width:n,height:n,data:Uint16Array.from({length:n*n},(_,q)=>{const x=(q%n-20)*5,z=(Math.floor(q/n)-20)*5;return Math.hypot(x,z)<=42?flat:flat+Math.round((Math.hypot(x,z)-42)*8)})};
 it('lowers only samples inside the outline, to a bowl that deepens from the shore',()=>{
  const s=carveWater(grid,{ring,x0:-100,z0:-100,cell:5,recorded:flat,unit}),at=(x:number,z:number)=>s.data[(z/5+20)*n+x/5+20];
  expect(s.carved).toBeGreaterThan(150);expect(at(0,0)).toBeLessThan(at(25,0));expect(at(25,0)).toBeLessThan(flat);expect(at(0,0)).toBeGreaterThanOrEqual(flat-DEEPEST/unit);
  for(let q=0;q<n*n;q++)if(insideBy(ring,(q%n-20)*5,(Math.floor(q/n)-20)*5)<=0)expect(s.data[q]).toBe(grid.data[q]);
  expect(grid.data[20*n+20]).toBe(flat);
 });
 it('finds an open bank that looks at the water',()=>{const b=openBank({ring,height:(x:number,z:number)=>10+Math.max(0,Math.hypot(x,z)-40)*.1,level:10,clear:(x:number)=>x>0});expect(b.x).toBeGreaterThan(0);const d=insideBy(ring,b.x,b.z);expect(d).toBeLessThan(-5);expect(insideBy(ring,b.x-Math.sin(b.yaw)*20,b.z-Math.cos(b.yaw)*20)).toBeGreaterThan(5)});
});

describe('the lake: fish',()=>{
 const run=(c:Climate,who:Bather,steps=600,budget=RICH_FISH)=>{const s=new Shoal(land,pond,budget);for(let i=0;i<steps;i++)s.step(1/30,who,c);return s};
 it('repeats exactly and fills its budget',()=>{const a=run(noon,nobody,200).fish;expect(a).toHaveLength(RICH_FISH.chub+RICH_FISH.stickleback);expect(run(noon,nobody,200).fish).toEqual(a);expect(run(noon,nobody,5,LIGHT_FISH).fish).toHaveLength(LIGHT_FISH.chub+LIGHT_FISH.stickleback)});
 it('never leaves the water, even when chased along the shore',()=>{
  const s=new Shoal(land,pond,RICH_FISH);for(let i=0;i<2400;i++){const a=i*.004;s.step(1/30,{x:Math.cos(a)*36,z:Math.sin(a)*36,depth:.6,speed:2.2},{...noon,hour:7});
   for(const f of s.fish){if(!(f.y<pond.level&&f.y>h(f.x,f.z)&&depthAt(land,f.x,f.z)>.1))throw Error(`${f.species} out of the water at ${f.x},${f.y},${f.z}`)}}
 });
 it('swims in schools with room between, most of the time',()=>{const s=run(noon,nobody,1500).fish.filter(f=>f.species==='chub');let near=0,touch=0;for(const f of s){const d=Math.min(...s.filter(o=>o!==f).map(o=>Math.hypot(o.x-f.x,o.y-f.y,o.z-f.z)));if(d<1.5)near++;if(d<.04)touch++}expect(near/s.length).toBeGreaterThan(.85);expect(touch/s.length).toBeLessThan(.1)});
 it('parts around somebody in the water',()=>{const s=run(noon,nobody,300),f=s.fish[0],who={x:f.x+.5,z:f.z,depth:1.2,speed:1};for(let i=0;i<60;i++)s.step(1/30,who,noon);expect(Math.min(...s.fish.map(q=>Math.hypot(q.x-who.x,q.z-who.z)))).toBeGreaterThan(1.6)});
 it('rises to feed at dusk, hardly at noon, and not in winter rain',()=>{
  const rises=(c:Climate)=>{const s=new Shoal(land,pond,RICH_FISH);let n=0;for(let i=0;i<1800;i++){s.step(1/30,nobody,c);n+=s.takeRises().length}return n};
  expect(rises({...noon,hour:18})).toBeGreaterThan(rises(noon)+3);expect(feeding({...noon,season:'winter',rain:1})).toBe(0);
 });
 it('says in plain words what each kind is',()=>{for(const f of FISH){expect(f.note.length).toBeGreaterThan(30);expect(f.latin).toMatch(/^[A-Z][a-z]+ [a-z]+$/)}});
});

describe('the lake: its edge and its sound',()=>{
 it('grows reeds in the shallows and leaves the bank open',()=>{const r=reedsOf(land,pond);expect(r.length).toBeGreaterThan(60);for(const q of r){expect(pond.level-h(q.x,q.z)).toBeLessThan(.76);expect(Math.hypot(q.x-pond.bank.x,q.z-pond.bank.z)).toBeGreaterThan(16)}expect(reedsOf(land,pond,.4).length).toBeLessThan(r.length)});
 it('laps at the shore and is silent far off',()=>{const at=(q:Partial<Hearing>):Hearing=>({...noon,height:0,indoors:false,gait:'idle',speed:0,moved:0,channel:400,trees:.3,surface:'grass',...q});expect(levels(at({shore:0})).water).toBeGreaterThan(.1);expect(levels(at({shore:40})).water).toBe(0);expect(levels(at({})).water).toBe(0)});
});

describe('trees',()=>{
 it('grows different individuals, each always the same',()=>{for(const k of['oak','sycamore'] as const){const a=growTree(k,1,true);expect(growTree(k,1,true).position).toEqual(a.position);expect(growTree(k,2,true).position).not.toEqual(a.position)}});
 it('has a trunk in the ground, limbs that fork, and a sensible weight',()=>{
  for(const k of['oak','sycamore'] as const)for(const rich of[true,false])for(let s=1;s<=4;s++){const t=growTree(k,s,rich),n=t.position.length/3;expect(t.position.every(Number.isFinite)).toBe(true);expect([t.normal.length/3,t.uv.length/2,t.color.length/3,t.leaf.length]).toEqual([n,n,n,n]);
   expect(n/3).toBeLessThan(rich?3400:1600);let low=9,high=0,wide=0;for(let i=0;i<n;i++){low=Math.min(low,t.position[i*3+1]);high=Math.max(high,t.position[i*3+1]);wide=Math.max(wide,Math.hypot(t.position[i*3],t.position[i*3+2]))}
   expect(low).toBeLessThan(0);expect(high).toBeGreaterThan(k==='oak'?.75:1.1);expect(high).toBeLessThan(k==='oak'?1.25:1.75);expect(wide).toBeLessThan(1)}
 });
 it('leaves head room under an oak',()=>{const t=growTree('oak',1,true);let under=9;for(let i=0;i<t.leaf.length;i++)if(t.leaf[i]&&Math.hypot(t.position[i*3],t.position[i*3+2])<.35)under=Math.min(under,t.position[i*3+1]);expect(under*7).toBeGreaterThan(1.9)});
 it('paints leaves with gaps between them',()=>{for(const k of['oak','sycamore'] as const){const p=leafPixels(k);let n=0;for(let i=3;i<p.length;i+=4)if(p[i])n++;const full=n/(p.length/4);expect(full).toBeGreaterThan(.2);expect(full).toBeLessThan(.75)}});
});

const dir=join(__dirname,'../../assets/export/worlds/living-earth'),file=join(dir,'world.json');
describe.runIf(existsSync(file))('the recorded pond in the built land',()=>{
 const w=existsSync(file)?JSON.parse(readFileSync(file,'utf8')) as EarthWorld:null!,u16=(n:string)=>{const b=readFileSync(join(dir,n));return new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))};
 const make=()=>{const g=new Ground(w,u16('overview.bin')),q=w.waters![0];for(const x of[-110,0,110])for(const z of[-110,0,110]){const k=g.key(q.bank.x+x,q.bank.z+z);if(!g.has(k)&&existsSync(join(dir,'tiles',k+'.bin')))g.add(k,u16('tiles/'+k+'.bin'))}return g};
 it('holds water with a dry bank, no building and no tree in it',()=>{
  const g=make(),q=w.waters![0];expect(w.waters).toHaveLength(1);expect(depthAt(g,q.bank.x,q.bank.z)).toBe(0);expect(q.note).toMatch(/illustrative/);
  let wet=0;for(let i=0;i<q.ring.length;i+=2){const mx=q.bank.x-Math.sin(q.bank.yaw)*70,mz=q.bank.z-Math.cos(q.bank.yaw)*70,x=mx+(q.ring[i]-mx)*.5,z=mz+(q.ring[i+1]-mz)*.5;if(depthAt(g,x,z)>1)wet++}expect(wet).toBeGreaterThan(q.ring.length/2*.8);
  for(const b of w.buildings)expect(toShore(g,b.x,b.z,20),b.id).toBeGreaterThan(8);
  const c=new Channels(w.channels);for(const k of new Set([g.key(q.bank.x,q.bank.z),g.key(q.bank.x+70,q.bank.z)]))for(const p of plantsIn(g,c,k))expect(depthAt(g,p.x,p.z)).toBe(0);
 });
 it('is home to fish',()=>{const g=make(),s=new Shoal(g,w.waters![0],RICH_FISH);expect(s.fish).toHaveLength(RICH_FISH.chub+RICH_FISH.stickleback);for(let i=0;i<300;i++)s.step(1/30,nobody,noon);for(const f of s.fish)expect(depthAt(g,f.x,f.z)).toBeGreaterThan(.1)});
});
