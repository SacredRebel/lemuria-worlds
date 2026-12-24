import {describe,expect,it} from 'vitest';
import {BoxGeometry,Matrix4,ShaderChunk,Vector3} from 'three';
import {SURFACES,surface} from '../scripts/assets/surface-maps.mjs';
import {bake} from '../scripts/assets/build-room-light.mjs';
import {daylight,exposureFor,skyLight,sunThrough} from '../src/worlds/living-earth/render/atmosphere';
import {nextScale,struggles} from '../src/worlds/living-earth/render/Adaptive';
import {installCascades} from '../src/worlds/living-earth/render/cascades';
import {LAYERS,layFlat,matte,METRES} from '../src/worlds/living-earth/render/library';
import {hidden} from '../src/worlds/living-earth/render/occlusion';
import {PROFILES} from '../src/worlds/living-earth/render/profiles';
import {readRooms} from '../src/worlds/living-earth/render/rooms';

const at=(deg:number)=>new Vector3(Math.cos(deg*Math.PI/180),Math.sin(deg*Math.PI/180),0),lum=(c:readonly number[])=>c[0]*.2126+c[1]*.7152+c[2]*.0722,clear={cloud:0,rain:0},day=(deg:number,w=clear)=>daylight(at(deg),w,[0,0,0],[.1,.11,.05]);

