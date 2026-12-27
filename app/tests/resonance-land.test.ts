import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
import {instrument,templeSolids} from '../src/worlds/living-earth/masterplan/resonance';
import {pushOut,type Solid} from '../src/worlds/living-earth/movement';
import {readWorld} from '../src/worlds/living-earth/terrain';
import {Net} from '../src/worlds/living-earth/masterplan/route';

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
 it('offers each bowl independently only within reach',()=>{
  expect(instrument(sites,hall)).toBeNull();
  for(let i=0;i<5;i++){
   const b=(i-2)*.72*Math.SQRT1_2;
   expect(instrument(sites,{x:hall.x+3.6+b,z:hall.z-3.6+b})?.id).toBe('resonance-'+i);
  }
 });
});
