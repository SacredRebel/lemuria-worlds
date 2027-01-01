// How the worlds of this app hand themselves to the movement kit (src/movement): each says only where its floor is and what is in
// the way. The state every world already keeps (Motion, Locomotion, WalkState) stays as it is and is filled from the kit's mover.
import {createMover,place as put,stepMover,TABLE,wayToStop,type Mover,type Place,type Push} from '../movement/index.mjs';
import {carryMover} from './carry';
import {stooping} from './stoop';
import {asMade,oldWalker} from '../avatar-pack/old-walker';
import {addStep,groundHeight,resolve,wrap,type Motion} from '../worlds/sanctuary/courtyard-motion';
import {glide,type Point,type SanctuaryManifest} from '../worlds/sanctuary/sanctuary';
import type {Gait,Locomotion,MoveInput} from '../worlds/sanctuary/sanctuary-locomotion';
import {heightAt,inRect,stairLevel,stairT,type ResidenceInteraction,type ResidenceWorld,type WalkState} from '../worlds/residences/residence-walk';
import {WalkGrid,type P3} from '../worlds/masterworks/walk-grid';

export {asMade,oldWalker};
export {carryMover};
/** What the hands ask for. `run` is a stick pushed all the way, `sprint` Shift or the Run button; a key alone walks. */
export type Hands=MoveInput&{sprint?:boolean;jump?:boolean;crouch?:boolean;/** Which way the body stands when it appears. */yaw?:number};
/** Keys, stick and buttons say the same thing in every world: gently pushed walks, all the way runs, Shift or the button sprints. */
export const handsOf=(x:number,z:number,o:{full:boolean;fast:boolean;jump?:boolean;crouch?:boolean}):Hands=>({x,z,run:o.full,sprint:o.fast,jump:o.jump,crouch:o.crouch||stooping()});
const pushOf=(i:Hands):Push=>({x:i.x,z:i.z,run:i.run,sprint:i.sprint,jump:i.jump,crouch:i.crouch});

/** The last stretch to a spot somebody was sent to: slows down in time and stands on it exactly. */
function walkTo(m:Mover,to:Point,world:Place,dt:number,pace:number):boolean{
 const dx=to.x-m.x,dz=to.z-m.z,d=Math.hypot(dx,dz);if(d<.012&&m.speed<.2){m.x=to.x;m.z=to.z;return true}
 if(m.speed<.12&&d<.12){const k=Math.min(1,.35*dt/d);m.x+=dx*k;m.z+=dz*k;stepMover(m,{x:0,z:0},world,dt);return false}
 const rolling=d<=wayToStop(m.speed)*.96;// A body that leans into its turns needs room: so slow that the bend it can walk still ends on the spot, or it would circle round it for ever.
 const off=Math.abs(wrap(Math.atan2(dx,dz)-m.yaw)),bend=m.speed>.3&&off>.15?2.6*d/Math.sin(Math.min(off,Math.PI/2)):pace;
 stepMover(m,rolling?{x:0,z:0}:{x:dx/d,z:dz/d,pace:Math.min(pace,Math.max(.5,bend))},world,dt);return false;
}

// --- the courtyard, the seven worlds, drafts: worlds that walk with CourtyardWalker -----------------------------------------------
export type KitMotion=Motion&{mover?:Mover;/** See carryMover. */carry?:(x:number,z:number)=>void;/** A jump asked for by a key or a button. */jump?:boolean;ground?:Place['ground']};
const yard=(m:Motion):Place=>({ground:m.go?()=>0:(x,z)=>groundHeight({x,z}),move:(from,by)=>{const to={x:from.x+by.x,z:from.z+by.z},q=m.go?m.go(from,to):resolve(to,m.solids);return{x:q.x-from.x,z:q.z-from.z}}});
/** The walk this world was made with (courtyard-motion.ts) leaves the kit's state behind; what a move covers is still walked. */
export function madeWalk(m:KitMotion){m.mover=undefined;m.ground=undefined;m.carry=(x,z)=>{carryMover(m,yard(m),x,z)}}
/** In place of `advance`: the same Motion, walked by the kit. */
export function advanceKit(m:KitMotion,input:Hands,dt:number){
 const world=yard(m);if(!m.mover)m.mover=createMover(m.x,m.y,m.z,m.yaw);const w=m.mover;m.ground=world.ground;m.carry=(x,z)=>{if(carryMover(w,yard(m),x,z)){m.x=w.x;m.y=w.y;m.z=w.z}};
 if(w.x!==m.x||w.z!==m.z)put(w,m.x,world.ground(m.x,m.z,m.y),m.z,m.yaw);else if(!m.vx&&!m.vz&&w.speed>0){w.vx=w.vz=w.speed=0}
 let left=Number.isFinite(dt)&&dt>0?(dt>2.5?.1:Math.min(dt,.25)):0;const push=pushOf({...input,jump:input.jump||m.jump});m.jump=false;
 if(Math.hypot(input.x,input.z)>.05)m.path.length=0;
 if(!m.path.length)stepMover(w,push,world,left);
 else while(left>1e-9){const t=Math.min(left,1/60),pace=m.path.length>2?TABLE.run:2.4,there=walkTo(w,m.path[0],world,t,pace);left-=t;
  if(there||m.path.length>1&&Math.hypot(m.path[0].x-w.x,m.path[0].z-w.z)<.18)m.path.shift();m.stuck=w.speed<.06&&!w.turn?m.stuck+t:0;if(m.stuck>.6){m.path.length=0;m.stuck=0}
  if(!m.path.length){stepMover(w,push,world,left);break}}
 m.x=w.x;m.y=w.y;m.z=w.z;m.vx=w.vx;m.vz=w.vz;m.yaw=w.yaw;m.speed=w.speed;
}
export {addStep};

