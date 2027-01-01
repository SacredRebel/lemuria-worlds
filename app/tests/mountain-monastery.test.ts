// The mountain monastery: everything is reachable on foot, nothing stands in the way or inside something else, and a script carries the
// bowl to the old tree in every way the sheet names, losing it at each bend and always getting on.
import {describe,expect,it} from 'vitest';
import {joinWorld} from '../src/world-kit/index.mjs';
import {BREATH,FOLK,GATE,H,legY,makeWorld,PATH,POSTS,QUIET,rock,START,SUMMIT,TERRACES,THINGS,WALLS,way,Z} from '../src/worlds/mountain-monastery/land';
import {gust,offerAt,onWind,SPOTS,start,STONES,tick,use,type State} from '../src/worlds/mountain-monastery/trial';

const dt=1/30;
/** Walks straight to a point; true once there. */
function walk(w:ReturnType<typeof joinWorld>,x:number,z:number,s?:State,full=false){
 let best=1e9,since=0;
 for(let i=0;i<30*120;i++){const m=w.mover,dx=x-m.x,dz=z-m.z,d=Math.hypot(dx,dz);if(d<.4)return true;if(d<best-.05){best=d;since=0}else if(++since>90)return false;
  w.camera.yaw=0;w.step({x:dx/d,z:dz/d,full,yaw:0},dt);const q=w.mover;if(s)tick(s,{dt,time:i*dt,speed:q.speed,turn:0,x:q.x,y:q.y,z:q.z});expect(Math.abs(q.y-way(q.x,q.z)),`on the way at ${q.x.toFixed(1)} ${q.z.toFixed(1)}`).toBeLessThan(.5)}
 return false;
}
const from=(s:State,x:number,z:number)=>joinWorld({...makeWorld(s),at:{x,z,yaw:Math.PI}});
const open=()=>Object.assign(start(),{door:true,goat:true,planks:3});
/** Walks the path point by point. The point in the middle of a gate is where one stops, opens it and goes on. */
function climb(s:State,full=false){
 const w=from(s,START.x,START.z),done:string[]=[];
 const act=(x:number,z:number,id:string)=>{expect(walk(w,x,z,s,full),`to the ${id} at ${x} ${z}`).toBe(true);const m=w.mover,o=offerAt(s,m.x,m.y,m.z);expect(o?.id,`offer for ${id} at ${m.x.toFixed(1)} ${m.z.toFixed(1)}`).toBe(id);use(s,o!.id);done.push(id)};
 for(let i=1;i<PATH.length;i++){const[x,z]=PATH[i];
  if(i===2){act(THINGS.basin.x-1.3,THINGS.basin.z+.5,'float')}
  if(z===Z(2)&&x>0&&!s.door)act(GATE.door.x-1.2,Z(2),'door');
  if(z===Z(3)&&x<0&&!s.goat)act(GATE.goat.x+1.4,Z(3),'goat');
  if(z===Z(4)&&x>0){while(s.planks<3)act(GATE.gap.x-2.4,Z(4),'plank')}
  expect(walk(w,x,z,s,full),`${i}: ${x} ${z} from ${w.mover.x.toFixed(1)} ${w.mover.z.toFixed(1)}`).toBe(true)}
 return{w,done};
}

