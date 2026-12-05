import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {canWalk,walk,type SanctuaryManifest} from '../src/worlds/sanctuary/sanctuary';
// Recovered from W-04 (worlds/W-04-sanctuary-journey e42a220) and adapted to the indexed village GLB:
// nothing solid at body height may overlap a walkable position, and every portal, gathering place,
// district and seat must be reachable on foot from the arrival spawn.
const root='../assets/export/worlds/lemurian-sanctuary/';
const m=JSON.parse(readFileSync(root+'manifest.json','utf8')) as SanctuaryManifest;
// Walk surfaces, plus soft or low ground cover (grass, reeds, flowers, the footbridge deck, cushions):
// a triangle that never rises above GROUND_COVER is something you step over or through.
const WALK_SURFACE=/meadow|limestone|water/i,LOW=.25,HIGH=1.8,GROUND_COVER=.6;
function solidCells(cell:number){
 const b=readFileSync(root+'sanctuary.glb'),len=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+len)),bin=b.subarray(28+len);
 const read=(a:{bufferView:number;byteOffset?:number;componentType:number;count:number;type:string})=>{
  const v=j.bufferViews[a.bufferView],o=bin.byteOffset+(v.byteOffset??0)+(a.byteOffset??0),n=a.count*(a.type==='VEC3'?3:1);
  const C={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[a.componentType]!;
  return new C(bin.buffer.slice(o,o+n*C.BYTES_PER_ELEMENT));
 };
 const cells=new Set<string>();
 for(const node of j.nodes){if(node.mesh===undefined)continue;for(const prim of j.meshes[node.mesh].primitives){
  if(WALK_SURFACE.test(j.materials[prim.material].name))continue;
  const f=read(j.accessors[prim.attributes.POSITION]),idx=prim.indices===undefined?null:read(j.accessors[prim.indices]);
  const count=idx?idx.length/3:f.length/9;
  for(let t=0;t<count;t++){
   const P=[0,1,2].map(k=>{const v=idx?idx[t*3+k]:t*3+k;return [f[v*3],f[v*3+1],f[v*3+2]]});
   if(Math.max(...P.map(p=>p[1]))<GROUND_COVER||Math.min(...P.map(p=>p[1]))>HIGH)continue;
   const n=Math.ceil(Math.max(...[0,1,2].map(k=>Math.hypot(P[k][0]-P[(k+1)%3][0],P[k][2]-P[(k+1)%3][2])))/(cell/2))+1;
   for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){const w=n-u-v,y=(P[0][1]*u+P[1][1]*v+P[2][1]*w)/n;if(y<LOW||y>HIGH)continue;
    cells.add(Math.round((P[0][0]*u+P[1][0]*v+P[2][0]*w)/n/cell)+','+Math.round((P[0][2]*u+P[1][2]*v+P[2][2]*w)/n/cell))}
  }
 }}
 return cells;
}
function reachable(step=.25){
 const key=(p:{x:number;z:number})=>Math.round(p.x/step)+','+Math.round(p.z/step),seen=new Set([key(m.spawn)]),q=[m.spawn];
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){const p=q[i],n=walk(m,p,dx,dz);if(Math.abs(n.x-p.x-dx)>1e-6||Math.abs(n.z-p.z-dz)>1e-6)continue;const k=key(n);if(!seen.has(k)){seen.add(k);q.push(n)}}
 return q;
}
describe('Sanctuary collision accuracy',()=>{
 it('has no walkable position overlapping solid geometry between 0.25 m and 1.8 m',()=>{
  const cell=.1,solid=solidCells(cell),b=m.bounds,through:string[]=[];
  for(let x=b.minX;x<=b.maxX;x+=cell)for(let z=b.minZ;z<=b.maxZ;z+=cell)if(canWalk(m,{x,z})&&solid.has(Math.round(x/cell)+','+Math.round(z/cell)))through.push(x.toFixed(1)+','+z.toFixed(1));
  expect(through.slice(0,10),'walk-through cells').toEqual([]);
 },60000);
 it('reaches every district, portal, gathering place and seat from the arrival spawn',()=>{
  const q=reachable();expect(canWalk(m,m.spawn)).toBe(true);
  const near=(p:{x:number;z:number},r:number)=>q.some(n=>Math.hypot(n.x-p.x,n.z-p.z)<r);
  for(const d of m.districts??[])expect(near(d,3),d.id).toBe(true);
  for(const p of m.portals)expect(near(p,1.7),p.id).toBe(true);
  for(const g of m.gathering)expect(near(g,g.radius),g.id).toBe(true);
  expect((m.seats??[]).length).toBeGreaterThanOrEqual(15);
  for(const s of m.seats??[]){expect(canWalk(m,s),s.id).toBe(true);expect(near(s,.3),s.id).toBe(true);expect(['Sit','Meditation']).toContain(s.action)}
 },60000);
});
