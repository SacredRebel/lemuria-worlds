import {describe,expect,it} from 'vitest';
import {BoxGeometry,CompressedArrayTexture,CylinderGeometry,Matrix4,RGBA_BPTC_Format} from 'three';
import {layRims,wearOf} from '../src/worlds/living-earth/render/wear';
import {joined,layFlat} from '../src/worlds/living-earth/render/library';
const rims=(g:ReturnType<typeof layFlat>)=>{const r=layRims(g).getAttribute('rim');return Array.from({length:r.count},(_,i)=>[r.getX(i),r.getY(i),r.getZ(i)])};
describe('worn corners',()=>{
 it('are measured in metres from every edge of a beam, and not from the seam across each face',()=>{
  const r=rims(layFlat(new BoxGeometry(2,.2,.4),new Matrix4(),'long'));
  // Two triangles a face: two sides of each are real corners, the third is the seam between them.
  for(let t=0;t<r.length;t+=3){const seams=[0,1,2].filter(k=>r[t][k]===9&&r[t+1][k]===9&&r[t+2][k]===9);expect(seams).toHaveLength(1)}
  // The middle of a 2 m by 0.4 m side lies 0.2 m from its nearest corner.
  const spans=new Set(r.flat().filter(v=>v>0&&v<9).map(v=>+v.toFixed(3)));expect([...spans].sort((a,b)=>a-b)).toEqual([.2,.4,2]);
 });
 it('leave a round column round and an inside corner alone',()=>{
  const side=rims(layFlat(new CylinderGeometry(.3,.3,3,24,1,true),new Matrix4(),null));expect(side.flat().every(v=>v===9)).toBe(true);
  const room=new BoxGeometry(4,3,4);room.scale(-1,1,1);expect(rims(layFlat(room,new Matrix4(),null)).flat().every(v=>v===9)).toBe(true);
 });
 it('are only given to things that wear',()=>{expect(wearOf('timber')).not.toBeNull();for(const n of['linen','lamp','grass',''])expect(wearOf(n)).toBeNull()});
});
it('the two halves of the material library become one array, layer after layer at every size',()=>{
 const half=(from:number,depth:number)=>new CompressedArrayTexture([32,16].map(n=>({width:n,height:n,data:new Uint8Array(n*n*depth).map((_,i)=>from+Math.floor(i/(n*n)))})) as never,32,32,depth,RGBA_BPTC_Format);
 const t=joined([half(0,3),half(3,2)]) as CompressedArrayTexture;expect((t.image as{depth:number}).depth).toBe(5);
 for(const m of t.mipmaps!){const n=m.width*m.height,d=m.data as unknown as Uint8Array;expect(d.length).toBe(n*5);expect([0,1,2,3,4].map(k=>d[k*n])).toEqual([0,1,2,3,4])}
});