// --- the village: a flat floor with walls (Locomotion) ----------------------------------------------------------------------------
export const paceName=(v:number):Gait=>v<.15?'idle':v>(TABLE.walk+TABLE.run)/2?'run':'walk';
const flat=(m:SanctuaryManifest):Place=>({ground:()=>0,move:(from,by)=>{const q=glide(m,from,by.x,by.z);return{x:q.x-from.x,z:q.z-from.z}}});
function moverOf(s:Locomotion,y:number,yaw:number):Mover{const w=s.mover;if(w&&Math.abs(w.x-s.position.x)+Math.abs(w.z-s.position.z)<1e-6)return w;return w?put(w,s.position.x,y,s.position.z,w.yaw):createMover(s.position.x,y,s.position.z,yaw)}
/** In place of `stepLocomotion`. */
export function stepVillage(m:SanctuaryManifest,s:Locomotion,input:Hands,dt:number):Locomotion{
 const w=moverOf(s,0,input.yaw??0);stepMover(w,pushOf(input),flat(m),!Number.isFinite(dt)||dt<=0?0:dt>2.5?.1:dt);
 return{position:{x:w.x,z:w.z},velocity:{x:w.vx,z:w.vz},gait:paceName(w.speed),mover:w};
}

export function carryVillage(m:SanctuaryManifest,s:Locomotion,x:number,z:number):Locomotion{const w=moverOf(s,0,s.mover?.yaw??0);carryMover(w,flat(m),x,z);return{...s,mover:w,position:{x:w.x,z:w.z}}}

// --- houses: floors, stairs, walls, or a walk mesh of their own ---------------------------------------------------------------------
/** The steps of a stair as feet find them; the body itself goes up it as on a slope. */
export function treadAt(ix:ResidenceInteraction,level:number,p:Point){
 for(const s of ix.stairs)if((level===s.from||level===s.to)&&inRect(s.rect,p)&&s.risers>1&&s.riser>0){const n=Math.max(1,Math.round(Math.hypot(s.top[0]-s.bottom[0],s.top[2]-s.bottom[2])/(s.going||.28))),t=Math.max(0,Math.min(.9999,stairT(s,p)));return Math.min(s.top[1],s.bottom[1]+(Math.floor(t*n)+1)*(s.top[1]-s.bottom[1])/s.risers)}
 return heightAt(ix,level,p);
}
const placeIn=(w:ResidenceWorld,level:number,m:Mover):Place=>w.mesh?meshPlace(w.mesh.grid,m):{ground:(x,z)=>heightAt(w.ix,level,{x,z}),move:(from,by)=>{const q=glide(w.floors[level],from,by.x,by.z);return{x:q.x-from.x,z:q.z-from.z}}};
export function carryHouse(w:ResidenceWorld,s:WalkState,x:number,z:number):WalkState{const m=s.loco.mover;if(!m||!carryMover(m,placeIn(w,s.level,m),x,z))return s;return{...s,level:w.mesh?s.level:stairLevel(w.ix,s.level,m),loco:{...s.loco,position:{x:m.x,z:m.z}},y:m.y}}
/** In place of `stepResidence`, with a jump. */
export function stepHouse(w:ResidenceWorld,s:WalkState,input:Hands,dt:number):WalkState{
 const ix=w.ix;let level=s.level,left=!Number.isFinite(dt)||dt<=0?0:Math.min(dt,1.5),once=pushOf(input);const mesh=w.mesh,y0=s.y??(mesh?mesh.grid.floor(s.loco.position.x,s.loco.position.z,ix.levels[level].y+(level?.5:1)):heightAt(ix,level,s.loco.position)),m=moverOf(s.loco,y0,input.yaw??Math.PI);
 while(left>1e-9){const t=Math.min(left,1/30),l=level;left-=t;
  stepMover(m,once,placeIn(w,l,m),t);once={...once,jump:false};
  if(mesh)level=ix.levels.reduce((b,q,i)=>m.y>q.y-.5&&q.y>ix.levels[b].y?i:b,0);else level=stairLevel(ix,level,m);
  // Under a ceiling a jump ends at the ceiling.
  const up=ix.levels[level+1],over=up&&up.y>m.y+TABLE.tall-.6&&(up.floors??[]).some(f=>inRect(f,m))?up.y:ix.levels[level].y+3.2;if(m.mode==='air'&&m.y+TABLE.tall>over-.12){m.y=Math.max(ix.levels[level].y,over-.12-TABLE.tall);m.vy=Math.min(0,m.vy)}
 }
 return{level,loco:{position:{x:m.x,z:m.z},velocity:{x:m.vx,z:m.vz},gait:paceName(m.speed),mover:m},y:mesh||m.mode==='air'||s.y!==undefined?m.y:undefined,...(mesh?{}:{y:m.y})};
}
/** A walk mesh as the kit sees it. In the air walls count, and nobody jumps to where there is no floor or a much lower one. */
export const meshPlace=(grid:WalkGrid,m:Mover):Place=>({ground:(x,z,y)=>grid.floor(x,z,y+TABLE.step),move:(from,by)=>{if(m.mode!=='air')m.floor=from.y;else{const ok=(a:number,b:number)=>grid.floor(from.x+a,from.z+b,from.y+TABLE.step)>(m.floor??from.y)-1.1&&!grid.blocked(from.x+a,from.z+b,from.y);return ok(by.x,by.z)?by:ok(by.x,0)?{x:by.x,z:0}:ok(0,by.z)?{x:0,z:by.z}:{x:0,z:0}}const p:P3=[from.x,from.y,from.z],q=grid.walk(p,by.x,by.z);return{x:q[0]-from.x,z:q[2]-from.z}}});
