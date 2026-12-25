import type {Collider,Point} from '../sanctuary/sanctuary';

// Conservative 2D camera obstruction check. Only changes the camera, never player movement.
// Do not include world boundary: camera is allowed to see the landscape from outside it.
export function cameraClearance(origin:Point,offset:Point,colliders:readonly Collider[],padding=.18){
 if(![origin.x,origin.z,offset.x,offset.z,padding].every(Number.isFinite)||padding<0)return 0;
 const length=Math.hypot(offset.x,offset.z);if(length===0)return 1;
 const n=Math.max(1,Math.ceil(length/.15));
 for(let i=1;i<=n;i++){
  const t=i/n,x=origin.x+offset.x*t,z=origin.z+offset.z*t;
  if(colliders.some(c=>c.kind==='circle'?Math.hypot(x-c.x,z-c.z)<c.r+padding:Math.abs(x-c.x)<c.w/2+padding&&Math.abs(z-c.z)<c.d/2+padding))
   return Math.max(0,(i-1)/n);
 }
 return 1;
}

/** The camera's arm in every walked world: how much of it is free now (0…1), eased. */
export type Arm={room:number;x:number;z:number;vx:number;vz:number};
export const newArm=():Arm=>({room:-1,x:NaN,z:NaN,vx:0,vz:0});
const AHEAD=.4,PULL=26;
/** `now` can be told by the caller when more than walls shortens the arm. */
export function armRoom(a:Arm,p:Point,offset:Point,colliders:readonly Collider[],dt:number,padding=.18,limit=1){
 const length=Math.hypot(offset.x,offset.z)||1,jumped=!(Math.hypot(p.x-a.x,p.z-a.z)<2);
 if(jumped)a.vx=a.vz=0;else if(dt>0){const k=1-Math.exp(-10*dt);a.vx+=((p.x-a.x)/dt-a.vx)*k;a.vz+=((p.z-a.z)/dt-a.vz)*k}
 a.x=p.x;a.z=p.z;
 const now=Math.min(limit,cameraClearance(p,offset,colliders,padding));
 if(a.room<0||jumped)return a.room=now;
 // Where the walk leads in a moment: the arm is already shorter when the wall arrives, so nothing jumps.
 const soon=Math.min(now,cameraClearance({x:p.x+a.vx*AHEAD*.5,z:p.z+a.vz*AHEAD*.5},offset,colliders,padding),cameraClearance({x:p.x+a.vx*AHEAD,z:p.z+a.vz*AHEAD},offset,colliders,padding));
 if(a.room>now)a.room=Math.max(now,Math.max(a.room+(now-a.room)*(1-Math.exp(-30*dt)),a.room-PULL/length*dt));
 else a.room+=(soon-a.room)*(1-Math.exp(-(soon<a.room?9:2.5)*dt));
 return a.room;
}
/** Close to a wall the camera rises, so it looks down past the shoulder instead of into the hair. Metres. */
export const armRise=(metres:number)=>{const k=Math.max(0,Math.min(1,(2.6-metres)/2.2));return k*k*(3-2*k)*1.3};
