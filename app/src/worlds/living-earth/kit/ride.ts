// Riding, the rules: getting on, walk, trot and gallop, stopping, getting off beside the horse. Pure; Life.tsx draws the
// horse and KitPlay.tsx the rider. Pattern: Skysea's stag (it turns toward the view) and the Black Mountain map's horse.
import {CLIMB,gradeFactor,type Move} from '../movement';

/** Metres and seconds. gain/brake: Skysea's stag. seat: how far the rider's feet are lifted; beside: where they get off. */
export const RIDE={walk:1.6,trot:4.4,gallop:9.5,gain:6.5,brake:11,/** Turning, radians a second at a stand and at a gallop, how softly it begins, and how fast the view comes round behind. Tried out in Godot 4.7 on a slalom ridden by a slow thumb. */turn:2.4,wide:1.5,soft:10,behind:.8,seat:.77,eye:.92,back:2.8,mount:.6,beside:1.35,body:.8,/** How long it stands on the ground, for lying along a slope. */long:2.02};
type P={x:number;z:number};
/** x, z, yaw, v, w: the horse, w how fast it turns. t: 0 beside it … 1 in the saddle. foot: where the rider stood, or will stand. leaving: E was pressed. */
export type Ride=P&{id:number;yaw:number;v:number;w:number;t:number;foot:P&{yaw:number};leaving:boolean;/** Getting off to the right: the view stands on that side. */right?:boolean};
type Free=(x:number,z:number)=>boolean;

const near=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a)),smooth=(t:number)=>t*t*(3-2*t);
export const getOn=(horse:P&{id:number;yaw:number},at:P&{yaw:number}):Ride=>({...horse,v:0,w:0,t:0,foot:{x:at.x,z:at.z,yaw:at.yaw},leaving:false});
/** The free place beside the horse, the left side first, as riders do. */
function beside(r:Ride,ok:Free){for(const b of[Math.PI/2,-Math.PI/2,Math.PI*.8,-Math.PI*.8]){const a=r.right?-b:b,x=r.x+Math.sin(r.yaw+a)*RIDE.beside,z=r.z+Math.cos(r.yaw+a)*RIDE.beside;if(ok(x,z))return{x,z,yaw:r.yaw}}return null}
/** null: no room to get off here. view: the yaw of the view; seen from the right, the rider comes down on the right, not hidden behind the horse. */
export const getOff=(r:Ride,ok:Free,view=r.yaw+Math.PI):Ride|null=>{const q={...r,right:Math.sin(view-r.yaw)<-.3};return beside(q,ok)?{...q,leaving:true}:null};

/** Radians to put on the view's yaw: it comes round behind the horse while the thumb points ahead, and stays when it calls the horse back. */
export const comeBehind=(r:Ride,view:number,stick:P,dt:number)=>Math.max(-1.2,Math.min(1.2,near(r.yaw+Math.PI-view)))*RIDE.behind*Math.max(0,-stick.z)*Math.min(1,r.v/RIDE.walk)*dt;

/** One frame. null: the rider stands on the ground again. */
export function stepRide(r:Ride,m:Move,dt:number,ok:Free,height:(x:number,z:number)=>number):Ride|null{
 const q={...r};let left=Math.min(Math.max(dt,0),.25);
 /** Metres of open ground along a heading, up to `far`. */
 const open=(a:number,far:number)=>{const s=Math.sin(a)*.5,c=Math.cos(a)*.5;let x=q.x,z=q.z,y=height(x,z);for(let d=0;d<far;d+=.5){x+=s;z+=c;const up=height(x,z);if(!ok(x,z)||up-y>=CLIMB*.5)return d;y=up}return far};
 // It sees what stands in its way and goes round it, on the side it already leans to; where there is no way round it brakes in time.
 // Looked up once a picture, not in every small step: a long picture is the last one to have time for it.
 const len=q.leaving?0:Math.min(1,Math.hypot(m.x,m.z)),blind=!len||!ok(q.x,q.z),far=.5+q.v*.25+q.v*q.v/RIDE.brake*.6+q.v*left;let to=Math.atan2(m.x,m.z),clear=Infinity;
 if(!blind){const side=near(q.yaw-to)<0?-1:1;for(const a of[0,.3,-.3,.6,-.6,.9,-.9])if(open(to+a*side,far)>=far){to+=a*side;break}clear=open(q.yaw,far);if(clear>=far)clear=Infinity}
 // Getting on and off goes on by three small steps a picture at most: one that comes late makes it last longer, it never leaps.
 let climb=3;
 while(left>1e-9){const h=Math.min(left,1/60);left-=h;
  if(q.leaving&&q.v===0){q.w=0;
   if(q.t===1){const foot=beside(q,ok);if(!foot){q.leaving=false;continue}q.foot=foot}
   if(!climb--)break;q.t=Math.max(0,q.t-h/RIDE.mount);if(q.t===0)return null;continue}
  if(q.t<1){if(!climb--)break;q.t=Math.min(1,q.t+h/RIDE.mount);continue}
  let want=0,spin=0;
  if(len>0){
   const off=near(to-q.yaw),top=RIDE.turn+(RIDE.wide-RIDE.turn)*Math.min(1,q.v/RIDE.gallop);spin=Math.max(-top,Math.min(top,off*5));
   want=(m.walk||m.crouch?RIDE.walk:m.sprint?RIDE.gallop:RIDE.trot)*len*Math.max(.3,Math.cos(off))}// a wide turn is ridden at a walk, never spun on the spot
  q.w+=(spin-q.w)*(1-Math.exp(-RIDE.soft*h));q.yaw=near(q.yaw+q.w*h);
  const sx=Math.sin(q.yaw),sz=Math.cos(q.yaw),grade=height(q.x+sx*.5,q.z+sz*.5)*2-height(q.x,q.z)*2;want*=gradeFactor(grade);
  if(want>0&&clear<Infinity){want=Math.min(want,Math.sqrt(1.6*RIDE.brake*Math.max(0,clear-.25)));clear-=q.v*h}
  q.v+=Math.max(-RIDE.brake*h,Math.min(RIDE.gain*h,want-q.v));if(want===0&&q.v<.02)q.v=0;
  const x=q.x+sx*q.v*h,z=q.z+sz*q.v*h,stuck=blind&&!ok(q.x,q.z),free=(a:number,b:number)=>(stuck||ok(a,b))&&height(a+sx*.5,b+sz*.5)-height(a,b)<CLIMB*.5;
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
