import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {canWalk,type SanctuaryManifest} from '../src/worlds/sanctuary/sanctuary';
import {ACCELERATION,RUN_SPEED,WALK_SPEED,clearLine,gaitFor,planPath,restingLocomotion,steer,stepLocomotion,type Locomotion} from '../src/worlds/sanctuary/sanctuary-locomotion';
import {nearestSeat} from '../src/worlds/sanctuary/sanctuary-seating';

const m=JSON.parse(readFileSync('../assets/export/worlds/lemurian-sanctuary/manifest.json','utf8')) as SanctuaryManifest;
const run=(s:Locomotion,input:{x:number;z:number;run:boolean},seconds:number,fps=60)=>{for(let i=0;i<Math.round(seconds*fps);i++)s=stepLocomotion(m,s,input,1/fps);return s};
const speed=(s:Locomotion)=>Math.hypot(s.velocity.x,s.velocity.z);

describe('Sanctuary locomotion',()=>{
 it('accelerates to an unhurried walk and a light run, and reports the gait',()=>{
  const walk=run(restingLocomotion(m.spawn),{x:0,z:-1,run:false},1);
  expect(speed(walk)).toBeCloseTo(WALK_SPEED,5);expect(walk.gait).toBe('walk');
  const jog=run(walk,{x:0,z:-1,run:true},1);
  expect(speed(jog)).toBeCloseTo(RUN_SPEED,5);expect(jog.gait).toBe('run');
  expect(gaitFor(0)).toBe('idle');
 });
 it('eases in instead of jumping to full speed',()=>{
  const first=stepLocomotion(m,restingLocomotion(m.spawn),{x:0,z:-1,run:false},1/60);
  expect(speed(first)).toBeCloseTo(ACCELERATION/60,5);
 });
 it('stops promptly when input is released',()=>{
  let s=run(restingLocomotion(m.spawn),{x:0,z:-1,run:true},1.5);const z0=s.position.z;
  s=run(s,{x:0,z:0,run:false},.5);
  expect(s.gait).toBe('idle');expect(z0-s.position.z).toBeLessThan(.9);
 });
 it('covers the same ground at 30 and 120 frames per second',()=>{
  const a=run(restingLocomotion({x:0,z:20}),{x:1,z:0,run:false},1,30),b=run(restingLocomotion({x:0,z:20}),{x:1,z:0,run:false},1,120);
  expect(Math.abs(a.position.x-b.position.x)).toBeLessThan(.06);
 });
 it('clamps long frames and ignores invalid input',()=>{
  const s=stepLocomotion(m,restingLocomotion(m.spawn),{x:NaN,z:-1,run:false},5);
  expect(Math.hypot(s.position.x-m.spawn.x,s.position.z-m.spawn.z)).toBeLessThan(.1);
 });
 it('slides along buildings and never enters a collider',()=>{
  // Toward the closed Cedar Lane home at (-15, 20), whose front wall is at z = 22.
  let s=restingLocomotion({x:-15,z:25.5});
  for(let i=0;i<180;i++){s=stepLocomotion(m,s,{x:0,z:-1,run:true},1/60);expect(canWalk(m,s.position)).toBe(true)}
  expect(s.position.z).toBeGreaterThan(22.3);expect(s.position.z).toBeLessThan(22.5);expect(s.gait).toBe('idle');
  // A long diagonal run slides past posts, planters and corners without ever entering a collider.
  s=restingLocomotion({x:-15,z:25.5});
  for(let i=0;i<600;i++){s=stepLocomotion(m,s,{x:.25,z:-1,run:true},1/60);expect(canWalk(m,s.position)).toBe(true)}
  expect(s.position.x).toBeGreaterThan(-13);
 });
});

describe('village navigation, destinations and seats',()=>{
 it('plans collision-free paths from arrival to every district, portal and seat',()=>{
  for(const t of [...(m.districts??[]),...m.portals,...(m.seats??[])]){
   const path=planPath(m,m.spawn,t);expect(path.length,'path to '+JSON.stringify(t)).toBeGreaterThan(0);
   let a=m.spawn;for(const p of path){expect(clearLine(m,a,p)).toBe(true);a=p}
   expect(Math.hypot(a.x-t.x,a.z-t.z)).toBeLessThan(2);
  }
 });
 it('guides the explorer to the four priority districts by walking',()=>{
  for(const id of ['homesteads','market','workshops','orchard']){
   const d=m.districts!.find(v=>v.id===id)!;let s=restingLocomotion(m.spawn),path=planPath(m,m.spawn,d),t=0;
   while(t<60&&(path.length||s.gait!=='idle')){const g=steer(s.position,path);path=g.path;s=stepLocomotion(m,s,g.input,1/30);t+=1/30}
   expect(Math.hypot(s.position.x-d.x,s.position.z-d.z),id).toBeLessThan(2);
  }
 });
 it('offers seats for sitting and meditation where people gather',()=>{
  const seats=m.seats??[];
  expect(seats.length).toBeGreaterThanOrEqual(12);
  expect(new Set(seats.map(s=>s.id)).size).toBe(seats.length);
  expect(seats.some(s=>s.action==='Meditation')).toBe(true);
  for(const s of seats){expect(canWalk(m,s),s.id).toBe(true);expect(nearestSeat(m,s)?.id).toBe(s.id)}
  expect(nearestSeat(m,m.spawn)).toBeUndefined();
 });
});

