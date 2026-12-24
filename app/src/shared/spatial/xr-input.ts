// Input that has no thumbstick: tracked hands and eye-and-pinch (WebXR `transient-pointer`, Apple Vision Pro).
// Pure rules. The one gesture added here is "pinch, then pull sideways": it turns you as if you had taken hold of the world.
export type P3={x:number;y:number;z:number};
type Input={targetRayMode:string;hand?:unknown};

/** Points at things in the room: a controller, a tracked hand, or a pinch that starts where the eyes look. */
export const points=(i:Input)=>i.targetRayMode==='tracked-pointer'||i.targetRayMode==='transient-pointer';
/** Has no thumbstick to turn with. A tracked hand may still carry a gamepad object, so `gamepad` alone does not answer this. */
export const stickless=(i:Input)=>i.targetRayMode==='transient-pointer'||Boolean(i.hand);

/** How far a pinched hand is pulled sideways for one turn, in metres. */
export const PULL=.12;
type Pull={x:number;z:number;yaw:number;turned:boolean};
/** One entry per input while it pinches. Positions are in the unturned floor space, so a turn never feeds back into itself. */
export class Pulls<K extends object=object>{
 private held=new Map<K,Pull>();
 /** `yaw` is where the head looked when the pinch began (rotation about y, 0 looks to −z): sideways is sideways to that. */
 start(key:K,at:P3,yaw:number){this.held.set(key,{x:at.x,z:at.z,yaw,turned:false})}
 /** Degrees to turn, positive to the right. Pulling to the left brings the right-hand side of the world round, so it turns right. */
 move(key:K,at:P3,degrees:number){
  const p=this.held.get(key);if(!p||![at.x,at.z,degrees].every(Number.isFinite))return 0;
  const side=(at.x-p.x)*Math.cos(p.yaw)-(at.z-p.z)*Math.sin(p.yaw);if(Math.abs(side)<PULL)return 0;
  p.x=at.x;p.z=at.z;p.turned=true;return side<0?degrees:-degrees;
 }
 /** Whether this pinch has already turned the player, so letting go must not also teleport or select. */
 turned(key:K){return this.held.get(key)?.turned??false}
 end(key:K){this.held.delete(key)}
 clear(){this.held.clear()}
}

/** Two pinched hands holding a model: spreading them scales it, turning them about each other turns it. */
export function twoHands(was:[P3,P3],now:[P3,P3]):{scale:number;yaw:number}|null{
 if(![...was,...now].every(p=>[p.x,p.y,p.z].every(Number.isFinite)))return null;
 const d=(p:[P3,P3])=>Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y,p[1].z-p[0].z),a=d(was),b=d(now);if(a<.05||b<.05)return null;
 const flat=(p:[P3,P3])=>Math.hypot(p[1].x-p[0].x,p[1].z-p[0].z)>.05,h=(p:[P3,P3])=>Math.atan2(-(p[1].z-p[0].z),p[1].x-p[0].x);
 let yaw=flat(was)&&flat(now)?h(now)-h(was):0;yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));
 return{scale:Math.min(1.25,Math.max(.8,b/a)),yaw:yaw*180/Math.PI};
}

/** What the player is holding or using, in words, for the status line. Vision Pro lists nothing until a pinch. */
export function inputWords(list:readonly {targetRayMode:string;hand?:unknown;gamepad?:unknown}[]){
 if(list.some(i=>i.targetRayMode==='transient-pointer'))return'Eye-and-pinch input detected';
 if(list.some(i=>i.hand))return'Hands detected · pinch to select, pinch and pull sideways to turn';
 if(list.some(i=>i.gamepad))return'Controller detected';
 return list.length?'Pointer input detected':'No immersive input detected yet · look and pinch, or pick up a controller';
}
