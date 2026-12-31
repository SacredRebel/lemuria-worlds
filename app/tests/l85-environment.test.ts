import {describe,it,expect} from 'vitest';
import {Spacing,habitats} from '../src/worlds/spacing';
import {plantTrees} from '../src/worlds/skysea/plan';
import {understory} from '../src/worlds/living-earth/nature/succession';
import {freshPatches} from '../src/worlds/living-earth/nature/plots';
import {SWELL_VERT,WATER_VERT,waterFrag} from '../src/worlds/living-earth/water-look';
import {dryRoughness,MADE} from '../src/worlds/living-earth/render/library';
import {RESPONSE} from '../src/worlds/living-earth/render/response';

describe('living environment',()=>{
 it('matches brute force on both sides of cell boundaries, including wide footprints',()=>{
  const grid=new Spacing(4),points=[[-4,4,0],[0,0,1],[10,-3,8],[-13,-10,.25]];
  for(const [x,z,r] of points)grid.reserve(x,z,r);
  for(let i=-200;i<200;i++){
   const x=i/10,z=11*Math.cos(i),r=i%2===0?.5:2;
   expect(grid.overlaps(x,z,r)).toBe(points.some(([a,b,c])=>Math.hypot(a-x,b-z)<c+r));
  }
  expect(()=>new Spacing(0)).toThrow();
 });
 it('retains deterministic coral and does not place trunks too close',()=>{
  const all=plantTrees();
  expect(all).toHaveLength(640);
  expect(plantTrees(50)).toEqual(all.slice(0,50));
  expect(all.some((a,i)=>all.slice(i+1).some(b=>Math.hypot(a.x-b.x,a.z-b.z)<habitats.skysea.coralSpacing))).toBe(false);
 });
 it('derives a stable subset of native ground cover from saved recovery',()=>{
  const bed={...freshPatches()[0],crop:'n-oak',growth:1,life:1,weeds:0};
  const restored=()=>understory('restore',32,bed,x=>x>0);
  const plants=restored();
  expect(plants.length).toBeGreaterThan(0);
  expect(restored()).toEqual(plants);
  for(const [i,p] of plants.entries()){
   expect(p.x).toBeGreaterThan(0);
   expect(Math.hypot(p.x,p.z)).toBeLessThan(1.9);
   expect(plants.slice(i+1).every(q=>Math.hypot(p.x-q.x,p.z-q.z)>=.55)).toBe(true);
  }
  for(const change of [{crop:null},{life:0},{weeds:1},{growth:.2}])
   expect(understory('restore',32,{...bed,...change},()=>true)).toEqual([]);
  expect(understory('forest',16,bed,()=>false)).toEqual([]);
  expect(understory('field',8,bed,()=>true)).toEqual([]);
 });
 it('reserves wave displacement for paired high quality shaders',()=>{
  expect(SWELL_VERT).toContain('smoothstep(.15,1.3,deep)');
  expect(waterFrag(true,true,true)).toContain('s+=vSwell');
  expect(WATER_VERT+waterFrag(false,false)).not.toContain('vSwell');
 });
 it('gives every new dry finish relief and dielectric response',()=>{
  for(const [id,r] of Object.entries(dryRoughness)){
   expect(r>0&&r<=1).toBe(true);
   expect(MADE[id][4]).toBeGreaterThan(0);
   expect(RESPONSE[id].ior).toBeGreaterThan(1);
  }
 });
});

import {RADIUS,standing,still,stepBody,STEP} from '../src/worlds/living-earth/movement';
it('never projects a diagonal move through a solid at an unloaded boundary',()=>{
 const trunk={x:.86,z:0,r:.5};
 const land={height:()=>0,slope:()=>({x:0,z:0}),ready:(x:number,z:number)=>z===0||x===0,solids:()=>[trunk]};
 const b=stepBody(land,{...standing(0,0,0),vx:3,vz:3},{...still,x:1,z:1},STEP);
 expect(land.ready(b.x,b.z)).toBe(true);
 expect(Math.hypot(b.x-trunk.x,b.z)).toBeGreaterThanOrEqual(RADIUS+trunk.r-1e-7);
 expect(b.z).toBeGreaterThan(0);
});

import {cloudTransmission} from '../src/worlds/living-earth/render/atmosphere';
it('attenuates the moving sun without amplifying light or darkening night',()=>{
 const sun={x:.6,y:.8,z:0};
 expect(cloudTransmission(sun,0,0)).toBe(1);
 expect(cloudTransmission({...sun,y:-.8},10,1)).toBe(1);
 const samples=Array.from({length:100},(_,i)=>cloudTransmission(sun,i*30,.8));
 expect(Math.min(...samples)).toBeGreaterThan(0);
 expect(Math.max(...samples)).toBeLessThanOrEqual(1);
 expect(Math.max(...samples)-Math.min(...samples)).toBeGreaterThan(.1);
});

import {plantingPads} from '../src/worlds/living-earth/scatter';
import {padWeight} from '../src/worlds/living-earth/terrain';
it('protects the expanded corner of a rotated pad across a tile seam',()=>{
 const pad={x:-16,z:0,hx:2,hz:2,yaw:Math.PI/4,reach:9,y:0,blend:1};
 const [buffer]=plantingPads([pad],{x:0,z:0},320,11);
 expect(padWeight(buffer,1,0)).toBe(1);
 expect(padWeight(buffer,6,0)).toBe(0);
 expect(pad.hx).toBe(2);
});
