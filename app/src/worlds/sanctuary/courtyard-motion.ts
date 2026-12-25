// Solo walking and the chase camera for the Sanctuary courtyard. Pure maths: no React, no three.js.
// Angles in radians. Camera yaw 0 looks north (-z) from behind the player; body yaw follows atan2(x, z).
import type {Collider,Point} from './sanctuary';
import {OUTDOORS,RUN_SPEED,SLICE,WALK_SPEED,MAX_FRAME,MAX_STEP} from './sanctuary-locomotion';
import {plots} from '../../game/garden-challenge';
import {sanctuaryBasin} from './sanctuary-movement';

/** Where the four gates and the temple stand. The gate positions are the ones WorldPortal uses. */
export const courtyardGatePlaces:readonly Point[]=[{x:-5,z:-4},{x:5,z:-4},{x:-5,z:4},{x:5,z:4}];
export const TEMPLE:Point={x:0,z:-4.8};
export const BODY=.28;
/** A press shorter than this is one whole step of 1 unit; anything longer stops when it is let go. */
export const HOLD_MS=120;
/** The most a single slow frame moves: 4 frames a second keep their pace, a longer freeze is not made up for in one leap. */
const CATCH_UP=.25;
const TAP_SPEED=3.4,LIMIT={x:8,z:7};
const ring=[[2.34,.97],[.97,2.34]].flatMap(([x,z])=>[-1,1].flatMap(a=>[-1,1].map(b=>({x:x*a,z:z*b}))));
/** Tall things: they stop the body and shorten the camera. */
export const tallColliders:Collider[]=[
 ...ring.map(c=>({kind:'circle' as const,x:TEMPLE.x+c.x,z:TEMPLE.z+c.z,r:.3})),
 ...courtyardGatePlaces.flatMap(g=>[-1,1].map(s=>({kind:'circle' as const,x:g.x+s*.88,z:g.z,r:.17}))),
];
/** Everything that stops the body. Beds, steps and gate discs are low enough to step on, so they are ground instead. */
export const solidColliders:Collider[]=[
 ...tallColliders,
 {kind:'circle',x:sanctuaryBasin.x,z:sanctuaryBasin.z,r:sanctuaryBasin.radius-.06},
 {kind:'circle',x:TEMPLE.x,z:TEMPLE.z,r:.83},
 ...[-1,1].flatMap(s=>[-2.2,1.2].map(z=>({kind:'circle' as const,x:s*2.3,z,r:.2}))),
 {kind:'circle',x:6.3,z:-2.6,r:.95},
 {kind:'box',x:-6.1,z:5.75,w:1.4,d:.5},
 ...[0,2.1,4.2].map(a=>({kind:'circle' as const,x:6.1+Math.cos(a)*.85,z:5.6+Math.sin(a)*.85,r:.2})),
];
/** Low, wide things the camera can look over. */
export const lowObjects=[{x:sanctuaryBasin.x,z:sanctuaryBasin.z,r:1.2},{x:6.3,z:-2.6,r:1.1}];
/** Share of the camera arm (0..1) that keeps a low object between player and camera below the picture instead of cut by its lower edge.
 *  `reach` is how far ahead of the camera the visible ground starts. */
