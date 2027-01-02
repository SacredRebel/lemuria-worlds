import {describe,expect,it} from 'vitest';
// @ts-expect-error plain JavaScript generator without type declarations
import {BUDGET,COLLECTION,compile} from '../scripts/assets/resort-generator.mjs';
// @ts-expect-error plain JavaScript generator without type declarations
import {CRAFT,SEATS,seatsOf} from '../scripts/assets/resort-craft.mjs';
// @ts-expect-error plain JavaScript generator without type declarations
import {fit,Mesh,NAV} from '../scripts/assets/resort-fittings.mjs';
// @ts-expect-error plain JavaScript generator without type declarations
import {VILLAGE} from '../scripts/assets/village-family-generator.mjs';
// @ts-expect-error plain JavaScript generator without type declarations
import {buildResidence,writeGlb} from '../scripts/assets/residence-family-generator.mjs';
// @ts-expect-error plain JavaScript generator without type declarations
import {floorCushion} from '../scripts/assets/resonance/floor-cushion.mjs';
// @ts-expect-error plain JavaScript check without type declarations
import {doorwayRays} from '../scripts/assets/doorway-rays.mjs';
// @ts-expect-error plain JavaScript generator without type declarations
import {bake,lampsOf} from '../scripts/assets/build-room-light.mjs';
import spec from '../../assets/physical-detail.v1.json';
import {readRooms} from '../src/worlds/living-earth/render/rooms';
import {placeHouse,seatNear,type Walker} from '../src/worlds/living-earth/world-walk';
import {finishBuilding} from '../src/worlds/living-earth/render/library';
import {BoxGeometry,Group,Matrix3,Mesh as Mesh3,MeshStandardMaterial,Vector3} from 'three';
import {toWorld} from '../src/worlds/living-earth/terrain';
import type {ResidenceInteraction} from '../src/worlds/residences/residence-walk';

type Part={p:number[];n:number[]};type Made={parts:Record<string,Part>};
const SIZE:Record<string,[number,number]>={bed:[1.8,2.1],sofa:[2.6,.95],armchair:[.8,.8],table6:[2.4,1],counter:[3,.6],island:[2.2,.8],wardrobe:[1.6,.6],shower:[1.2,1],rug:[3,2],cushion:[.7,.7],tub:[.85,1.7],lavatory:[1.1,.5],'rest-lounger':[.75,1.9],'treatment-table':[.8,2],bench:[1.8,.4]};
const make=(kind:string,tier:number)=>{const[w,d]=SIZE[kind]??[.5,.4],m=new Mesh() as Made;fit(m,{kind,x:0,y:0,z:0,w,d,a:0},tier);return{m,w,d}};
const reach=(m:Made)=>{let x=0,z=0;for(const q of Object.values(m.parts))for(let i=0;i<q.p.length;i+=3){x=Math.max(x,Math.abs(q.p[i]));z=Math.max(z,Math.abs(q.p[i+2]))}return[x,z]};

