import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {canWalk,type SanctuaryManifest,type Point} from '../src/worlds/sanctuary/sanctuary';
import {planPath,restingLocomotion,stepGuidedLocomotion,stepLocomotion,steer,OUTDOORS} from '../src/worlds/sanctuary/sanctuary-locomotion';

const m:SanctuaryManifest={schema:'fixture',id:'fixture',provenance:'synthetic',spawn:{x:0,z:0},bounds:{minX:-20,maxX:20,minZ:-20,maxZ:20},colliders:[],portals:[],gathering:[],lighting:{hemisphere:{sky:'',ground:'',intensity:1},sun:{position:[1,1,1],intensity:1}}};
function walkTo(manifest:SanctuaryManifest,target:Point,dt:number,run=false,tolerance=.6){
 let state=restingLocomotion(manifest.spawn),path=planPath(manifest,state.position,target);
 expect(path.length).toBeGreaterThan(0);
 for(let i=0;i<Math.ceil(150/dt)&&(path.length||state.gait!=='idle');i++){
  const next=stepGuidedLocomotion(manifest,state,path,dt,run);
  state=next.state;path=next.path;expect(canWalk(manifest,state.position)).toBe(true);
 }
 expect(path).toEqual([]);expect(Math.hypot(state.position.x-target.x,state.position.z-target.z)).toBeLessThan(tolerance);
}
describe('guided movement at very slow frame rates',()=>{
 it('reproduces the previous steering oscillation at 1.5 seconds/frame',()=>{
  let state=restingLocomotion(m.spawn),path=planPath(m,state.position,{x:4,z:0});
  for(let i=0;i<100;i++){const g=steer(state.position,path);path=g.path;state=stepLocomotion(m,state,g.input,1.5,OUTDOORS);}
  expect(path.length).toBeGreaterThan(0);
 });
 for(const dt of [1/60,1/12,.25,.5,1,1.5,2,2.5])it('arrives without oscillation at '+dt+' seconds/frame',()=>walkTo(m,{x:4,z:0},dt));
 it('goes around a blocked path at a slow frame rate',()=>{
  const withWall={...m,colliders:[{kind:'box' as const,x:2,z:0,w:1,d:4}]};
  walkTo(withWall,{x:5,z:0},1.5);
 });
 it('clamps a long suspended frame to prevent a leap',()=>{
  const state=restingLocomotion(m.spawn),path=planPath(m,state.position,{x:4,z:0});
  const after=stepGuidedLocomotion(m,state,path,10);
  expect(Math.hypot(after.state.position.x,after.state.position.z)).toBeLessThan(.2);
 });
 it('reaches Cedar Lane on the generated Sanctuary manifest at slow frames',()=>{
  const built=JSON.parse(readFileSync('../assets/export/worlds/lemurian-sanctuary/manifest.json','utf8')) as SanctuaryManifest;
  const district=built.districts?.find(d=>d.id==='homesteads');expect(district).toBeDefined();
  walkTo(built,district!,1.5,false,2);
 });
});
