import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {readInteraction} from '../src/worlds/residences/residence-walk';
import {standing,type Land} from '../src/worlds/living-earth/movement';
import {toWorld,type Placed} from '../src/worlds/living-earth/terrain';
import {outdoors,placeHouse,roomOf,shut,type Walker} from '../src/worlds/living-earth/world-walk';
import {aim,fromRig,headingOf,LEAP,rigOffset,rigOver,roomStep,turned} from '../src/worlds/living-earth/xr-walk';

const flat:Land={height:()=>0,slope:()=>({x:0,z:0}),ready:(x,z)=>Math.hypot(x,z)<200,solids:()=>[]};
const about=(yaw:number,pitch=0)=>{const a=yaw/2,b=pitch/2;return{x:Math.cos(a)*Math.sin(b),y:Math.sin(a)*Math.cos(b),z:-Math.sin(a)*Math.sin(b),w:Math.cos(a)*Math.cos(b)}};
const turnOf=(a:number,b:number)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
/** Down and forward along a heading. */
const throwAt=(yaw:number,down=.6)=>({x:-Math.sin(yaw),y:-down,z:-Math.cos(yaw)});
const at:Placed={id:'b115',model:'village-03-shop-row',name:'Shop Row',folder:'village',district:'x',basis:'concept',x:40,z:-25,yaw:.7,w:20,d:14,pad:2};
const row=(()=>{const g=readFileSync(join(process.cwd(),'../assets/export/worlds/village/village-03-shop-row.glb'));return placeHouse(at,readInteraction(JSON.parse(g.toString('utf8',20,20+g.readUInt32LE(12))))!)})();
const level:Land={...flat,height:()=>2};

describe('Living Earth in a headset: the rig',()=>{
 it('stands the tracked head over the body, whichever way the room is turned',()=>{for(const yaw of[0,.7,-2.4,3.1]){const r=rigOver({x:12,y:3,z:-40},{x:.6,z:-.9},yaw),h=fromRig(r,{x:.6,y:1.7,z:-.9});expect(h.x).toBeCloseTo(12);expect(h.z).toBeCloseTo(-40);expect(h.y).toBeCloseTo(4.7)}});
 it('is undone exactly by the reference-space offset',()=>{const r=rigOver({x:-780,y:128,z:1030},{x:.4,z:1.1},1.9),o=rigOffset(r),yaw=2*Math.atan2(o.orientation.y,o.orientation.w),p={x:.3,y:1.6,z:-.2},w=fromRig(r,p),back=toWorld(w,{x:o.position.x,z:o.position.z,yaw});expect(back.x).toBeCloseTo(p.x);expect(back.z).toBeCloseTo(p.z);expect(w.y+o.position.y).toBeCloseTo(p.y)});
 it('reads the heading, also when looking steeply down or up',()=>{for(const yaw of[0,1.2,-2.9])for(const pitch of[0,.8,-.8,-1.55,1.55])expect(turnOf(headingOf(about(yaw,pitch)),yaw)).toBeLessThan(.02)});
 it('turns a pointing direction with the room',()=>{const d=turned(Math.PI/2,{x:0,y:-.5,z:-1});expect(d.x).toBeCloseTo(-1);expect(d.z).toBeCloseTo(0);expect(d.y).toBe(-.5)});
});

describe('Living Earth in a headset: steps in the real room',()=>{
 it('move the player the same distance on open ground, and follow the slope',()=>{const hill:Land={...flat,height:(x)=>x*.3};const w=roomStep(hill,[],outdoors(standing(0,0,0)),.4,.3);expect(w.body.x).toBeCloseTo(.4);expect(w.body.z).toBeCloseTo(.3);expect(w.body.y).toBeCloseTo(.12)});
 it('stop at a cliff, a trunk, land that has not arrived and a building that has not arrived',()=>{
  const cliff:Land={...flat,height:x=>x>1?9:0};let w:Walker=outdoors(standing(0,0,0));for(let i=0;i<30;i++)w=roomStep(cliff,[],w,.1,0);expect(w.body.x).toBeLessThan(1.01);
  const tree:Land={...flat,solids:()=>[{x:1,z:0,r:.4}]};w=outdoors(standing(0,0,0));for(let i=0;i<30;i++)w=roomStep(tree,[],w,.1,0);expect(Math.hypot(w.body.x-1,w.body.z)).toBeGreaterThan(.74);
  w=outdoors(standing(199.9,0,0));expect(roomStep(flat,[],w,.4,0).body.x).toBeCloseTo(199.9);
  shut.set('x',{...at,x:2,z:0,w:2,d:2,yaw:0});try{w=outdoors(standing(0,0,0));for(let i=0;i<30;i++)w=roomStep(flat,[],w,.1,0);expect(w.body.x).toBeLessThan(1.01)}finally{shut.delete('x')}
 });
 it('ignore a tracking jump and broken numbers',()=>{const w=outdoors(standing(3,0,3));expect(roomStep(flat,[],w,LEAP+.1,0)).toBe(w);expect(roomStep(flat,[],w,NaN,0)).toBe(w)});
 it('go in through the shop door and never through its wall',()=>{
  const out=toWorld({x:0,z:11},at);let w:Walker=outdoors(standing(out.x,2,out.z));const d=toWorld({x:0,z:-.1},{x:0,z:0,yaw:at.yaw});for(let i=0;i<80;i++)w=roomStep(level,[row],w,d.x,d.z);expect(w.inside?.house).toBe('b115');
  const s=toWorld({x:.1,z:0},{x:0,z:0,yaw:at.yaw});for(let i=0;i<400;i++)w=roomStep(level,[row],w,s.x,s.z);expect(w.inside?.house).toBe('b115');expect(w.body.x).not.toBeNaN();
 });
});

