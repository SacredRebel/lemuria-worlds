import {describe,expect,it} from 'vitest';
import {BufferAttribute,BufferGeometry,Group,Mesh,MeshBasicMaterial} from 'three';
import {VILLAGE} from '../scripts/assets/village-family-generator.mjs';
import {CONCEPTS,writeGlb} from '../scripts/assets/residence-family-generator.mjs';
import {readExtras} from '../scripts/assets/living-earth-pack.mjs';
import {unplanted} from '../src/worlds/living-earth/Buildings';
import {Turns} from '../src/shared/spatial/AskAgain';

type Prim={material:number;attributes:{POSITION:number};extras?:{planted:[number,number][]}};
const read=(c:unknown,lod:number)=>{const b=Buffer.from((writeGlb as unknown as(c:unknown,l:number)=>{bytes:Uint8Array})(c,lod).bytes),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n)) as {meshes:{primitives:Prim[]}[];materials:{name:string}[];accessors:{bufferView:number;count:number}[];bufferViews:{byteOffset:number}[]};
 return{b,j,ix:readExtras(b),prims:j.meshes[0].primitives,at:(p:Prim,i:number)=>{const o=28+n+j.bufferViews[j.accessors[p.attributes.POSITION].bufferView].byteOffset+i*12;return[b.readFloatLE(o),b.readFloatLE(o+4),b.readFloatLE(o+8)]}}};

describe('plants round the buildings',()=>{
 it('writes down every tree, the same for both levels of detail, on the tree the model draws',()=>{
  for(const c of[...VILLAGE,...CONCEPTS] as {id:string;trees:unknown[]}[]){const near=read(c,0),far=read(c,1);expect(far.ix.plants).toEqual(near.ix.plants);
   const oaks=near.ix.plants.filter((p:[string])=>p[0]==='oak');expect(oaks.length,c.id).toBe(c.trees.length);
   for(const[,x,z]of oaks)expect(near.ix.obstacles.some((o:{kind:string;min:number[];max:number[]})=>o.kind==='tree'&&Math.abs((o.min[0]+o.max[0])/2-x)<.02&&Math.abs((o.min[2]+o.max[2])/2-z)<.02)).toBe(true)}
 },30000);
 it('marks only plants: each marked vertex is near a plant, and no wall or post is marked',()=>{
  for(const c of[...VILLAGE,...CONCEPTS.slice(0,3)])for(const lod of[0,1]){const m=read(c,lod);let n=0;
   for(const p of m.prims)for(const[first,count]of p.extras?.planted??[]){n+=count;expect(first+count).toBeLessThanOrEqual(m.j.accessors[p.attributes.POSITION].count);
    for(let i=first;i<first+count;i+=7){const[x,,z]=m.at(p,i);expect(m.ix.plants.some(([k,a,b,s]:[string,number,number,number])=>Math.hypot(a-x,b-z)<(k==='oak'?8*s:1.3))).toBe(true)}}
   expect(n).toBeGreaterThan(0)}
 },30000);
 it('leaves the marked part out and keeps the rest',()=>{
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(27),3));g.userData.planted=[[3,3]];const o=new Group(),m=new Mesh(g,new MeshBasicMaterial());o.add(m);const drop=unplanted(o);
  expect(Array.from(m.geometry.index!.array)).toEqual([0,1,2,6,7,8]);expect(g.index).toBeNull();drop();
 });
 it('gives each waiting model its turn, one per frame',()=>{
  const t=new Turns(),a={},b={};t.join(a);t.join(b);expect([t.mine(b,1),t.mine(a,1),t.mine(b,1),t.mine(a,2),t.mine(b,2),t.mine(a,3)]).toEqual([false,true,false,false,true,true]);t.leave(a);expect(t.mine(b,4)).toBe(true);
 });
});