export function armPastLowObjects(p:Point,offset:Point,reach:number,objects:readonly {x:number;z:number;r:number}[]=lowObjects):number{
 const arm=Math.hypot(offset.x,offset.z);if(!arm||!(reach>0))return 1;
 let best=arm;const ux=offset.x/arm,uz=offset.z/arm;
 for(const o of objects){
  const along=(o.x-p.x)*ux+(o.z-p.z)*uz,side=Math.abs((o.x-p.x)*uz-(o.z-p.z)*ux),near=along-o.r;
  // Beside it, in front of it, or far enough back to see all of it.
  if(side>o.r+.4||near<=0||arm-reach>=along+o.r)continue;
  const want=near+reach;if(want>=arm*.62)best=Math.min(best,want);
 }
 return best/arm;
}
const inBox=(p:Point,x:number,z:number,w:number,d:number)=>Math.abs(p.x-x)<w/2&&Math.abs(p.z-z)<d/2;
/** Height of the surface underfoot, so feet stand on steps, discs and beds instead of inside them. */
export function groundHeight(p:Point):number{
 const t=Math.hypot(p.x-TEMPLE.x,p.z-TEMPLE.z);
 if(t<3.01)return .34;
 if(t<3.23)return .2;
 if(courtyardGatePlaces.some(g=>Math.hypot(p.x-g.x,p.z-g.z)<.85))return .14;
 if(Math.hypot(p.x-6.1,p.z-5.6)<1.17)return .14;
 if(inBox(p,-6.4,-1.48,1.6,1.96)||plots.some(b=>inBox(p,b.x,b.z,.8,1.15)))return .26;
 if([-1,1].some(s=>inBox(p,-3.8+s*.75,1.2,.64,2.18)))return .23;
 return .03;
}
/** Keeps the body outside every solid thing, sliding along it. */
export function resolve(p:Point,solids:readonly Collider[]=solidColliders):Point{
 let {x,z}=p;
 for(let pass=0;pass<3;pass++)for(const c of solids){
  if(c.kind==='circle'){
   const dx=x-c.x,dz=z-c.z,d=Math.hypot(dx,dz),need=c.r+BODY;
   if(d<need){const k=d>1e-6?need/d:0;x=c.x+(k?dx*k:need);z=c.z+dz*k}
  }else{
   const nx=Math.max(c.x-c.w/2,Math.min(x,c.x+c.w/2)),nz=Math.max(c.z-c.d/2,Math.min(z,c.z+c.d/2));
   const dx=x-nx,dz=z-nz,d=Math.hypot(dx,dz);
   if(d===0){const px=c.w/2+BODY-Math.abs(x-c.x),pz=c.d/2+BODY-Math.abs(z-c.z);if(px<pz)x+=x<c.x?-px:px;else z+=z<c.z?-pz:pz}
   else if(d<BODY){x=nx+dx/d*BODY;z=nz+dz/d*BODY}
  }
 }
 return {x:Math.max(-LIMIT.x,Math.min(LIMIT.x,x)),z:Math.max(-LIMIT.z,Math.min(LIMIT.z,z))};
}
export type Motion={x:number;y:number;z:number;vx:number;vz:number;yaw:number;speed:number;path:Point[];stuck:number;/** Replaces the fixed solids, e.g. with people standing about. */solids?:readonly Collider[];/** A place of its own on flat ground: how far a body gets from one point towards another. */go?:Go;/** Where the camera looks, as a yaw. */view?:number};
export type Go=(from:Point,to:Point)=>Point;
/** A world's own step (which stays put when something is in the way) as a walk that slides along walls. */
export const sliding=(step:(p:Point,x:number,z:number)=>Point):Go=>(from,to)=>{
 const x=to.x-from.x,z=to.z-from.z,still=(q:Point)=>q.x===from.x&&q.z===from.z;
 const both=step(from,x,z);if(!still(both))return both;
 const side=step(from,x,0);return still(side)?step(from,0,z):side;
};
const reach=(m:Motion,from:Point,to:Point)=>m.go?m.go(from,to):resolve(to,m.solids);
const ground=(m:Motion)=>m.go?0:groundHeight(m);
export const restingMotion=(p:Point,go?:Go):Motion=>{const q=go?p:resolve(p);return {x:q.x,z:q.z,y:go?0:groundHeight(q),vx:0,vz:0,yaw:Math.PI,speed:0,path:[],stuck:0,...(go?{go}:{})}};
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
/** Turns a stick or pad direction (z -1 = forward) into world space for a camera at this yaw. */
export const cameraRelative=(x:number,z:number,yaw:number):Point=>({x:x*Math.cos(yaw)+z*Math.sin(yaw),z:-x*Math.sin(yaw)+z*Math.cos(yaw)});
/** Which quarter turn the camera is nearest to, with some give so labels do not flicker at 45 degrees. */
export function quarterOf(yaw:number,current:number):number{
 return Math.abs(wrap(yaw-current*Math.PI/2))<Math.PI*.3?current:((Math.round(yaw/(Math.PI/2))%4)+4)%4;
}
/** One whole step in a compass direction, added after any steps still being walked. Returns where it ends. */
export function addStep(m:Motion,x:number,z:number,from:Point=m.path[m.path.length-1]??m):Point{
 const to=reach(m,from,{x:from.x+x,z:from.z+z});m.path.push(to);return to;
}
/** A direction is let go. Held, the body stops; only tapped, it finishes one whole step from where the tap began. */
export function letGo(m:Motion,h:{x:number;z:number;since:number;from:Point;/** Pictures drawn meanwhile; none yet when missing. */frames?:number},now:number):Point|null{
 // A few pictures as well as time: on a slow computer a quick tap outlasts HOLD_MS.
 if(now-h.since>=HOLD_MS&&(h.frames??0)>=4)return null;
 const d=cameraRelative(h.x,h.z,m.view??0);
 if((m.x-h.from.x)*d.x+(m.z-h.from.z)*d.z>=1)return null;// already a step further: never back
 return addStep(m,d.x,d.z,h.from);
}
/** Advances the walker by real time; slow frames are cut into slices, a stall never teleports. Mutates `m`. */
export function advance(m:Motion,input:{x:number;z:number;run:boolean},dt:number){
 let left=Number.isFinite(dt)&&dt>0?(dt>MAX_FRAME?MAX_STEP:Math.min(dt,CATCH_UP)):0;
 while(left>1e-9){const t=Math.min(left,SLICE);slice(m,input,t);left-=t}
}
function slice(m:Motion,input:{x:number;z:number;run:boolean},t:number){
 const length=Math.hypot(input.x,input.z);let dx=0,dz=0;
 if(length>.05){
  m.path.length=0;
  const top=(input.run?RUN_SPEED:WALK_SPEED)*Math.min(1,length);dx=input.x/length*top;dz=input.z/length*top;
 }else if(m.path.length){
  const to=m.path[0],d=Math.hypot(to.x-m.x,to.z-m.z);
  if(d<=Math.max(.015,m.speed*t)){m.path.shift();m.stuck=0;const q=reach(m,m,to);m.x=q.x;m.z=q.z;if(!m.path.length){m.vx=m.vz=m.speed=0;return}}
  else{const top=Math.min(m.path.length>2?RUN_SPEED:TAP_SPEED,m.path.length>1?RUN_SPEED:Math.sqrt(2*OUTDOORS.brake*d));dx=(to.x-m.x)/d*top;dz=(to.z-m.z)/d*top}
 }
 const ex=dx-m.vx,ez=dz-m.vz,change=Math.hypot(ex,ez),limit=(dx||dz?OUTDOORS.accelerate*(m.path.length?2:1):OUTDOORS.brake)*t,k=change>limit?limit/change:1;
 m.vx+=ex*k;m.vz+=ez*k;
 const want={x:m.x+m.vx*t,z:m.z+m.vz*t},got=reach(m,m,want);
 // What a wall takes away is taken from the speed too, so feet do not run on the spot.
 if(Math.hypot(got.x-want.x,got.z-want.z)>1e-5){m.vx=(got.x-m.x)/t;m.vz=(got.z-m.z)/t}
 m.x=got.x;m.z=got.z;m.speed=Math.hypot(m.vx,m.vz);
 if(m.path.length){m.stuck=m.speed<.25?m.stuck+t:0;if(m.stuck>.35){m.path.length=0;m.stuck=0}}
 if(m.speed>.2)m.yaw+=wrap(Math.atan2(m.vx,m.vz)-m.yaw)*(1-Math.exp(-11*t));
 m.y+=(ground(m)-m.y)*(1-Math.exp(-14*t));
}
/** The view comes round behind the player: only ever because that view was chosen. */
export function comeBehind(yaw:number,m:{yaw:number},dt:number):number{return wrap(yaw+wrap(m.yaw+Math.PI-yaw)*(1-Math.exp(-9*dt)))}