describe('Living Earth in a headset: the teleport arc',()=>{
 it('lands ahead on open land, facing the way it went, within reach',()=>{const w=outdoors(standing(0,0,0)),a=aim(flat,[],w,{x:0,y:1.3,z:0},throwAt(0,.2));expect(a.hit).not.toBeNull();expect(a.to!.body.z).toBeLessThan(-3);const far=aim(flat,[],w,{x:0,y:1.3,z:0},{x:0,y:1,z:-1});expect(Math.abs(far.hit!.z)).toBeLessThan(12.5);expect(a.path[0].y).toBe(1.3)});
 it('comes down on the hill itself, not on a flat floor under it',()=>{const hill:Land={...flat,height:(_,z)=>-z*.3},a=aim(hill,[],outdoors(standing(0,0,0)),{x:0,y:1.3,z:0},throwAt(0,.1));expect(a.hit!.y).toBeCloseTo(-a.hit!.z*.3,2);expect(a.to!.body.y).toBeCloseTo(a.hit!.y,2)});
 it('refuses steep ground, land that has not arrived, a trunk, and a throw at the sky that never lands in time',()=>{
  const w=outdoors(standing(0,0,0));expect(aim({...flat,slope:()=>({x:1.4,z:0})},[],w,{x:0,y:1.3,z:0},throwAt(0)).to).toBeNull();
  expect(aim({...flat,ready:()=>false},[],w,{x:0,y:1.3,z:0},throwAt(0)).to).toBeNull();
  const a=aim(flat,[],w,{x:0,y:1.3,z:0},throwAt(0));expect(aim({...flat,solids:()=>[{x:a.hit!.x,z:a.hit!.z,r:1}]},[],w,{x:0,y:1.3,z:0},throwAt(0)).to).toBeNull();
  expect(aim({...flat,height:()=>-90},[],w,{x:0,y:1.3,z:0},{x:0,y:1,z:0}).hit).toBeNull();expect(aim(flat,[],w,{x:0,y:NaN,z:0},throwAt(0)).to).toBeNull();
 });
 it('goes through the open front door, but not through a wall',()=>{
  const start=toWorld({x:0,z:9},at),b=standing(start.x,2,start.z);const hand={x:b.x,y:3.3,z:b.z};
  let inside:Walker|null=null;for(let d=1.2;d>.05;d-=.05){const a=aim(level,[row],outdoors(b),hand,throwAt(at.yaw,d));if(a.to?.inside){inside=a.to;break}}expect(inside?.inside?.house).toBe('b115');
  const side=toWorld({x:-16,z:0},at),q=standing(side.x,2,side.z);for(let d=1.2;d>.05;d-=.05){const a=aim(level,[row],outdoors(q),{x:q.x,y:3.3,z:q.z},throwAt(at.yaw-Math.PI/2,d));const room=a.to&&roomOf(a.to,[row])?.room;if(room)expect(['court','terrace']).toContain(room.use)}
 });
 it('climbs the stairs by teleports alone, one storey up, and comes back down',()=>{
  const s=row.ix.stairs[0],foot=toWorld({x:s.bottom[0],z:s.bottom[2]},at),run=toWorld({x:s.top[0]-s.bottom[0],z:s.top[2]-s.bottom[2]},{x:0,z:0,yaw:at.yaw}),up=Math.atan2(-run.x,-run.z);
  const go=(w:Walker,yaw:number)=>{let best:Walker|null=null,far=.2;for(let d=2.5;d>-.9;d-=.05){const a=aim(level,[row],w,{x:w.body.x,y:w.body.y+1.3,z:w.body.z},throwAt(yaw,d));if(a.to){const g=Math.hypot(a.to.body.x-w.body.x,a.to.body.z-w.body.z);if(g>far){far=g;best=a.to}}}return best};
  // Stand at the stair's foot as someone who walked in.
  let w:Walker={body:standing(foot.x,2+s.bottom[1],foot.z),inside:{house:'b115',walk:{level:0,loco:{position:{x:s.bottom[0],z:s.bottom[2]},velocity:{x:0,z:0},gait:'idle'}},lift:0}};
  for(let i=0;i<8&&w.inside?.walk.level===0;i++)w=go(w,up)??w;expect(w.inside?.walk.level).toBe(1);expect(w.body.y).toBeGreaterThan(2+s.top[1]*.8);
  for(let i=0;i<8&&w.inside?.walk.level===1;i++)w=go(w,up+Math.PI)??w;expect(w.inside?.walk.level).toBe(0);
 });
});
