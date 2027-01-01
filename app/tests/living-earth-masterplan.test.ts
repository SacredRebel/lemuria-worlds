import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {boxesMeet,insideBy} from '../scripts/assets/living-earth-pack.mjs';
import {buildPlace,FURNITURE,FURNITURE_SOLID} from '../src/worlds/living-earth/masterplan/models';
import {districtAt,gateAt,gatesOf,planFits,ROUND,type FurnitureKind,type Place,type PlaceKind} from '../src/worlds/living-earth/masterplan/plan';
import {Net} from '../src/worlds/living-earth/masterplan/route';
import {DOORS} from '../src/worlds/skysea/tide-doors';
import {PEOPLE,SITES,DESTINATIONS} from '../src/worlds/living-earth/tale/places';
import {Ground,modelUrl,readWorld,toLocal,toWorld,type EarthWorld} from '../src/worlds/living-earth/terrain';

const exported=join(process.cwd(),'../assets/export'),dir=join(exported,'worlds/living-earth'),file=join(dir,'world.json'),made=existsSync(file);
const KINDS:PlaceKind[]=['gateway','plaza','portal','quiet','moon','pool','rain','orchard','forest','stage','court','green','signature','terrace','paddock','overlook','hidden'];
const sample=(kind:PlaceKind,r:number):Place=>({id:kind,name:kind,kind,line:'',x:0,z:0,r,pad:0,yaw:0,gates:kind==='gateway'?[0,Math.PI]:[0,2.4],...(kind==='hidden'||kind==='signature'?{explorer:'signature'}:{})});
const SIZE:Partial<Record<PlaceKind,number>>={gateway:14,plaza:19,portal:21,orchard:24,forest:15,stage:14,signature:16,paddock:21,overlook:7,hidden:6,pool:14,terrace:10,rain:11};

describe('the shapes of the new places',()=>{
 it.each(KINDS)('%s: whole numbers everywhere, lighter from afar, and an open way in from every path',kind=>{
  const p=sample(kind,SIZE[kind]??12),fine=buildPlace(p,true),far=buildPlace(p,false),count=(b:typeof fine)=>[...b.kit.parts.values()].reduce((n,q)=>n+q.p.length/9,0);
  for(const b of[fine,far])for(const q of b.kit.parts.values())expect(q.p.every(Number.isFinite)).toBe(true);
  expect(count(far)).toBeLessThanOrEqual(count(fine));expect(count(fine)).toBeLessThan(30000);
  expect(fine.solids.every(s=>s.r>0&&s.r<=3)).toBe(true);
  // From the rim to the round walk (or the middle) nothing stands within half a metre of the walker.
  const inner=(ROUND[kind]??.5)*p.r;for(const g of p.gates)for(let r=inner;r<=p.r+1;r+=.25)for(const s of far.solids)expect(Math.hypot(s.x-Math.sin(g)*r,s.z-Math.cos(g)*r),kind+' gate '+g+' at '+r.toFixed(1)).toBeGreaterThan(s.r+.3);
 });
 it('every round walk is open all the way round',()=>{for(const[kind,share]of Object.entries(ROUND)as[PlaceKind,number][]){const p=sample(kind,SIZE[kind]??12),b=buildPlace(p,false);let shut=0;for(let i=0;i<180;i++){const a=i/180*Math.PI*2,x=Math.sin(a)*p.r*share,z=Math.cos(a)*p.r*share;if(b.solids.some(s=>Math.hypot(s.x-x,s.z-z)<s.r+.3))shut++}expect(shut,kind).toBe(0)}});
 it('street furniture has a shape and something to walk round',()=>{for(const k of Object.keys(FURNITURE) as FurnitureKind[]){expect([...FURNITURE[k]().parts.values()].reduce((n,q)=>n+q.p.length,0)).toBeGreaterThan(100);expect(FURNITURE_SOLID[k].length).toBeGreaterThan(0)}});
});

