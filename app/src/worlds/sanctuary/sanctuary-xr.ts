import {canWalk,walk,type Point,type SanctuaryManifest} from './sanctuary';
import {fromYawRigid,SEATED_LIFT,type RigidOffset,type YawRigid} from '../../shared/spatial/xr-comfort';
export const TABLETOP_SCALE=1/65;

/**
 * Accepts a hit-test pose only if it is a rigid transform (orthonormal, right-handed, affine) whose
 * up axis points within ~32° of vertical. Scaled, sheared, mirrored or wall/ceiling poses are rejected.
 */
export function horizontalSurface(matrix:ArrayLike<number>){
 if(matrix.length!==16)return false;const m=Array.from(matrix);if(!m.every(Number.isFinite))return false;
 if(Math.abs(m[3])+Math.abs(m[7])+Math.abs(m[11])+Math.abs(m[15]-1)>=.01)return false;
 const col=(i:number)=>[m[i*4],m[i*4+1],m[i*4+2]];const [x,y,z]=[col(0),col(1),col(2)];
 const dot=(a:number[],b:number[])=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 if([x,y,z].some(c=>Math.abs(Math.hypot(c[0],c[1],c[2])-1)>=.02))return false;
 if(Math.abs(dot(x,y))>=.02||Math.abs(dot(y,z))>=.02||Math.abs(dot(x,z))>=.02)return false;
 const cross=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
 if(dot(cross,z)<=0)return false;
 return y[1]>=.85&&y[1]<=1.001;
}
export function teleportDestination(m:SanctuaryManifest,origin:{x:number;y:number;z:number},direction:{x:number;y:number;z:number},offset:Point):Point|null{
 if(![origin.x,origin.y,origin.z,direction.x,direction.y,direction.z,offset.x,offset.z].every(Number.isFinite))return null;
 const norm=Math.hypot(direction.x,direction.y,direction.z);
 if(norm<.001||direction.y/norm>=-.08||origin.y<=0)return null;
 const distance=-origin.y/direction.y;
 if(distance*norm>12)return null;
 const p={x:origin.x+direction.x*distance-offset.x,z:origin.z+direction.z*distance-offset.z};
 return canWalk(m,p)?p:null;
}
export function teleportOffset(target:Point,head:Point):Point{return{x:head.x-target.x,z:head.z-target.z}}

// A physical tracking jump is not virtual movement. Re-anchor at the last safe virtual point.
export function trackedWalk(m:SanctuaryManifest,last:Point,head:Point,offset:Point):{position:Point;offset:Point;corrected:boolean}{
 const requested={x:head.x-offset.x,z:head.z-offset.z};if(![head.x,head.z,offset.x,offset.z].every(Number.isFinite)||!canWalk(m,last))return {position:m.spawn,offset:teleportOffset(m.spawn,{x:0,z:0}),corrected:true};
 const dx=requested.x-last.x,dz=requested.z-last.z;const position=Math.hypot(dx,dz)>1.5?last:walk(m,last,dx,dz);const corrected=Math.hypot(position.x-requested.x,position.z-requested.z)>.001;return {position,offset:corrected?teleportOffset(position,head):offset,corrected};
}

/**
 * The single offset applied to the session's base reference space: accumulated turning (a planar
 * rigid transform about successive head positions) plus the seated eye lift. Keeping one flat
 * offset avoids chaining offset spaces, whose numerical error would grow with every turn.
 */
export function stageOffset(turn:YawRigid,seated:boolean):RigidOffset|null{
 if(![turn.x,turn.z,turn.yaw].every(Number.isFinite))return null;
 const o=fromYawRigid(turn);return{position:{x:o.position.x,y:seated?-SEATED_LIFT:0,z:o.position.z},orientation:o.orientation};
}

export type ScreenPoint={x:number;y:number};
/**
 * Two-finger AR gesture between consecutive frames: spread/pinch scales, twist rotates.
 * Points are WebXR 'screen' input axes (-1..1). Returns null for unusable input; tiny jitter is ignored.
 * yaw is in degrees, positive = counter-clockwise on screen (model turns left, matching three.js).
 */
export function pinchTwist(prev:[ScreenPoint,ScreenPoint],next:[ScreenPoint,ScreenPoint]):{scale:number;yaw:number}|null{
 const pts=[...prev,...next];if(!pts.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
 const d0=Math.hypot(prev[1].x-prev[0].x,prev[1].y-prev[0].y),d1=Math.hypot(next[1].x-next[0].x,next[1].y-next[0].y);
 if(d0<.05||d1<.05)return null;
 const a0=Math.atan2(prev[1].y-prev[0].y,prev[1].x-prev[0].x),a1=Math.atan2(next[1].y-next[0].y,next[1].x-next[0].x);
 let da=a1-a0;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
 const scale=Math.abs(d1/d0-1)<.005?1:Math.min(1.25,Math.max(.8,d1/d0));
 // Screen y grows downward in WebXR screen space, so a clockwise twist has positive da.
 const yaw=Math.abs(da)<.003?0:-da*180/Math.PI;
 return{scale,yaw};
}
/** Applies a gesture to a scale within [min,max] and a yaw within -180..180 degrees. */
export function applyGesture(current:{scale:number;yaw:number},g:{scale:number;yaw:number},min:number,max:number){
 const scale=Math.min(max,Math.max(min,current.scale*g.scale));let yaw=current.yaw+g.yaw;while(yaw>180)yaw-=360;while(yaw<-180)yaw+=360;
 return{scale:Number.isFinite(scale)?scale:current.scale,yaw:Number.isFinite(yaw)?yaw:current.yaw};
}

// A single transient hit (or a moving phone) must not enable placement.
// Compare against the first sample, not just the previous one, to reject slow drift.
export type SurfaceLock={x:number;y:number;z:number;count:number;at:number};
export function surfaceLock(previous:SurfaceLock|null,m:ArrayLike<number>,now:number):SurfaceLock|null{
 if(!Number.isFinite(now)||!horizontalSurface(m)||m[5]<Math.cos(Math.PI/12))return null;
 const x=m[12],y=m[13],z=m[14];
 if(previous&&now>previous.at&&now-previous.at<300&&Math.hypot(x-previous.x,y-previous.y,z-previous.z)<=.035){
  return {...previous,count:Math.min(3,previous.count+1),at:now};
 }
 return {x,y,z,count:1,at:now};
}
