// Third-person movement on real ground: quick to answer, honest about slopes. Pure functions, fixed slices, so the
// same input gives the same path at 5 or 120 frames a second. Buildings hand over to residence-walk.ts (world-walk.ts).
export const SPEED={crouch:1.6,walk:2.2,jog:4.4,sprint:7.4};
export const ACCEL=30,BRAKE=60,AIR=9,GRAVITY=18,JUMP=6.1;
/** Forgiveness: a jump still counts just after leaving an edge, or pressed just before landing. */
export const COYOTE=.12,BUFFER=.14;
/** Rise over run. Above CLIMB nobody walks up; above SLIDE the ground carries the player down. */
export const CLIMB=1,SLIDE=1.15,STEP=1/60,RADIUS=.35;

export type Solid={x:number;z:number;r:number};
export type Land={height:(x:number,z:number)=>number;slope:(x:number,z:number)=>{x:number;z:number};ready:(x:number,z:number)=>boolean;solids:(x:number,z:number)=>readonly Solid[]};
export type Move={x:number;z:number;sprint:boolean;crouch:boolean;walk:boolean;jump:boolean};
export type Gait='idle'|'crouch'|'walk'|'jog'|'sprint'|'jump'|'fall'|'slide';
export type Body={x:number;y:number;z:number;vx:number;vy:number;vz:number;yaw:number;grounded:boolean;sinceGround:number;sinceJump:number;gait:Gait;landed:number};

export const still:Move={x:0,z:0,sprint:false,crouch:false,walk:false,jump:false};
export const standing=(x:number,y:number,z:number,yaw=0):Body=>({x,y,z,vx:0,vy:0,vz:0,yaw,grounded:true,sinceGround:0,sinceJump:Infinity,gait:'idle',landed:Infinity});

/** How much of the chosen speed is left when moving along `grade` (rise over run in the direction of travel). */
export function gradeFactor(grade:number){
 if(grade>=0)return Math.max(.3,1-.75*grade);
 return grade>-.35?1-.25*grade:Math.max(.6,1.0875+(grade+.35)*.9);
}
export function topSpeed(m:Move){const n=Math.min(1,Math.hypot(m.x,m.z));return n*(m.crouch?SPEED.crouch:m.sprint?SPEED.sprint:m.walk?SPEED.walk:SPEED.jog)}

export function gaitOf(b:Body,m:Pick<Move,'crouch'>,sliding:boolean):Gait{
 if(!b.grounded)return b.vy>0?'jump':'fall';
 if(sliding)return'slide';
 const v=Math.hypot(b.vx,b.vz);
 if(m.crouch)return'crouch';
 return v<.15?'idle':v<3.1?'walk':v<6?'jog':'sprint';
}

/** Pushes a circle out of the solids it touches, so the player slides around trunks and never sticks. */
export function pushOut(x:number,z:number,solids:readonly Solid[]){
 for(let pass=0;pass<3;pass++){let moved=false;
  for(const s of solids){const dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz),r=s.r+RADIUS;if(d>=r)continue;
   if(d<1e-6)x=s.x+r;else{x=s.x+dx/d*r;z=s.z+dz/d*r}moved=true}
  if(!moved)break}
 return{x,z};
}

