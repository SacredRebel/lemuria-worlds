// Riding, the rules: getting on, walk, trot and gallop, stopping, getting off beside the horse. Pure; Life.tsx draws the
// horse and KitPlay.tsx the rider. Pattern: Skysea's stag (it turns toward the view) and the Black Mountain map's horse.
import {CLIMB,gradeFactor,type Move} from '../movement';

/** Metres and seconds. gain/brake: Skysea's stag. seat: how far the rider's feet are lifted; beside: where they get off. */
export const RIDE={walk:1.6,trot:4.4,gallop:9.5,gain:6.5,brake:11,seat:.77,eye:.92,back:2.8,mount:.6,beside:1.35,body:.8,/** How long it stands on the ground, for lying along a slope. */long:2.02};
type P={x:number;z:number};
/** x, z, yaw, v: the horse. t: 0 beside it … 1 in the saddle. foot: where the rider stood, or will stand. leaving: E was pressed. */
export type Ride=P&{id:number;yaw:number;v:number;t:number;foot:P&{yaw:number};leaving:boolean};
type Free=(x:number,z:number)=>boolean;

const near=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a)),smooth=(t:number)=>t*t*(3-2*t);
export const getOn=(horse:P&{id:number;yaw:number},at:P&{yaw:number}):Ride=>({...horse,v:0,t:0,foot:{x:at.x,z:at.z,yaw:at.yaw},leaving:false});
/** The free place beside the horse, the left side first, as riders do. */
function beside(r:Ride,ok:Free){for(const a of[Math.PI/2,-Math.PI/2,Math.PI*.8,-Math.PI*.8]){const x=r.x+Math.sin(r.yaw+a)*RIDE.beside,z=r.z+Math.cos(r.yaw+a)*RIDE.beside;if(ok(x,z))return{x,z,yaw:r.yaw}}return null}
/** null: no room to get off here. */
export const getOff=(r:Ride,ok:Free):Ride|null=>beside(r,ok)?{...r,leaving:true}:null;

/** One frame. null: the rider stands on the ground again. */
export function stepRide(r:Ride,m:Move,dt:number,ok:Free,height:(x:number,z:number)=>number):Ride|null{
 const q={...r};let left=Math.min(Math.max(dt,0),.25);
 while(left>1e-9){const h=Math.min(left,1/60);left-=h;
  if(q.leaving&&q.v===0){
   if(q.t===1){const foot=beside(q,ok);if(!foot){q.leaving=false;continue}q.foot=foot}
   q.t=Math.max(0,q.t-h/RIDE.mount);if(q.t===0)return null;continue}
  if(q.t<1){q.t=Math.min(1,q.t+h/RIDE.mount);continue}
  const len=q.leaving?0:Math.min(1,Math.hypot(m.x,m.z));let want=0;
  if(len>0){const off=near(Math.atan2(m.x,m.z)-q.yaw),rate=(3-1.25*Math.min(1,q.v/12))*h;q.yaw=near(q.yaw+Math.max(-rate,Math.min(rate,off)));
   want=(m.walk||m.crouch?RIDE.walk:m.sprint?RIDE.gallop:RIDE.trot)*len*Math.max(.3,Math.cos(off))}// a wide turn is ridden at a walk, never spun on the spot
  const sx=Math.sin(q.yaw),sz=Math.cos(q.yaw),grade=height(q.x+sx*.5,q.z+sz*.5)*2-height(q.x,q.z)*2;want*=gradeFactor(grade);
  q.v+=Math.max(-RIDE.brake*h,Math.min(RIDE.gain*h,want-q.v));if(want===0&&q.v<.02)q.v=0;
  const x=q.x+sx*q.v*h,z=q.z+sz*q.v*h,stuck=!ok(q.x,q.z),free=(a:number,b:number)=>(stuck||ok(a,b))&&height(a+sx*.5,b+sz*.5)-height(a,b)<CLIMB*.5;
  if(free(x,z)){q.x=x;q.z=z}
  else{const nx=free(x,q.z)&&Math.abs(sx)>.2?x:q.x,nz=nx===q.x&&free(q.x,z)&&Math.abs(sz)>.2?z:q.z,went=Math.hypot(nx-q.x,nz-q.z)/h;q.x=nx;q.z=nz;if(went<q.v*.55)q.v=Math.max(went,q.v-24*h);if(went<.01)q.v=0}
 }
 return q;
}
/** Where the rider is drawn: k eases from standing (0) to seated (1); up is the lift off the ground. */
export function rider(r:Ride){const k=smooth(r.t);return{x:r.foot.x+(r.x-r.foot.x)*k,z:r.foot.z+(r.z-r.foot.z)*k,yaw:r.foot.yaw+near(r.yaw-r.foot.yaw)*k,up:RIDE.seat*k+.3*Math.sin(Math.PI*k),k}}
/** How the horse lies where it stands now. */
export const tiltOf=(r:Ride,height:(x:number,z:number)=>number)=>lie(height,r.x,r.z,r.yaw,RIDE.long,RIDE.long*.35);
/** The place `up` metres along the back's own upright, for a body lying at `tilt` and heading `yaw`. */
export function lean(tilt:{x:number;z:number},yaw:number,up:number){
 const a=-Math.sin(tilt.z)*up,b=Math.cos(tilt.z)*up,c=b*Math.sin(tilt.x),s=Math.sin(yaw),k=Math.cos(yaw);return{x:a*k+c*s,y:b*Math.cos(tilt.x),z:c*k-a*s};
}
/** How a body `long` by `wide` metres lies on the ground at a heading: rotation about its own x and z ('YXZ'). */
export function lie(height:(x:number,z:number)=>number,x:number,z:number,yaw:number,long:number,wide:number){
 const s=Math.sin(yaw),c=Math.cos(yaw),a=long/2,b=wide/2;
 return{x:-Math.atan2(height(x+s*a,z+c*a)-height(x-s*a,z-c*a),long),z:Math.atan2(height(x+c*b,z-s*b)-height(x-c*b,z+s*b),wide)};
}
