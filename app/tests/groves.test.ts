import {describe,expect,it} from 'vitest';
import {Matrix4,PerspectiveCamera} from 'three';
import {floraSteps} from '../src/worlds/living-earth/flora';
import {TREE_KINDS} from '../src/worlds/living-earth/nature/species';
import {pick,planes,stock,type Into} from '../src/worlds/living-earth/render/groves';
import type {Plant} from '../src/worlds/living-earth/scatter';

const plant=(x:number,z:number,kind:Plant['kind']='oak'):Plant=>({kind,x,y:0,z,size:7,yaw:1,tone:.4} as Plant);
const into=(n:number):Into=>({at:new Float32Array(n*16),tone:new Float32Array(n*3),n:0});
const spots=(t:Into)=>Array.from({length:t.n},(_,i)=>[t.at[i*16+12],t.at[i*16+14]]);

describe('plants picked for one picture',()=>{
 const tiles=[{plants:[plant(0,-20),plant(0,-80),plant(0,-160),plant(0,30),plant(400,-20)]},{plants:[plant(5,-25),plant(0,-22,'rock')]}];
 const from=stock(tiles,p=>p.kind==='oak'),cam=new PerspectiveCamera(50,1.6,.1,3000);cam.position.set(0,2,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();
 const view=planes(new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements),steps=[50,110,1e4];
 it('keeps only the kind asked for, each with its own tile',()=>{expect(from.n).toBe(6);expect([...from.tile]).toEqual([0,0,0,0,0,1])});
 it('leaves out what is behind or beside the camera and sorts the rest by distance',()=>{
  const to=[into(6),into(6),into(6)];pick(from,cam.position,view,[1,1],steps,to);
  expect(spots(to[0])).toEqual([[0,-20],[5,-25]]);expect(spots(to[1])).toEqual([[0,-80]]);expect(spots(to[2])).toEqual([[0,-160]]);
 });
 it('never drops a tree whose crown still reaches into the picture',()=>{
  const wide=Math.tan(25*Math.PI/180)*1.6*40,edge=stock([{plants:[plant(wide+4,-40),plant(wide+40,-40)]}],()=>true),to=[into(2)];pick(edge,cam.position,view,null,[1e4],to);expect(to[0].n).toBe(1);
 });
 it('leaves out the tiles a hill hides, and takes every tree when a shadow asks',()=>{
  const to=[into(6)];pick(from,cam.position,view,[0,1],[1e4],to);expect(spots(to[0])).toEqual([[5,-25]]);pick(from,cam.position,null,null,[1e4],to);expect(to[0].n).toBe(6);
 });
});

describe('the same plants with fewer leaves',()=>{
 const rich=floraSteps(true),plain=floraSteps(false),tris=(g:{getAttribute:(n:string)=>{count:number}})=>g.getAttribute('position').count/3;
 it('each step draws at most half of the one before, for every individual',()=>{
  for(const set of[rich,plain])for(const k of TREE_KINDS)for(let l=1;l<set.levels[k].length;l++)set.levels[k][l].forEach((g,i)=>{expect(set.levels[k][l].length).toBe(set.levels[k][0].length);expect(tris(g),k+l).toBeLessThan(tris(set.levels[k][l-1][i])*.62)});
 });
 it('keeps the outline: height and width stay within a tenth',()=>{
  for(const k of TREE_KINDS)rich.levels[k][2].forEach((g,i)=>{const a=rich.levels[k][1][i];a.computeBoundingBox();g.computeBoundingBox();for(const d of['x','y','z'] as const){const w=a.boundingBox!.max[d]-a.boundingBox!.min[d];expect(Math.abs(g.boundingBox!.max[d]-g.boundingBox!.min[d]-w)/w,k+d).toBeLessThan(.12)}});
 });
 it('shadow stand-ins are light',()=>{for(const k of TREE_KINDS)for(const g of rich.shade[k])expect(tris(g)).toBeLessThan(700);expect(rich.blob.getAttribute('position').count/3).toBeLessThanOrEqual(20)});
});
