// Temple-only camera seating on original model anchors. Reuses the existing collision walker.
import {EYE, type P3, type WalkGrid} from './walk-grid';
import type {Interaction} from './spaces';
export type Seat = NonNullable<Interaction['seats']>[number];
export type SeatPhase = 'approach'|'turn'|'lower'|'seated'|'rise';
export type SeatRun = {seat:Seat;phase:SeatPhase;elapsed:number;stall:number;eye:number;ground:number;targetEye:number;riseFrom:number};
type Grid = Pick<WalkGrid,'stand'|'walk'>;
type Body = {p:P3;yaw:number;sit:boolean;seat:SeatRun|null};
type Peer = {x:number;y:number;z:number};
const smooth=(t:number)=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u)};
const delta=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const planar=(p:P3,q:P3)=>Math.hypot(p[0]-q[0],p[2]-q[2]);
export function chooseSeat(seats:readonly Seat[],p:P3,grid:Grid,peers:readonly Peer[]=[]):SeatRun|null{
 if(!p.every(Number.isFinite))return null;
 const ordered=seats.filter(s=>s.at.every(Number.isFinite)&&Number.isFinite(s.yaw)&&s.radius>=.3&&s.radius<=.7&&Math.abs(s.at[1]-.2-p[1])<.3&&planar(p,s.at)<=1.6).sort((a,b)=>planar(p,a.at)-planar(p,b.at));
 for(const s of ordered){
  if(peers.some(q=>Math.abs(q.y-p[1])<.45&&Math.hypot(q.x-s.at[0],q.z-s.at[2])<s.radius+.25))continue;
  const y=grid.stand(s.at[0],s.at[2],p[1]);if(y===null||Math.abs(s.at[1]-y-.2)>.12)continue;
  const end=grid.walk(p,s.at[0]-p[0],s.at[2]-p[2]);
  if(planar(end,s.at)>.025||Math.abs(end[1]-y)>.05)continue;
  return {seat:s,phase:'approach',elapsed:0,stall:0,eye:EYE,ground:y,targetEye:s.at[1]-y+.72,riseFrom:EYE};
 }
 return null;
}
export function leaveSeat(b:Body){
 const s=b.seat;if(!s)return;
 if(s.phase==='approach'||s.phase==='turn'){b.seat=null;b.sit=false;return;}
 if(s.phase==='lower'||s.phase==='seated'){s.riseFrom=s.eye;s.elapsed=0;s.phase='rise';}
 b.sit=false;
}
/** Existing walker calls once per frame. No teleport or input-driven sliding while lowered. */
export function stepSeat(b:Body,grid:Grid,dt:number,move:boolean){
 if(!b.seat||!Number.isFinite(dt)||dt<=0)return;
 // Consume the visible frame budget in collision-safe increments, even at 2 fps.
 const elapsed=Math.min(.5,dt),steps=Math.ceil(elapsed/.05);
 for(let i=0;i<steps&&b.seat;i++)seatStep(b,grid,elapsed/steps,move);
}
function seatStep(b:Body,grid:Grid,dt:number,move:boolean){
 const s=b.seat;if(!s)return;
 if(move&&s.phase!=='rise'){leaveSeat(b);if(!b.seat)return;}
 const q=b.seat;if(!q)return;
 q.elapsed+=dt;
 if(q.phase==='approach'){
  const dx=q.seat.at[0]-b.p[0],dz=q.seat.at[2]-b.p[2],d=Math.hypot(dx,dz);
  if(d>.02){
   const speed=Math.min(d,.85*dt),before=b.p;
   b.p=grid.walk(b.p,dx/d*speed,dz/d*speed);
   q.stall=planar(before,b.p)<.0001?q.stall+dt:0;
   const a=delta(b.yaw,Math.atan2(-dx,-dz));b.yaw+=Math.sign(a)*Math.min(Math.abs(a),2.8*dt);
   if(q.stall>.5||q.elapsed>5){b.seat=null;b.sit=false;}
   return;
  }
  if(Math.abs(b.p[1]-q.ground)>.08){b.seat=null;b.sit=false;return;}
  q.phase='turn';q.elapsed=0;
 }
 if(q.phase==='turn'){
  const a=delta(b.yaw,q.seat.yaw);b.yaw+=Math.sign(a)*Math.min(Math.abs(a),2.8*dt);
  if(Math.abs(a)<.035){q.phase='lower';q.elapsed=0;}
 }else if(q.phase==='lower'){
  q.eye=EYE+(q.targetEye-EYE)*smooth(q.elapsed/1.1);
  if(q.elapsed>=1.1){q.phase='seated';q.eye=q.targetEye;b.sit=true;q.elapsed=0;}
 }else if(q.phase==='rise'){
  q.eye=q.riseFrom+(EYE-q.riseFrom)*smooth(q.elapsed/1.1);
  if(q.elapsed>=1.1){b.seat=null;b.sit=false;}
 }
}
