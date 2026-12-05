import {describe,it,expect} from 'vitest';
import manifest from '../src/worlds/sanctuary/data/manifest.json';
import {canWalk,walk,type SanctuaryManifest} from '../src/worlds/sanctuary/sanctuary';
import {horizontalSurface,teleportDestination,teleportOffset,TABLETOP_SCALE,trackedWalk} from '../src/worlds/sanctuary/sanctuary-xr';
const m=manifest as SanctuaryManifest;
describe('sanctuary spatial pilot',()=>{
 it('reuses a valid asset spawn and blocks water and out of bounds',()=>{expect(canWalk(m,m.spawn)).toBe(true);expect(canWalk(m,{x:20,z:0})).toBe(false);expect(canWalk(m,{x:100,z:0})).toBe(false);expect(walk(m,{x:14,z:0},6,0).x).toBeLessThan(15)});
 it('only accepts finite, approximately horizontal hits',()=>{const a=[1,0,0,0,0,1,0,0,0,0,1,0,1,0,-1,1];expect(horizontalSurface(a)).toBe(true);a[5]=0;expect(horizontalSurface(a)).toBe(false);a[5]=1;a[12]=NaN;expect(horizontalSurface(a)).toBe(false);expect(TABLETOP_SCALE).toBeCloseTo(1/65)});
 it('maps a ray into the world, respects colliders and range',()=>{const o={x:0,y:1.6,z:0},d={x:0,y:-.8,z:-1},offset={x:0,z:-27};expect(teleportDestination(m,o,d,offset)).toEqual({x:0,z:25});expect(teleportDestination(m,o,{x:0,y:1,z:0},offset)).toBeNull();expect(teleportDestination(m,o,{x:0,y:-.1,z:-1},offset)).toBeNull();expect(teleportDestination(m,{x:20,y:2,z:0},{x:0,y:-1,z:0},{x:0,z:0})).toBeNull();expect(teleportDestination(m,{x:0,y:2,z:0},{x:0,y:-1,z:0},{x:0,z:100})).toBeNull()});
 it('preserves physical head offset when teleporting',()=>{expect(teleportOffset({x:4,z:7},{x:.5,z:-.2})).toEqual({x:-3.5,z:-7.2})});
});

describe('tracking comfort and placement',()=>{it('rejects malformed surface transforms',()=>{const a=[1,0,0,0,0,1,0,0,0,0,1,0,1,0,-1,1];a[4]=2;expect(horizontalSurface(a)).toBe(false);a[4]=0;a[15]=2;expect(horizontalSurface(a)).toBe(false)});it('reanchors a tracking jump without moving the virtual avatar',()=>{const p={x:0,z:8};const r=trackedWalk(m,p,{x:4,z:0},{x:0,z:-8});expect(r.position).toEqual(p);expect(r.offset).toEqual({x:4,z:-8});expect(r.corrected).toBe(true)});it('clamps physical tracking against the pond collision',()=>{const p={x:14,z:0};const r=trackedWalk(m,p,{x:1,z:0},{x:-14,z:0});expect(canWalk(m,r.position)).toBe(true);expect(r.position.x).toBeLessThan(14.31);expect(r.corrected).toBe(true)});it('preserves a small clear tracked step',()=>{const r=trackedWalk(m,{x:0,z:8},{x:.2,z:0},{x:0,z:-8});expect(r.position.x).toBeCloseTo(.2);expect(r.corrected).toBe(false)})});

import {applyGesture,pinchTwist,stageOffset} from '../src/worlds/sanctuary/sanctuary-xr';
import {composeYaw,IDENTITY_YAW,SEATED_LIFT,toYawRigid,turnAroundHead} from '../src/shared/spatial/xr-comfort';
// A rigid pose: rotation about Y by `yaw`, then tilt about X by `tilt`, translated.
function pose(yaw:number,tilt=0,t=[0,0,0]){const cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
 // columns of Ry*Rx
 return [cy,0,-sy,0, sy*st,ct,cy*st,0, sy*ct,-st,cy*ct,0, t[0],t[1],t[2],1]}
