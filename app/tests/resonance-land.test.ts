import {readFileSync,readdirSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {instrument,templeSolids} from '../src/worlds/living-earth/masterplan/resonance';
import {pushOut,type Solid} from '../src/worlds/living-earth/movement';
import {Ground,readWorld} from '../src/worlds/living-earth/terrain';
import {boxesMeet} from '../scripts/assets/living-earth-pack.mjs';
import {Net} from '../src/worlds/living-earth/masterplan/route';
import {sacredRoute} from '../scripts/sacred-route.mjs';

describe('Spatial L72-06 on the generated land',()=>{
 const world=readWorld(JSON.parse(readFileSync('../assets/export/worlds/living-earth/world.json','utf8')));
 const sites=world.resonance!,hall=sites.find(b=>b.id==='grand-temple')!;
 it('keeps the original frame, both detail levels and cultural holds',()=>{
  expect(sites).toHaveLength(12);
  expect([hall.x,hall.z,hall.boxes.length]).toEqual([547.5,742.5,233]);
  for(const b of sites){
   expect(b.id).not.toMatch(/buffalo|indigenous/i);
   for(const suffix of ['','-lod1'])expect(readFileSync('../assets/export/worlds/resonance/'+b.id+suffix+'.glb').toString('ascii',0,4)).toBe('glTF');
  }
 });
 it('links the village to the north lobby and leaves a body-width path to the centre',()=>{
  const net=new Net(world),village=net.nearest({x:0,z:0}),door=net.nearest({x:hall.x,z:hall.z-25});
  expect(Number.isFinite(net.from(village).far[door])).toBe(true);
  const walls:Solid[]=[];templeSolids(hall,s=>walls.push(s));
  for(let dz=-25;dz<0;dz+=.1){
   const x=hall.x,z=hall.z+dz,p=pushOut(x,z,walls);
   expect(Math.hypot(p.x-x,p.z-z)).toBeLessThan(.001);
  }
 });
 it('reserves the sacred footprints against the existing generated masterplan and uses the real hall as the district stop',()=>{
  const m=world.masterplan!,d=m.districts.find(q=>q.id==='temples')!;
  expect(d.at.to).toEqual({x:hall.x,z:hall.z});
  for(const b of sites)expect(d.members).toContain(b.id);
  expect(Math.hypot(d.at.x-hall.x,d.at.z-(hall.z-25))).toBeLessThanOrEqual(5);
  const core=(b:{x:number;z:number;w:number;d:number;yaw:number})=>({...b,core:{x0:-b.w/2,x1:b.w/2,z0:-b.d/2,z1:b.d/2}});
  for(const b of sites){
   const a=core({...b,yaw:0});
   for(const q of world.buildings)expect(boxesMeet(a,core(q)),b.id+' / '+q.id).toBe(false);
   for(const q of m.places)expect(boxesMeet(a,core({...q,w:2*q.r,d:2*q.r})),b.id+' / '+q.id).toBe(false);
  }
  const net=new Net(world),stops=['arrival','village','botanical','lake','wellness','temples','portal'].map(id=>m.districts.find(q=>q.id===id)!.at);
  for(let i=1;i<stops.length;i++)expect(net.walk(stops[i-1],stops[i]),'district leg '+i).not.toBeNull();
 });
 it('keeps original temple floors level in the actual generated terrain',()=>{
  const dir='../assets/export/worlds/living-earth';
  const u16=(name:string)=>{const b=readFileSync(dir+'/'+name);return new Uint16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))};
  const g=new Ground(world,u16('overview.bin'));for(const f of readdirSync(dir+'/tiles'))if(f.endsWith('.bin'))g.add(f.slice(0,-4),u16('tiles/'+f));
  for(const b of sites)for(const x of [-.49,0,.49])for(const z of [-.49,0,.49])expect(Math.abs(g.height(b.x+x*b.w,b.z+z*b.d)-b.pad),b.id+' floor '+x+','+z).toBeLessThan(.1);
 });
 it('plans the complete sacred acceptance walk on the actual generated graph, including the hall and exit',()=>{
  const route=sacredRoute(world,new Net(world));
  expect(route.walk).toEqual(['arrival','village','botanical','temples','temple-exterior','temple-interior','temple-exit','portal']);
  const mark=(id:string)=>route.points[route.marks.find((m:{id:string;i:number})=>m.id===id)!.i];
  expect(mark('temple-interior')).toEqual({x:hall.x,z:hall.z});
  expect(mark('temple-exterior')).toEqual({x:hall.x,z:hall.z-25});
  expect(mark('temple-exit')).toEqual(mark('temple-exterior'));
  const portal=world.masterplan!.districts.find(d=>d.id==='portal')!.at;
  expect(mark('portal')).toEqual({x:portal.x,z:portal.z});
  expect(route.marks.every((m:{i:number},i:number)=>i===0||m.i>=route.marks[i-1].i)).toBe(true);
 });
 it('offers each bowl independently only within reach',()=>{
  expect(instrument(sites,hall)).toBeNull();
  for(let i=0;i<5;i++){
   const b=(i-2)*.72*Math.SQRT1_2;
   expect(instrument(sites,{x:hall.x+3.6+b,z:hall.z-3.6+b})?.id).toBe('resonance-'+i);
  }
 });
});
