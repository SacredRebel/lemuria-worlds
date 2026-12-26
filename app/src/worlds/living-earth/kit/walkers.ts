// How a villager walks: the way they face is the way they go, so their feet never skate sideways. They see others coming
// and give way in good time, keep to walkable ground, and turn before they set off. Pure, so it is tested without a screen.
export type Body={x:number;z:number;vx:number;vz:number;r:number};
export type Walker={x:number;z:number;yaw:number;/** Metres a second now. */pace:number;/** Seconds without getting on. */stuck?:number};
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
/** Reynolds separation: a push away from every body nearer than both radii plus `gap`, strongest when touching. */
export function separation(x:number,z:number,r:number,others:readonly{x:number;z:number;r:number}[],gap=1){
 let px=0,pz=0;for(const o of others){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),reach=r+o.r+gap;if(d>=reach||d<1e-6)continue;const w=(reach-d)/reach;px+=dx/d*w;pz+=dz/d*w}
 return{x:px,z:pz};
}
/** The heading to walk: towards the waypoint, bent away from neighbours; head-on, it steps to the right instead of stalling. */
export function steer(dx:number,dz:number,push:{x:number;z:number}){
 const len=Math.hypot(dx,dz)||1,ux=dx/len,uz=dz/len,m=Math.hypot(push.x,push.z);if(m<1e-6)return{x:ux,z:uz};
 let vx=ux+push.x*1.6,vz=uz+push.z*1.6;if((push.x*ux+push.z*uz)/m<-.7){vx+=-uz*m;vz+=ux*m}// right of the path
 const l=Math.hypot(vx,vz);return l<1e-6?{x:-uz,z:ux}:{x:vx/l,z:vz/l};
}
/** Looks ahead: where paths will cross within `horizon` seconds, a step aside now, and less haste for whoever has the other on their right. */
export function foresee(me:Body,others:readonly Body[],horizon=2.8){
 let x=0,z=0,ease=1;const pace=Math.hypot(me.vx,me.vz);if(pace<.15)return{x,z,ease};const rx=-me.vz/pace,rz=me.vx/pace;
 for(const o of others){const dx=o.x-me.x,dz=o.z-me.z,vx=me.vx-o.vx,vz=me.vz-o.vz,vv=vx*vx+vz*vz;if(vv<.02)continue;const t=(dx*vx+dz*vz)/vv;if(t<=0||t>horizon)continue;
  const cx=dx-vx*t,cz=dz-vz*t,miss=Math.hypot(cx,cz),need=me.r+o.r+.4;if(miss>=need)continue;
  const w=(1-miss/need*.7)*(1-t/horizon*.75),side=cx*rx+cz*rz,op=Math.hypot(o.vx,o.vz),along=op>.15?(me.vx*o.vx+me.vz*o.vz)/(pace*op):0;
  // Meeting face to face, both keep right; otherwise each goes round the side that is open.
  const way=along<-.6&&side<.35?1:side>0?-1:1;x+=rx*way*w*1.5;z+=rz*way*w*1.5;
  if(op>.15&&Math.abs(along)<.75&&dx*rx+dz*rz>0)ease=Math.min(ease,1-w*.75)}
 return{x,z,ease};
}
/** One step towards (tx,tz). Returns how far the waypoint still is. `walkable` says where feet may go. */
export function walkOn(a:Walker,tx:number,tz:number,want:number,others:readonly Body[],walkable:(x:number,z:number)=>boolean,dt:number,r=.4){
 const dx=tx-a.x,dz=tz-a.z,len=Math.hypot(dx,dz);if(len<1e-4)return 0;
 const push=separation(a.x,a.z,r,others,.45),see=foresee({x:a.x,z:a.z,vx:Math.sin(a.yaw)*a.pace,vz:Math.cos(a.yaw)*a.pace,r},others);
 // Close to the goal the goal wins, or two people bound for one bench would circle it.
 const k=Math.min(1,len/1.2);let h=steer(dx,dz,{x:(push.x+see.x)*k,z:(push.z+see.z)*k});
 // A way that leads off the walkable ground is tried further and further towards the path.
 const free=(q:{x:number;z:number})=>walkable(a.x+q.x*.55,a.z+q.z*.55);if(!free(h)){const ux=dx/len,uz=dz/len;for(const t of[.5,1]){const x=h.x+(ux-h.x)*t,z=h.z+(uz-h.z)*t,l=Math.hypot(x,z)||1;h={x:x/l,z:z/l};if(free(h))break}}
 const off=wrap(Math.atan2(h.x,h.z)-a.yaw),rate=a.pace<.35?2.6:3.4;a.yaw=wrap(a.yaw+clamp(off*7,-rate,rate)*dt);
 // Nobody strides off sideways: turn first, then walk; a sharp bend is taken slowly.
 const left=Math.abs(wrap(Math.atan2(h.x,h.z)-a.yaw)),goal=left>1.15?0:want*see.ease*Math.max(.3,Math.cos(left)**2);a.pace+=clamp(goal-a.pace,-2.8*dt,1.7*dt);
 const s=a.pace*dt,nx=a.x+Math.sin(a.yaw)*s,nz=a.z+Math.cos(a.yaw)*s,was=len;
 if(walkable(nx,nz)||!walkable(a.x,a.z)){a.x=nx;a.z=nz}else{a.pace=Math.max(0,a.pace-6*dt)}
 // Never inside one another, whatever else is going on.
 for(const o of others){const ox=a.x-o.x,oz=a.z-o.z,d=Math.hypot(ox,oz),min=(r+o.r)*.8;if(d<min&&d>1e-4){const e=Math.min(min-d,1.2*dt),mx=a.x+ox/d*e,mz=a.z+oz/d*e;if(walkable(mx,mz)){a.x=mx;a.z=mz}}}
 const now=Math.hypot(tx-a.x,tz-a.z);a.stuck=was-now>.12*dt?0:(a.stuck??0)+dt;return now;
}
/** Has this waypoint been reached, or passed on the way to the next? */
export const reached=(a:Walker,tx:number,tz:number,last:boolean)=>{const dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);return d<(last?.14:.5)||(!last&&d<1.3&&dx*Math.sin(a.yaw)+dz*Math.cos(a.yaw)<0)};
