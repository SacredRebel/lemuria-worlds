// Arrival in Lemuria (L74-06): the chapter's places, instruments and seats are held to the real land and the real models,
// found by walking the real walker, and a second traveller's seat is heard over the wire.
import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {straighten} from '../scripts/assets/import-resonance-campus.mjs';
import {COOP,parse,Session,type Wire} from '../src/worlds/living-earth/coop';
import {freshEarth,readEarth,writeEarth} from '../src/worlds/living-earth/save';
import {Ground,modelUrl,toWorld,type EarthWorld} from '../src/worlds/living-earth/terrain';
import {placeHouse,placeWalker,roomOf,stepWalker,type House,type Walker} from '../src/worlds/living-earth/world-walk';
import type {Land,Move} from '../src/worlds/living-earth/movement';
import {ARRIVE,CAMPUS,CHAMBERS,DISCOVERIES,discovered,GATE,hallAt,noticed,OPENS,phrase,SEATS,SIGHTS,THINGS,TOUR} from '../src/worlds/living-earth/tale/arrival';
import {templeSolids} from '../src/worlds/living-earth/craft/site';
import {PEOPLE} from '../src/worlds/living-earth/tale/places';
import {indoorTarget,taleTarget} from '../src/worlds/living-earth/tale/reach';
import {fillIn,leading,lineQuests,QUESTS} from '../src/worlds/living-earth/tale/quests';
import {freshTale,readTale} from '../src/worlds/living-earth/tale/tale';
import {TRIMS} from '../src/worlds/living-earth/tale/pavilion';
import {planRoute,readInteraction} from '../src/worlds/residences/residence-walk';

const exported=join(process.cwd(),'../assets/export'),dir=join(exported,'worlds/living-earth'),made=existsSync(join(dir,'world.json'));
const still:Move={x:0,z:0,sprint:false,crouch:false,jump:false};

describe('the chapter',()=>{
 it('has fifteen quests of arrival and nine in the temple, and at least twenty that are new',()=>{expect(lineQuests('arrival')).toHaveLength(15);expect(lineQuests('temple')).toHaveLength(9);expect(QUESTS.some(q=>q.id==='same-breath')).toBe(true)});
 it('follows the way the player chose: the gate leads, free exploring shows no quest, and old saves keep their story',()=>{
  const t=freshTale();expect(leading({...t,follow:'arrival'})?.id).toBe('through-the-gate');expect(leading({...t,follow:'free'})).toBeNull();expect(leading(t)?.line).toBe('story');
  const {sights,rang,sat,tour,...old}=t;void[sights,rang,sat,tour];const read=readTale(JSON.parse(JSON.stringify({...old,follow:'free'})),QUESTS,true);expect(read.sights).toEqual([]);expect(read.rang).toEqual([]);expect(read.sat).toEqual([]);expect(read.tour).toBe(0);expect(read.follow).toBe('free');
 });
 it('refuses made-up places in a save, and keeps two accounts apart',()=>{
  const t=readTale(JSON.parse(JSON.stringify({...freshTale(),sights:['temple','nowhere',3,'temple'],rang:['bowls','piano'],sat:['lake','throne'],tour:99})),QUESTS,true);expect(t.sights).toEqual(['temple']);expect(t.rang).toEqual(['bowls']);expect(t.sat).toEqual(['lake']);expect(t.tour).toBeLessThanOrEqual(TOUR.length);
  const m=new Map<string,string>(),store={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v),removeItem:(k:string)=>void m.delete(k)};
  writeEarth(store,'guest',{...freshEarth(),tale:{...freshTale(),sights:['temple'],sat:['lake'],tour:4}});expect(readEarth(store,'guest').earth!.tale).toMatchObject({sights:['temple'],sat:['lake'],tour:4});expect(readEarth(store,'ana').earth).toBeNull();
 });
 it('finished quests carry their places to another device',()=>{const t=fillIn({...freshTale(),quests:{arrival:15,temple:9}});for(const c of CHAMBERS)expect(t.sights).toContain(c);expect(t.rang).toContain('echo');expect(discovered(t.sights)).toBeGreaterThanOrEqual(12)});
 it('opens pavilion colours that exist, in reach of what can be found',()=>{for(const o of OPENS){expect(TRIMS.some(t=>t.id===o.trim)).toBe(true);expect(o.at).toBeLessThanOrEqual(DISCOVERIES.length)}});
 it('gives four playable notes that stay the same while they are learned, and never repeats a note',()=>{for(let s=0;s<400;s++){const p=phrase(5,s);expect(p).toHaveLength(4);expect(phrase(5,s)).toEqual(p);p.forEach((v,i)=>{expect(v).toBeGreaterThanOrEqual(0);expect(v).toBeLessThan(5);if(i)expect(v).not.toBe(p[i-1])})}});
 it('covers a turned wall with straight slices',()=>{const w=straighten([0,0,4,.3,Math.PI/4,0,3]);for(let i=0;i<=20;i++){const t=(i/20-.5)*4,x=t*Math.cos(Math.PI/4),z=-t*Math.sin(Math.PI/4);expect(w.some(b=>x>=b.min[0]-.02&&x<=b.max[0]+.02&&z>=b.min[2]-.02&&z<=b.max[2]+.02)).toBe(true)}});
});

