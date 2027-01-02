// Somebody who lives in the city: walks on the same ground with the same steps as the player, turns to whoever comes, talks with a
// moving mouth, does things with a tool in the hands. A body is only fetched when it can be seen, one after the other.
import {Group,Vector3,type Object3D} from 'three';
import {armsOf,holdTool,makeTool,type Arms} from '../../avatar-pack/held-tool';
import {Saying,type Mood} from '../../avatar-pack/moods';
import type {KitMove} from '../../avatar-pack/motion-kit';
import {detailAt,PersonBody,type Detail} from '../../avatar-pack/person-body';
import type {PersonLook} from '../../avatar-pack/people';
import type {Cut} from '../../avatar-pack/robe';
import {createMover,FEEL,stand,stepMover,towards,wayToStop,type Mover} from '../../movement/index.mjs';
import {warm} from './look';
import {ground,place,type P2} from './plan';
import {wayTo} from './nav';
import {feels} from './feelings';
/** Ways whose standing about is too much of a dance for somebody who only waits. */
const ODD=new Set(['dreamer','graceful','calm','balance','tiptoe']);
let line:Promise<unknown>=Promise.resolve();
const turn=(a:number,b:number)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
/** How far people are drawn, as a factor on the kit's own distances: less on a phone. */
export const SIGHT={k:1,near:58};
export class Soul{
 /** False: too many are nearer. The body is given back once nobody looks closely. */may=true;readonly m:Mover;body:PersonBody|null=null;private asked=false;private gone=false;private detail:Detail='none';
 way:P2[]=[];/** Turns to this place when standing; null: as at home. */face:P2|null=null;private eyes:Vector3|null=null;private wantYaw:number;
 /** In a talk with the player: between their own lines they are the one who listens. */attends=false;
 private line=new Saying();
 get speaking(){return this.line.on}private act:{id:string;until:number;then?:()=>void;breath?:string}|null=null;private tool:Group|null=null;private toolB:Group|null=null;private kind='';private arms:Arms|null=null;private t=0;private run=false;private stuck=0;
 constructor(public look:PersonLook&{cut?:Cut},public home:P2&{yaw:number;/** Known where one place lies over another. */y?:number},private parent:Object3D,private shadow:boolean){this.m=createMover(home.x,ground(home.x,home.z,home.y??5),home.z,home.yaw);this.wantYaw=home.yaw}
 get at():P2{return this.m}
 to(p:P2){return Math.hypot(p.x-this.m.x,p.z-this.m.z)}
 go(p:P2,run=false){this.way=wayTo(this.m,p);this.run=run;this.stop();return this.way.length>0}
 halt(){this.way=[]}
 goHome(){if(this.to(this.home)>.5){this.go(this.home)}this.face=null}
 /** Plays something by name; loops go on until `seconds` are over or something else comes. */
 do(id:string,{tool='',seconds=0,then,hold=false,from=0,breath}:{tool?:string;breath?:string;seconds?:number;then?:()=>void;hold?:boolean;/** How far into the move it begins (s). */from?:number}={}){
  this.act={id,until:seconds?this.t+seconds:Infinity,then,breath};this.body?.breathe(breath??null);if(id)this.body?.kit?.play(id,from>.2?{hold,from,half:.4}:{hold});this.take(tool)}
 stop(){if(this.act){this.act=null;this.body?.breathe(null);this.body?.kit?.stop()}this.take('')}
 get doing(){return this.act?.id??null}
 private hid=false;
 private take(kind:string){if(kind===this.kind)return;this.kind=kind;for(const g of[this.tool,this.toolB])g?.removeFromParent();this.tool=this.toolB=null;if(kind){this.tool=makeTool(kind);this.parent.add(this.tool);if(kind==='glow'){this.toolB=makeTool(kind);this.parent.add(this.toolB)}}}
 /** Says a line, with the feeling that belongs to it (feelings.ts). */
 say(text:string,mood:Mood|null=feels(text)){this.line.start(text,mood);if(!this.way.length&&(!this.act||/^talk/.test(this.act.id)))this.do(text.length>70?'talkWarm':'talk',{seconds:Math.max(1.4,this.line.length)})}
 /** Where the right hand is now. */
 hand(out=new Vector3()){if(this.arms)return this.arms.hands[1].getWorldPosition(out);return out.set(this.m.x+Math.sin(this.m.yaw)*.4,this.m.y+1.2,this.m.z+Math.cos(this.m.yaw)*.4)}
 tick(dt:number,eye:Vector3,front:Vector3){
  this.t+=dt;const m=this.m;let push={x:0,z:0,run:false,sprint:false,crouch:false,jump:false};
  if(this.way.length){const g=this.way[0],d=Math.hypot(g.x-m.x,g.z-m.z),last=this.way.length===1;if(d<(last?.25:.8)||last&&d<wayToStop(m.speed)*.9){this.way.shift();this.stuck=0}else{const p=towards(m,g,{near:.15}) as P2;push={...push,x:p.x,z:p.z,run:this.run&&this.way.length>1};this.stuck=m.speed<.1?this.stuck+dt:0;if(this.stuck>2.5){this.way=[];this.stuck=0}}}
  const off=Math.hypot(m.x-eye.x,m.z-eye.z);
  if(!this.body&&off>SIGHT.near*SIGHT.k+8&&this.way.length){/* nobody sees the steps: along the way, at the same pace */const g=this.way[0],d=Math.hypot(g.x-m.x,g.z-m.z)||1,l=Math.min(d,1.5*dt);m.x+=(g.x-m.x)/d*l;m.z+=(g.z-m.z)/d*l;m.y=ground(m.x,m.z,m.y+.6);m.yaw=Math.atan2(g.x-m.x,g.z-m.z)}
  else if(this.way.length||m.speed>.02||m.vy)stepMover(m,push,place,dt);
  else{const at=this.face;this.wantYaw=at?Math.atan2(at.x-m.x,at.z-m.z):this.to(this.home)<1?this.home.yaw:this.wantYaw;const by=turn(m.yaw,this.wantYaw);if(Math.abs(by)>.03)m.yaw+=Math.sign(by)*Math.min(Math.abs(by),dt*(1.2+Math.abs(by)*1.6));m.speed=m.want=0}
  if(this.act&&this.t>=this.act.until){const f=this.act.then;this.stop();f?.()}
  // --- the body, only where it can be seen ---
  const dx=m.x-eye.x,dz=m.z-eye.z,d=Math.hypot(dx,dz),seen=d<5||(dx*front.x+dz*front.z)/d>.25;
  if(!this.body){if(!this.asked&&this.may&&d<SIGHT.near*SIGHT.k){this.asked=true;const made=line.then(async()=>{if(this.gone)return;const b=await PersonBody.make(this.look,this.shadow,['idle','talk' as KitMove]);if(this.gone){b.dispose();return}if(this.look.cut)b.robed(this.look.cut);b.kit?.play('idle');b.kit?.stop();await warm.up(b.group);if(this.gone){b.dispose();return}this.body=b;this.parent.add(b.group);this.arms=armsOf(b.group);if(this.act?.breath)b.breathe(this.act.breath);if(this.act?.id)b.kit?.play(this.act.id,{});await new Promise(r=>setTimeout(r,30))}).catch(()=>{window.setTimeout(()=>{this.asked=false},8000)});line=made}return}
  if(!this.may&&d>16){this.take('');this.body.dispose();this.body.group.removeFromParent();this.body=null;this.arms=null;this.asked=false;this.detail='none';return}
  const b=this.body,k=b.kit?.body as undefined|{own:Map<string,unknown>;now:unknown;state:string;enterIdle:(half:number)=>void};if(k&&ODD.has(this.look.way??'')&&k.own.delete('idle')&&k.state==='idle'){k.now=null;k.enterIdle(.25)}
  const want=detailAt(d,this.detail,SIGHT.k);if(want!==this.detail)b.setDetail(this.detail=want);if(want==='none')return;
  const near=d<.62&&eye.y>m.y-.1&&eye.y<m.y+2;if(near)b.group.visible=false;else if(this.hid)b.group.visible=true;this.hid=near;/* the view passes through somebody: not from the inside */
  const tell=this.line.tick(dt,{close:want==='near',calm:FEEL.still,warmth:this.face?.5:.2});
  if(this.face&&d<14){this.eyes??=new Vector3();this.eyes.set(this.face.x,(this.face as P2&{y?:number}).y??m.y+1.6,this.face.z)}else this.eyes=null;
  stand(b.group,m);b.update(dt,{mover:m,speed:m.speed,planted:true,ground:(x,z)=>ground(x,z,m.y),look:this.eyes,mouth:tell.mouth,feeling:tell.feeling,warmth:tell.warmth,listening:this.attends&&!tell.on&&!this.way.length&&!FEEL.still,inView:seen});
  if(this.tool&&this.arms){this.tool.visible=want!=='far'&&!near;if(this.tool.visible)holdTool(this.kind,this.arms,this.tool,this.toolB)}
 }
 dispose(){this.gone=true;this.take('');this.body?.dispose();this.body=null}
}
