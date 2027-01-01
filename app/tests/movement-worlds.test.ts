import {describe,expect,it} from 'vitest';
// @ts-expect-error plain ES module build script
import {CONCEPTS,writeGlb} from '../scripts/assets/residence-family-generator.mjs';
// @ts-expect-error plain ES module build script
import {parseGlb} from '../scripts/assets/glb-audit.mjs';
import {advanceKit,stepHouse,stepVillage,treadAt,type KitMotion} from '../src/game/kit-walk';
import {TABLE} from '../src/movement/index.mjs';
import {addStep,restingMotion} from '../src/worlds/sanctuary/courtyard-motion';
import {restingLocomotion} from '../src/worlds/sanctuary/sanctuary-locomotion';
import {canWalk,glide,type SanctuaryManifest} from '../src/worlds/sanctuary/sanctuary';
import village from '../src/worlds/sanctuary/data/manifest.json';
import {heightAt,readInteraction,residenceWorld,restingWalk,walkRoute,type ResidenceInteraction} from '../src/worlds/residences/residence-walk';

const dt=1/60,park={bounds:{minX:-20,maxX:20,minZ:-20,maxZ:20},colliders:[{kind:'box',x:0,z:4,w:6,d:1}]} as unknown as SanctuaryManifest;
describe('worlds on the movement kit',()=>{
 it('the courtyard walks, runs and sprints at the speeds of the table',()=>{for(const [o,v] of [[{},TABLE.walk],[{run:true},TABLE.run],[{sprint:true},TABLE.sprint]] as const){const m=restingMotion({x:0,z:0},(_,q)=>q) as KitMotion;for(let i=0;i<120;i++)advanceKit(m,{x:0,z:1,run:false,...o},dt);expect(m.speed).toBeCloseTo(v,1)}});
 it('the courtyard keeps the promise of a tap: it ends on the very spot, also at a few frames a second',()=>{for(const step of [1/60,1/8]){const m=restingMotion({x:0,z:0},(_,q)=>q) as KitMotion;addStep(m,.8,0);const to={...m.path.at(-1)!};for(let t=0;t<4;t+=step)advanceKit(m,{x:0,z:0,run:false},step);expect(Math.hypot(m.x-to.x,m.z-to.z)).toBeLessThan(.02);expect(m.path.length).toBe(0)}});
 it('the courtyard jumps, and a place set from outside is where the body stands next',()=>{const m=restingMotion({x:0,z:0},(_,q)=>q) as KitMotion;let top=0;m.jump=true;for(let i=0;i<70;i++){advanceKit(m,{x:0,z:0,run:false},dt);top=Math.max(top,m.y)}expect(top).toBeGreaterThan(.7);expect(m.y).toBeLessThan(.02);m.x=5;advanceKit(m,{x:0,z:0,run:false},dt);expect(m.x).toBe(5)});
 it('the village stops at a wall, goes round it, and hands the same fields to saves and friends',()=>{let s=restingLocomotion({x:0,z:0});for(let i=0;i<240;i++)s=stepVillage(park,s,{x:0,z:1,run:true},dt);expect(s.position.z).toBeLessThan(3.5);expect(s.position.z).toBeGreaterThan(3);for(let i=0;i<240;i++)s=stepVillage(park,s,{x:1,z:0,run:true},dt);expect(s.gait).toBe('run');expect(s.position.x).toBeGreaterThan(8);expect(Object.keys(s)).toEqual(expect.arrayContaining(['position','velocity','gait']))});
 it('nobody gets stuck in the village: from every corner one walks out again',()=>{const m=village as unknown as SanctuaryManifest;let seed=1,ends=0;const some=()=>(seed=seed*16807%2147483647)/2147483647;
  for(let k=0;k<700;k++){let p={x:m.bounds.minX+some()*(m.bounds.maxX-m.bounds.minX),z:m.bounds.minZ+some()*(m.bounds.maxZ-m.bounds.minZ)};if(!canWalk(m,p))continue;const a=some()*6.28;for(let i=0;i<240;i++){const b=i<120?a:a+.6;p=glide(m,p,Math.sin(b)*.12,Math.cos(b)*.12)}
   expect(canWalk(m,p)).toBe(true);ends++;let out=false;for(let d=0;d<8&&!out;d++){let q=p;for(let i=0;i<60;i++)q=glide(m,q,Math.sin(d*Math.PI/4)*.03,Math.cos(d*Math.PI/4)*.03);out=Math.hypot(q.x-p.x,q.z-p.z)>.3}expect(out,'stuck at '+JSON.stringify(p)).toBe(true)}
  expect(ends).toBeGreaterThan(300);
  // the film of 28 December: a sprint into the corner between two round benches of the Community Circle
  let s=restingLocomotion({x:0,z:9});const go=(x:number,z:number,t:number)=>{for(let i=0;i<t*60;i++)s=stepVillage(m,s,{x,z,run:false,sprint:true},dt)};go(.7,-.7,1.5);go(1,0,1);const in_=s.position;go(0,1,.8);expect(Math.hypot(s.position.x-in_.x,s.position.z-in_.z)).toBeGreaterThan(.8)});
});
describe('houses on the movement kit',()=>{
 const houses=(CONCEPTS as {id:string}[]).map(c=>{const ix=readInteraction(parseGlb(writeGlb(c,0).bytes).json) as ResidenceInteraction;return{id:c.id,ix,w:residenceWorld(ix)}});
 for(const h of houses)it(h.id+': the guide reaches every room, up the stairs and back out',()=>{const stops=[...h.ix.rooms.filter(r=>r.spot).map(r=>({name:r.name,level:r.level,p:{x:r.spot![0],z:r.spot![2]}})),{name:'exit',level:0,p:{x:h.ix.markers.exit[0],z:h.ix.markers.exit[2]}}];
  let s=restingWalk({level:0,p:{x:h.ix.markers.exit[0],z:h.ix.site.z1-1}});for(const to of stops){const r=walkRoute(h.w,s,to,{seconds:120,step:stepHouse});expect(r.arrived,to.name).toBe(true);for(const q of r.trace)expect(Math.abs(q.y-heightAt(h.ix,q.level,q)),to.name).toBeLessThan(.25);s=r.state}});
 it('jumps in a room without going through the ceiling or losing the floor',()=>{const h=houses.find(q=>q.ix.levels.length>1)!,r=h.ix.rooms.find(q=>q.level===0&&q.spot)!;let s=restingWalk({level:0,p:{x:r.spot![0],z:r.spot![2]}});const y0=heightAt(h.ix,0,s.loco.position);let top=0;for(let i=0;i<70;i++){s=stepHouse(h.w,s,{x:0,z:0,run:false,jump:i===0},dt);top=Math.max(top,s.y!)}expect(top-y0).toBeGreaterThan(.6);expect(s.y).toBeCloseTo(y0,2);expect(s.level).toBe(0)});
 it('knows the steps of a stair for the feet',()=>{const h=houses.find(q=>q.ix.stairs.length)!,q=h.ix.stairs[0],a={x:q.bottom[0]+(q.top[0]-q.bottom[0])*.5,z:q.bottom[2]+(q.top[2]-q.bottom[2])*.5};expect(Math.abs(treadAt(h.ix,q.from,a)-heightAt(h.ix,q.from,a))).toBeLessThan(.22)});
});
