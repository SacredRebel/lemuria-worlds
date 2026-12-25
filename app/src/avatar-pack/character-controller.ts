// A walking body as pure numbers: real acceleration and stopping, turning towards where you head, walk / run / crouch, a jump with
// a rise, a fall and a landing, and steps no higher than a knee. Used where there is no physics engine (the movement course).
export type Input={x:number;z:number;run?:boolean;slow?:boolean;crouch?:boolean;jump?:boolean};
export type Walk={x:number;y:number;z:number;vx:number;vy:number;vz:number;yaw:number;grounded:boolean;state:'ground'|'crouch'|'jumpStart'|'jumpAir'|'jumpLand';landing:number;turning:number};
export type Floor={height:(x:number,z:number)=>number;half:number};
export const PACES={crouch:.9,slow:.8,walk:1.5,run:4.6};
const STEP=.38,GRAVITY=11,JUMP=3.2,wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export const stand=(x:number,z:number,floor:Floor,yaw=0):Walk=>({x,y:floor.height(x,z),z,vx:0,vy:0,vz:0,yaw,grounded:true,state:'ground',landing:0,turning:0});
export function step(w:Walk,i:Input,floor:Floor,dt:number):Walk{
 dt=Math.min(dt,.05);const n=Math.hypot(i.x,i.z),k=n>1?1/n:1,pace=i.crouch?PACES.crouch:i.run?PACES.run:i.slow?PACES.slow:PACES.walk,tx=i.x*k*pace,tz=i.z*k*pace,moving=n>.05;
 // speeding up is gentler than stopping; in the air there is little to push against
 const faster=Math.hypot(tx,tz)>Math.hypot(w.vx,w.vz),limit=(w.grounded?(moving?(faster?9:13):16):3)*dt,dx=tx-w.vx,dz=tz-w.vz,d=Math.hypot(dx,dz),s=d>limit?limit/d:1;
 let vx=w.vx+dx*s,vz=w.vz+dz*s,vy=w.vy,y=w.y,grounded=w.grounded,landing=Math.max(0,w.landing-dt);
 const speed=Math.hypot(vx,vz),want=moving?Math.atan2(i.x,i.z):w.yaw,off=wrap(want-w.yaw),rate=speed<.4?5.5:9-Math.min(4,speed*.7),turn=Math.max(-rate*dt,Math.min(rate*dt,off)),yaw=w.yaw+turn;
 // a sharp change of direction is turned into, not slid into
 if(moving&&grounded&&Math.abs(off)>1.3){const slow=Math.exp(-7*dt);vx*=slow;vz*=slow}
 let x=w.x+vx*dt,z=w.z+vz*dt;const lim=floor.half;x=Math.max(-lim,Math.min(lim,x));z=Math.max(-lim,Math.min(lim,z));
 if(floor.height(x,z)-y>STEP){// too high to step onto: slide along it
  if(floor.height(x,w.z)-y<=STEP){z=w.z;vz=0}else if(floor.height(w.x,z)-y<=STEP){x=w.x;vx=0}else{x=w.x;z=w.z;vx=vz=0}}
 const h=floor.height(x,z);
 if(grounded&&i.jump&&!i.crouch){vy=JUMP;grounded=false;y+=vy*dt}
 else if(grounded){if(h<y-STEP)grounded=false;else{y+=(h-y)*(1-Math.exp(-(h>y?16:13)*dt));vy=0}}
 if(!grounded){vy-=GRAVITY*dt;y+=vy*dt;if(y<=h&&vy<=0){y=h;grounded=true;landing=vy<-3?.32:.12;vy=0}}
 return{x,y,z,vx,vy,vz,yaw,grounded,landing,turning:turn/Math.max(dt,1e-4),state:!grounded?(vy>.5?'jumpStart':'jumpAir'):landing>.12?'jumpLand':i.crouch?'crouch':'ground'};
}
