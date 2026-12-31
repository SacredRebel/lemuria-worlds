import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterEach,describe,expect,it} from 'vitest';
import {boxesMeet} from '../scripts/assets/living-earth-pack.mjs';
import {held,REACH} from '../src/worlds/living-earth/Buildings';
import {standing,type Land,type Move} from '../src/worlds/living-earth/movement';
import {FOLDERS,Ground,modelUrl,PAD_REACH,readWorld,toLocal,toWorld,type EarthWorld} from '../src/worlds/living-earth/terrain';
import {enter,outdoors,placeHouse,placeWalker,roomOf,shut,stepWalker,type House,type Walker} from '../src/worlds/living-earth/world-walk';
import {stepKit,type Bed} from '../src/worlds/living-earth/kit-walk';
import {canWalk} from '../src/worlds/sanctuary/sanctuary';
import {inRect,planRoute,readInteraction} from '../src/worlds/residences/residence-walk';

const exported=join(process.cwd(),'../assets/export'),dir=join(exported,'worlds/living-earth'),file=join(dir,'world.json'),made=existsSync(file);
if(process.env.CI)it('assets were generated',()=>expect(made).toBe(true));
const still:Move={x:0,z:0,sprint:false,crouch:false,jump:false};

describe.runIf(made)('places on the open land',()=>{
 const raw=made?readFileSync(file,'utf8'):'{}',w=JSON.parse(raw) as EarthWorld;
 const houses:House[]=(made?w.buildings:[]).map(at=>{const g=readFileSync(join(exported,modelUrl(at)));return placeHouse(at,readInteraction(JSON.parse(g.toString('utf8',20,20+g.readUInt32LE(12))))!)});
 const u16=(n:string)=>{const b=readFileSync(join(dir,n));return new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))};
 const s=w.grid?.cell*w.tile?.cells,ground=()=>{const g=new Ground(w,u16('overview.bin'));for(const b of w.buildings)for(const dx of[-60,0,60])for(const dz of[-60,0,60]){const k=Math.floor((b.x+dx-w.grid.x0)/s)+'-'+Math.floor((b.z+dz-w.grid.z0)/s);if(!g.has(k)&&existsSync(join(dir,'tiles',k+'.bin')))g.add(k,u16('tiles/'+k+'.bin'))}return g};
 afterEach(()=>shut.clear());

 it('keeps the first ten and labels every other place as a concept',()=>{
  expect(()=>readWorld(w)).not.toThrow();
  expect(w.buildings.slice(0,10).map(b=>b.id)).toEqual(['b029','b105','b115','b116','b117','b118','b119','b120','b121','b122']);
  expect(w.buildings.slice(0,10).every(b=>b.basis==='recorded'&&b.folder==='village')).toBe(true);
  expect(w.buildings.slice(10).every(b=>b.basis==='concept')).toBe(true);
  expect(new Set(w.buildings.map(b=>b.id)).size).toBe(w.buildings.length);
  const count=(f:string)=>w.buildings.filter(b=>b.folder===f).length;
  expect(FOLDERS.map(count)).toEqual([10,10,22,21,w.buildings.some(b=>b.id==='b057')?1:0,0,11]);
  for(const b of w.buildings){expect(b.name.length).toBeGreaterThan(3);expect(b.district.length).toBeGreaterThan(3)}
  expect(w.notPlaced!.every(q=>q.model&&q.why)).toBe(true);
  expect(count('drawn')+w.notPlaced!.length).toBe(30);
 });
 it('never uses territory G, and says nothing of parcels or positions on Earth',()=>{
  const parts=['Founders Estates','Earth Village','Resort & Wellness','Healing Campus','Retreat Center','Majestic Studios','Regenerative Farm','Farm Community','Energy Hub','Lemuria Village','Ranch','Lakeside','Healing Gardens','Research','Partner Campuses','Conservation','Chalets & Ridge Retreat','Temple of Resonance'];
  for(const b of w.buildings)expect(parts).toContain(b.district);
  // The Temple of Resonance (L72-06) is this project's own concept, on its own candidate sites, none of them in territory G.
  expect(w.buildings.filter(b=>b.folder!=='resonance').some(b=>/temple|buffalo|sacred site/i.test(b.name+b.district+b.model))).toBe(false);
  expect(raw).not.toMatch(/apn|parcel|address|"lat|"lng|longitude|latitude|epsg|well(?!ness)/i);
 });
 it('shows every model it could not site: the drawn ones in the concept yard, the seven worlds in level clearings',()=>{
  const yard=w.yard??[];expect(yard.map(b=>b.model).sort()).toEqual(w.notPlaced!.map(q=>q.model).sort());
  for(const b of yard){expect(b.district).toBe('Concept yard');expect(b.basis).toBe('concept');for(const far of[false,true])expect(existsSync(join(exported,modelUrl(b,far)))).toBe(true)}
  const all=[...w.buildings,...yard,...(w.resort??[]),...(w.estates??[])];expect(readWorld(w).buildings.length).toBe(all.length);
  const ids=JSON.parse(readFileSync(join(process.cwd(),'src/worlds/seven-worlds/data/seven-worlds.v1.json'),'utf8')).worlds.map((v:{id:string})=>v.id);
  expect((w.worlds??[]).map(v=>v.id)).toEqual(ids);
  const g=ground(),spots=[...(w.worlds??[]),w.grounds.garden,w.grounds.sanctuary];
  for(const v of w.worlds??[]){
   for(const o of spots)if(o!==v)expect(Math.hypot(o.x-v.x,o.z-v.z),v.id).toBeGreaterThan(o.r+v.r);
   for(const b of all)expect(Math.hypot(b.x-v.x,b.z-v.z),v.id+' '+b.id).toBeGreaterThan(v.r+Math.hypot(b.w,b.d)/2);
   for(const[dx,dz]of[[0,0],[-.9,0],[.9,0],[0,-.9],[0,.9]])expect(Math.abs(g.height(v.x+dx*v.r,v.z+dz*v.r)-v.pad),v.id).toBeLessThan(.05);
  }
 });
 it('shows every resort building once, as a concept with no claimed site',()=>{
  const made=JSON.parse(readFileSync(join(exported,'worlds/resort/manifest.json'),'utf8')).assets.filter((a:{lod:number})=>a.lod===0).map((a:{id:string})=>a.id),all=[...w.buildings,...(w.resort??[])].filter(b=>b.folder==='resort');
  expect(all.map(b=>b.model).sort()).toEqual([...made].sort());expect(all.every(b=>b.basis==='concept')).toBe(true);
  for(const b of w.resort??[]){expect(b.district).toBe('Resort clearings');for(const o of [...w.buildings,...(w.yard??[]),...(w.resort??[])])if(o!==b)expect(Math.hypot(o.x-b.x,o.z-b.z),b.id+' '+o.id).toBeGreaterThan((Math.max(b.w,b.d)+Math.max(o.w,o.d))/2)}
 });
 it('has a full and a light model for every place',()=>{for(const b of w.buildings)for(const far of[false,true])expect(existsSync(join(exported,modelUrl(b,far))),modelUrl(b,far)).toBe(true)});
 it('never hands a walker over inside a post or a wall, wherever they step onto a building',()=>{
  let met=0;for(const h of houses){const c=h.core,edge:[number,number][]=[];for(let x=c.x0;x<=c.x1;x+=.25)edge.push([x,c.z0+.05],[x,c.z1-.05]);for(let z=c.z0;z<=c.z1;z+=.25)edge.push([c.x0+.05,z],[c.x1-.05,z]);
   for(const[x,z]of edge){const p=toWorld({x,z},h.at),i=enter(standing(p.x,h.at.pad,p.z,0),h).inside!.walk.loco.position;if(!canWalk(h.world.floors[0],{x,z}))met++;expect(canWalk(h.world.floors[0],i),h.at.id+' at '+x.toFixed(1)+', '+z.toFixed(1)).toBe(true)}}
  expect(met).toBeGreaterThan(0);// the Library Rotunda's porch posts, among others
 });
 it('gives every building its own ground',()=>{
  for(const[i,a]of houses.entries())for(const b of houses.slice(i+1))expect(boxesMeet({...a.at,core:a.core},{...b.at,core:b.core}),a.at.id+' '+b.at.id).toBe(false);
  for(const h of houses.slice(10)){expect(h.core.x1).toBeLessThanOrEqual(h.at.w/2+.11);expect(-h.core.x0).toBeLessThanOrEqual(h.at.w/2+.11);expect(h.core.z1).toBeLessThanOrEqual(h.at.d/2+.11);expect(-h.core.z0).toBeLessThanOrEqual(h.at.d/2+.11)}
 });
 it('stands each one on level ground that is not a cliff',()=>{
  const g=ground();
  for(const h of houses.slice(10))for(const x of[h.core.x0,0,h.core.x1])for(const z of[h.core.z0,0,h.core.z1]){const p=toWorld({x,z},h.at);expect(Math.abs(g.height(p.x,p.z)-h.at.pad),h.at.id).toBeLessThan(.05);expect(Math.abs(g.natural(p.x,p.z)-h.at.pad),h.at.id).toBeLessThan(6.5)}
 });
 it('finds the same ground through its index as by asking every pad',()=>{
  const g=ground();for(const p of g.pads)expect(Math.hypot(p.hx+p.blend,p.hz+p.blend)).toBeLessThanOrEqual(PAD_REACH);
  const plain=new Ground(w,u16('overview.bin'));for(const p of plain.pads)p.reach=undefined;
  for(const b of w.buildings)for(let a=0;a<40;a++){const x=b.x+Math.cos(a*2.4)*a*1.5,z=b.z+Math.sin(a*2.4)*a*1.5;let top=0,sum=0,mix=0;
   for(const p of plain.pads){const c=Math.cos(p.yaw),s=Math.sin(p.yaw),dx=x-p.x,dz=z-p.z,o=Math.hypot(Math.max(0,Math.abs(c*dx-s*dz)-p.hx),Math.max(0,Math.abs(s*dx+c*dz)-p.hz)),t=Math.max(0,1-o/p.blend),k=t*t*(3-2*t);if(k>0){top=Math.max(top,k);sum+=k;mix+=k*p.y}}
   const n=g.ways.land(x,z,g.natural(x,z));expect(g.land(x,z)).toBeCloseTo(top?n+(mix/sum-n)*top:n,6)}
 });
 for(const kit of[true,false])it('lets a player walk through the front door into a room of every one, on '+(kit?'the movement kit':'the walker from before'),()=>{
  const g=ground(),land:Land={height:(x,z)=>g.height(x,z),slope:(x,z)=>g.slope(x,z),ready:(x,z)=>g.ready(x,z),solids:()=>houses.flatMap(h=>h.solids)},bed:Bed={height:land.height,water:()=>-Infinity};
  for(const h of houses){
   const e=h.ix.markers.entry,inside=h.ix.markers.insideSpawn;
   const n=h.ix.doors.find(d=>d.interaction==='enter')!,past={x:n.position[0]-n.normal[0]*.8,z:n.position[2]-n.normal[1]*.8};
   const before={x:n.position[0]+n.normal[0]*.8,z:n.position[2]+n.normal[1]*.8},way=planRoute(h.world,{level:0,p:{x:e[0],z:e[2]}},{level:0,p:before});expect(way,h.at.id+' way to the door').toBeTruthy();
   const legs=planRoute(h.world,{level:0,p:past},{level:0,p:{x:inside[0],z:inside[2]}});expect(legs,h.at.id+' route').toBeTruthy();
   let s:Walker=placeWalker(land,houses,h.at.x,h.at.z);// set down at its door, never inside it
   const round=planRoute(h.world,{level:0,p:toLocal(s.body,h.at)},{level:0,p:{x:e[0],z:e[2]}})??[];// a forecourt may have seats to walk around
   const points=[...round.flatMap(l=>l.points),{x:e[0],z:e[2]},...way!.flatMap(l=>l.points),past,...legs!.flatMap(l=>l.points)].map(p=>toWorld(p,h.at));
   expect(inRect(h.core,toLocal(s.body,h.at)),h.at.id+' starts outside').toBe(false);
   let door=false;
   for(const p of points){let near=false;for(let i=0;i<1500&&!near;i++){const dx=p.x-s.body.x,dz=p.z-s.body.z,d=Math.hypot(dx,dz);near=d<.25;const pace=Math.min(1,Math.max(.25,d));if(!near)s=kit?stepKit(land,bed,houses,s,{...still,x:dx/d*pace,z:dz/d*pace},1/60):stepWalker(land,houses,s,{...still,x:dx/d*pace,z:dz/d*pace},1/60);
    const q=toLocal(s.body,h.at);if(s.inside&&Math.hypot(q.x-n.position[0],q.z-n.position[2])<1.3)door=true}
    expect(near,`${h.at.id} ${h.at.model} stopped at ${JSON.stringify(toLocal(s.body,h.at))}`).toBe(true)}
   expect(door,h.at.id+' by its front door').toBe(true);expect(roomOf(s,houses)?.room,h.at.id+' room').toBeTruthy();
  }
 },60000);
 it('keeps people out of a building that has not arrived, and never catches one inside',()=>{
  const h=houses[10],g=ground(),land:Land={height:(x,z)=>g.height(x,z),slope:(x,z)=>g.slope(x,z),ready:(x,z)=>g.ready(x,z),solids:()=>[]};
  shut.set(h.at.id,h.at);
  const from=toWorld({x:0,z:h.at.d/2+3},h.at),to=toWorld({x:0,z:0},h.at),d=Math.hypot(to.x-from.x,to.z-from.z);
  let s=placeWalker(land,[],from.x,from.z);for(let i=0;i<300;i++)s=stepWalker(land,[],s,{...still,x:(to.x-from.x)/d,z:(to.z-from.z)/d},1/60);
  expect(Math.abs(toLocal(s.body,h.at).z)).toBeGreaterThanOrEqual(h.at.d/2);
  s=stepWalker(land,[],s,{...still,x:(from.x-to.x)/d,z:(from.z-to.z)/d},.5);expect(toLocal(s.body,h.at).z).toBeGreaterThan(h.at.d/2+.5);
  s=placeWalker(land,[],to.x,to.z);expect(toLocal(s.body,h.at).z).toBeGreaterThan(h.at.d/2);
  shut.clear();s=stepWalker(land,[h],outdoors(standing(to.x,h.at.pad,to.z)),still,1/60);expect(s.inside).toBeNull();expect(inRect(h.core,toLocal(s.body,h.at))).toBe(false);
 });
 it('holds a guest still while their building is fetched again',()=>{
  const h=houses[10],land:Land={height:()=>h.at.pad,slope:()=>({x:0,z:0}),ready:()=>true,solids:()=>[]},p=toWorld({x:0,z:0},h.at),s:Walker={body:standing(p.x,h.at.pad,p.z),inside:{house:h.at.id,walk:{} as never,lift:0}};
  shut.set(h.at.id,h.at);expect(stepWalker(land,[],s,{...still,x:1},.1)).toEqual(s);
  shut.clear();expect(stepWalker(land,[],s,still,1/60).inside).toBeNull();
 });
 it('holds only what is near, and does not flicker at the edge',()=>{
  const near=(at:{x:number;z:number},now:ReadonlySet<string>=new Set())=>held(w.buildings,at,now,REACH.near,REACH.nearGone);
  expect([...near({x:14,z:-21})].sort()).toEqual(w.buildings.slice(0,10).map(b=>b.id).sort());
  const b=w.buildings[10],a=near({x:b.x,z:b.z});expect(a.has(b.id)).toBe(true);
  expect(near({x:b.x+REACH.near+10,z:b.z}).has(b.id)).toBe(false);expect(near({x:b.x+REACH.near+10,z:b.z},a).has(b.id)).toBe(true);expect(near({x:b.x+REACH.nearGone+1,z:b.z},a).has(b.id)).toBe(false);
  expect(near({x:b.x,z:b.z},a)).toBe(a);
 });
});