describe('arrival plaza (L-03)',()=>{
 it('keeps a level, unobstructed walk from the forecourt through the gateway into the court',()=>{
  expect(canWalk(m,m.spawn)).toBe(true);
  // 4.0 m between the pier plinths; less the walker radius on each side, 3.3 m of it is walkable.
  for(let x=-1.6;x<=1.6001;x+=.1)expect(canWalk(m,{x,z:24}),'gateway x='+x.toFixed(1)).toBe(true);
  for(const x of [-1.6,0,1.6])expect(clearLine(m,{x,z:26.8},{x,z:22.2}),'straight line through the gate at x='+x).toBe(true);
  expect(canWalk(m,{x:-2.45,z:24})).toBe(false);expect(canWalk(m,{x:2.45,z:24})).toBe(false);
 });
 it('leaves the main axis clear from arrival to the Community Circle, with the twin basins either side',()=>{
  expect(clearLine(m,m.spawn,{x:0,z:13.5})).toBe(true);
  for(const x of [-1.15,1.15])expect(clearLine(m,{x,z:23},{x,z:15}),'axis edge x='+x).toBe(true);
  for(const x of [-2.45,2.45])expect(canWalk(m,{x,z:18.4}),'basin x='+x).toBe(false);
  let s=restingLocomotion(m.spawn);s=run(s,{x:0,z:-1,run:false},3);
  expect(s.position.z).toBeLessThan(m.spawn.z-WALK_SPEED*2);
 });
 it('offers both arrival benches, each reachable on foot and resolvable as the nearest seat',()=>{
  for(const id of ['arrival-bench-west','arrival-bench-east']){
   const s=m.seats!.find(v=>v.id===id)!;expect(s,id).toBeDefined();expect(s.action).toBe('Sit');
   let st=restingLocomotion(m.spawn),path=planPath(m,m.spawn,s),t=0;
   while(t<30&&(path.length||st.gait!=='idle')){const g=steer(st.position,path);path=g.path;st=stepLocomotion(m,st,g.input,1/30);t+=1/30}
   expect(nearestSeat(m,st.position)?.id,id).toBe(id);
  }
 });
 it('lets the explorer stand at the village map table and both lanes leave the court open',()=>{
  expect(canWalk(m,{x:-2.3,z:26.5})).toBe(true);expect(canWalk(m,{x:-3.3,z:26.5})).toBe(false);
  expect(clearLine(m,{x:2,z:16},{x:8,z:16})).toBe(true);expect(clearLine(m,{x:-1,z:14},{x:-8,z:14})).toBe(true);
 });
});

describe('Sanctuary performance budget',()=>{
 it('stays within draw-call, triangle and download budgets',()=>{
  const stats=(m as unknown as {stats:{drawCalls:number;triangles:number;indexed:boolean}}).stats;
  expect(stats.indexed).toBe(true);
  expect(stats.drawCalls).toBeLessThanOrEqual(24);
  expect(stats.triangles).toBeLessThan(60000);
  expect(readFileSync('../assets/export/worlds/lemurian-sanctuary/sanctuary.glb').length).toBeLessThan(3_500_000);
 });
});

describe('frame-rate independence', () => {
  // Phones and software renderers can run at 3-5 fps; the explorer must still walk at walking pace.
  it('covers the same ground at 5 fps as at 60 fps, and still clamps a stall', async () => {
    const {stepLocomotion, restingLocomotion, MAX_STEP} = await import('../src/worlds/sanctuary/sanctuary-locomotion');
    const open = {schema: 't', id: 't', provenance: 't', spawn: {x: 0, z: 0}, bounds: {minX: -100, maxX: 100, minZ: -100, maxZ: 100}, colliders: [], portals: [], gathering: [], lighting: {hemisphere: {sky: '#fff', ground: '#000', intensity: 1}, sun: {position: [0, 1, 0] as [number, number, number], intensity: 1}}};
    const run = (fps: number, seconds: number) => { let s = restingLocomotion({x: 0, z: 0}); for (let i = 0; i < fps * seconds; i++) s = stepLocomotion(open, s, {x: 0, z: -1, run: false}, 1 / fps); return -s.position.z; };
    const fast = run(60, 2), slow = run(5, 2);
    expect(fast).toBeGreaterThan(3.5);
    expect(Math.abs(fast - slow)).toBeLessThan(0.1);
    const gap = -stepLocomotion(open, {position: {x: 0, z: 0}, velocity: {x: 0, z: -2.2}, gait: 'walk'}, {x: 0, z: -1, run: false}, 30).position.z;
    expect(gap).toBeLessThanOrEqual(2.2 * MAX_STEP + 1e-9);
  });
});

describe('hold-to-move timing', () => {
  it('counts a press held across or entirely between slow frames, and never more than the frame', async () => {
    const {heldSeconds} = await import('../src/worlds/sanctuary/sanctuary-locomotion');
    expect(heldSeconds({since: 1100, until: 2300}, 1000, 3000)).toBeCloseTo(1.2, 5); // pressed and released between frames
    expect(heldSeconds({since: 1100}, 1000, 1500)).toBeCloseTo(0.4, 5);               // still held
    expect(heldSeconds({since: 500}, 1000, 1500)).toBeCloseTo(0.5, 5);                // held from an earlier frame
    expect(heldSeconds({since: 1100, until: 1350}, 1200, 2000)).toBeCloseTo(0.15, 5); // tap ends mid-frame
    expect(heldSeconds({since: 1100}, 0, 1500)).toBe(0);                              // first frame
    expect(heldSeconds({since: 3000}, 1000, 1500)).toBe(0);                           // not yet pressed
  });
});
