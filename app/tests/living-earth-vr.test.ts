import {describe,expect,it} from 'vitest';
import {standing,type Land} from '../src/worlds/living-earth/movement';
import {dash,follow,heading,inHeadset,onCard,REACH,throwArc,toLand,turned,unrig} from '../src/worlds/living-earth/vr';
import {outdoors} from '../src/worlds/living-earth/world-walk';

const flat=(o:Partial<Land>={}):Land=>({height:()=>0,slope:()=>({x:0,z:0}),ready:()=>true,solids:()=>[],...o});
const at=(x=0,z=0)=>outdoors(standing(x,0,z));
const quat=(yaw:number,pitch=0)=>{const a=Math.sin(yaw/2),b=Math.cos(yaw/2),c=Math.sin(pitch/2),d=Math.cos(pitch/2);return{x:b*c,y:a*d,z:-a*c,w:b*d}};

describe('Living Earth in a headset',()=>{
 it('lays the room on the land and takes it back',()=>{
  const rig={x:120,y:14,z:-60,yaw:.7},p={x:.4,y:1.6,z:-.3},w=toLand(rig,p),back=toLand(unrig(rig),w);
  for(const k of['x','y','z'] as const)expect(back[k]).toBeCloseTo(p[k],6);
  expect(turned({x:0,z:-1},Math.PI/2).x).toBeCloseTo(-1);// a positive yaw turns left
 });
 it('reads which way a head looks, and keeps the last when it looks straight down',()=>{
  for(const yaw of[-2.5,-.4,0,1.2,3])expect(heading(quat(yaw,-.6))).toBeCloseTo(yaw,5);
  expect(heading(quat(1,-Math.PI/2),.33)).toBe(.33);
 });
 it('teleports by walking there: reach is bounded, trunks stop it, the walker ends at rest',()=>{
  const free=dash(flat(),[],at(),{x:6,z:-4});expect(Math.hypot(free.body.x-6,free.body.z+4)).toBeLessThan(.2);expect(free.body.vx).toBe(0);
  const far=dash(flat(),[],at(),{x:0,z:-50});expect(-far.body.z).toBeGreaterThan(REACH-.3);expect(-far.body.z).toBeLessThan(REACH+.1);
  const wall=flat({solids:()=>[{x:0,z:-5,r:3}]}),held=dash(wall,[],at(),{x:0,z:-9});expect(held.body.z).toBeGreaterThan(-2);
  expect(dash(flat({ready:(_,z)=>z>-3}),[],at(),{x:0,z:-8}).body.z).toBeGreaterThan(-3.01);
  expect(dash(flat(),[],at(),{x:NaN,z:0}).body.x).toBe(0);
 });
 it('follows steps taken in the room, closely, and keeps the speed of a thumbstick push',()=>{
  const w=at();w.body.vx=2;const b=follow(flat(),[],w,{x:.12,z:-.2}).body;expect(Math.hypot(b.x-.12,b.z+.2)).toBeLessThan(.03);expect(b.vx).toBe(2);
  const held=follow(flat({solids:()=>[{x:0,z:-1,r:.6}]}),[],at(),{x:0,z:-.5}).body;expect(held.z).toBeGreaterThan(-.1);
 });
 it('throws an arc that lands on the ground, or nowhere',()=>{
  const {hit,path}=throwArc({x:0,y:1.3,z:0},{x:0,y:0,z:-1},()=>0);expect(hit!.y).toBe(0);expect(-hit!.z).toBeGreaterThan(4);expect(path.length).toBeLessThanOrEqual(49);
  expect(throwArc({x:0,y:1.3,z:0},{x:0,y:1,z:-.2},()=>-60).hit).toBeNull();
 });
 it('hits the card only from its front and inside its edges',()=>{
  const card={x:0,y:1,z:-1,yaw:0,tip:0},half={w:.3,h:.1},from={x:0,y:1,z:0};
  expect(onCard(from,{x:0,y:0,z:-1},card,half)).toEqual({x:0,y:0});expect(onCard(from,{x:.5,y:0,z:-1},card,half)).toBeNull();expect(onCard(from,{x:0,y:0,z:1},card,half)).toBeNull();
  const tipped={...card,y:.48,tip:-.42},aim={x:0,y:-.52,z:-1};expect(onCard(from,aim,tipped,half)).not.toBeNull();
 });
 it('knows a headset browser',()=>{expect(inHeadset('Mozilla/5.0 (Linux; Android 14; Quest 3) OculusBrowser/38')).toBe(true);expect(inHeadset('Mozilla/5.0 (Windows NT 10.0) Chrome/140')).toBe(false)});
});