describe('the mountain',()=>{
 it('stays on the ground: everything stands where there is floor, and the rock never covers the way',()=>{
  for(let x=-42;x<=42;x+=.37)for(let z=-51;z<=95;z+=.41){const y=way(x,z);if(y>-Infinity&&z<60)expect(rock(x,z),`${x} ${z}`).toBeLessThan(y)}
  for(const p of[...POSTS,...Object.values(THINGS).map(q=>({...q,y:way(q.x,q.z)})),...Object.values(FOLK).map(q=>({...q,y:way(q.x,q.z)})),...Object.values(STONES).map(q=>({...q,y:H(3)}))])expect(way(p.x,p.z),`${p.x} ${p.z}`).toBeCloseTo(p.y,1);
 });
 it('has nothing inside something else, and nothing in the way of the way',()=>{
  for(let i=0;i<POSTS.length;i++)for(let j=i+1;j<POSTS.length;j++)expect(Math.hypot(POSTS[i].x-POSTS[j].x,POSTS[i].z-POSTS[j].z)).toBeGreaterThan(POSTS[i].r+POSTS[j].r);
  for(const p of POSTS)for(const w of WALLS)expect(p.y!==w.y||p.x+p.r<w.x0||p.x-p.r>w.x1||p.z+p.r<w.z0||p.z-p.r>w.z1,`${p.x} ${p.z}`).toBe(true);
  for(let i=1;i<PATH.length;i++){const[a,b]=[PATH[i-1],PATH[i]],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*4);for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;expect(way(x,z),`${x} ${z}`).toBeGreaterThan(-1);for(const p of POSTS)if(Math.abs(p.y-way(x,z))<1)expect(Math.hypot(p.x-x,p.z-z)).toBeGreaterThan(p.r+.3)}}
  for(let i=1;i<TERRACES.length;i++)expect(TERRACES[i].y).toBeGreaterThanOrEqual(TERRACES[i-1].y);
 });
 it('lets one reach everything to do, on foot, from where one arrives',()=>{
  // Every half metre one can step to, flooding out from the jetty.
  const world=makeWorld(open()),seen=new Set<string>(),todo:[number,number][]=[[START.x,START.z-1]],reached:[number,number,number][]=[];
  while(todo.length){const[x,z]=todo.pop()!;for(const[a,b]of[[.25,0],[-.25,0],[0,.25],[0,-.25]]){const k=(x+a)+':'+(z+b);if(seen.has(k))continue;const by=world.walls!({x,y:way(x,z),z},{x:a,z:b});if(by.x!==a||by.z!==b)continue;seen.add(k);todo.push([x+a,z+b]);reached.push([x+a,way(x+a,z+b),z+b])}}
  expect(Math.max(...reached.map(r=>r[1]))).toBeCloseTo(SUMMIT);
  for(const p of SPOTS)expect(reached.some(([x,y,z])=>Math.hypot(x-p.x,z-p.z)<p.r&&Math.abs(y-p.y)<1),`spot at ${p.x} ${p.z}`).toBe(true);
  for(const h of[BREATH,QUIET])expect(reached.some(([x,y,z])=>x>h.x0+1&&x<h.x1-1&&z>h.z0+1&&z<h.z1-1&&Math.abs(y-h.y)<.5)).toBe(true);
 });
 it('stops at the barred door, the goat and the broken bridge until they are seen to',()=>{
  for(const[leg,x]of[[GATE.door.leg,GATE.door.x],[GATE.goat.leg,GATE.goat.x],[GATE.gap.leg,GATE.gap.x]]){const s=start(),w=from(s,x-4,Z(leg));expect(walk(w,x+4,Z(leg))).toBe(false);expect(w.mover.x).toBeLessThan(x);Object.assign(s,open());expect(walk(w,x+4,Z(leg))).toBe(true);expect(w.mover.y).toBeCloseTo(legY(leg,x+4),0)}
 });
 it('lets nobody off an edge, however they run and jump',()=>{
  let seed=3;const some=()=>(seed=seed*16807%2147483647)/2147483647;const w=from(open(),0,Z(2));
  for(let k=0;k<300;k++){const a=some()*6.283;for(let i=0;i<30;i++){w.step({x:Math.sin(a),z:Math.cos(a),full:true,jump:i===0&&some()<.4,yaw:0},dt)}expect(way(w.mover.x,w.mover.z),`${w.mover.x} ${w.mover.z}`).toBeGreaterThan(-1)}
 });
});