function slice(land:Land,b:Body,m:Move,dt:number):Body{
 const{x,z}=b;let{y,vx,vy,vz,yaw,grounded}=b;
 const len=Math.hypot(m.x,m.z),dx=len>0?m.x/len:0,dz=len>0?m.z/len:0,g=land.slope(x,z),steep=Math.hypot(g.x,g.z);
 const sliding=grounded&&steep>SLIDE;
 let want=topSpeed(m);if(grounded&&len>0)want*=gradeFactor(g.x*dx+g.z*dz);
 const tx=dx*want,tz=dz*want,ex=tx-vx,ez=tz-vz,gap=Math.hypot(ex,ez);
 const rate=(sliding?4:grounded?(len>0?ACCEL:BRAKE):len>0?AIR:1.5)*dt,k=gap>rate?rate/gap:1;
 vx+=ex*k;vz+=ez*k;
 if(sliding){vx-=g.x/steep*GRAVITY*.7*dt;vz-=g.z/steep*GRAVITY*.7*dt}
 if(len===0&&!sliding&&grounded&&Math.hypot(vx,vz)<.03)vx=vz=0;

 const sinceJump=b.sinceJump+dt;let sinceGround=grounded?0:b.sinceGround+dt,jumped=sinceJump;
 if(sinceJump<=BUFFER&&sinceGround<=COYOTE&&vy<=0){vy=JUMP;grounded=false;sinceGround=Infinity;jumped=Infinity}

 const own=Math.hypot(vx,vz);let nx=x+vx*dt,nz=z+vz*dt;
 const p=pushOut(nx,nz,land.solids(nx,nz));nx=p.x;nz=p.z;
 // Ground that has not arrived, or the edge of the map, is a wall.
 if(!land.ready(nx,nz)){
  // Dropping one axis can undo the radial push, sliding the player back inside a trunk.
  const clear=(a:number,c:number)=>land.ready(a,c)&&land.solids(a,c).every(s=>Math.hypot(a-s.x,c-s.z)>=s.r+RADIUS-1e-7);
  if(clear(nx,z))nz=z;else if(clear(x,nz))nx=x;else{nx=x;nz=z}
 }
 let h=land.height(nx,nz);
 if(grounded){ // too steep to walk up: keep only the part of the step that does not climb
  const run=Math.hypot(nx-x,nz-z);
  if(run>1e-6&&(h-y)/run>CLIMB&&h-y>.02){
   const s=steep||1,cx=-g.z/s,cz=g.x/s,along=(nx-x)*cx+(nz-z)*cz;nx=x+cx*along;nz=z+cz*along;
   if(!land.ready(nx,nz)||(land.height(nx,nz)-y)>.05+Math.abs(along)*CLIMB){nx=x;nz=z}
   h=land.height(nx,nz);
  }
 }
 vx=dt>0?(nx-x)/dt:vx;vz=dt>0?(nz-z)/dt:vz;
 // Something solid may shove the body clear of itself (it arrived there, or a door closed): that moves it, but it is no run-up.
 const got=Math.hypot(vx,vz);if(got>own){const q=own/got;vx*=q;vz*=q}
 let landed=b.landed+dt;
 if(grounded){if(h>=y-.45-Math.hypot(vx,vz)*dt*1.4)y=h;else grounded=false}
 if(!grounded){vy-=GRAVITY*dt;y+=vy*dt;if(y<=h&&vy<=0){y=h;vy=0;grounded=true;sinceGround=0;landed=0}}
 else vy=0;
 const v=Math.hypot(vx,vz);
 if(v>.25){const a=Math.atan2(vx,vz)-yaw;yaw+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-16*dt))}
 const next:Body={x:nx,y,z:nz,vx,vy,vz,yaw,grounded,sinceGround,sinceJump:jumped,gait:'idle',landed};
 next.gait=gaitOf(next,m,sliding);return next;
}

/** Advances real time in slices. A long stall (hidden tab) advances only a tenth of a second. */
export function stepBody(land:Land,b:Body,m:Move,dt:number):Body{
 let left=Number.isFinite(dt)&&dt>0?(dt>2.5?.1:dt):0,s=m.jump?{...b,sinceJump:0}:b;
 const clean={...m,x:Number.isFinite(m.x)?m.x:0,z:Number.isFinite(m.z)?m.z:0,jump:false};
 while(left>1e-9){const t=Math.min(left,STEP);s=slice(land,s,clean,t);left-=t}
 return s;
}

/** Knee bend for the character rig: crouching, landing and sliding. */
export function pose(b:Body,crouch:boolean,reduced:boolean){
 if(crouch||b.gait==='slide')return .74;if(reduced)return 0;
 if(!b.grounded)return b.vy>0?.42:.24;
 return b.landed<.22?.4*Math.sin(Math.PI*b.landed/.22):0;
}