describe.runIf(made)('the masterplan on the land',()=>{
 const raw=made?JSON.parse(readFileSync(file,'utf8')) as EarthWorld:null as unknown as EarthWorld,m=made?raw.masterplan!:null!;
 const net=made?new Net(raw):null!,G=raw?.areas?.find(a=>/White Buffalo/i.test(a.name));
 const ground=()=>{const u16=(n:string)=>{const b=readFileSync(join(dir,n));return new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))},g=new Ground(readWorld(raw),u16('overview.bin'));for(const f of readdirSync(join(dir,'tiles')))g.add(f.slice(0,-4),u16('tiles/'+f));return g};
 it('names twenty districts once each, with an honest standing',()=>{
  expect(planFits(m)).toBe(true);expect(m.districts.map(d=>d.n)).toEqual(Array.from({length:20},(_,i)=>i+1));expect(new Set(m.districts.map(d=>d.id)).size).toBe(20);
  expect(m.districts.filter(d=>d.standing==='recorded').map(d=>d.id)).toEqual(['lake']);for(const d of m.districts){expect(d.members.length).toBeGreaterThan(0);expect(districtAt(m,d.at.to)).not.toBeNull()}
  expect(m.note).toMatch(/Nothing is approved/);
 });
 it('gives every district its own way in, and paths that lead there',()=>{expect(new Set(m.districts.map(d=>d.at.to.x+','+d.at.to.z)).size).toBe(20);for(const d of m.districts)expect(d.ways,d.name).toBeGreaterThan(0)});
 it('keeps clear of the White Buffalo territory and the open water',()=>{expect(G).toBeUndefined();expect(m.apart).toBeGreaterThanOrEqual(199);
  for(const w of raw.waters??[]){const ring=Array.from({length:w.ring.length/2},(_,i)=>[w.ring[i*2],w.ring[i*2+1]]);for(const p of m.places)expect(insideBy(ring,p.x,p.z)).toBeLessThan(-p.r+.01)}});
 it('puts nothing on a building, on another place or on a spot of the story',()=>{
  const all=readWorld(raw).buildings;for(const p of m.places){for(const b of all){const q=toLocal(p,b),d=Math.hypot(Math.max(0,Math.abs(q.x)-b.w/2),Math.max(0,Math.abs(q.z)-b.d/2));expect(d,p.id+' and '+b.id).toBeGreaterThan(p.r+1)}
   for(const o of m.places)if(o!==p)expect(Math.hypot(o.x-p.x,o.z-p.z)).toBeGreaterThan(o.r+p.r);for(const s of[...PEOPLE.map(q=>q.at),...SITES,...DOORS,...DESTINATIONS.map(d=>d.at)])expect(Math.hypot(s.x-p.x,s.z-p.z),p.id).toBeGreaterThan(p.r)}
  const e=raw.estates!;expect(e.length).toBe(9);for(const[i,a]of e.entries())for(const b of all)if(!e.slice(0,i+1).some(q=>q.id===b.id)){const core=(q:typeof a)=>({...q,core:{x0:-q.w/2,x1:q.w/2,z0:-q.d/2,z1:q.d/2}});expect(boxesMeet(core(a),core(b),2),a.id+' and '+b.id).toBe(false)}
  for(const a of e)for(const far of[false,true])expect(existsSync(join(exported,modelUrl(a,far)))).toBe(true);
 });
 it('reaches every building by a path or a named explorer that exists',()=>{const ids=new Set(m.explorers.map(e=>e.id)),paths=new Set(raw.ways!.paths.map(p=>p.id));expect(m.access.length).toBe(readWorld(raw).buildings.length);for(const a of m.access)expect((a.by==='path'?paths:ids).has(a.via),a.name).toBe(true);
  const by=new Map(m.access.map(a=>[a.id,a.by]));for(const b of[...raw.resort!,...raw.estates!])expect(by.get(b.id),b.name).toBe('path');expect(m.access.find(a=>a.name==='Lemuria Headquarters')!.by).toBe('path');expect(m.access.find(a=>a.name==='Sound stage B')!.by).toBe('path')});
 it('joins the gateway, village, lake, gardens, resort and portal in one walk, and every place to it',()=>{
  const start=net.nearest(m.places.find(p=>p.kind==='gateway')!),{far}=net.from(start);for(const p of m.places){const n=net.nearest(p);expect(Number.isFinite(far[n]),p.name).toBe(true)}
  for(const id of m.walk){const d=m.districts.find(q=>q.id===id)!;expect(d,id).toBeDefined();expect(Number.isFinite(far[net.nearest(d.at)]),d.name).toBe(true)}});
 it('paths meet the ground at walking slopes and stand on nothing solid',()=>{
  const g=ground(),solids=m.places.flatMap(p=>buildPlace(p,false).solids.map(s=>({...toWorld(s,p),r:s.r}))).concat(m.furniture.flatMap(([k,x,z,yaw])=>FURNITURE_SOLID[k].map(([a,b,r])=>({...toWorld({x:a,z:b},{x,z,yaw}),r}))));let worst=0,where='';
  for(const p of raw.ways!.paths)for(let i=0;i<p.points.length;i+=4){const x=p.points[i],z=p.points[i+1];for(const s of solids)if(Math.abs(s.x-x)<3&&Math.abs(s.z-z)<3)expect(Math.hypot(s.x-x,s.z-z),p.id+' at '+x+', '+z).toBeGreaterThan(s.r+.3);if(i>=4){const u=p.points[i-4],v=p.points[i-3],l=Math.hypot(x-u,z-v);const s=l>1.5?Math.abs(g.height(x,z)-g.height(u,v))/l:0;if(s>worst){worst=s;where=p.id+' at '+x+', '+z}}}
  expect(worst,where).toBeLessThan(.6)/* CLIMB is 1: the one steepest step, at a door in the hills, still leaves room */});
 it('stands every place on level ground',()=>{const g=ground();for(const p of m.places)for(const[a,b]of[[0,0],...Array.from({length:24},(_,i)=>[.96*Math.sin(i*Math.PI/12),.96*Math.cos(i*Math.PI/12)])])expect(Math.abs(g.height(p.x+a*p.r,p.z+b*p.r)-p.pad),p.name).toBeLessThan(.1)/* where a path meets the rim */});
 it('every explorer has a gate, and a walker can stand at it',()=>{const gates=gatesOf(m);expect(new Set(gates.map(q=>q.explorer))).toEqual(new Set(m.explorers.map(e=>e.id)));const solids=m.places.flatMap(p=>buildPlace(p,false).solids.map(s=>({...toWorld(s,p),r:s.r})));
  for(const q of gates){const front={x:q.x+Math.sin(q.yaw)*(q.great?3:1.6),z:q.z+Math.cos(q.yaw)*(q.great?3:1.6)};expect(gateAt(gates,front)?.explorer).toBe(q.explorer);for(const s of solids)expect(Math.hypot(s.x-front.x,s.z-front.z),q.explorer).toBeGreaterThan(s.r+.3)}});
});
