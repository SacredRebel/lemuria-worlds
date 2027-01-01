// The player's own body doing an activity on the land (doing.ts): the recorded move, the breath laid over it, a staff or a sword in the
// hand, and its way over the ground. A cartwheel really goes somewhere: what the move covers is walked by the world's own walls and
// floor (BodyMotion.carry), so nobody rolls through a house.
import type {Bone,Group,Object3D} from 'three';
import {BREATHS,breathAt,fetchMove,goes,SET,type Breath,type Mover,type Person} from '../movement/index.mjs';
import {Track} from '../movement/track.mjs';
import type {BodyLayer} from './body-layer';
import {breathBody} from './breath-body';
import {ACTS,type Act} from './acts';
import {doing,once,sayWord,stopAct,type Doing} from './doing';
import {armsOf,holdTool,makeTool,type Arms} from './held-tool';
import type {Dress} from './human-materials';

const need=['Hips','Neck','Spine1','Spine2','Head','LeftShoulder','RightShoulder','LeftHandMiddle1','RightHandMiddle1','LeftHandIndex1','RightHandPinky1'];

export class Performer{
 private seen=0;private on='';private held:{t:{root(t:number,k:number):number;seconds:number;loop:unknown};x:number;z:number;at:number}|null=null;private breath:{b:Breath;t:number;w:number}|null=null;
 private tool:{kind:string;one:Group;two:Group;arms:Arms|null}|null=null;private bones=new Map<string,Bone>();
 constructor(private kit:Person,private layer:BodyLayer,private frame:Object3D,private dress:Dress|null,private tall:()=>number,/** The menu's own figure only shows what is being looked at: an id, or null. Undefined: the player. */private look:()=>string|null|undefined=()=>undefined){frame.traverse(o=>{if((o as Bone).isBone&&!this.bones.has(o.name))this.bones.set(o.name,o as Bone)})}
 private shown:Doing|null=null;private raw=false;
 private asked():Doing|null{const id=this.look();if(id===undefined)return doing();if(!id)return this.shown=null;if(this.shown?.act.id!==id){const act=ACTS.find(a=>a.id===id);this.shown=act?{act,n:this.seen+1}:null}return this.shown}
 private stop(){if(this.look()===undefined)stopAct();this.end()}
 /** Before the body's own step. True while it does something; `free` is false on a horse, in the water, on a wall. */
 step(m:Mover,free:boolean,/** The world can walk what the move covers; if not, the body shows its own travel. */walks=true):boolean{
  this.raw=!walks&&this.look()===undefined;
  const d=this.asked();if(!d){this.end();return false}
  const moves=!free||m.mode!=='ground'||m.want>0||!!m.crouch;
  if(d.n!==this.seen){if(moves){this.stop();return false}if(m.speed>.25)return false;this.end();this.seen=d.n;this.begin(d.act)}
  else if(moves||m.speed>.3){this.stop();return false}
  const b=this.kit.body,a=b.act;if(!a||d.act.breath)return true;
  if(!a.t.loop&&b.time>a.t.seconds+(once(d.act)?.05:.5)){if(once(d.act)){this.stop();return false}b.time=0;b.changed=true;if(this.held)this.held.at=0,this.held.x=this.held.z=0}
  return true;
 }
 private begin(a:Act){
  const n=this.seen,k=this.kit,mine=a.id+'@'+SET.now+(this.raw?'-raw':'');this.on=mine;const go=(name:string)=>{if(this.on===mine&&this.seen===n)k.play(name,{hold:true,half:.2})};
  if(a.breath){const b=BREATHS.find(x=>x.id===a.breath)!;this.breath={b,t:0,w:0};if(b.base==='idle')k.stop();else go(b.base)}
  else if(a.kit)void k.moves.need(a.kit).then(()=>go(a.kit!)).catch(()=>this.missing());
  else if(a.file)void fetchMove('acts/'+a.file).then(f=>{
   if(!k.body.own.has(mine)){const on=this.raw?null:goes(f),t=new Track((on??f) as never,k.rig);k.body.own.set(mine,Object.create(t,{name:{value:mine},goes:{value:!!on}}))}
   go(mine);const t=k.body.own.get(mine);this.held=t.goes?{t,x:0,z:0,at:0}:null}).catch(()=>this.missing());
  if(a.tool&&a.tool!=='glow'){const one=makeTool(a.tool),two=makeTool(a.tool);one.visible=two.visible=false;this.tool={kind:a.tool,one,two,arms:armsOf(this.frame)}}
 }
 private missing(){console.warn('This move did not come');this.stop()}
 private end(){if(!this.on)return;this.on='';this.kit.stop();this.held=null;if(this.breath){this.breath=null;this.dress?.breath(0,0)}if(this.tool){this.tool.one.removeFromParent();this.tool.two.removeFromParent();this.tool=null}}
 /** After the body and its face: the way over the ground, the breath, what is in the hands. */
 after(m:Mover,dt:number,carry?:(x:number,z:number)=>void){
  if(!this.on)return;const b=this.kit.body,h=this.held;
  if(h&&carry&&b.act?.t.name===this.on){const s=b.size,t=Math.min(b.time,h.t.seconds);if(t<h.at-.01){h.x=h.t.root(0,0)*s;h.z=h.t.root(0,2)*s}h.at=t;const x=h.t.root(t,0)*s,z=h.t.root(t,2)*s,dx=x-h.x,dz=z-h.z,sin=Math.sin(m.yaw),cos=Math.cos(m.yaw);h.x=x;h.z=z;if(dx||dz)carry(dx*cos+dz*sin,dz*cos-dx*sin)}
  if(this.breath)this.breathe(dt);
  const T=this.tool;if(T?.arms){const up=this.frame.parent;if(up&&T.one.parent!==up){up.add(T.one,T.two)}this.frame.updateMatrixWorld(true);holdTool(T.kind,T.arms,T.one,T.two);if(up)for(const o of[T.one,T.two])up.worldToLocal(o.position)}
 }
 private breathe(dt:number){
  const s=this.breath!,k=this.kit;s.t+=dt;s.w=Math.min(1,s.w+dt/.8);const now=breathAt(s.b,s.t),lying=s.b.base==='laytoidle';if(this.look()===undefined)sayWord(now.word);
  // lying: the first moment of getting up is lying flat on the back
  if(lying&&k.body.act?.t.name==='laytoidle')k.body.time=0;
  this.dress?.breath(now.belly*s.w,now.chest*s.w,lying?this.frame.position.y+.004:undefined);
  if(need.every(n=>this.bones.has(n))){const own=!!this.dress&&this.bones.has('Bip01_LEye');breathBody(this.layer,n=>this.bones.get(n)!,own?s.b:{...s.b,hands:s.b.hands==='rise'||s.b.hands==='knees'?s.b.hands:'rest'},now,this.tall()/1.75,s.w*s.w*(3-2*s.w),this.dress?.front??[.2,.2])}
  if(s.b.eyes){this.layer.shape('eyeBlinkLeft',s.w);this.layer.shape('eyeBlinkRight',s.w)}if(now.mouth)this.layer.shape('viseme_aa',now.mouth);
 }
 dispose(){if(this.on)this.stop()}
}
