import {describe,expect,it} from 'vitest';
import {Vector3} from 'three';
import {Pathfinding} from 'three-pathfinding';
import {navGeometry} from '../src/worlds/living-earth/kit/navmesh';
import {compactGlb} from '../scripts/assets/build-life-kit.mjs';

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
 it('keeps only the bytes of the kept clips',()=>{
  // one mesh accessor (3 floats) and two animation clips, each with its own input/output
  const f=(...v:number[])=>Buffer.from(new Float32Array(v).buffer);
  const bin=Buffer.concat([f(0,1,2),f(0,1),f(5,6),f(0,1),f(7,8)]);
  const acc=(bv:number,type='SCALAR',count=2)=>({bufferView:bv,componentType:5126,count,type});
  const gltf={asset:{version:'2.0'},buffers:[{byteLength:bin.length,uri:'data:application/octet-stream;base64,'+bin.toString('base64')}],
   bufferViews:[0,12,20,28,36].map((o,i)=>({buffer:0,byteOffset:o,byteLength:i?8:12})),accessors:[acc(0,'VEC3',1),acc(1),acc(2),acc(3),acc(4)],
   meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{mesh:0}],
   animations:[{name:'Walk',channels:[],samplers:[{input:1,output:2}]},{name:'Death',channels:[],samplers:[{input:3,output:4}]}]};
  const glb=compactGlb(gltf,['Walk']),json=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString());
  expect(json.animations.map((a:{name:string})=>a.name)).toEqual(['Walk']);expect(json.accessors).toHaveLength(3);expect(json.buffers[0].byteLength).toBe(28);
  const off=20+glb.readUInt32LE(12)+8,v=json.bufferViews[json.accessors[2].bufferView];expect(glb.readFloatLE(off+v.byteOffset+4)).toBe(6);
 });
});