describe('the physical day',()=>{
 it('reddens the sun as it sinks and puts it out below the ground',()=>{const ratio=(d:number)=>{const s=sunThrough(.2,at(d).y);return s[2]/s[0]};expect(ratio(60)).toBeGreaterThan(ratio(10));expect(ratio(10)).toBeGreaterThan(ratio(2));expect(lum(sunThrough(.2,-.2))).toBe(0)});
 it('has a blue zenith, a paler and brighter horizon, and a sky that is a fifth of the sun or less at noon',()=>{const z=skyLight({x:0,y:1,z:0},at(60)),h=skyLight({x:-1,y:.03,z:0},at(60));expect(z[2]).toBeGreaterThan(z[0]*3);expect(h[2]/h[0]).toBeLessThan(z[2]/z[0]);expect(lum(h)).toBeGreaterThan(lum(z)*2);const d=day(60);expect(lum(d.sky)/(lum(d.sun)*Math.sin(Math.PI/3))).toBeGreaterThan(.1);expect(lum(d.sky)/(lum(d.sun)*Math.sin(Math.PI/3))).toBeLessThan(.25)});
 it('softens under cloud and opens the eye in the evening',()=>{const o=day(45,{cloud:1,rain:.6});expect(lum(o.sun)).toBeLessThan(lum(day(45).sun)*.4);expect(exposureFor(day(2).level)).toBeGreaterThan(exposureFor(day(60).level)*3)});
});
describe('the material library',()=>{
 it('is read in the order and at the widths it was made',()=>{expect(SURFACES.map((s:{id:string})=>s.id)).toEqual([...LAYERS]);for(const s of SURFACES as{id:keyof typeof METRES;metres:number}[])expect(METRES[s.id]).toBe(s.metres)});
 it('tiles without a seam, is the same every time, and has unit normals',()=>{for(const id of['grass','masonry']){const n=128,s=surface(id,n),c=s.relief as Uint8Array,px=(x:number,y:number,k:number)=>c[(((y+n)%n)*n+(x+n)%n)*4+k];expect(surface(id,n).colour).toEqual(s.colour);
   // The step across the tile's edge is never larger than the steps inside it (joints between stones are steps too).
   for(const down of[false,true]){const step=(i:number)=>{let t=0;for(let j=0;j<n;j++)t+=Math.abs(down?px(j,i,3)-px(j,i-1,3):px(i,j,3)-px(i-1,j,3));return t};expect(step(0)).toBeLessThanOrEqual(Math.max(...Array.from({length:n-1},(_,i)=>step(i+1)))*1.02)}
   for(let i=0;i<n*n;i+=97){const x=c[i*4]/127.5-1,y=c[i*4+1]/127.5-1;expect(x*x+y*y).toBeLessThanOrEqual(1.02)}}});
 it('reads the reflected sky only where a surface is smooth enough to show it',()=>{const f=matte('a\n#include <lights_fragment_maps>\nb');expect(f).toContain('if ( material.roughness < .62 ) { radiance += getIBLRadiance');expect(f).toContain('radiance += irradiance');expect(f).not.toContain('#include')});
 it('lays every face flat at its true size',()=>{const g=layFlat(new BoxGeometry(2,.2,.4),new Matrix4(),'long'),p=g.getAttribute('position'),u=g.getAttribute('flatUv');expect(p.count).toBe(36);
  for(let i=0;i<36;i+=3)for(const[a,b]of[[0,1],[1,2],[2,0]]){const d=new Vector3().fromBufferAttribute(p,i+a).distanceTo(new Vector3().fromBufferAttribute(p,i+b));expect(Math.hypot(u.getX(i+a)-u.getX(i+b),u.getY(i+a)-u.getY(i+b))).toBeCloseTo(d,4)}});
});
describe('stored room light',()=>{
 const box=()=>{const g=new BoxGeometry(6,4,6).toNonIndexed();g.translate(0,2,0);const P=g.getAttribute('position').array as Float32Array,keep:number[]=[];
  // A closed box, but for the wall at +x (the first two triangles).
  for(let i=18;i<P.length;i++)keep.push(P[i]);return{P:new Float32Array(keep),C:new Float32Array(keep.length/3).fill(.6)}};
 it('is brighter by the open side, leans toward it, and reads back',()=>{const r=bake(box(),64),b=r.file.buffer.slice(r.file.byteOffset,r.file.byteOffset+r.file.length) as ArrayBuffer,room=readRooms(b)!;expect(room).not.toBeNull();const{width:w,height:h,depth:d}=(room.sky as unknown as{image:{width:number;height:number;depth:number;data:Uint8Array}}).image,data=(room.sky as unknown as{image:{data:Uint8Array}}).image.data;
  const see=(x:number)=>{const i=Math.floor((x-room.min.x)/room.size.x*w)+w*(Math.floor((1.5-room.min.y)/room.size.y*h)+h*Math.floor(d/2));return[data[i*4],data[i*4+1]]};expect(see(2.2)[0]).toBeGreaterThan(see(-2.2)[0]*1.5);expect(see(0)[1]).toBeGreaterThan(130)});
 it('refuses anything else',()=>{expect(readRooms(new TextEncoder().encode('<!doctype html><html><body>not found, sorry</body></html>').buffer as ArrayBuffer)).toBeNull()});
});
describe('drawing less',()=>{
 it('hides a tile behind a ridge, and never one in the open, underfoot or taller than the ridge',()=>{const ridge=(x:number)=>Math.abs(x-300)<40?60:0,eye={x:0,y:2,z:80},b={x:600,z:0,size:160,top:0};expect(hidden(eye,b,ridge)).toBe(true);expect(hidden(eye,b,()=>0)).toBe(false);expect(hidden({...eye,y:140},b,ridge)).toBe(false);expect(hidden(eye,{...b,top:200},ridge)).toBe(false);expect(hidden({x:650,y:2,z:50},b,ridge)).toBe(false)});
 it('gives up pixels fast, takes them back slowly and settles',()=>{expect(nextScale(1,50,.6)).toBeLessThan(.9);expect(nextScale(.62,50,.6)).toBe(.6);expect(nextScale(.8,18,.6)).toBe(.8);const up=nextScale(.8,9,.6);expect(up).toBeGreaterThan(.8);expect(up).toBeLessThan(.85);expect(nextScale(.99,9,.6)).toBe(1)});
 it('calls a machine too slow only at its smallest picture',()=>{expect(struggles(.7,60,.7)).toBe(true);expect(struggles(.8,60,.7)).toBe(false);expect(struggles(.7,30,.7)).toBe(false)});
});
describe('profiles',()=>{
 it('keep phones and headsets on the plain picture and only cinematic beyond ultra',()=>{for(const id of['mobile','xr'] as const){const p=PROFILES[id];expect(p.physical||p.maps||p.shadows.length||p.mirror||p.clouds).toBeFalsy()}for(const id of['desktop','ultra','cinematic'] as const)expect(PROFILES[id].shadows).toHaveLength(3);expect(PROFILES.xr.floor).toBe(1);expect(PROFILES.ultra.dpr).toBeGreaterThan(PROFILES.desktop.dpr)});
 it('shares one sun between three shadow pictures only where there are exactly three',()=>{installCascades(8);const once=ShaderChunk.lights_fragment_begin;installCascades(14);expect(ShaderChunk.lights_fragment_begin).toBe(once);expect(once).toContain('NUM_DIR_LIGHT_SHADOWS == 3');expect(once).toContain('#pragma unroll_loop_start');expect(ShaderChunk.shadowmap_pars_fragment).toContain('turn, 1., 8 ), ka')});
});
