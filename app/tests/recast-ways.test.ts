import {describe,expect,it} from 'vitest';
import {Vector3} from 'three';
import {navGeometry} from '../src/worlds/living-earth/kit/navmesh';
import {recastWays} from '../src/worlds/living-earth/kit/ways';

// Rolling ground, a wall with a gate two metres wide, and a walled pocket nobody can get into.
const height=(x:number,z:number)=>Math.sin(x/20)*2+Math.cos(z/25)*2,inBox=(x:number,z:number,a:number,b:number,c:number,d:number)=>x>=a&&x<=b&&z>=c&&z<=d;
const blocked=(x:number,z:number)=>(Math.abs(x)<1&&!(Math.abs(z-20)<1.6))||(inBox(x,z,30,46,30,46)&&!inBox(x,z,34,42,34,42));
const at=(x:number,z:number)=>new Vector3(x,height(x,z),z);
describe('Recast ways',()=>{
 it('go through a gate, stay off what is blocked, and never lead into a closed pocket',async()=>{
  const geo=navGeometry({cx:0,cz:0,half:100,cell:1,height,blocked}),t0=performance.now(),w=(await recastWays(geo,at(-20,0)))!;console.info('built in',Math.round(performance.now()-t0),'ms');
  expect(w).toBeTruthy();
  const p=w.findPath(at(-30,-10),at(30,-10),'v',0)!;expect(p).toBeTruthy();expect(p[p.length-1].distanceTo(at(30,-10))).toBeLessThan(1.5);
  let a=at(-30,-10);for(const b of p){const n=Math.ceil(a.distanceTo(b)/.25);for(let i=0;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;expect(Math.abs(x)<.4&&Math.abs(z-20)>2.2,`${x.toFixed(1)},${z.toFixed(1)} is in the wall`).toBe(false)}a=b}
  expect(w.getGroup('v',at(38,38))).toBeNull();expect(w.getGroup('v',at(20,-30))).toBe(0);expect(w.findPath(at(-30,-10),at(38,38),'v',0)).toBeNull();
  for(let i=0;i<40;i++){const q=w.getRandomNode('v',0,at(-40,-40),10) as Vector3;expect(q).toBeTruthy();expect(Math.hypot(q.x+40,q.z+40)).toBeLessThan(14.5);expect(Math.abs(q.y-height(q.x,q.z))).toBeLessThan(.8)}
  w.free();
 });
});
