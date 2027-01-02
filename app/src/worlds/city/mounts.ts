// The ranger's horse and the wind reader's eagle: they stand at their doors, and while a task asks for it one rides them. The horse
// goes by Living Earth's own riding rules, the eagle by the sky's (avatar-pack/sky.ts); this file only puts the player on their backs.
import {Matrix4,Mesh,Vector3,type Object3D} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {Horse,HORSE_FILE} from '../living-earth/kit/horse';
import {getOff,getOn,rider,stepRide,tiltOf,type Ride} from '../living-earth/kit/ride';
import {mountOf} from '../../avatar-pack/Skyride';
import {BEASTS,fly,type Air,type Flight} from '../../avatar-pack/sky';
import type {Seat} from '../../avatar-pack/saddle';
import type {Mover} from '../../movement/index.mjs';
import {CRYSTAL,DOOR,doors,ground,land,MARKET,putSolid,SIZE,solidsAt,TEMPLE,terrain,water,type P2} from './plan';
import type {Hands} from './hands';
import {EAGLE,HORSE} from './tasks';
export type Seated={kind:'horse'|'eagle';each:(at:{x:number;y:number;z:number})=>void};
const BIRD={...BEASTS.find(b=>b.id==='eagle')!,air:[7,12.5,19] as [number,number,number],turn:1.35,climb:7};
const inside=(x:number,z:number)=>Math.hypot(x,z)<SIZE-9;
/** Where a horse may go: open ground, no wall or column, no water deeper than its knees. */
export const roam=(x:number,z:number)=>{if(!inside(x,z))return false;const y=ground(x,z,1e9);if(water(x,z)>terrain(x,z)+.5&&y<water(x,z)+.05)return false;for(const s of solidsAt(x,z)){const ex=(s.bx??s.x)-s.x,ez=(s.bz??s.z)-s.z,t=Math.max(0,Math.min(1,((x-s.x)*ex+(z-s.z)*ez)/(ex*ex+ez*ez||1)));if(Math.hypot(x-s.x-ex*t,z-s.z-ez*t)<s.r+.62&&y+1.6>s.y0&&y+.3<s.y1)return false}return true};
const flat=(x:number,z:number)=>ground(x,z,1e9);
/** The tops of what stands high, so that one flies over it and not through it. */
const sky=(x:number,z:number)=>{let y=inside(x,z)?terrain(x,z):land(x,z);const d=Math.hypot(x,z);if(d<TEMPLE.r+2)y=Math.max(y,TEMPLE.y+TEMPLE.high+2.6);if(d<5)y=Math.max(y,d<4?CRYSTAL.y+9:y);if(Math.hypot(x-MARKET.x,z-MARKET.z)<MARKET.r+2)y=Math.max(y,MARKET.floor+4.2);for(const q of doors)if(Math.abs(q.x-x)<5&&Math.abs(q.z-z)<5&&Math.hypot(q.x-x,q.z-z)<DOOR.r+1)y=Math.max(y,q.y+DOOR.high+2.8);return y};
const AIR:Air={floor:sky,sea:0,roof:46,far:78,x:0,z:0,sink:0};
export class Mounts{
 on:Seated|null=null;private horse:Horse|null=null;private bird:Awaited<ReturnType<typeof mountOf>>|null=null;private asked=new Set<string>();private gone=false;private ride:Ride|null=null;private stand={x:HORSE.x,z:HORSE.z,yaw:HORSE.yaw,id:1};private f:Flight={x:EAGLE.x,y:0,z:EAGLE.z,yaw:EAGLE.yaw,pitch:0,roll:0,v:0,vy:0,mode:'ground',beat:0,t:9};
 private seat:Seat={k:0,hands:{left:new Vector3(),right:new Vector3()}};private up=0;private home:{t:number;long:number;a:Vector3;b:Vector3;c:Vector3;yaw:number}|null=null;private M=new Matrix4();private v=new Vector3();private rest=0;/** The next ring's height, which the eagle leans to by itself. */aim:number|null=null;
 constructor(private parent:Object3D,private shadow:boolean){this.f.y=terrain(EAGLE.x,EAGLE.z)}
 private ask(kind:'horse'|'eagle'){if(this.asked.has(kind))return;this.asked.add(kind);const fail=(e:Error)=>{console.warn('It could not load: '+e.message);window.setTimeout(()=>this.asked.delete(kind),8000)};
  if(kind==='horse')void new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(HORSE_FILE).then(g=>{if(this.gone)return;this.horse=new Horse(g,[],this.shadow);this.horse.root.rotation.order='YXZ';this.parent.add(this.horse.root)},fail);
  else void mountOf('eagle').then(m=>{if(this.gone){m.dispose();return}m.root.rotation.order='YXZ';if(!this.shadow)m.root.traverse(o=>{if(o instanceof Mesh)o.castShadow=false});this.bird=m;this.parent.add(m.root)},fail)}
 ready(kind:'horse'|'eagle'){return!!(kind==='horse'?this.horse:this.bird)}
 /** Nobody walks through an animal that stands there. */
 private posts:{horse?:()=>void;eagle?:()=>void}={};
 private post(kind:'horse'|'eagle',p:P2&{yaw:number},long:number,r:number){const s=Math.sin(p.yaw)*long,c=Math.cos(p.yaw)*long,y=terrain(p.x,p.z);this.posts[kind]??=putSolid({x:p.x-s,z:p.z-c,bx:p.x+s,bz:p.z+c,r,y0:y-.5,y1:y+1.9,thin:true})}
 private unpost(kind:'horse'|'eagle'){this.posts[kind]?.();delete this.posts[kind]}
 mount(s:Seated,m:Mover){this.unpost(s.kind);this.on=s;this.home=null;if(s.kind==='horse')this.ride=getOn(this.stand,{x:m.x,z:m.z,yaw:m.yaw});else{this.f={...this.f,mode:'ground',t:0,v:0,vy:0};this.up=.9}}
 /** Asks to come down: beside the horse here; the eagle first flies back to its place. */
 down(view=0){if(!this.on)return;if(this.on.kind==='horse'){if(this.ride&&!this.ride.leaving){const q=getOff(this.ride,roam,view);if(q)this.ride=q}}else if(!this.home){const f=this.f,b=new Vector3(EAGLE.x,terrain(EAGLE.x,EAGLE.z),EAGLE.z),a=new Vector3(f.x,f.y,f.z),out=Math.min(30,a.distanceTo(b)*.45),/* it comes in from over the city */c=new Vector3(b.x+Math.sin(EAGLE.yaw)*out,Math.max(a.y,b.y+9),b.z+Math.cos(EAGLE.yaw)*out);this.home={t:0,long:Math.max(3,(a.distanceTo(c)+c.distanceTo(b))/12),a,b,c,yaw:f.yaw}}}
 get leaving(){return!!this.home||!!this.ride?.leaving}
 /** One step with somebody on its back. Puts the mover where the rider is; false when they stand on the ground again. */
 step(m:Mover,h:Hands&{rise?:boolean;sink?:boolean},dt:number):{seat:Seat}|null{
  const on=this.on;if(!on)return null;const still=(x:number,y:number,z:number,yaw:number)=>{m.x=x;m.y=y;m.z=z;m.yaw=yaw;m.vx=m.vy=m.vz=0;m.speed=m.want=0;m.mode='ground';m.events=[]};
  if(on.kind==='horse'){const l=Math.hypot(h.x,h.z),n=this.ride&&stepRide(this.ride,{x:l>.08?h.x:0,z:l>.08?h.z:0,sprint:h.sprint,walk:false,crouch:false,jump:false} as never,dt,roam,flat);if(!n){const r=this.ride!;this.stand={x:r.x,z:r.z,yaw:r.yaw,id:1};still(r.foot.x,flat(r.foot.x,r.foot.z),r.foot.z,r.foot.yaw);m.tilt=null as never;this.ride=null;this.on=null;this.seat.k=0;return null}
   const gone=Math.hypot(n.x-this.ride!.x,n.z-this.ride!.z);this.ride=n;const at=rider(n),y0=flat(at.x,at.z),y=y0+(flat(n.x,n.z)-y0)*at.k,H=this.horse;if(H){const q=tiltOf(n,flat);H.root.position.set(n.x,flat(n.x,n.z),n.z);H.root.rotation.set(q.x,n.yaw,q.z);H.move(gone,n.v,dt);if(at.k>.9){H.root.updateMatrixWorld(true);const c=Math.cos(at.yaw),s=Math.sin(at.yaw),Y=y+at.up+H.bob;H.hold([this.seat.hands.left,this.seat.hands.right].map(p=>new Vector3(at.x+p.x*c+p.z*s,Y+p.y,at.z-p.x*s+p.z*c)))}else H.hold(null)}
   still(at.x,y+at.up+(H?.bob??0)*at.k,at.z,at.yaw);this.seat.k=at.k;on.each({x:n.x,y,z:n.z});return{seat:this.seat}}
  const f=this.f,B=this.bird,H=this.home;
  if(H){H.t+=dt/H.long;const t=Math.min(1,H.t),u=1-(1-t)**1.7,p=(q:number)=>(1-q)*(1-q),x=(q:number)=>p(q)*H.a.x+2*q*(1-q)*H.c.x+q*q*H.b.x,z=(q:number)=>p(q)*H.a.z+2*q*(1-q)*H.c.z+q*q*H.b.z,y=(q:number)=>p(q)*H.a.y+2*q*(1-q)*H.c.y+q*q*H.b.y,nx=x(u),nz=z(u),ny=y(u),go=Math.atan2(nx-f.x,nz-f.z),far=Math.hypot(nx-f.x,nz-f.z);if(far>.02){const by=Math.atan2(Math.sin(go-f.yaw),Math.cos(go-f.yaw));f.yaw+=by*(1-Math.exp(-3*dt));f.roll+=(-Math.max(-.5,Math.min(.5,by))-f.roll)*(1-Math.exp(-2*dt))}f.v=far/Math.max(dt,.001);f.pitch+=((t<.85?-.16:.12)-f.pitch)*(1-Math.exp(-2.5*dt));f.beat+=((t>.8?1:.15)-f.beat)*(1-Math.exp(-3*dt));f.x=nx;f.z=nz;f.y=Math.max(ny,terrain(nx,nz));f.mode=t>.97?'ground':'air';
   if(t>=1){f.mode='ground';f.v=0;f.roll=f.pitch=0;f.y=terrain(f.x,f.z);this.on=null;this.home=null;this.seat.k=0;const s=Math.sin(f.yaw+Math.PI/2),c=Math.cos(f.yaw+Math.PI/2);still(f.x+s*1.8,flat(f.x+s*1.8,f.z+c*1.8),f.z+c*1.8,f.yaw);m.tilt=null as never;return null}}
  else{// the stick as the player holds it, seen from behind
   const s=Math.sin(h.yaw),c=Math.cos(h.yaw),side=h.x*c-h.z*s,fore=h.x*s+h.z*c;this.up=Math.max(0,this.up-dt);const lean=this.aim!==null&&!h.rise&&!h.sink?Math.max(-1,Math.min(1,(this.aim-f.y-1.2)/4)):0,air={...AIR,sink:-lean*3.2};fly(f,{x:side,z:this.up>0?-1:fore,up:!!h.rise||this.up>0,down:!!h.sink,fast:h.sprint},BIRD,dt,air);if(f.mode==='ground'&&this.up<=0&&f.t>.3)f.mode='air'}
  let sx=f.x,sy=f.y+1.6,sz=f.z;if(B){B.root.position.set(f.x,f.y,f.z);B.root.rotation.set(-f.pitch,f.yaw,f.roll);B.root.updateMatrixWorld(true);B.update(f,BIRD,dt,false);B.root.updateMatrixWorld(true);B.seat(this.M);this.v.setFromMatrixPosition(this.M).applyMatrix4(B.root.matrixWorld);sx=this.v.x;sy=this.v.y;sz=this.v.z}
  still(sx,sy,sz,f.yaw);m.tilt={x:-f.pitch,z:f.roll,high:0} as never;this.seat.k=1;on.each(f);return{seat:this.seat}}
 /** How the view follows: further back, and round behind in the air. */
 get view(){return this.on?.kind==='eagle'?{back:8.6+this.f.v*.08,high:2.5,behind:this.f.yaw}:{back:4.9,high:1.95,behind:null}}
 /** While nobody rides: they stand there and breathe, where one can see them. */
 idle(dt:number,eye:Vector3){const see=(p:P2)=>Math.hypot(p.x-eye.x,p.z-eye.z);
  if(this.on?.kind!=='horse'){const d=see(this.stand);if(d<60)this.ask('horse');if(this.horse){this.post('horse',this.stand,.8,.3);this.horse.root.visible=d<90;if(d<90){this.rest+=dt;const p=this.stand,q=tiltOf({...getOn(p,p)},flat);this.horse.root.position.set(p.x,flat(p.x,p.z),p.z);this.horse.root.rotation.set(q.x,p.yaw,q.z);this.horse.hold(null);this.horse.move(0,0,dt)}}}
  if(this.on?.kind!=='eagle'){const d=see(this.f);if(d<60)this.ask('eagle');if(this.bird){this.post('eagle',this.f,.8,.55);this.bird.root.visible=d<100;if(d<100){const f=this.f;f.mode='ground';f.v=0;f.y=terrain(f.x,f.z);this.bird.root.position.set(f.x,f.y,f.z);this.bird.root.rotation.set(0,f.yaw,0);this.bird.root.updateMatrixWorld(true);this.bird.update(f,BIRD,dt,false)}}}}
 dispose(){this.gone=true;this.unpost('horse');this.unpost('eagle');this.horse?.root.removeFromParent();this.horse?.dispose();this.bird?.root.removeFromParent();this.bird?.dispose()}
}
