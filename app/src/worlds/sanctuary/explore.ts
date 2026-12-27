import {canWalk,type Point,type SanctuaryManifest} from './sanctuary';

export function stick(x=0,z=0):Point {
 const r=Math.hypot(x,z);
 if(!Number.isFinite(r)||r<=.16)return {x:0,z:0};
 const gain=Math.min(1,(r-.16)/.84)/r;
 return {x:x*gain,z:z*gain};
}

export function relative(x:number,z:number,yaw:number):Point {
 const c=Math.cos(yaw),s=Math.sin(yaw);
 return {x:c*x+s*z,z:c*z-s*x};
}

export function controls(){
 return {move:stick(),look:stick(),yaw:0,pitch:0,sensitivity:1,invert:false,first:false,reduced:false,
  jump:-Infinity,/** How high the feet are, with the movement kit; null: the old hop's own arc. */high:null as number|null,pressed:false,crouch:false,layout:'wasd'};
}

// A flat-floor hop. Horizontal collision stays active throughout the arc.
export function lift(seconds:number){
 if(seconds<0||seconds>=.6)return 0;
 return 5*seconds*(.6-seconds);
}

export function aim(c:ReturnType<typeof controls>,horizontal:number,vertical:number){
 const rate=c.sensitivity*(c.reduced ? .8 : 2);
 c.yaw-=horizontal*rate;
 c.pitch=Math.max(-.55,Math.min(.45,c.pitch-vertical*rate*(c.invert?-1:1)));
}

export function crouched(input:{x:number;z:number;run:boolean}){
 const gain=.45/Math.max(1,Math.hypot(input.x,input.z));
 return {x:input.x*gain,z:input.z*gain,run:false};
}

// Same-tab virtual coordinates only. An invalid or obsolete landing falls back to arrival.
export function restoreVisit(raw:string|null,m:SanctuaryManifest,now:number){
 if(!raw)return null;
 try{
  const v=JSON.parse(raw);
  if(v.world!==m.id||!Number.isFinite(v.time)||v.time>now||now-v.time>3600000||
   !Number.isFinite(v.yaw)||typeof v.place!=='string'||!canWalk(m,v))return null;
  return {x:Number(v.x),z:Number(v.z),yaw:Number(v.yaw),place:String(v.place)};
 }catch{return null}
}

// Flex the knees for takeoff, tuck and landing. Reduced motion keeps the steady crouch.
export function bend(c:ReturnType<typeof controls>,now:number){
 if(c.crouch)return .74;
 const t=(now-c.jump)/1000;
 if(c.reduced||t<0||t>=.8)return 0;
 return t<.6 ? .48*Math.sin(t*Math.PI/.6) : .38*Math.sin((t-.6)*Math.PI/.2);
}
