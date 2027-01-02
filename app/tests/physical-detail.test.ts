import {readFileSync} from 'node:fs';import Ajv from 'ajv';import {describe,expect,it} from 'vitest';import {Matrix4,PlaneGeometry,Vector3} from 'three';
import spec from '../../assets/physical-detail.v1.json';import schema from '../../assets/physical-detail.schema.json';
import {MADE,METRES,bendBy,layFlat} from '../src/worlds/living-earth/render/library';import {WEAR} from '../src/worlds/living-earth/render/wear';import {MICRO} from '../src/worlds/living-earth/render/micro';import {DOOR,SEAM,doorLeaf,withSeams} from '../src/worlds/living-earth/render/meso';
import {judge,measure} from '../scripts/detail-audit.mjs';
type Engine={layer?:string;tile_m?:number;texels_per_m?:{high:number};wear?:{dirt:number;rub:number;edge_m:number};micro:Record<string,unknown>};
const materials=spec.materials as unknown as Record<string,{engine:Engine;transmission:unknown;roughness_range:[number,number]}>,copy=()=>JSON.parse(JSON.stringify(spec)),valid=(d:unknown)=>new Ajv().validate(schema,d) as boolean;
// Praise is not a specification: these words say nothing that can be measured.
const PRAISE=/\b(beautiful|stunning|realistic|photorealistic|cinematic|high[- ]quality|premium|luxur\w*|world[- ]class|breathtaking|gorgeous|amazing|epic|masterpiece|next[- ]gen\w*|AAA)\b/i;
const words=(v:unknown):string[]=>typeof v==='string'?[v]:v&&typeof v==='object'?Object.values(v).flatMap(words):[];
describe('the physical detail standard',()=>{
 it('fits its schema, and the schema refuses what is left out',()=>{expect(valid(spec)).toBe(true);
  for(const k of['construction','edge','weathering','contact','engine']){const d=copy();delete d.materials.plaster[k];expect(valid(d),k).toBe(false)}
  for(const k of['shadow','interaction','movement','viewing_m','budget']){const d=copy();delete d.objects['door-leaf'][k];expect(valid(d),k).toBe(false)}
  const d=copy();d.materials.plaster.roughness_range=[.8,1.4];expect(valid(d)).toBe(false)});
 it('describes, and does not praise',()=>{expect(words({...spec,$comment:''}).filter(w=>PRAISE.test(w))).toEqual([]);expect(PRAISE.test('a stunning wall')).toBe(true)});
 it('says what the game draws',()=>{expect(Object.keys(materials).sort()).toEqual(Object.keys(MICRO).sort());
  for(const[n,m]of Object.entries(materials)){const e=m.engine;expect(e.micro,n).toEqual(MICRO[n]);const w=WEAR[n];expect(e.wear,n).toEqual(w&&{dirt:w[0],rub:w[1],edge_m:w[2]});
   const made=MADE[n];expect(e.layer,n).toBe(made?.[0]);if(made){expect(e.tile_m).toBeCloseTo(METRES[made[0]]*made[1],3);expect(e.texels_per_m!.high).toBe(Math.round(512/e.tile_m!))}}
  expect(spec.objects['door-leaf'].engine).toEqual(DOOR);expect(spec.objects['standing-seam-roof'].engine).toMatchObject(SEAM);expect(spec.objects['standing-seam-roof'].engine.spacing).toBe(METRES.metal*MADE.roof_metal[1]/4)});
 it('keeps relief at arm\'s length: a pixel 0.2 mm wide is not taken for nothing',()=>{const guard=Number(bendBy('a','b').match(/k>([\de.-]+)/)![1]);expect(guard).toBeLessThan(.0002**4);
  for(const m of readFileSync(new URL('../src/worlds/living-earth/render/library.ts',import.meta.url),'utf8').matchAll(/if\(k>([\de.-]+)\)/g))expect(Number(m[1])).toBeLessThan(.0002**4)});
 it('names code that exists',()=>{for(const o of Object.values(spec.objects))for(const f of o.code.match(/app\/[\w./-]+\.tsx?/g)!)expect(readFileSync(new URL('../../'+f,import.meta.url),'utf8').length).toBeGreaterThan(0)});
});
describe('parts between a hand and an arm long',()=>{
 it('a door leaf keeps its size, fits its budget and has its lever at one metre',()=>{for(const[w,h]of[[.84,2.06],[1.5,2.26],[.55,1.5]]){const l=doorLeaf(w,h);l.wood.computeBoundingBox();const b=l.wood.boundingBox!;expect(b.min.x).toBeCloseTo(0,4);expect(b.max.x).toBeCloseTo(w,4);expect(b.min.y).toBeCloseTo(0,4);expect(b.max.y).toBeCloseTo(h,4);expect(b.max.z-b.min.z).toBeCloseTo(DOOR.thick,4);
   expect((l.wood.getAttribute('position').count+l.iron.getAttribute('position').count)/3).toBeLessThanOrEqual(spec.objects['door-leaf'].budget.triangles);for(const g of[l.wood,l.iron])for(const v of g.getAttribute('position').array)expect(Number.isFinite(v)).toBe(true)}
  expect(doorLeaf(.84,2.06)).toBe(doorLeaf(.84,2.06))});
 const slope=(w:number,d:number,tilt:number)=>new PlaneGeometry(w,d).rotateX(-Math.PI/2+tilt);
 it('a metal roof has a rib every half metre, up its slope, standing out of it',()=>{const g=layFlat(slope(6,4,.4),new Matrix4(),'down'),r=withSeams(g,.5);expect(r.userData.seams).toBeGreaterThanOrEqual(11);expect(r.userData.seams).toBeLessThanOrEqual(13);
  const n=new Vector3(0,1,0).applyAxisAngle(new Vector3(1,0,0),.4),p=r.getAttribute('spot'),q=r.getAttribute('normal'),a=new Vector3(),b=new Vector3(),c=new Vector3(),m=new Vector3();let high=0;
  for(let i=0;i<p.count;i++)high=Math.max(high,a.fromBufferAttribute(p,i).dot(n));expect(high).toBeCloseTo(SEAM.high,3);
  // Every new face looks the way its normal says, so none is dropped when only fronts are drawn.
  for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);expect(b.cross(c).normalize().dot(m.fromBufferAttribute(q,i))).toBeGreaterThan(.99)}});
 it('leaves flat roofs, walls and undersides alone',()=>{for(const t of[0,Math.PI/2,Math.PI-.4]){const g=layFlat(slope(6,4,t),new Matrix4(),'down');expect(withSeams(g,.5)).toBe(g)}});
});
describe('the detail audit',()=>{
 const m=(over:object={})=>({triangles:100,size_m:[8,4,6],doors:1,tex:{},mats:{plaster:{triangles:50,area:20,smallest:.02,edges:0},timber:{triangles:50,area:5,smallest:.03,edges:0}},...over});
 it('passes a sound model and names each kind of gap',()=>{expect(judge(m()).missing).toEqual([]);
  expect(judge(m({size_m:[8000,4000,6000]})).macro).toBe(false);expect(judge(m({mats:{plaster:{triangles:2,area:9,smallest:3,edges:0}}})).meso).toBe(false);
  expect(judge(m({mats:{marzipan:{triangles:2,area:9,smallest:.01,edges:0}}})).micro).toBe(false);expect(judge(m({tex:{plaster:90}})).missing[0]).toContain('90 texels')});
 it('refuses a file that is not a model',()=>{expect(()=>measure(new Uint8Array(40))).toThrow()});
});
