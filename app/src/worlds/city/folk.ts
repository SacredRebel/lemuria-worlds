// The people of the city and their day: they walk from one thing to the next on the paths, do it with their hands, greet whoever comes
// by, and one button joins them. A body only for the nearest; the others are simple figures, all of them drawn at once.
import {Color,ConeGeometry,CylinderGeometry,Group,InstancedMesh,Matrix4,MeshLambertMaterial,Quaternion,SphereGeometry,Sprite,SpriteMaterial,Vector3,BufferAttribute,AdditiveBlending,type BufferGeometry} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {topicsFor} from '../living-earth/kit/citizen-intelligence.mjs';
import {dayName,feastOf,feasts,type Feast} from './calendar';
import {duskAt,hourAt,inForm,LINES,nowOn,residents,spotOfTurn,turnAt,type Doing,type Resident} from './day';
import {puff} from './look';
import {Soul} from './people';
import {sitters} from './roof';
import {teachers} from './teachers';
import {FIRE,HOMES,MARKET,TERRACE,WATER,WISDOM,WORK,type P2} from './plan';
import type {Offer} from './tasks';
export type Company={menu:()=>{say:(t:string,ms?:number)=>void;hud:()=>void}|undefined;talk:(s:Soul,who:string,role:string,text:string,answers:{icon:string;name:string;line?:string;run?:()=>void}[])=>void;lead:(to:P2,name:string)=>void;/** The player does the same: a move that goes on until they walk. */same:(d:Doing,yaw:number,from?:number)=>void;still:()=>boolean;/** The player rests until the hour comes. */wait:(until:()=>boolean)=>void};
type One={r:Resident;s:Soul;turn:string;since:number;hello:number;busy:number;lines:number;late:number};
/** A person seen from afar: a robe, a head. One shape for all, coloured by the robe. */
function figure(){const paint=(g:BufferGeometry,c:[number,number,number]|null)=>{const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c??[1,1,1],i*3);g.setAttribute('color',new BufferAttribute(a,3));g.deleteAttribute('uv');return g.index?g.toNonIndexed():g};
 return mergeGeometries([paint(new CylinderGeometry(.15,.27,1.05,8,1).translate(0,.62,0),null),paint(new ConeGeometry(.23,.5,8).translate(0,1.27,0),null),paint(new SphereGeometry(.115,8,6).translate(0,1.58,.01),[.62,.42,.31]),paint(new SphereGeometry(.125,8,6).scale(1,.9,1).translate(0,1.63,-.03),[.13,.09,.07])])!}
