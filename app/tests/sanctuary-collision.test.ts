import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {canWalk,walk,type SanctuaryManifest} from '../src/worlds/sanctuary/sanctuary';
// W-04: the generated Sanctuary must not let a walker pass through anything solid at body height,
// and every sit or meditation point must be reachable from the arrival spawn.
const root='../assets/export/worlds/lemurian-sanctuary/';
const m=JSON.parse(readFileSync(root+'manifest.json','utf8')) as SanctuaryManifest;
function solidCells(cell:number,low=.25,high=1.8){
 const b=readFileSync(root+'sanctuary.glb'),len=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+len)),bin=b.subarray(28+len);
 const walkSurface=/meadow|limestone|water/i,cells=new Set<string>();
 for(const node of j.nodes){if(node.mesh===undefined)continue;for(const prim of j.meshes[node.mesh].primitives){
  if(walkSurface.test(j.materials[prim.material].name))continue;
  const a=j.accessors[prim.attributes.POSITION],o=(j.bufferViews[a.bufferView].byteOffset??0),f=new Float32Array(bin.buffer.slice(bin.byteOffset+o,bin.byteOffset+o+a.count*12));
  for(let t=0;t<a.count;t+=3){const P=[0,1,2].map(k=>[f[(t+k)*3],f[(t+k)*3+1],f[(t+k)*3+2]]);
   if(Math.max(...P.map(p=>p[1]))<low||Math.min(...P.map(p=>p[1]))>high)continue;
   const n=Math.ceil(Math.max(...[0,1,2].map(k=>Math.hypot(P[k][0]-P[(k+1)%3][0],P[k][2]-P[(k+1)%3][2])))/(cell/2))+1;
   for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){const w=n-u-v,y=(P[0][1]*u+P[1][1]*v+P[2][1]*w)/n;if(y<low||y>high)continue;
    cells.add(Math.round((P[0][0]*u+P[1][0]*v+P[2][0]*w)/n/cell)+','+Math.round((P[0][2]*u+P[1][2]*v+P[2][2]*w)/n/cell))}}}}
 return cells;
}
function reachable(step=.25){
 const key=(p:{x:number;z:number})=>Math.round(p.x/step)+','+Math.round(p.z/step),seen=new Map([[key(m.spawn),m.spawn]]),q=[m.spawn];
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[step,0],[-step,0],[0,step],[0,-step]]){const p=q[i],n=walk(m,p,dx,dz);if(Math.abs(n.x-p.x-dx)>1e-6||Math.abs(n.z-p.z-dz)>1e-6)continue;const k=key(n);if(!seen.has(k)){seen.set(k,n);q.push(n)}}
 return q;
}
describe('W-04 Sanctuary collision accuracy',()=>{
 it('has no walkable position overlapping solid geometry between 0.25 m and 1.8 m',()=>{
  const cell=.1,solid=solidCells(cell),b=m.bounds,through:string[]=[];
  for(let x=b.minX;x<=b.maxX;x+=cell)for(let z=b.minZ;z<=b.maxZ;z+=cell)if(canWalk(m,{x,z})&&solid.has(Math.round(x/cell)+','+Math.round(z/cell)))through.push(x.toFixed(1)+','+z.toFixed(1));
  expect(through.slice(0,10),'walk-through cells').toEqual([]);
 });
 it('reaches every district, portal, gathering place and seat from the arrival spawn',()=>{
  const q=reachable();expect(canWalk(m,m.spawn)).toBe(true);
  const near=(p:{x:number;z:number},r:number)=>q.some(n=>Math.hypot(n.x-p.x,n.z-p.z)<r);
  for(const d of m.districts??[])expect(near(d,3),d.id).toBe(true);
  for(const p of m.portals)expect(near(p,1.7),p.id).toBe(true);
  for(const g of m.gathering)expect(near(g,g.radius),g.id).toBe(true);
  expect((m.seats??[]).length).toBeGreaterThanOrEqual(6);
  for(const s of m.seats??[]){expect(canWalk(m,s),s.id).toBe(true);expect(near(s,.3),s.id).toBe(true);expect(['Sit','Meditation']).toContain(s.pose)}
 });
});