describe('furniture of the resort (L88-02)',()=>{
 it('has finite points and unit normals at every grade',()=>{const bad=new Set<string>();for(const kind of Object.keys(CRAFT))for(const tier of[1,2,3])for(const q of Object.values(make(kind,tier).m.parts)){for(const v of q.p)if(!Number.isFinite(v))bad.add(kind+' point');for(let i=0;i<q.n.length;i+=3)if(!(Math.abs(Math.hypot(q.n[i],q.n[i+1],q.n[i+2])-1)<1e-3))bad.add(kind+' normal')}expect([...bad]).toEqual([])});
 it('stays in the place of the plain piece wherever a walker is kept off it',()=>{for(const kind of Object.keys(SIZE)){if((NAV[kind]??.5)<.3)continue;const plain=reach(make(kind,0).m),now=reach(make(kind,3).m);for(const q of[0,1])expect(now[q],kind+' '+q).toBeLessThan(plain[q]+.12)}});
 it('presses a dent into the cushion and sits people at its bottom',()=>{const c=make('cushion',3).m.parts.clay_cloth;let top=0,mid=9;for(let i=0;i<c.p.length;i+=3){top=Math.max(top,c.p[i+1]);if(Math.hypot(c.p[i],c.p[i+2])<.001&&c.p[i+1]>.05)mid=Math.min(mid,c.p[i+1])}expect(top-mid).toBeGreaterThan(.03);expect(top-mid).toBeLessThan(.045);expect(SEATS.cushion()[0][1]).toBeCloseTo(mid,2)});
 it('holds to the triangles the physical detail standard allows',()=>{const o=spec.objects as Record<string,{budget:{triangles:number}}>,of=(k:string)=>Object.values(make(k,3).m.parts).reduce((t,q)=>t+q.p.length/9,0);for(const[piece,entry]of[['cushion','meditation-cushion'],['sofa','sofa'],['counter','kitchen-run'],['shower','shower']])expect(of(piece),piece).toBeLessThanOrEqual(o[entry].budget.triangles)});
 it('turns seats with their piece',()=>{const[x,,z,dx,dz]=seatsOf({kind:'sofa',x:5,y:.3,z:2,w:.9,d:.9,a:Math.PI/2})[0];expect(x).toBeCloseTo(4.95,2);expect(z).toBeCloseTo(2,2);expect(dx).toBeCloseTo(-1,5);expect(dz).toBeCloseTo(0,5)});
 it.each(COLLECTION as{id:string}[])('keeps $id inside the old limits, the same each time',c=>{{const a=compile(c,0),b=compile(c,0);expect(Buffer.from(a.bytes).equals(Buffer.from(b.bytes)),c.id).toBe(true);expect(a.triangles).toBeLessThanOrEqual(BUDGET.lod0.triangles)}},60000);
});
describe('sitting down (L88-02)',()=>{
 const ix={markers:{entry:[0,0,9],exit:[0,0,9],insideSpawn:[0,0,0]},doors:[],colliders:[{min:[-5,0,-5],max:[5,3,-4.5],kind:'wall'}],obstacles:[],levels:[{index:0,y:0,name:'ground'}],stairs:[],rooms:[],raised:[{x0:-5,x1:5,z0:-5,z1:5,y:.3}],site:{x0:-9,x1:9,z0:-9,z1:9},seats:[[1,.76,2,0,1],[1.2,.41,1.9,0,1]]} as unknown as ResidenceInteraction;
 const at={id:'h',model:'m',x:100,z:50,yaw:.7,pad:12,w:10,d:10} as never,h=placeHouse(at,ix),stand=(x:number,z:number,inside=true)=>({body:{...toWorld({x,z},at),y:12.3},inside:inside?{house:'h'}:null}) as unknown as Walker;
 it('finds the chair beside you, never the floor cushion, and only indoors',()=>{const s=seatNear(stand(1.3,1.6),[h])!,to=toWorld({x:1,z:2},at),front=toWorld({x:1,z:3},at);expect(s.x).toBeCloseTo(to.x,6);expect(s.z).toBeCloseTo(to.z,6);expect(s.y).toBeCloseTo(12.31,6);expect(Math.sin(s.yaw)).toBeCloseTo(front.x-to.x,6);expect(Math.cos(s.yaw)).toBeCloseTo(front.z-to.z,6);expect(seatNear(stand(1,3.5),[h])).toBeNull();expect(seatNear(stand(1,2,false),[h])).toBeNull()});
});
describe('the cushion of the temple hall (L88-02)',()=>{
 it('is pressed 34 mm below its crown inside the old outline',()=>{const p=floorCushion().position as Float32Array;let top=0,wide=0,mid=0;for(let i=0;i<p.length;i+=3){top=Math.max(top,p[i+1]);wide=Math.max(wide,Math.hypot(p[i],p[i+2]));if(Math.hypot(p[i],p[i+2])<1e-6)mid=Math.max(mid,p[i+1])}expect(top).toBeLessThanOrEqual(.1961);expect(top-mid).toBeGreaterThan(.028);expect(wide).toBeLessThanOrEqual(.3711)});
});
describe('the village close up (L88-02)',()=>{
 type C={craft:object};
 it('changes only what is drawn near: collision, doors, rooms and the far model are the kit\'s own',()=>{for(const c of VILLAGE as C[]){const{craft:_,...plain}=c,a=buildResidence(c,0),b=buildResidence(plain,0);expect({...a,mesh:0}).toEqual({...b,mesh:0});expect(Buffer.from(writeGlb(c,1).bytes).equals(Buffer.from(writeGlb(plain,1).bytes))).toBe(true);expect(a.mesh.parts.copper.p.length).toBeGreaterThan(0)}});
});
describe('the doorway check reads shared points (L88-02)',()=>{
 it('finds village doors open, and a post stood in one',()=>{const c=(VILLAGE as {craft:{volume:(...a:unknown[])=>void}}[])[0],open=doorwayRays(writeGlb(c,0).bytes) as {blocked:number}[];expect(open.every(r=>r.blocked===0)).toBe(true);
  const shut={...c,craft:{...c.craft,volume:(m:{box?:unknown;quad:(...a:unknown[])=>void},...a:unknown[])=>{c.craft.volume(m,...a);m.quad('copper',[1.5,.3,2],[2.5,.3,2],[2.5,2.6,2],[1.5,2.6,2])}}};expect((doorwayRays(writeGlb(shut,0).bytes) as {blocked:number}[]).some(r=>r.blocked===9)).toBe(true)});
});
describe('light of the lamps (L88-02)',()=>{
 // A closed room 6 x 4 x 6 with a lamp 0.4 across near one end: no daylight can reach it.
 const quad=(x0:number,z0:number,x1:number,z1:number,y:number)=>[x0,y,z0,x1,y,z0,x1,y,z1,x0,y,z0,x1,y,z1,x0,y,z1],box=()=>{const P:number[]=[],q=(a:number[],b:number[],c:number[],d:number[])=>P.push(...a,...b,...c,...a,...c,...d);P.push(...quad(-3,-3,3,3,0),...quad(-3,-3,3,3,4));q([-3,0,-3],[3,0,-3],[3,4,-3],[-3,4,-3]);q([-3,0,3],[3,0,3],[3,4,3],[-3,4,3]);q([-3,0,-3],[-3,0,3],[-3,4,3],[-3,4,-3]);q([3,0,-3],[3,0,3],[3,4,3],[3,4,-3]);return{P:new Float32Array(P),C:new Float32Array(P.length/3).fill(.6)}};
 const E=new Float32Array(quad(-2.4,-.2,-2,.2,2)),read=(f:Buffer)=>readRooms(f.buffer.slice(f.byteOffset,f.byteOffset+f.length) as ArrayBuffer)!;
 it('gathers the lit faces into lamps, a quarter of their skin each',()=>{const l=lampsOf(E);expect(l.reduce((t:number,q:number[])=>t+q[3],0)).toBeCloseTo(.04,3)});
 it('is strongest beside the lamp, falls off, and is absent without one',()=>{const lit=read(bake({...box(),E},48).file),dark=read(bake(box(),48).file),img=(r:typeof lit)=>(r.bounce as unknown as{image:{width:number;height:number;depth:number;data:Uint8Array}}).image,at=(r:typeof lit,x:number)=>{const{width:w,height:h,depth:d,data}=img(r),i=Math.floor((x-r.min.x)/r.size.x*w)+w*(Math.floor((1.5-r.min.y)/r.size.y*h)+h*Math.floor(d/2));return data[i*4+3]};expect(at(lit,-2)).toBeGreaterThan(at(lit,2)*1.5);expect(at(lit,2)).toBeGreaterThan(0);expect(at(dark,-2)).toBe(0)});
});
describe('which way a part faces, in a house that is turned (L88-02)',()=>{
 it('is told in the axes of the house, where its light is stored',()=>{const house=new Group(),leaf=new Mesh3(new BoxGeometry(1,2,.05),new MeshStandardMaterial({name:'timber'}));house.rotation.y=.9;leaf.rotation.y=-2.1;house.add(leaf);const light={sky:null,bounce:null,min:new Vector3(),size:new Vector3(1,1,1)} as unknown as Parameters<typeof finishBuilding>[2],undo=finishBuilding(house,null,light,{bounce:{value:null}} as unknown as Parameters<typeof finishBuilding>[3]);
  const shader={uniforms:{} as Record<string,{value:unknown}>,vertexShader:'#include <begin_vertex>',fragmentShader:'#include <lights_fragment_maps>'},m=leaf.material as MeshStandardMaterial;m.onBeforeCompile(shader as never,null as never);expect(shader.vertexShader).toContain('vSpotN=uHome*(mat3(modelMatrix)*normal)');
  const n=new Vector3(0,0,1).applyMatrix3(new Matrix3().setFromMatrix4(leaf.matrixWorld)).applyMatrix3(shader.uniforms.uHome.value as Matrix3),want=new Vector3(0,0,1).applyAxisAngle(new Vector3(0,1,0),-2.1);expect(n.distanceTo(want)).toBeLessThan(1e-6);undo();expect(leaf.material).not.toBe(m)});
});
