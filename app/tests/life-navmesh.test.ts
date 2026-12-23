import {describe,expect,it} from 'vitest';
import {Pathfinding} from 'three-pathfinding';
import {navGeometry} from '../src/worlds/living-earth/kit/navmesh';
import {rig} from '../scripts/assets/rocketbox-animals.mjs';
import {Bone,Object3D,Vector3} from 'three';

describe('life navmesh',()=>{
 // a gentle slope with a 12 m house in the middle and a steep bank in one corner
 const height=(x:number,z:number)=>x*.05+(x>30&&z>30?(x-30)*3:0);
 const house=(x:number,z:number)=>Math.abs(x)<7&&Math.abs(z)<7;
 const geo=navGeometry({cx:0,cz:0,half:40,cell:2,height,blocked:house});
 it('drops blocked and steep cells',()=>{
  const tris=geo.index!.count/3;expect(tris).toBeLessThan(40*40*2);expect(tris).toBeGreaterThan(40*40*2*.8);
 });
 it('finds a path round the house, never through it, on the ground',()=>{
  const pf=new Pathfinding();pf.setZoneData('z',Pathfinding.createZone(geo));
  const a=new Vector3(-20,height(-20,0),0),b=new Vector3(20,height(20,0),0),g=pf.getGroup('z',a)!;
  const path=pf.findPath(a,b,'z',g);expect(path?.length).toBeGreaterThan(1);
  let p=a.clone();for(const q of path!){for(let t=0;t<=1;t+=.02){const x=p.x+(q.x-p.x)*t,z=p.z+(q.z-p.z)*t;expect(house(x,z)).toBe(false)}p=q}
  expect(p.distanceTo(b)).toBeLessThan(.01);
 });
});

describe('life kit GLB cutter',()=>{
 it('puts a hoof where the ground is and bends the leg the way it bends at rest',()=>{
  // a stick quadruped with the source's bone names, facing +z, standing 100 units high at the hip
  const bone=(name:string,parent:Object3D|null,x:number,y:number,z:number)=>{const b=new Bone();b.name=name;parent?.updateWorldMatrix(true,false);if(parent)b.position.copy(parent.worldToLocal(new Vector3(x,y,z)));else b.position.set(x,y,z);(parent??root).add(b);return b};
  const root=new Object3D(),top=bone('Bip01',null,0,100,-50),spine=bone('horse_Spine',bone('horse_Pelvis',top,0,100,-50),0,105,-30),neck=bone('horse_Neck',spine,0,100,30);
  for(const[s,x]of[['L',10],['R',-10]]as const){
   const clav=bone(`horse_${s}_Clavicle`,neck,x,115,30);bone(`horse_${s}_Finger0`,bone(`horse_${s}_Hand`,bone(`horse_${s}_Forearm`,bone(`horse_${s}_UpperArm`,clav,x,95,45),x,65,28),x,38,30),x,12,31);
   bone(`horse_${s}_Toe0`,bone(`horse_${s}_Foot`,bone(`horse_${s}_Calf`,bone(`horse_${s}_Thigh`,spine,x,100,-50),x,70,-38),x,42,-55),x,12,-53)}
  const r=rig(root);
  for(const leg of r.legs)for(const[dy,dz,fold]of[[0,0,0],[0,18,0],[0,-18,0],[8,5,leg.hind?-.4:1]]as const){
   r.reset();r.lift(-4);expect(r.place(leg,dy,dz,fold,0)).toBeLessThan(.05);
   const hoof=r.wp(leg.b[3]);expect(hoof.y).toBeCloseTo(12+dy,1);expect(hoof.z).toBeCloseTo((leg.hind?-53:31)+dz,1);
   const[a,b,c]=leg.b.slice(0,3).map(r.wp);if(!fold)expect(Math.sign((b.y-a.y)*(c.z-b.z)-(b.z-a.z)*(c.y-b.y))).toBe(leg.bend)}
 });
});
