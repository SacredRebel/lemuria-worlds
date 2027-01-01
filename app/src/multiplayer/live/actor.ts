// What another traveller's body does, from the little that travels: how they get about, and which recorded move since when.
// The steps themselves are found by the movement kit from the path, so a foot on the ground stays there.
import {carried,createMover,type Mover,type Person} from '../../movement/index.mjs';
import {moveName} from '../shared/moves';
import type {Moved} from '../shared/wire';
import type {Act} from './protocol';
type Where={x:number;y:number;z:number;yaw:number;speed:number};
/** The older, shorter words for a few moves: all that Playground's own way knows, and bodies without the recording. */
const SAID:Partial<Record<Act,string>>={sit:'sit-ground-idle',wave:'wave',heart:'bow',dance:'dance1'};
/** Poses one stays in until they are given up. */
const HELD=/^(sit|sitLook|meditate|pray|sleeping|sitting-(idle|talking|writing)|driving|mount-idle|levitate-idle|glide|flying-forward)$/;
export type Wanted={name:string;/** Seconds into it at this moment. */at:number;hold:boolean;key:string}|null;
/** Which move belongs over the walking now. `t`: the moment that is drawn, by the room's clock. */
export function wanted(act:Act,m:Pick<Moved,'move'|'since'|'ride'>|undefined,speed:number,t:number):Wanted{
 if(m?.ride==='climb'||m?.ride==='swim')return null;
 if(m?.ride==='glide')return{name:'glide',at:0,hold:true,key:'glide'};if(m?.ride==='hover')return{name:'levitate-idle',at:0,hold:true,key:'hover'};
 if(m?.ride==='horse'||m?.ride==='wings')return{name:'mount-idle',at:0,hold:true,key:'ride'};if(speed>.4)return null;
 const name=m?.move?moveName(m.move):null;if(name)return{name,at:Math.max(0,(t-m!.since)/1000),hold:HELD.test(name),key:name+m!.since};
 const short=m?.ride==='seat'&&act==='sit'?'sit':SAID[act];return short?{name:short,at:0,hold:HELD.test(short),key:short}:null;
}
export class Actor{
 readonly mover:Mover;private key='';private left=0;private wait={key:'',at:0};private carrying=false;
 constructor(at:Where){this.mover=createMover(at.x,at.y,at.z,at.yaw)}
 /** One step: the mover goes where the traveller is drawn, and the body is asked for the move. */
 step(kit:Person,at:Where,act:Act,m:Moved|undefined,t:number,dt:number):Mover{
  const w=this.mover,climb=m?.ride==='climb'?moveName(m.move):null;w.scale=kit.scale;
  if(climb){this.drop(kit);if(w.mode!=='held'){w.vx=w.vy=w.vz=0;w.turn=null}w.x=at.x;w.y=at.y;w.z=at.z;w.yaw=at.yaw;w.mode='held';w.speed=w.want=0;w.events=[];w.crouch=false;
   if(kit.moves.has(climb)||kit.moves.real?.[climb]){const was=w.pose?.move===climb?w.pose.time as number:null,now=Math.max(0,(t-m!.since)/1000);// the beat of the news is not the beat of the climb
     w.pose={move:climb,time:was===null||Math.abs(now-was)>.5?now:was+(now-was)*Math.min(1,dt*10)}}
   else{kit.moves.more?.();if(climb.length>2)void kit.moves.need(climb).catch(()=>{/* the last pose stays */})}return w}
  w.pose=null;const sit=m?.ride==='horse'||m?.ride==='wings'||m?.ride==='seat';
  carried(w,{x:at.x,y:at.y,z:at.z,yaw:at.yaw,air:!sit&&(act==='air'||m?.ride==='glide'||m?.ride==='hover'),swim:m?.ride==='swim',crouch:act==='crouch'},dt);if(sit){w.vx=w.vz=w.speed=w.want=0;w.mode='ground'}
  const hands=Boolean(m?.carry)&&!sit;if(hands&&!this.carrying){if(kit.moves.has('act-carry-box'))this.carrying=kit.play('act-carry-box',{upper:true});else void kit.moves.need('act-carry-box').catch(()=>{/* hands stay free */})}else if(!hands&&this.carrying){this.carrying=false;kit.body.upper=null}
  const q=wanted(act,m,at.speed,t);if(!q){this.drop(kit);return w}if(q.key===this.key){if(this.left>0&&(this.left-=dt)<=0)kit.stop();return w}
  const move=kit.moves.get(q.name) as {seconds:number;loop?:boolean}|null;if(!move){if(this.wait.key!==q.key)this.wait={key:q.key,at:q.at};void kit.moves.need(q.name).catch(()=>{/* a normal stand */});return w}
  // A recording that had to be fetched first is shown whole, a little late, not from somewhere in its middle.
  if(this.wait.key===q.key&&!move.loop&&q.at-this.wait.at<6)q.at=this.wait.at;
  // Held, so that being drawn half a step nearer to a partner does not break it off; what is not a pose ends by itself.
  const from=q.at>.3?q.at:0;this.key=q.key;this.left=0;if(move.loop||q.at<move.seconds-.15){kit.play(q.name,{from:move.loop?q.at%move.seconds:from,hold:true,half:.18});if(!move.loop&&!q.hold)this.left=move.seconds-from-.02}else if(q.hold)kit.play(q.name,{from:Math.max(0,move.seconds-.1),hold:true,half:.18});else kit.stop();return w;
 }
 private drop(kit:Person){if(this.key){this.key='';this.left=0;kit.stop()}}
}
/** Nobody is drawn inside somebody else: whoever stands closer than an arm's length to this player is shown a little to the side. */
export function beside(me:{x:number;z:number},p:{x:number;z:number},id:string,room=.62){
 const dx=p.x-me.x,dz=p.z-me.z,d=Math.hypot(dx,dz);if(d>=room)return{x:p.x,z:p.z};const a=d>.05?Math.atan2(dx,dz):parseInt(id.slice(0,4),16)/65536*Math.PI*2;return{x:me.x+Math.sin(a)*room,z:me.z+Math.cos(a)*room};
}
// ---- How much of everybody is drawn ----
export type Level='near'|'mid'|'far'|'none';
/** How many may be drawn whole, and how many simpler, at each step down. Everybody else is the light figure. */
export const BUDGET=[[4,14],[2,8],[1,4],[0,2]] as const;
const REACH={near:11,mid:34,far:260};
/** Gives every traveller their detail, nearest first. `was` keeps people from flickering between two. */
export function share(list:readonly {id:string;d:number}[],step:number,was:ReadonlyMap<string,Level>):Map<string,Level>{
 const[near,mid]=BUDGET[step],out=new Map<string,Level>();let a=0,b=0;
 for(const p of[...list].sort((x,y)=>x.d*(was.get(x.id)==='near'?.85:1)-y.d*(was.get(y.id)==='near'?.85:1))){const w=was.get(p.id),on=(r:number,l:Level)=>p.d<r*(w===l?1.12:1);
  if(a<near&&on(REACH.near,'near')){a++;out.set(p.id,'near')}else if(a+b<near+mid&&on(REACH.mid,'mid')){b++;out.set(p.id,'mid')}else out.set(p.id,on(REACH.far,'far')?'far':'none')}
 return out;
}
/** Steps down by itself when pictures come slowly, and up again after a good while. It compares with what this computer manages
 *  with few people about, so a slow computer alone is not taken for a crowd. */
export class Pacer{
 step=0;private mean=0;private base=0;private t=0;private good=0;
 constructor(start=0){this.step=start}
 tick(dt:number,people:number):number{
  if(!(dt>0)||dt>1)return this.step;this.mean=this.mean?this.mean+(dt-this.mean)*.05:dt;this.t+=dt;if(people<3){this.base=this.base?this.base+(this.mean-this.base)*.02:this.mean;this.step=Math.max(0,this.step-(this.t>6&&this.step?1:0));if(this.t>6)this.t=0;return this.step}
  if(this.t<1.5)return this.step;this.t=0;const fair=Math.max(1/50,(this.base||1/50)*1.15);
  if(this.mean>fair&&this.step<BUDGET.length-1){this.step++;this.good=0}else if(this.mean<fair*.8&&this.step){if(++this.good>=6){this.step--;this.good=0}}else this.good=0;return this.step;
 }
}