export class Folk{
 readonly group=new Group();readonly all:One[];private crowd:InstancedMesh;private seconds:number;private next=0;private rank=0;private fast=false;joined:One|null=null;readonly feast:Feast|null;private flames:Sprite[]=[];private lamps:Sprite[]=[];private t=0;
 private M=new Matrix4();private Q=new Quaternion();private S=new Vector3(1,1,1);private P=new Vector3();private UP=new Vector3(0,1,0);
 constructor(private c:Company,shadow:boolean,private most:number,now=new Date()){
  this.feast=feastOf(now);this.seconds=this.feast?(17.3-7.2)*60:0;
  this.all=[...residents,...sitters,...teachers].map((r,i)=>{const at=r.stays?.at??(this.feast&&!r.lines?this.gather(i):spotOfTurn(turnAt(r,this.hour))),s=new Soul(r.look,at,this.group,shadow);s.may=false;return{r,s,turn:'',since:0,hello:-60,busy:0,lines:i,late:(i*7%14)/14*.5}});
  const g=figure(),m=new MeshLambertMaterial({vertexColors:true});this.crowd=new InstancedMesh(g,m,this.all.length);this.crowd.frustumCulled=false;this.all.forEach((o,i)=>this.crowd.setColorAt(i,new Color(o.r.look.cut?.cloth??o.r.look.top??'#e9e2d2')));this.group.add(this.crowd);
  // the fire in the bowl: a few soft flames that breathe, seen by day as a little glow
  for(const[x,y,w,h,col,o]of[[0,.98,.95,1.35,'#ff9a3c',.85],[.12,.9,.6,.95,'#ffd27a',.9],[-.14,.88,.55,.8,'#ff6a2a',.7],[0,1.0,5.2,4.2,'#ff8a3a',.2]]as const){const s=new Sprite(glowSprite(col,o));s.position.set(FIRE.x+x,TERRACE+y,FIRE.z);s.scale.set(w,h,1);s.userData={w,h,o};s.renderOrder=7;this.flames.push(s);this.group.add(s)}
  // evening: light in the round homes, under the market and in the houses
  for(const[x,y,z,w]of[...HOMES.map(h=>[h.x+Math.sin(h.yaw)*2.9,TERRACE+1.5,h.z+Math.cos(h.yaw)*2.9,3.4]),[MARKET.x,MARKET.y+2.2,MARKET.z,8],[WISDOM.x,WISDOM.y+2.4,WISDOM.z,6],[WATER.x,WATER.y+2.2,WATER.z,5],[WORK.x,WORK.y+2.2,WORK.z,6]]){const s=new Sprite(glowSprite('#ffb45e',0));s.position.set(x,y,z);s.scale.set(w,w*.8,1);s.visible=false;s.renderOrder=7;this.lamps.push(s);this.group.add(s)}
 }
 get hour(){return hourAt(this.seconds)}
 /** Evening, 0 to 1. */
 get dusk(){return duskAt(this.hour)}
 /** On a day the circle keeps, everybody comes, all day long. */
 private gather(i:number){const a=i/residents.length*2*Math.PI+.2,r=i%2?2.6:3.15,x=FIRE.x+r*Math.sin(a),z=FIRE.z+r*Math.cos(a);return{x,z,yaw:a+Math.PI}}
 private now(o:One,i:number):{key:string;at:P2&{yaw:number};do:Doing}{if(o.r.stays)return{key:'stays',...o.r.stays};if(this.feast&&!o.r.lines){const t=o.r.day[o.r.day.length-1];return{key:'feast',at:this.gather(i),do:t[3]}}const h=this.hour,t=turnAt(o.r,h-o.late<6&&h>=6?6:h-o.late);return{key:t[0]+t[1]+t[2],at:spotOfTurn(t),do:t[3]}}
 /** What they do at this moment, once they stand there. */
 doing(o:One):Doing|null{const n=this.now(o,this.all.indexOf(o));return o.s.way.length||o.s.to(n.at)>1.2||!n.do.act?null:n.do}
 leave(){this.joined=null;this.fast=false}
 private join(o:One,d:Doing){const s=o.s,face=d.together?s.m.yaw:Math.atan2(s.m.x+Math.sin(s.m.yaw)*1.5-this.me.x,s.m.z+Math.cos(s.m.yaw)*1.5-this.me.z);this.joined=o;this.also(d,face);s.face=null;const line=this.line(o);s.say(line);this.c.menu()?.say(line,5200)}
 private me:P2={x:0,z:0};/** Somebody on the roof over the market is not within reach from below. */private level=(s:Soul,m:P2&{y?:number})=>Math.abs(s.m.y-(m.y??s.m.y))<1.8;
 /** Something they care about: the topics of their trade, one after the other. */
 private line(o:One){if(o.r.lines)return o.r.lines[o.lines++%o.r.lines.length];const topics=topicsFor(o.r.trade,'trade'),t=topics[o.lines%topics.length],l=LINES[t]??LINES.cooperation;return l[Math.floor(o.lines++/topics.length)%l.length]}
 private speak(o:One){const s=o.s,c=this.c,d=this.doing(o),r=o.r,fire={x:FIRE.x+5.1,z:FIRE.z-3.4},evening=this.hour>=18.4||this.hour<5;s.stop();s.face=this.me;o.busy=8;
  const what=()=>{const n=nowOn(this.hour);c.talk(s,r.who,r.role,this.feast?`${this.feast.name}! Everybody is at the fire today.`:n.text,[{icon:'foot',name:'Walk me there',run:()=>c.lead(this.feast?fire:n.place,'the others')},{icon:'check',name:'Thank you'}])};
  const days=()=>{const f=feasts(new Date(),3);c.talk(s,r.who,r.role,'We count the moons and the sun ourselves. Next: '+f.map(x=>`${x.name}, ${dayName(x.at)}`).join('. ')+'.',[{icon:'check',name:'Thank you'}])};
  const with_=d?.join?[{icon:d.icon??'hand',name:d.join,run:()=>{o.busy=0;this.resume(o);this.join(o,d)}}]:[];
  const ask=(a:{name:string;text:string})=>({icon:'talk',name:a.name,run:()=>c.talk(s,r.who,r.role,a.text,[...with_,...(r.asks??[]).filter(x=>x!==a).map(ask),{icon:'check',name:'Thank you'}])});
  c.talk(s,r.who,r.role,this.line(o),[...with_,...(r.asks??[]).map(ask),...(r.asks?[]:[{icon:'sun',name:'What is going on now?',run:what}]),...(!r.asks&&(evening||this.feast||r.trade==='elder'||r.trade==='musician')?[{icon:'fire',name:'When do you gather at the fire?',run:days}]:[]),{icon:'foot',name:'See you around'}])}
 private resume(o:One){const d=this.doing(o);o.s.face=null;if(!d){o.s.stop();return}const f=d.form&&inForm(d.form,this.t);o.s.do(f?f.act:d.act,{tool:d.tool??'',breath:d.breath,from:f?f.from:o.r.stays?.do.from??0})}
 /** The player does what the others do, in the same movement at the same moment. */
 private also(d:Doing,face:number){const f=d.form&&inForm(d.form,this.t);this.along=d.form?{d,face,act:f!.act}:null;this.c.same(f?{...d,act:f.act}:d,face,f?f.from:0)}private along:{d:Doing;face:number;act:string}|null=null;
 /** The next movement of a form: whoever stands in it goes over. */
 private lead(){for(const o of this.all){if(o.busy>0||o.s.face||!/^act-(tai|yoga)-/.test(o.s.doing??''))continue;const d=this.doing(o);if(!d?.form)continue;if(inForm(d.form,this.t).act!==o.s.doing)this.resume(o);const soon=inForm(d.form,this.t+6).act;if(soon!==o.s.doing)void o.s.body?.kit?.moves.need(soon).catch(()=>{})}
  const a=this.along;if(a&&!this.joined)this.along=null;else if(a&&inForm(a.d.form!,this.t).act!==a.act)this.also(a.d,a.face)}
 /** The nearest of them that a hand can reach, and what it does there. */
 offer(m:P2,best:number):Offer|null{this.me=m;if(this.joined){const o=this.joined;return{word:'Talk to '+o.r.who,icon:'talk',run:()=>{this.speak(o)}}}
  let near:One|null=null;for(const o of this.all){const d=o.s.to(m);if(d<best&&o.s.body&&this.level(o.s,m)){best=d;near=o}}if(near){const o=near,d=this.doing(o);return d?.join&&!o.r.asks?{word:d.join,icon:d.icon??'hand',run:()=>this.join(o,d)}:{word:'Talk to '+o.r.who,icon:'talk',run:()=>this.speak(o)}}
  if(Math.hypot(m.x-FIRE.x,m.z-FIRE.z)<FIRE.r+.6&&this.hour>=5.5&&this.hour<18&&!this.feast)return{word:'Rest until the evening',icon:'fire',run:()=>{this.fast=true;this.c.wait(()=>!this.fast)}};return null}
 tick(dt:number,eye:Vector3,front:Vector3,m:P2,close:number,runs=true){
  this.t+=dt;this.me=m;if(runs)this.seconds+=dt*(this.fast?55:1);if(this.fast&&this.hour>=19.1){this.fast=false;this.c.menu()?.hud()}
  // one of them looks at the clock at a time: a way through the city is a little work
  this.next-=dt;if(this.next<=0){this.next=.25;const i=this.rank++%this.all.length,o=this.all[i],n=this.now(o,i);if(n.key!==o.turn&&this.joined!==o&&o.busy<=0){o.turn=n.key;o.s.home=n.at;o.s.face=null;if(o.s.to(n.at)>1)o.s.go(n.at);else this.resume(o)}}
  this.lead();
  // the nearest have a body
  if(this.rank%4===0||close!==this.was){this.was=close;const far=this.all.map(o=>[o,o.s.to({x:eye.x,z:eye.z})]as const).sort((a,b)=>a[1]-b[1]),room=Math.max(2,this.most-close);far.forEach(([o,d],k)=>{o.s.may=k<room+(o.s.body?1:0)&&d<60})}
  this.all.forEach((o,i)=>{const s=o.s,d=s.to(m),was=s.way.length;o.busy-=dt;
   s.tick(dt,eye,front);if(was&&!s.way.length){s.home=this.now(o,i).at;this.resume(o)}
   if(s.body&&d<4.4&&this.level(s,m)&&this.t-o.hello>70&&!this.joined&&o.busy<=0){o.hello=this.t;const act=this.doing(o);if(!act?.together&&!/danc|whirl|drum|guitar|sing/.test(act?.act??'')){s.face=m;s.stop();s.do('wave',{seconds:1.8,then:()=>this.resume(o)});s.say(o.r.hello);o.busy=3}this.c.menu()?.say(o.r.who+': '+o.r.hello,3200)}
   if(o.busy<=0&&s.face&&this.joined!==o)this.resume(o);
   const show=!s.body||(s.body.detail==='none');this.P.set(s.m.x,s.m.y,s.m.z);this.Q.setFromAxisAngle(this.UP,s.m.yaw);const k=show?o.r.look.height/1.72:0;this.S.set(k,k*(s.doing==='meditate'?.56:1)*(1+(s.way.length?.012*Math.sin(this.t*9+i):0)),k);this.crowd.setMatrixAt(i,this.M.compose(this.P,this.Q,this.S))});this.crowd.instanceMatrix.needsUpdate=true;
  for(const l of this.lamps){l.visible=this.dusk>.05;l.material.opacity=.42*this.dusk}
  const night=this.feast?Math.max(.6,this.dusk):this.dusk,wild=this.c.still()?.15:1;this.flames.forEach((f,i)=>{const u=f.userData as {w:number;h:number;o:number},w=Math.sin(this.t*(7+i*2.3)+i)*.12*wild+Math.sin(this.t*(3.1+i))*.08*wild,k=.35+.65*night;f.scale.set(u.w*k*(1-w*.5),u.h*k*(1+w),1);f.material.opacity=u.o*(i===3?night:.25+.75*night)*(1+w)})}
 private was=-1;
 dispose(){for(const o of this.all)o.s.dispose();this.crowd.geometry.dispose();(this.crowd.material as MeshLambertMaterial).dispose();this.crowd.dispose();for(const f of this.flames)f.material.dispose();this.group.removeFromParent()}
}
const glowSprite=(color:string,opacity:number)=>new SpriteMaterial({map:puff(),color,opacity,transparent:true,depthWrite:false,blending:AdditiveBlending,fog:false,toneMapped:false});