describe('the trial: a bowl of water carried up the mountain',()=>{
 it('is walked to the tree with the bowl floating, and the tree blooms',()=>{
  const s=start(),{w,done}=climb(s);expect(done).toEqual(expect.arrayContaining(['float','door','goat','plank']));
  expect(walk(w,THINGS.tree.x,THINGS.tree.z+2,s)).toBe(true);expect(offerAt(s,w.mover.x,w.mover.y,w.mover.z)?.id).toBe('pour');expect(s.water).toBeGreaterThan(.4);use(s,'pour');expect(s.bloom).toBeTruthy();expect(s.carry).toBe('none');
 },120000);
 it('also when run all the way with it: nearly all is spilled, as flowers, and one still gets on',()=>{
  const s=start(),{w}=climb(s,true);expect(s.water).toBeLessThan(.2);expect(s.flowers.length).toBeGreaterThan(10);expect(walk(w,THINGS.tree.x,THINGS.tree.z+2,s,true)).toBe(true);use(s,offerAt(s,w.mover.x,w.mover.y,w.mover.z)!.id);expect(s.bloom).toBe('gold');
 },120000);
 it('spills at every bend when run, not when walked in a lull, and the spring fills it again',()=>{
  for(let k=0;k<7;k++){const s=Object.assign(start(),{carry:'float'}) as State,m={dt,time:6,speed:5,turn:0,x:5,y:legY(k,5),z:Z(k)};for(let i=0;i<90;i++)tick(s,m);expect(s.water,`bend ${k+1}`).toBeLessThan(.9);const held=s.water;for(let i=0;i<90;i++)tick(s,{...m,speed:1.5});expect(s.water).toBe(held);use(s,'fill');expect(s.water).toBe(1)}
 });
 it('has wind on the second bend: wait for the lull',()=>{
  expect(onWind(0,legY(1,0),Z(1))).toBe(true);const s=Object.assign(start(),{carry:'float'}) as State,m={dt,turn:0,speed:1.5,x:0,y:legY(1,0),z:Z(1)};for(let t=0;t<4.9;t+=dt)tick(s,{...m,time:1,speed:0});expect(s.water).toBe(1);for(let i=0;i<60;i++)tick(s,{...m,time:1});expect(gust(1)).toBe(true);expect(s.water).toBeLessThan(1);const left=s.water;for(let i=0;i<60;i++)tick(s,{...m,time:6});expect(s.water).toBe(left);
 });
 it('may be carried in the hands instead, and gets past every gate even with an empty bowl',()=>{
  const s=start();use(s,'float');use(s,'hands');expect(s.carry).toBe('hands');s.water=0;expect(offerAt(s,GATE.goat.x+1.4,legY(3,GATE.goat.x),Z(3))?.word).toMatch(/ears/);use(s,'goat');expect(s.goat).toBe(true);expect(offerAt(s,THINGS.tree.x,SUMMIT,THINGS.tree.z+2)?.id).toBe('pour');
 });
 it('lets one lift a stone, put it down, ring the bell, add to the tower and sit',()=>{
  const s=start();for(const k of Object.keys(STONES) as (keyof typeof STONES)[]){expect(offerAt(s,STONES[k].x,H(3),STONES[k].z)?.id).toBe('lift:'+k);use(s,'lift:'+k);expect(offerAt(s,0,0,0)?.id).toBe('drop');use(s,'drop')}
  expect(offerAt(s,THINGS.belfry.x,H(6),THINGS.belfry.z)?.id).toBe('bell');use(s,'bell');expect(s.rung).toBe(true);expect(offerAt(s,THINGS.tower.x-2.2,SUMMIT,THINGS.tower.z)?.id).toBe('stone');expect(offerAt(s,THINGS.bench.x,H(0),THINGS.bench.z)?.id).toBe('sit');s.bloom='rose';expect(offerAt(s,THINGS.bench.x,H(0),THINGS.bench.z)?.id).toBe('secret');
 });
});
