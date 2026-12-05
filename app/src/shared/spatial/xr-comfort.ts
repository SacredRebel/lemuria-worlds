// copied from playground-app@9a7327357931809df0ffb69cf6d7a99b49fd842f (archive/realtime-xr) src/lib/playground/xr-comfort.ts
// Change on copy: clamp import path only.
// Headset comfort and controller mapping for the shared spatial runtime.
// Pure functions only: SanctuaryXRStage applies the results to the WebXR reference space.
import {clamp} from '../spatial-controls';

export type TurnMode='snap'|'smooth'|'off';
export type ComfortSettings={turn:TurnMode;snapDegrees:15|30|45;vignette:boolean;seated:boolean;smoothMove:boolean};
export const DEFAULT_COMFORT:ComfortSettings={turn:'snap',snapDegrees:30,vignette:true,seated:false,smoothMove:false};
export const comfortPresets:Record<'gentle'|'standard'|'experienced',ComfortSettings>={
 gentle:{turn:'snap',snapDegrees:45,vignette:true,seated:false,smoothMove:false},
 standard:DEFAULT_COMFORT,
 experienced:{turn:'smooth',snapDegrees:30,vignette:false,seated:false,smoothMove:true},
};
/** Extra eye height for seated users on a local-floor reference space, in meters. */
export const SEATED_LIFT=0.45;
export const SMOOTH_TURN_DEG_PER_SEC=60;
const STORAGE_KEY='lemuria.xr-comfort.v1';

export function validComfort(v:unknown):v is ComfortSettings{
 if(!v||typeof v!=='object')return false;const c=v as ComfortSettings;
 return ['snap','smooth','off'].includes(c.turn)&&[15,30,45].includes(c.snapDegrees)&&typeof c.vignette==='boolean'&&typeof c.seated==='boolean'&&typeof c.smoothMove==='boolean';
}
export function readComfort(storage:Pick<Storage,'getItem'>|null|undefined):ComfortSettings{
 try{const raw=storage?.getItem(STORAGE_KEY);if(!raw)return DEFAULT_COMFORT;const v=JSON.parse(raw);return validComfort(v)?{turn:v.turn,snapDegrees:v.snapDegrees,vignette:v.vignette,seated:v.seated,smoothMove:v.smoothMove}:DEFAULT_COMFORT}catch{return DEFAULT_COMFORT}
}
export function writeComfort(storage:Pick<Storage,'setItem'>|null|undefined,c:ComfortSettings){
 if(!validComfort(c))return false;try{storage?.setItem(STORAGE_KEY,JSON.stringify(c));return true}catch{return false}
}

/** Thumbstick pair for an xr-standard gamepad: axes 2/3 are the stick, 0/1 a touchpad on older devices. */
export function stickPair(axes:readonly number[]):[number,number]{
 const pair=axes.length>=4?[axes[2],axes[3]]:axes.length>=2?[axes[0],axes[1]]:[0,0];
 return pair.every(Number.isFinite)?[pair[0],pair[1]]:[0,0];
}

export type SnapState={armed:boolean};
/**
 * Snap turn with hysteresis: fires once when the stick passes 0.75 and re-arms below 0.3,
 * so holding the stick never spins the user. Returns yaw degrees; positive turns the view right.
 */
export function snapTurn(x:number,state:SnapState,degrees:number):{turn:number;state:SnapState}{
 if(!Number.isFinite(x)||!Number.isFinite(degrees)||degrees<=0)return{turn:0,state:{armed:true}};
 const m=Math.abs(x);if(m<.3)return{turn:0,state:{armed:true}};
 if(m>.75&&state.armed)return{turn:Math.sign(x)*degrees,state:{armed:false}};
 return{turn:0,state};
}
export function smoothTurn(x:number,dt:number,speed=SMOOTH_TURN_DEG_PER_SEC){
 if(!Number.isFinite(x)||!Number.isFinite(dt)||dt<=0||Math.abs(x)<.22)return 0;
 const v=(Math.abs(x)-.22)/(1-.22)*Math.sign(x);return clamp(v,-1,1)*speed*Math.min(dt,.05);
}

