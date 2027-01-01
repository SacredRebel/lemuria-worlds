// How a traveller moves: walking, jumping, gliding on opened wings, rising on warm air, and flying once it is earned.
// On the ground the movement kit walks them, as everywhere (src/movement); the leap, the wings and the flight are this kingdom's own.
// Pure arithmetic over plan.ts, so the game, the tests and the pilot all walk on exactly the same ground.
import {DRAFTS,FALL,ceiling,clamp,ground,push,turnTo,type Ground,type Land,type V3} from './plan';
import {SKY_WALK} from '../../avatar-pack/made-walks';
import {createMover,place as putMover,stepMover,TABLE,type Mover} from '../../movement/index.mjs';
export type Mode='ground'|'air'|'glide'|'fly';
export type Wish={/** Direction and strength in the world, no longer than 1. */x:number;z:number;/** A stick pushed all the way. */full?:boolean;/** Shift or the Run button. */run:boolean;/** Kept low. */crouch?:boolean;/** The walk this kingdom was made with. */made?:boolean;/** Pressed this very step. */jump:boolean;/** Pressed this very step. */fly:boolean;up:boolean;down:boolean};
export const still=():Wish=>({x:0,z:0,run:false,jump:false,fly:false,up:false,down:false});
export type Motion='jump'|'land'|'open'|'fold'|'fly'|'fallen'|'updraft';
/** The kit knows no walls here: how far a step really goes is settled by push() and ground() below. */
const FLAT={ground:()=>0};
export const GLIDE=13.5,FLY=15,DASH=27,GRAVITY=19,JUMP=7.9,EDGE=440,TOP=250;
export class Body implements V3{
 x:number;y:number;z:number;vx=0;vy=0;vz=0;yaw:number;mode:Mode='ground';under:Ground|null=null;/** Metres dropped since leaving the ground. */drop=0;/** Leaning into turns, for the wings. */bank=0;lifted=false;safe:V3&{yaw:number};private calm=0;private high=0;/** Who walks on the ground. */private legs:Mover=createMover();
 constructor(at:V3&{yaw?:number},public canFly=false){this.x=at.x;this.y=at.y;this.z=at.z;this.yaw=at.yaw??0;this.safe={x:at.x,y:at.y,z:at.z,yaw:this.yaw}}
 /** What the kit knows of this walker, for the practices and the pace of a way. */
 get walker():Mover{const m=this.legs;m.mode=this.mode==='ground'?'ground':'air';m.speed=this.speed;return m}
 get speed(){return Math.hypot(this.vx,this.vz)}
 put(p:V3,yaw=this.yaw){this.x=p.x;this.y=p.y;this.z=p.z;this.vx=this.vy=this.vz=0;this.yaw=yaw;this.mode='ground';this.under=null;this.safe={x:p.x,y:p.y,z:p.z,yaw}}
 step(dt:number,w:Wish,l:Land,pace=99):Motion[]{
  const out:Motion[]=[],wl=Math.min(1,Math.hypot(w.x,w.z)),face=wl>.05?Math.atan2(w.x,w.z):this.yaw;
  if(w.fly&&this.canFly){if(this.mode==='fly'){this.mode='air';this.drop=0;out.push('fold')}else{this.mode='fly';this.vy=Math.max(this.vy,4);out.push('fly')}}
  else if(w.jump&&!(w.crouch&&this.mode==='ground')){if(this.mode==='ground'){this.vy=JUMP;this.mode='air';this.high=this.y;out.push('jump')}else if(this.mode==='air'){this.mode='glide';out.push('open')}else if(this.mode==='glide'){this.mode='air';out.push('fold')}}
  this.bank+=(clamp(turnTo(this.yaw,face)*1.2,-.7,.7)*(this.mode==='glide'||this.mode==='fly'?1:0)-this.bank)*Math.min(1,dt*4);
  let tx=w.x,tz=w.z,s=0,k=0;const lim=(v:number)=>Math.min(v,pace),afoot=w.made?w.run||w.full?SKY_WALK.run:SKY_WALK.walk:w.run?TABLE.sprint:w.full?TABLE.run:TABLE.walk;
  if(this.mode==='ground'&&w.made){s=lim(afoot);k=11;if(wl>.05)this.yaw+=turnTo(this.yaw,face)*Math.min(1,dt*13);this.legs.want=wl>.05?s:0;this.legs.crouch=false;this.legs.turn=null}
  else if(this.mode==='ground'){const m=this.legs;if(m.mode!=='ground'||Math.abs(m.yaw-this.yaw)>1e-6)putMover(m,0,0,0,this.yaw);m.x=m.z=0;m.vx=this.vx;m.vz=this.vz;m.speed=this.speed;
   stepMover(m,{x:w.x,z:w.z,run:w.full,sprint:w.run,crouch:w.crouch,pace:wl>.05&&afoot>pace?pace:undefined},FLAT,dt);this.vx=m.vx;this.vz=m.vz;this.yaw=m.yaw}
  else if(this.mode==='air'){s=lim(afoot);k=wl>.05?3.2:.5;if(wl>.05)this.yaw+=turnTo(this.yaw,face)*Math.min(1,dt*7)}
  else if(this.mode==='glide'){this.yaw+=clamp(turnTo(this.yaw,face),-2.3*dt,2.3*dt)*(wl>.05?1:0);s=lim(wl>.05?GLIDE:GLIDE*.62);tx=Math.sin(this.yaw);tz=Math.cos(this.yaw);k=2.6}
  else{if(wl>.05)this.yaw+=turnTo(this.yaw,face)*Math.min(1,dt*5);s=lim(w.run?DASH:FLY);k=3.4}
  if(k){const f=1-Math.exp(-dt*k);this.vx+=(tx*s-this.vx)*f;this.vz+=(tz*s-this.vz)*f}
  this.lifted=false;
  if(this.mode==='air')this.vy-=GRAVITY*dt;
  else if(this.mode==='glide'){const d=DRAFTS.find(q=>l.sunk[q.isle]<.01&&Math.hypot(this.x-q.x,this.z-q.z)<q.r&&this.y>q.y-3&&this.y<q.top);if(d){this.lifted=true;this.vy+=(10-this.vy)*Math.min(1,dt*3)}else this.vy+=(-2-this.vy)*Math.min(1,dt*(this.vy>0?1.1:3.5))}
  else if(this.mode==='fly'){const v=(w.up?1:0)-(w.down?1:0);this.vy+=(v*(w.run?15:9)-this.vy)*Math.min(1,dt*4)}
  // sideways, in short lengths so nothing thin is passed through
  const n=Math.max(1,Math.ceil(Math.hypot(this.vx,this.vz)*dt/.22)),sx=this.x,sz=this.z;for(let i=0;i<n;i++){this.x+=this.vx*dt/n;this.z+=this.vz*dt/n;push(l,this)}
  if(dt>0){const rx=(this.x-sx)/dt,rz=(this.z-sz)/dt;if(Math.hypot(rx,rz)<Math.hypot(this.vx,this.vz)*.92){this.vx=rx;this.vz=rz}}
  const e=Math.hypot(this.x,this.z);if(e>EDGE){this.x*=EDGE/e;this.z*=EDGE/e}
  if(this.mode==='ground'){const g=ground(l,this.x,this.y,this.z);if(g&&g.y>this.y-.75){this.y=g.y;this.under=g;this.vy=0;this.calm+=dt;if(this.calm>.4&&this.firm(l)){this.calm=0;this.safe={x:this.x,y:this.y,z:this.z,yaw:this.yaw}}}else{this.mode='air';this.high=this.y;this.vy=Math.min(0,this.vy);this.under=null}}
  else{const y0=this.y;let y1=this.y+this.vy*dt;if(this.vy>0){const c=ceiling(l,this.x,y0+.9,this.z);if(y1+1.75>c){y1=Math.max(y0,c-1.75);this.vy=0}}y1=Math.min(y1,TOP);
   const g=ground(l,this.x,Math.max(y0,y1),this.z,this.vy<=0?.35:.05);
   if(g&&y1<=g.y+(this.mode==='fly'&&!w.down?-1e-6:0)&&this.vy<=.01){this.y=g.y;this.vy=0;if(this.mode==='fly'&&!w.down){/* skim along the ground */}else{this.drop=this.high-g.y;this.mode='ground';this.under=g;this.calm=0;out.push('land')}}else{this.y=y1;this.under=null;this.high=this.mode==='air'?Math.max(this.high,this.y):this.y}}
  if(this.y<FALL)out.push('fallen');return out}
 private firm(l:Land){for(let i=0;i<6;i++){const a=i*Math.PI/3,g=ground(l,this.x+Math.sin(a)*1.1,this.y,this.z+Math.cos(a)*1.1);if(!g||Math.abs(g.y-this.y)>1)return false}return true}
 /** Back to the last firm ground. Falling costs nothing. */
 rescue(){const s=this.safe;this.put(s,s.yaw)}
}
