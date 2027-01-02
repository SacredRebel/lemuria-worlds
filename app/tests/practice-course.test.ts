import {describe,expect,it} from 'vitest';
import {createCamera,createClimber,createMover,stepCamera,stepPerson,TABLE,type Push} from '../src/movement/index.mjs';
import {BOXES,clear,COURSE,courseHeight,POOL,SPOTS} from '../src/avatar-pack/course-land';

const dt=1/60;
/** Plays the course: from a spot, with these hands, and says what was done on the way. */
function play(spot:string,hands:(t:number,m:ReturnType<typeof createMover>)=>Partial<Push>,seconds:number){
 const [x,z,yaw,y=courseHeight(x,z)]=SPOTS[spot],m=createMover(x,y,z,yaw),c=createClimber(),did:string[]=[];let top=y,low=y;
 for(let i=0;i<seconds*60;i++){stepPerson(c,m,{x:0,z:0,...hands(i*dt,m)},COURSE,dt);const a=c.doing?.act??m.mode;if(did.at(-1)!==a)did.push(a);top=Math.max(top,m.y);low=Math.min(low,m.y);expect(Number.isFinite(m.x+m.y+m.z+m.yaw),spot).toBe(true);
  // Nobody ends up inside a solid thing. Hands on a ledge, the body is in front of it.
  if(!c.doing)for(const b of BOXES)if(m.y<b.top-.45)expect(Math.abs(m.x-b.x)<b.w/2-.02&&Math.abs(m.z-b.z)<b.d/2-.02,spot+' inside '+b.id+' at '+[m.x,m.y,m.z].map(v=>v.toFixed(2))).toBe(false)}
 return{m,c,did,top,low};
}
const north={x:0,z:-1},south={x:0,z:1},tap=(t:number,at:number)=>t>=at&&t<at+dt*.99;
describe('the practice course, walked by the kit',()=>{
 it('goes up the gentle slope, over the deck and down the stairs',()=>{const r=play('Gentle slope',(t,m)=>m.z>-8.5&&m.x<-3?north:m.x<-.7?{x:1,z:0}:south,14);expect(r.top).toBeCloseTo(1.36,1);expect(r.m.y).toBeLessThan(.05);expect(r.m.z).toBeGreaterThan(-4)});
 it('walks up the steep slope',()=>{const r=play('Steep slope',(t,m)=>m.z>-3.8?north:{},7);expect(r.m.y).toBeCloseTo(3.2,1)});
 it('fits through the narrow door and not through the wall beside it',()=>{expect(play('Narrow door',()=>north,4).m.z).toBeLessThan(8);const [x,z]=SPOTS['Narrow door'],m=createMover(x-2,0,z,Math.PI),c=createClimber();for(let i=0;i<240;i++)stepPerson(c,m,{...north},COURSE,dt);expect(m.z).toBeGreaterThan(9)});
 it('jumps the gap at a sprint and falls into it at a walk',()=>{expect(play('Gap',(t,m)=>({...(m.z<12.2?south:{}),sprint:true,jump:m.z>8.7&&m.z<11&&m.mode==='ground'}),1.15).m.y).toBeCloseTo(1,1);expect(play('Gap',()=>south,2.2).m.y).toBe(0)});
 it('hops onto the crate and vaults the low wall when the button is held on the run',()=>{expect(play('Crate',()=>({...north,run:true,hold:true}),1.6).did).toContain('hop');const v=play('Low wall',()=>({...north,run:true,hold:true}),1.6);expect(v.did).toContain('vault');expect(v.m.z).toBeLessThan(-1)});
 it('pulls itself up a chest-high and a high wall',()=>{const a=play('Chest-high wall',(t)=>({...north,action:tap(t,1.6)}),3);expect(a.did).toContain('pull');expect(a.m.y).toBeCloseTo(1.8,1);const b=play('High wall',t=>({...(t<1?north:{}),action:tap(t,1)||tap(t,3)}),6);expect(b.did).toEqual(expect.arrayContaining(['grab','hang','pull']));expect(b.m.y).toBeCloseTo(2.7,1)});
 it('goes from ledge to ledge up the tall face, and across the gap',()=>{const a=play('Two ledges',t=>({...(t<1.4?north:{}),action:tap(t,1.4)||tap(t,3)||tap(t,4.5)||tap(t,6)}),9);expect(a.did.filter(d=>d==='reach').length).toBeGreaterThanOrEqual(1);expect(a.m.y).toBeCloseTo(5.2,1);
  const b=play('Two ledges',(t,m)=>({...(t<1.8?north:{x:1,z:0}),action:tap(t,1.4)||t>3&&t<9&&Math.round(t*60)%20===0}),12);expect(b.did).toContain('reach');expect(b.m.x).toBeGreaterThan(24)});
 it('climbs the ladder, the wall and the pole',()=>{expect(play('Ladder',t=>({...north,action:tap(t,.9)}),7.5).m.y).toBeCloseTo(6,1);const w=play('Climbing wall',t=>({x:-1,z:0,action:tap(t,1.1)}),9);expect(w.did).toContain('wall');expect(w.top).toBeCloseTo(6,1);expect(play('Pole',t=>({x:1,z:0,action:tap(t,.7)}),6).top).toBeGreaterThan(1.8)});
 it('swings on the rope and lets go of it',()=>{const r=play('Rope',(t,m)=>({...(t<2||m.vz<0?north:south),run:true,action:tap(t,.4),jump:tap(t,6)}),8);expect(r.did).toContain('rope');expect(r.m.y).toBeLessThan(.1)});
 it('walks the beam without falling',()=>{const r=play('Beam',()=>south,4.4);expect(r.low).toBeGreaterThan(1.15);expect(r.m.z).toBeGreaterThan(14.2)});
 it('slides down from the tower',()=>{const r=play('Slide',(t,m)=>({x:-1,z:0,action:m.x<20}),7);expect(r.did).toContain('slide');expect(r.m.y).toBeLessThan(.1);expect(r.m.x).toBeLessThan(10)});
 it('runs along the wall',()=>{const r=play('Wall run',t=>({...north,sprint:true,action:tap(t,.9)}),2.6);expect(r.did).toContain('run');expect(r.top).toBeGreaterThan(.8)});
 it('running along the wall, the camera goes round to the open side and never into the wall',()=>{for(const side of [-.6,0,.6]){const[x,z,yaw]=SPOTS['Wall run'],m=createMover(x,0,z,yaw),c=createClimber(),v=createCamera();v.yaw=side;let near=9,held=0;
  for(let i=0;i<120;i++){stepPerson(c,m,{...north,sprint:true,action:tap(i*dt,.9)},COURSE,dt);stepCamera(v,m,{ground:courseHeight,clear},i?dt:1,{});for(const b of BOXES)expect(v.eye[1]<b.top&&Math.abs(v.eye[0]-b.x)<b.w/2&&Math.abs(v.eye[2]-b.z)<b.d/2,'inside '+b.id+' '+side).toBe(false);
   held=m.mode==='held'?held+1:0;if(held>24)near=Math.min(near,Math.hypot(v.eye[0]-m.x,v.eye[2]-m.z))}
  expect(near,'camera at '+side).toBeGreaterThan(1.5);expect(near).toBeLessThan(9)}});
 it('falls three metres and is on its feet again',()=>{const r=play('Roll',()=>({...north,run:true}),2.5);expect(r.m.y).toBe(0);expect(r.m.mode).toBe('ground')});
 it('dives from the pier, swims, and wades out over the beach',()=>{const r=play('Dive',(t,m)=>({...(t<2.2?south:{x:1,z:0}),action:tap(t,.5)}),14);expect(r.did).toEqual(expect.arrayContaining(['dive','swim','ground']));expect(r.m.x).toBeGreaterThan(-15);expect(r.low).toBeLessThan(-1);expect(r.low).toBeGreaterThan(POOL.deep)});
 it('glides from the tower and lands walking',()=>{const r=play('Glide',(t,m)=>({...north,run:true,jump:m.z<-9.1&&m.mode==='ground'&&m.y>5,action:m.mode==='air'&&m.vy<0&&m.y>3}),8);expect(r.did).toContain('glide');expect(r.m.y).toBeLessThan(1.3);expect(r.m.z).toBeLessThan(-18)});
 it('keeps the speeds of the table on flat ground',()=>{const r=play('Start',()=>({x:-1,z:.4,run:true}),1.5);expect(r.m.speed).toBeCloseTo(TABLE.run,0)});
});
