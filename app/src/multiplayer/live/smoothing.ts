// Other travellers, drawn a moment in the past so they glide between the positions that really arrived.
import type {Pose} from './protocol';
export type Drawn={x:number;y:number;z:number;yaw:number;speed:number};type Sample=Drawn&{t:number};
export const SNAP=12,EXTRAPOLATE=220,LEAST=90,MOST=1400,CATCH_UP=10;
const turn=(a:number,b:number,k:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
/** One traveller's recent path. `t` is when the traveller was there, on this device's clock, in milliseconds;
 * `now` is when the news arrived. How old the last news had become by then is how far in the past they must be drawn. */
export class Track{
 private s:Sample[]=[];private gap=250;private place='';private shift=0;delay=300;private directAt=-1e9;private wall=-Infinity;private asked=-Infinity;
 add(p:Pose,t:number,direct=false,now=t){
  if(direct)this.directAt=t;else if(t-this.directAt<600)return;// straight from the traveller beats news by way of the server
  const l=this.s[this.s.length-1];if(l&&t<=l.t)return;
  if(p.place!==this.place||(l&&Math.hypot(p.x-l.x,p.z-l.z)>SNAP)){this.s=[];this.place=p.place}
  else if(l){const g=Math.max(t,now)-l.t;this.gap+=(Math.min(1400,g)-this.gap)*(g>this.gap?.35:.05)}
  this.s.push({x:p.x,y:p.y,z:p.z,yaw:p.yaw,speed:p.speed,t});if(this.s.length>24)this.s.shift();
 }
 /** The room only speaks when somebody moves. Before the first step after a rest, they stood where they were: the pause is not a slow line. */
 rested(t:number){const l=this.s[this.s.length-1];if(l&&l.speed<.15&&t-l.t>200)this.s.push({...l,t})}
 private shown:{x:number;y:number;z:number;now:number;place:string}|null=null;
 /** Where the traveller was last drawn, without moving them on. */
 get seen(){return this.shown}
 /** Where to draw the traveller now. After a gap in the news they hurry to catch up; they never blink across. */
 at(now:number):Drawn|null{
  const q=this.path(now);if(!q)return null;const w=this.shown;let{x,z,speed}=q;
  if(w&&w.place===this.place){const d=Math.hypot(x-w.x,z-w.z),dt=Math.max(0,now-w.now)/1000,most=Math.max(CATCH_UP,q.speed*1.5)*dt;if(dt>1.5||d>SNAP){/* drawn afresh */}else if(d>most&&d>.02){const k=most/d;x=w.x+(x-w.x)*k;z=w.z+(z-w.z)*k;speed=Math.max(speed,Math.min(CATCH_UP,d))}}
  this.shown={x,y:q.y,z,now,place:this.place};return{...q,x,z,speed};
 }
 private path(now:number):Drawn|null{
  const s=this.s;if(!s.length)return null;const want=Math.min(MOST,Math.max(LEAST,this.gap*1.1));// Settles over the same second or so of real time, whether the screen draws 5 pictures a second or 120.
  this.delay+=(want-this.delay)*(1-Math.exp(-1.2*Math.min(1,Math.max(0,Number.isFinite(this.asked)?(now-this.asked)/1000:1/60))));this.asked=now;
  // The clock may slow or hurry a little as the delay settles, but it never runs backwards.
  const t=Math.max(this.wall,now-this.delay);this.wall=t;if(t<=s[0].t)return s[0];
  for(let i=s.length-1;i>0;i--)if(s[i-1].t<=t&&t<=s[i].t){const a=s[i-1],b=s[i],k=(t-a.t)/(b.t-a.t),d=Math.hypot(b.x-a.x,b.z-a.z)/((b.t-a.t)/1000);return{x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k,yaw:turn(a.yaw,b.yaw,k),speed:Math.min(12,d)}}
  const b=s[s.length-1],a=s[s.length-2],late=t-b.t;if(!a||b.speed<.15||late>EXTRAPOLATE*4)return{...b,speed:0};
  const k=Math.min(late,EXTRAPOLATE)/(b.t-a.t);return{x:b.x+(b.x-a.x)*k,y:b.y+(b.y-a.y)*k,z:b.z+(b.z-a.z)*k,yaw:b.yaw,speed:late>EXTRAPOLATE?0:b.speed};
 }
}
