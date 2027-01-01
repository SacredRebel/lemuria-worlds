// Riding through the air: the rules, without a picture. Walk or gallop, take off, climb, glide, bank, dive, land. Trial.
/** Metres and seconds. */
export type Beast={id:string;name:string;line:string;trot:number;gallop:number;/** Slowest, cruising and fastest in the air. */air:readonly[number,number,number];turn:number;climb:number};
export const BEASTS:readonly Beast[]=[
 {id:'dragon',name:'Dragon',line:'Heavy and strong. Breathes fire.',trot:2.2,gallop:5,air:[7,17,30],turn:1.05,climb:9},
 {id:'pegasus',name:'Pegasus',line:'White wings, light on the air.',trot:1.6,gallop:9.5,air:[5,14,26],turn:1.5,climb:9},
 {id:'unicorn',name:'Unicorn',line:'No wings: it gallops on a rainbow.',trot:1.6,gallop:11,air:[4,12,22],turn:1.8,climb:7},
 {id:'eagle',name:'Giant eagle',line:'Quick, and glides a long way.',trot:1.2,gallop:3,air:[8,19,36],turn:1.6,climb:10}];
export type Island={x:number;z:number;r:number;y:number};
export const ISLES:readonly Island[]=[{x:0,z:0,r:46,y:18},{x:95,z:-70,r:24,y:34},{x:-85,z:-105,r:30,y:26},{x:20,z:-190,r:22,y:52},{x:-120,z:40,r:20,y:40},{x:115,z:70,r:26,y:24}];
/** Low hills that run out flat to the rim, so nobody steps off a bump. */
export const top=(i:Island,x:number,z:number)=>{const d=Math.hypot(x-i.x,z-i.z)/i.r;return i.y+Math.max(0,1-d*d)*(Math.sin(x*.13)*Math.cos(z*.11)+1)*.9};
/** The ground under a place, null over the sea. */
export const floor=(x:number,z:number)=>{const i=ISLES.find(i=>Math.hypot(x-i.x,z-i.z)<i.r);return i?top(i,x,z):null};
export type Push={x:number;z:number;up:boolean;down:boolean;fast:boolean};
export type Flight={x:number;y:number;z:number;yaw:number;pitch:number;roll:number;v:number;vy:number;mode:'ground'|'air';/** 1: beating its wings hard, 0: gliding. */beat:number;/** Seconds in this mode. */t:number};
export const start=():Flight=>({x:0,y:floor(0,18)!,z:18,yaw:Math.PI,pitch:0,roll:0,v:0,vy:0,mode:'ground',beat:0,t:0});
/** Where one flies: the ground (null over open water), the lowest and the highest one may go, and the round the sky ends at. `sink`: how fast one comes down without a wish. */
export type Air={floor:(x:number,z:number)=>number|null;sea:number;roof:number;far:number;x:number;z:number;sink:number};
const TRIAL:Air={floor,sea:3,roof:120,far:260,x:0,z:-50,sink:.45},ease=(a:number,b:number,k:number,dt:number)=>a+(b-a)*(1-Math.exp(-k*dt)),clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function fly(f:Flight,p:Push,b:Beast,dt:number,air:Air=TRIAL):void{
 dt=Math.min(dt,.05);f.t+=dt;const ahead=clamp(-p.z,-1,1),side=clamp(p.x,-1,1);
 if(f.mode==='ground'){
  f.v=ease(f.v,ahead>0?ahead*(p.fast?b.gallop:b.trot*(b.gallop>8?2.4:1)):0,ahead>0?2.2:5,dt);if(f.v<.02&&ahead<=0)f.v=0;
  f.yaw-=side*(f.v>.3?1.7:1.1)*dt;f.roll=ease(f.roll,0,6,dt);f.pitch=ease(f.pitch,0,6,dt);f.beat=0;
  const x=f.x+Math.sin(f.yaw)*f.v*dt,z=f.z+Math.cos(f.yaw)*f.v*dt,g=air.floor(x,z);
  if(g===null){if(f.v>4){f.mode='air';f.t=0;f.vy=1.5}else f.v=0}else{f.x=x;f.z=z;f.y=g}
  if(p.up&&f.mode==='ground'){f.mode='air';f.t=0;f.vy=b.climb*.7;f.v=Math.max(f.v,b.air[0]*.6)}
  return}
 const wantV=ahead<-.2?b.air[0]:p.fast?b.air[2]:ahead>.2?b.air[1]:b.air[0]+(b.air[1]-b.air[0])*.35;
 f.v=ease(f.v,wantV,p.fast?.9:.7,dt);const wantUp=p.up?b.climb:p.down?-b.climb*1.6:-air.sink;f.vy=ease(f.vy,wantUp,p.up||p.down?2.2:1.5,dt);if(p.down)f.v=Math.min(b.air[2]*1.15,f.v+6*dt);
 // the lean leads and the turn follows it, as with a real wing
 f.roll=ease(f.roll,side*.75,2.6,dt);f.yaw-=f.roll/.75*b.turn*dt;f.pitch=ease(f.pitch,clamp(Math.atan2(f.vy,Math.max(f.v,4)),-.7,.6),3,dt);f.beat=ease(f.beat,p.up?1:p.fast?.8:p.down?0:ahead>.2?.45:f.v<b.air[0]*1.3?.7:.15,3,dt);
 let x=f.x+Math.sin(f.yaw)*f.v*dt,z=f.z+Math.cos(f.yaw)*f.v*dt,y=f.y+f.vy*dt;const far=Math.hypot(x-air.x,z-air.z);
 // the end of the sky: it brings you round, it is no wall
 if(far>air.far){const home=Math.atan2(air.x-x,air.z-z);f.yaw+=Math.atan2(Math.sin(home-f.yaw),Math.cos(home-f.yaw))*Math.min(1,dt*1.6)}
 const g=air.floor(x,z);
 if(g!==null&&y<g){if(f.y<g-.6){x=f.x;z=f.z;f.v=Math.max(b.air[0]*.5,f.v*.6);f.vy=Math.max(f.vy,b.climb)/* a cliff: up along it */}else if(f.t>.6){f.mode='ground';f.t=0;f.vy=0;y=g;f.v=Math.min(f.v,b.gallop)}else y=g}
 f.x=x;f.z=z;f.y=clamp(y,air.floor(x,z)??air.sea,air.roof);if(f.y===air.sea)f.vy=Math.max(0,f.vy);
}
/** Gold rings to fly through. */
export const RINGS=[[0,34,-40],[38,40,-78],[95,50,-70],[75,58,-130],[20,68,-190],[-45,50,-155],[-85,42,-105],[-115,52,-30],[-120,56,40],[-50,38,55]] as const;
export const through=(f:Flight,r:readonly[number,number,number])=>Math.hypot(f.x-r[0],f.y+1.4-r[1],f.z-r[2])<6;