describe('L-07 surface placement',()=>{
 it('accepts rigid level surfaces at any heading and small tilt',()=>{expect(horizontalSurface(pose(1.2,0,[.3,-.9,-1.4]))).toBe(true);expect(horizontalSurface(pose(-2.5,.3))).toBe(true)});
 it('rejects walls, ceilings, scale, shear and mirroring',()=>{
  expect(horizontalSurface(pose(0,Math.PI/2))).toBe(false);expect(horizontalSurface(pose(0,Math.PI))).toBe(false);expect(horizontalSurface(pose(0,.6))).toBe(false);
  const scaled=pose(.4);for(let i=0;i<3;i++)scaled[i]*=1.5;expect(horizontalSurface(scaled)).toBe(false);
  const sheared=pose(0);sheared[4]=.3;sheared[5]=Math.sqrt(1-.09);expect(horizontalSurface(sheared)).toBe(false);
  const mirrored=pose(0);mirrored[8]=0;mirrored[10]=-1;expect(horizontalSurface(mirrored)).toBe(false);
  expect(horizontalSurface(pose(0).slice(0,15))).toBe(false);
 });
});
describe('L-07 AR gestures',()=>{
 const a={x:-.2,y:0},b={x:.2,y:0};
 it('spread scales up, pinch scales down, within a per-frame cap',()=>{expect(pinchTwist([a,b],[{x:-.3,y:0},{x:.3,y:0}])!.scale).toBeCloseTo(1.25);expect(pinchTwist([a,b],[{x:-.19,y:0},{x:.19,y:0}])!.scale).toBeCloseTo(.95);expect(pinchTwist([a,b],[{x:-.2,y:0},{x:.2005,y:0}])!.scale).toBe(1)});
 it('twist rotates and wraps across ±180°',()=>{const r=pinchTwist([a,b],[{x:-.2*Math.cos(.1),y:-.2*Math.sin(.1)},{x:.2*Math.cos(.1),y:.2*Math.sin(.1)}])!;expect(r.yaw).toBeCloseTo(-.1*180/Math.PI,5);expect(r.scale).toBe(1);expect(applyGesture({scale:1,yaw:175},{scale:1,yaw:10},.5,2).yaw).toBeCloseTo(-175)});
 it('rejects unusable input and clamps scale',()=>{expect(pinchTwist([a,a],[a,b])).toBeNull();expect(pinchTwist([a,b],[{x:NaN,y:0},b])).toBeNull();expect(applyGesture({scale:.034,yaw:0},{scale:1.25,yaw:0},.008,.035).scale).toBe(.035);expect(applyGesture({scale:.01,yaw:0},{scale:NaN,yaw:0},.008,.035).scale).toBe(.01)});
});
describe('L-07 reference space offsets',()=>{
 // WebXR expresses poses in an offset space by the inverse of the origin offset.
 function inverseApply(o:NonNullable<ReturnType<typeof stageOffset>>,p:{x:number;y:number;z:number}){const t=2*Math.atan2(o.orientation.y,o.orientation.w),c=Math.cos(-t),s=Math.sin(-t);const x=p.x-o.position.x,z=p.z-o.position.z;return{x:x*c+z*s,y:p.y-o.position.y,z:-x*s+z*c}}
 it('seated mode raises the eye point without moving it horizontally',()=>{const o=stageOffset(IDENTITY_YAW,true)!;const e=inverseApply(o,{x:.3,y:1.2,z:-.4});expect(e.y).toBeCloseTo(1.2+SEATED_LIFT);expect(e.x).toBeCloseTo(.3);expect(stageOffset(IDENTITY_YAW,false)!.position.y).toBe(0)});
 it('a sequence of snap turns keeps the head where it was in the composed space',()=>{
  let turn=IDENTITY_YAW;const physical={x:.8,y:1.6,z:-.5};
  for(const deg of [30,30,-45,15]){const before=inverseApply(stageOffset(turn,true)!,physical);turn=composeYaw(turn,toYawRigid(turnAroundHead(before,deg)!));const after=inverseApply(stageOffset(turn,true)!,physical);expect(after.x).toBeCloseTo(before.x,9);expect(after.z).toBeCloseTo(before.z,9)}
  expect(turn.yaw*180/Math.PI).toBeCloseTo(30);expect(stageOffset({x:NaN,z:0,yaw:0},false)).toBeNull();
 });
});