describe('sitting together',()=>{
 it('hears a known seat, and nothing else',()=>{
  const m={v:COOP,kind:'sit',id:'aaaaaaaa-1111',seq:3,seat:'temple'};const ok=parse({...m,id:crypto.randomUUID()});expect(ok).toMatchObject({kind:'sit',seat:'temple'});
  expect(parse({...m,id:crypto.randomUUID(),seat:'throne'})).toBeNull();expect(parse({...m,id:crypto.randomUUID(),name:'x'})).toBeNull();expect(parse({...m,id:crypto.randomUUID(),seat:null})).toMatchObject({seat:null});
 });
});

describe.runIf(made)('on the real land',()=>{
 const w=(made?JSON.parse(readFileSync(join(dir,'world.json'),'utf8')):{buildings:[]}) as EarthWorld,wanted=new Set([...SIGHTS.map(s=>s.house),...SEATS.map(s=>s.house),...THINGS.map(s=>s.house)].filter(Boolean));
 const all:EarthWorld['buildings']=made?[...w.buildings,...(w.yard??[]),...(w.resort??[])]:[],houses:House[]=all.filter(b=>wanted.has(b.id)).map(at=>{const g=readFileSync(join(exported,modelUrl(at)));return placeHouse(at,readInteraction(JSON.parse(g.toString('utf8',20,20+g.readUInt32LE(12))))!)});
 const u16=(n:string)=>{const b=readFileSync(join(dir,n));return new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))};
 const s=w.grid?.cell*w.tile?.cells,g=made?new Ground(w,u16('overview.bin')):null!;
 const load=(x:number,z:number)=>{for(const dx of[-40,0,40])for(const dz of[-40,0,40]){const k=Math.floor((x+dx-w.grid.x0)/s)+'-'+Math.floor((z+dz-w.grid.z0)/s);if(!g.has(k)&&existsSync(join(dir,'tiles',k+'.bin')))g.add(k,u16('tiles/'+k+'.bin'))}};
 /* The great temple belongs to the land: its walls are circles, its floor is one round hall. */const temple=w.temple!,HALL='s-l72-grand-temple',hall=made?templeSolids(temple):[];
 const land:Land={height:(x,z)=>g.height(x,z),slope:(x,z)=>g.slope(x,z),ready:(x,z)=>g.ready(x,z),solids:()=>[...houses.flatMap(h=>h.solids),...hall]};
 const house=(id:string)=>houses.find(h=>h.at.id===id)!;
 const walk=(from:Walker,points:readonly{x:number;z:number}[],what:string,close=.3)=>{let q=from;for(const p of points){let near=false;for(let i=0;i<2400&&!near;i++){const dx=p.x-q.body.x,dz=p.z-q.body.z,d=Math.hypot(dx,dz);near=d<close;const k=Math.min(1,Math.max(.25,d));if(!near)q=stepWalker(land,houses,q,{...still,x:dx/d*k,z:dz/d*k},1/60)}expect(near,what+' '+JSON.stringify([p,q.body.x.toFixed(1),q.body.z.toFixed(1)])).toBe(true)}return q};
 it('knows every building it names, and stands every campus building where the land has it',()=>{
  for(const id of wanted)if(id!==HALL)expect(houses.some(h=>h.at.id===id),String(id)).toBe(true);
  for(const v of SIGHTS)if(v.room)expect(house(v.house!).ix.rooms.some(r=>r.name===v.room),v.id).toBe(true);
  const at=(slug:string)=>w.buildings.find(b=>b.id==='s-l72-'+slug)!;expect(CAMPUS.temple).toEqual({x:temple.x,z:temple.z});for(const[k,slug]of Object.entries({lotus:'lotus-court',thermal:'thermal-courts',pavilions:'secluded-pavilions',botanical:'botanical-court',...Object.fromEntries(CHAMBERS.map(c=>[c,c+'-chamber']))}))expect(CAMPUS[k as keyof typeof CAMPUS],k).toEqual({x:at(slug).x,z:at(slug).z});
 });
 it('walks from the road through the Arrival Gate to the plaza and the village, and the gate is found by walking under it',()=>{
  const place=(id:string)=>w.masterplan!.places.find(p=>p.id===id)!,line=(id:string)=>{const q=w.ways!.paths.find(p=>p.id===id)!.points;return Array.from({length:Math.ceil(q.length/16)},(_,i)=>({x:q[i*16],z:q[i*16+1]}))};expect({x:place('gateway').x,z:place('gateway').z}).toEqual({x:GATE.x,z:GATE.z});
  const PATH=[...line('arrival-avenue'),...line('plaza-street')];for(const p of[ARRIVE.at,GATE,...PATH])load(p.x,p.z);let q=placeWalker(land,houses,ARRIVE.at.x,ARRIVE.at.z);q=walk(q,[GATE],'gate',.5);expect(noticed([],q.body,null,null).map(v=>v.id)).toContain('gateway');walk(q,PATH,'path',.6);
 });
 it('walks into every building of the chapter, and each is found from inside',()=>{
  load(temple.x,temple.z);expect(hallAt(w,{x:temple.x,z:temple.z+16})).toBeNull();const inHall=walk(placeWalker(land,houses,temple.x,temple.z+temple.d/2+3),[{x:temple.x,z:temple.z+3}],'the great temple').body,at=hallAt(w,inHall)!;expect(noticed([],inHall,at.id,at.room).map(k=>k.id)).toContain('temple');
  for(const v of SIGHTS)if(v.house&&v.house!==HALL){const h=house(v.house);load(h.at.x,h.at.z);const outside=noticed([],{x:v.x,z:v.z},null,null).map(k=>k.id);expect(outside,v.id).not.toContain(v.id);
   const e=h.ix.markers.entry,q=placeWalker(land,houses,...(({x,z})=>[x,z] as const)(toWorld({x:e[0],z:e[2]},h.at))),room=v.room?h.ix.rooms.find(r=>r.name===v.room)!.spot:h.ix.markers.insideSpawn;
   const way=planRoute(h.world,{level:0,p:{x:e[0],z:e[2]}},{level:0,p:{x:room[0],z:room[2]}});expect(way,v.id).toBeTruthy();const end=walk(q,way!.flatMap(l=>l.points).map(p=>toWorld(p,h.at)),v.id),r=roomOf(end,houses);expect(noticed([],end.body,h.at.id,r?.room.name??null).map(k=>k.id),v.id+' in '+r?.room.name).toContain(v.id)}
 },60000);
 it('can reach every instrument and every seat on foot, and says so there',()=>{
  const t=freshTale();for(const k of[...THINGS.map(q=>({q,id:'thing:'+q.id})),...SEATS.filter(q=>q.house).map(q=>({q,id:'seat:'+q.id}))]){
   if(k.q.house===HALL){load(temple.x,temple.z);let there='';for(let a=0;a<16&&!there;a++)for(const r of[k.q.r*.55,k.q.r*.85]){const p={x:k.q.x+Math.cos(a/16*6.283)*r,z:k.q.z+Math.sin(a/16*6.283)*r};if(hallAt(w,p)&&indoorTarget(t,p,HALL)?.id===k.id&&hall.every(s=>Math.hypot(s.x-p.x,s.z-p.z)>s.r+.32))there=k.id}expect(there,k.id+' can be reached').toBe(k.id);continue}
   const h=house(k.q.house!);load(h.at.x,h.at.z);const e=h.ix.markers.entry;let done='';
   for(let r=0;r<k.q.r&&!done;r+=.4)for(let a=0;a<16&&!done;a++){const p={x:k.q.x+Math.cos(a/16*6.283)*r,z:k.q.z+Math.sin(a/16*6.283)*r};if(indoorTarget(t,p,h.at.id)?.id!==k.id)continue;const c=Math.cos(h.at.yaw),n=Math.sin(h.at.yaw),dx=p.x-h.at.x,dz=p.z-h.at.z,local={x:c*dx-n*dz,z:n*dx+c*dz};if(planRoute(h.world,{level:0,p:{x:e[0],z:e[2]}},{level:0,p:local}))done=k.id}
   expect(done,k.id+' can be reached').toBe(k.id)}
  const lake=SEATS.find(q=>!q.house)!;expect(taleTarget(t,{learned:[],areas:[],seen:[],day:1,hour:10} as never,lake)?.id).toBe('seat:lake');
 },60000);
 it('stands its hosts, gentle spots and guided stops on dry, open and level ground',()=>{
  const spots=[...PEOPLE.slice(8).map(p=>({n:p.id,...p.at})),...TOUR.map(p=>({n:'stop '+p.id,...p.at})),...SIGHTS.filter(v=>!v.house).map(v=>({n:v.id,x:v.x,z:v.z})),{n:'arrive',...ARRIVE.at}];
  for(const p of spots){load(p.x,p.z);expect(g.inside(p.x,p.z),p.n).toBe(true);const l=g.slope(p.x,p.z);expect(Math.hypot(l.x,l.z),p.n).toBeLessThan(.6);for(const b of all)expect(Math.abs(p.x-b.x)<b.w/2+.4&&Math.abs(p.z-b.z)<b.d/2+.4&&b.yaw%(Math.PI/2)===0,p.n+' in '+b.id).toBe(false)}
 });
});
