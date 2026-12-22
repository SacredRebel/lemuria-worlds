import {existsSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';
import {startAt,startSpots} from '../src/worlds/living-earth/start-spots';
import {Ground,modelUrl,readWorld,toLocal,type EarthWorld} from '../src/worlds/living-earth/terrain';
import {placeHouse} from '../src/worlds/living-earth/world-walk';
import {inRect,readInteraction} from '../src/worlds/residences/residence-walk';

const small={buildings:[{id:'b029',name:'Farm Stand',x:0,z:0,yaw:.5,w:9,d:4}],areas:[{id:'area-a',name:'Orchard',type:'food',x:40,z:-40},{id:'area-l',name:'Village',type:'village',x:3,z:3}],
 civic:[{id:'commons',x:9,z:9,r:7,yaw:0,pad:0},{id:'creek',x:90,z:9,r:6,yaw:0,pad:null},{id:'unknown',x:0,z:0,r:1,yaw:0,pad:0}],grounds:{garden:{x:80,z:80},sanctuary:{x:-80,z:80}}} as unknown as EarthWorld;
const ask=(q:string,w=small)=>startAt(new URLSearchParams(q),w);

describe('links into Living Earth',()=>{
 it('finds one place by id, by readable name and by the older ?place=',()=>{
  expect(ask('at=area-a')).toMatchObject({label:'Orchard',x:45,z:-35});expect(ask('at=farm-stand')?.id).toBe('b029');expect(ask('place=b029')).toEqual(ask('at=b029'));
  expect(ask('at=area-l')).toMatchObject({x:14,z:-21});expect(ask('at=commons')?.label).toBe('The commons');expect(ask('at=creek')?.kind).toBe('project');
 });
 it('ignores anything else',()=>{for(const q of['','at=','at=nowhere','at=unknown','at=constructor','at=__proto__','at=AREA-A','at=area-a&at=b029','at=area-a&place=b029','place=%3Cscript%3E'])expect(ask(q),q).toBeNull()});
 it('stands back from a building, on its door side',()=>{const s=ask('at=b029')!,q=toLocal(s,small.buildings[0]);expect(q.x).toBeCloseTo(0,6);expect(q.z).toBeCloseTo(7,6)});

 it('moves to another side of a marker when a building is there',()=>{const w={...small,buildings:[{id:'b1',name:'Barn',x:46,z:-34,yaw:0,w:8,d:8}]} as unknown as EarthWorld;expect(ask('at=area-a',w)).toMatchObject({x:35,z:-35})});

 const exported=join(process.cwd(),'../assets/export'),dir=join(exported,'worlds/living-earth');
 it.skipIf(!existsSync(join(dir,'world.json')))('puts every real place on open, gentle ground, clear of every building',()=>{
  const w=readWorld(JSON.parse(readFileSync(join(dir,'world.json'),'utf8'))),u16=(n:string)=>{const b=readFileSync(join(dir,n));return new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))};
  const g=new Ground(w,u16('overview.bin')),all=startSpots(w);expect(new Set(all.map(s=>s.id)).size).toBe(all.length);
  const houses=w.buildings.map(at=>{const b=readFileSync(join(exported,modelUrl(at)));return placeHouse(at,readInteraction(JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12))))!)});
  for(const s of all){const k=g.key(s.x,s.z);if(!g.has(k))g.add(k,u16('tiles/'+k+'.bin'));
   expect(g.ready(s.x,s.z),s.id).toBe(true);const l=g.slope(s.x,s.z);expect(Math.hypot(l.x,l.z),s.id+' slope').toBeLessThan(.3);
   for(const h of houses)expect(inRect(h.core,toLocal(s,h.at),.4),s.id+' in '+h.at.id).toBe(false)}
 });
});
