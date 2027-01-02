import {describe,expect,it} from 'vitest';
import {Mesh,type BufferGeometry} from 'three';
import {DOOR,doorLeaf} from '../src/worlds/living-earth/render/meso';
import {LOGGIA,PIECES,PLANTER,type PieceId} from '../src/worlds/living-earth/craft/pieces';
import {Shapes,softNormals} from '../src/worlds/living-earth/craft/shapes';
const ids=Object.keys(PIECES) as PieceId[],made=(id:PieceId,seed=3,light=false)=>{const s=new Shapes(light);PIECES[id].make(s,seed);return s};
const box=(s:Shapes)=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const m of s.materials){const p=s.corners(m);for(let i=0;i<p.length;i++){lo[i%3]=Math.min(lo[i%3],p[i]);hi[i%3]=Math.max(hi[i%3],p[i])}}return{lo,hi}};
describe('things of the village',()=>{
 it('are sound shapes: finite, standing on the ground, inside the room they ask for',()=>{for(const id of ids)for(const seed of[1,7,23]){const s=made(id,seed),b=box(s);
  for(const m of s.materials)expect(s.corners(m).every(Number.isFinite),id).toBe(true);
  expect(b.lo[1],id).toBeLessThan(.06);expect(b.lo[1],id).toBeGreaterThan(-.2);expect(Math.max(-b.lo[0],b.hi[0],-b.lo[2],b.hi[2]),id).toBeLessThan(PIECES[id].room+.35)}});
 it('are the same on every device and differ from one to the next',()=>{expect(made('bench',4).corners('cedar')).toEqual(made('bench',4).corners('cedar'));expect(made('bench',4).corners('cedar')).not.toEqual(made('bench',5).corners('cedar'))});
 it('cost little on a slow computer',()=>{for(const id of ids){const rich=made(id).triangles,light=made(id,3,true).triangles;expect(light,id).toBeLessThanOrEqual(rich);expect(rich,id).toBeLessThan(26000)}});
 it('fit people: seats at knee height, tables at waist, a rail at the hand, head room in the shelter',()=>{
  const top=(id:PieceId,m:'cedar'|'limestone'|'straw',under:number)=>{const p=made(id).corners(m);let y=0;for(let i=1;i<p.length;i+=3)if(p[i]<under)y=Math.max(y,p[i]);return y};
  expect(top('bench','cedar',.55)).toBeCloseTo(.48,1);expect(top('slab','limestone',.7)).toBeCloseTo(.52,1);expect(top('table','cedar',.9)).toBeCloseTo(.77,1);expect(top('railing','cedar',1.2)).toBeGreaterThan(.9);expect(LOGGIA.eave).toBeGreaterThan(2.2);expect(PLANTER.h).toBeLessThan(.6)});
 it('keep the shelter dry: no beam comes through the tiles',()=>{const s=made('loggia'),p=s.corners('timber'),t=s.corners('terracotta');let ridge=0;for(let i=1;i<t.length;i+=3)ridge=Math.max(ridge,t[i]);
  const slope=LOGGIA.rise/(LOGGIA.d/2-.2);for(let i=0;i<p.length;i+=3)expect(p[i+1]).toBeLessThan(ridge-.05-Math.abs(p[i+2])*slope+.06)});
 it('turn a round thing smooth and keep a square one square',()=>{const s=new Shapes();s.block('limestone',[0,0,0],[1,1,1],{cut:.01});const p=s.corners('limestone'),n=softNormals(p);let flat=0;for(let i=0;i<n.length;i+=3){expect(Math.hypot(n[i],n[i+1],n[i+2])).toBeCloseTo(1,3);if(Math.max(Math.abs(n[i]),Math.abs(n[i+1]),Math.abs(n[i+2]))>.99)flat++}expect(flat/(n.length/3)).toBeGreaterThan(.4)});
 it('are dressed by names the material library knows',async()=>{const{readFileSync}=await import('node:fs'),lib=readFileSync('src/worlds/living-earth/render/library.ts','utf8');const known=new Set([...lib.matchAll(/[{,\s/]([a-z_]+):\['/g)].map(m=>m[1]));for(const m of['limestone','fieldstone','timber','cedar','terracotta','clay','ceramic','bronze','linen','straw','soil','gravel'])expect(known.has(m),m).toBe(true);const g=made('fountain').group('x');g.traverse(o=>{if(o instanceof Mesh)expect((o.geometry as BufferGeometry).getAttribute('normal').count).toBeGreaterThan(0)})});
});
describe('door leaves',()=>{
 it('fill the doorway they were made for and have a handle at hand height on both sides',()=>{for(const[w,h]of[[.84,2.06],[1.14,2.26],[2.34,2.26]]){const{wood,iron:metal}=doorLeaf(w,h);wood.computeBoundingBox();metal.computeBoundingBox();const b=wood.boundingBox!,m=metal.boundingBox!;expect(b.min.x).toBeGreaterThan(-.001);expect(b.max.x).toBeLessThan(w+.001);expect(b.max.y).toBeCloseTo(h,2);expect(b.max.z-b.min.z).toBeLessThanOrEqual(.051);expect(m.min.z).toBeLessThan(-.06);expect(m.max.z).toBeGreaterThan(.06);expect(m.max.x).toBeLessThan(w);expect(DOOR.lever).toBeGreaterThan(.9);expect(DOOR.lever).toBeLessThan(1.1)}});
});