export type RigidOffset={position:{x:number;y:number;z:number};orientation:{x:number;y:number;z:number;w:number}};
/**
 * Offset for XRReferenceSpace.getOffsetReferenceSpace that turns the view by `degrees` around the
 * current head position (head expressed in the current space). The head keeps its coordinates, so
 * teleport offsets, tracked walking and colliders stay valid after the turn.
 * Derivation: originOffset = T(h)·R(θ)·T(-h); poses map by its inverse, so the user's yaw changes by -θ
 * (three.js positive yaw turns left), hence θ = +degrees for a right turn.
 */
export function turnAroundHead(head:{x:number;z:number},degrees:number):RigidOffset|null{
 if(![head.x,head.z,degrees].every(Number.isFinite))return null;
 const t=degrees*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
 const rx=head.x*c+head.z*s,rz=-head.x*s+head.z*c;
 return{position:{x:head.x-rx,y:0,z:head.z-rz},orientation:{x:0,y:Math.sin(t/2),z:0,w:Math.cos(t/2)}};
}
/** Lifts the view for seated play. Applied once to the base local-floor space. */
export function seatedOffset(seated:boolean):RigidOffset|null{
 return seated?{position:{x:0,y:-SEATED_LIFT,z:0},orientation:{x:0,y:0,z:0,w:1}}:null;
}

/**
 * Comfort vignette strength 0..1. Rises with artificial motion only (smooth movement or turning),
 * never with physical head motion, which does not cause vection.
 */
export function vignetteTarget(enabled:boolean,moveSpeed:number,turnDegPerSec:number){
 if(!enabled)return 0;const m=Number.isFinite(moveSpeed)?Math.abs(moveSpeed):0,t=Number.isFinite(turnDegPerSec)?Math.abs(turnDegPerSec):0;
 return clamp(Math.max(m/.8,t/SMOOTH_TURN_DEG_PER_SEC)*.85,0,.85);
}
export function easeVignette(current:number,target:number,dt:number){
 if(!Number.isFinite(current)||!Number.isFinite(target)||!Number.isFinite(dt)||dt<=0)return clamp(Number.isFinite(target)?target:0,0,1);
 const rate=target>current?12:4;return clamp(current+(target-current)*(1-Math.exp(-rate*Math.min(dt,.1))),0,1);
}

export type PadInput={handedness:'left'|'right'|'none';axes:readonly number[];buttons:readonly {pressed:boolean}[]};
/**
 * Assigns controller roles. Two controllers: left stick moves, right stick turns.
 * One controller: its stick moves when smooth movement is on; otherwise it turns.
 * Right thumbstick press (xr-standard button 3) recentres onto the last safe point.
 */
export function controllerIntent(pads:readonly PadInput[],smoothMove:boolean,previous:{recenter:boolean}){
 const left=pads.find(p=>p.handedness==='left'),right=pads.find(p=>p.handedness==='right');
 const mover=smoothMove?(left??right??pads[0]):undefined;
 const turner=right&&right!==mover?right:!smoothMove?(left??pads[0]):undefined;
 const pressed=Boolean(right?.buttons[3]?.pressed);
 return{move:mover?stickPair(mover.axes):[0,0] as [number,number],turnX:turner?stickPair(turner.axes)[0]:0,recenter:pressed&&!previous.recenter,state:{recenter:pressed}};
}

/** Planar rigid transform (metres, radians) used to keep one flat offset instead of chaining spaces. */
export type YawRigid={x:number;z:number;yaw:number};
export const IDENTITY_YAW:YawRigid={x:0,z:0,yaw:0};
/** a then b, where b is expressed in a's space: (t_a + R(a)·t_b, yaw_a + yaw_b). */
export function composeYaw(a:YawRigid,b:YawRigid):YawRigid{
 const c=Math.cos(a.yaw),s=Math.sin(a.yaw);return{x:a.x+b.x*c+b.z*s,z:a.z-b.x*s+b.z*c,yaw:a.yaw+b.yaw};
}
export function toYawRigid(o:RigidOffset):YawRigid{return{x:o.position.x,z:o.position.z,yaw:2*Math.atan2(o.orientation.y,o.orientation.w)}}
export function fromYawRigid(r:YawRigid):RigidOffset{return{position:{x:r.x,y:0,z:r.z},orientation:{x:0,y:Math.sin(r.yaw/2),z:0,w:Math.cos(r.yaw/2)}}}
