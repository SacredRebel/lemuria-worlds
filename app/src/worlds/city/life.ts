// Who lives in the city, and what one does with them: the keepers at the ten doors, the guide at the arrival, the doors themselves and
// how they open. Plain objects beside the picture; City.tsx gives it a step every frame and asks what the hand can do here.
import {Group,Vector3,type Camera,type Object3D} from 'three';
import {FEEL} from '../../movement/index.mjs';
import {campaignKey} from '../../game/sanctuary-campaign';
import {isFreed,isOpenDoor,keepPart,openWorld,openWorlds,readDoors} from '../../game/open-doors';
import type {Menu} from '../../game/new-menu/side';
import {armsOf,holdTool,makeTool,type Arms} from '../../avatar-pack/held-tool';
import type {Play} from './City';
import {guide as GUIDE,keepers,type Keeper} from './keepers';
import {DOOR,doorOf,doors,putSolid,type Door,type P2,placeOf,SKY,MARKET} from './plan';
import {Soul,SIGHT} from './people';
import {tasks,type Offer,type Task} from './tasks';
import {Mounts} from './mounts';
import {Folk} from './folk';
import {Wings} from './wings';
import {CitySound} from './sound';
import {Steward} from './steward';
import {OwnTree} from './own-tree';
import {Garden} from './garden';
import {OWN} from './plan';
import {SITS} from './stones';
import type {Hands} from './hands';
import {awaits,doorReady,IDEA,met,readyDoor,sees,shutWord,unmet,WAIT,word} from './welcome';
import {inArch,Veils,WIDE} from './veil';
export type Host={play:Play;group:Object3D;shadow:boolean;phone:boolean;scope:string;enter:(id:string)=>void;menu:()=>Menu|undefined;still:()=>boolean;/** The way there on foot, led by the city itself. */lead:(to:P2,name:string)=>void;/** The player's own body, for a tool in the hands. */body:()=>Object3D|null};
type Doing={tool:string;until:number;at?:P2;then?:()=>void};
/** On the roof over the market: whoever stands there is not with those below. */
const up=(m:{x:number;y:number;z:number})=>m.y>MARKET.floor-1&&Math.hypot(m.x-MARKET.x,m.z-MARKET.z)<MARKET.r+2;
const front=(d:Door,ahead:number,beside=0)=>({x:d.x+Math.sin(d.yaw)*ahead+Math.cos(d.yaw)*beside,z:d.z+Math.cos(d.yaw)*ahead-Math.sin(d.yaw)*beside});
export class Life{
 readonly group=new Group();readonly souls=new Map<string,Soul>();readonly guide:Soul;private veils:Veils;private open:Set<string>;private shut=new Map<string,()=>void>();
 private task:{k:Keeper;t:Task;walked:boolean}|null=null;private said:{goal:{icon:string;name:string;line:string};to:P2|null;until?:()=>boolean}|null=null;private doing:Doing|null=null;private tool:Group|null=null;private toolB:Group|null=null;private arms:Arms|null=null;
 private t=0;private through=false;private crossed=false;private lead:{to:string;step:'greet'|'go'|'there'|'lost';t:number}|null=null;private talking:Soul|null=null;private fresh:boolean;/** Somebody came home: placed when the next step is taken, then greeted. */private came:'here'|'wait'|null=null;private wake=0;offer:Offer|null=null;private front=new Vector3();readonly mounts:Mounts;readonly folk:Folk;readonly steward:Steward;private wings:Wings;private own:OwnTree;readonly garden:Garden;private sound=new CitySound();private carried='';private resting:{at?:P2}|null=null;
 constructor(private h:Host){
  h.group.add(this.group);SIGHT.k=h.phone?.62:1;this.steward=new Steward(h.scope);this.open=openWorlds(h.scope);this.fresh=unmet();this.veils=new Veils(id=>this.isOpen(id));this.group.add(this.veils.group);
  for(const k of keepers){const d=doorOf(k.id)!,p=front(d,4.75,1.85),s=new Soul(k.look,{...p,yaw:d.yaw-.25},this.group,h.shadow);this.souls.set(k.id,s)}
  this.guide=new Soul(GUIDE.look,{x:-2.55,z:64.6,yaw:.35},this.group,h.shadow);this.home();
  this.mounts=new Mounts(this.group,h.shadow);for(const d of doors)this.bar(d);
  this.folk=new Folk({menu:h.menu,still:h.still,talk:(a,b,c,d,e)=>this.talk(a,b,c,d,e),lead:h.lead,same:(d,yaw,from)=>{this.faceTo=yaw;this.carried=d.tool??'';this.take(this.carried);this.rest(d.act,from)},wait:until=>{const b=this.bench(9);if(b)this.sit(b);else this.rest('sit-ground-idle');this.waiting=until}},h.shadow,h.phone?7:14);this.wings=new Wings(h.phone);this.own=new OwnTree(h.shadow);this.own.show(this.steward.done,true);this.group.add(this.folk.group,this.wings.group,this.own.group);this.garden=new Garden({play:h.play,group:this.group,scope:h.scope,say:x=>h.menu()?.say(x),still:h.still,busy:()=>this.busy,act:(id,o)=>this.act(id,o)});
 }
 /** One can walk through. */isOpen(id:string){return isOpenDoor(id,this.open)}
 /** Its keeper has opened it, or the player has been there: the keepers and Elowen go by this, also while every door stands open. */private freed(id:string){return isFreed(id,this.open)}
 get opened(){return doors.filter(d=>this.isOpen(d.id)).map(d=>d.id)}
 /** A closed door is a wall of light. */
 private bar(d:Door){const on=!this.isOpen(d.id),was=this.shut.get(d.id);if(on&&!was){const a=front(d,0,-DOOR.arch),b=front(d,0,DOOR.arch);this.shut.set(d.id,putSolid({x:a.x,z:a.z,bx:b.x,bz:b.z,r:.1,y0:d.y-.2,y1:d.y+2.9,thin:true}))}else if(!on&&was){was();this.shut.delete(d.id)}}
 /** The player came home: from a world, or from the start. */
 home(){if(!this.lead&&!this.task)this.came='here'}
 /** What another page or an earlier visit opened meanwhile. */
 refresh(){if(this.through)this.home();this.open=openWorlds(this.h.scope);for(const d of doors){this.bar(d);this.veils.set(d.id,this.isOpen(d.id))}this.through=false;this.crossed=true}

 // ---- talking -------------------------------------------------------------------------------------------------------------------------
 private talk(s:Soul,who:string,role:string,text:string,answers:{icon:string;name:string;line?:string;run?:()=>void}[]){const m=this.h.menu();if(!m)return;this.talking=s;s.attends=true;s.halt();s.say(text);const end=()=>{s.attends=false;this.talking=null};
  m.talk({name:who,role,text,leave:true,close:end,answers:answers.map(a=>({...a,run:()=>{m.closeOver();end();a.run?.()}}))} as never)}
 private meet(k:Keeper){const s=this.souls.get(k.id)!,w=k.words,say=(t:string,a:Parameters<Life['talk']>[4])=>this.talk(s,k.who,k.role,t,a),name=placeOf(k.id)!.name,go={icon:'worlds',name:'Go through',run:()=>this.h.lead(front(doorOf(k.id)!,.2),name)},soon={icon:'foot',name:'Another time'};
  if(k.id==='future-earth')return say(w.lines[0],[{icon:'talk',name:'Go on',run:()=>say(w.lines[1]+' '+w.lines[2],[go,soon])}]);
  const walk=this.isOpen(k.id)?[go]:[];if(this.freed(k.id)&&this.task?.k!==k)return say(w.again,[go,...(w.ask&&tasks[k.id]?[{icon:'check',name:w.ask,run:()=>this.begin(k)}]:[]),soon]);
  // Whoever wants it calm may go through without the task; so may anybody who has begun it.
  const gentle={icon:'heart',name:'Open it for me, please',run:()=>this.finish(k)};
  if(this.task?.k===k)return say(w.on,[...(this.task.t.target()?[{icon:'foot',name:'Walk me there',run:()=>{const p=this.task?.t.target();if(p)this.h.lead(p,'the next step')}}]:[]),...(walk.length?walk:[gentle]),{icon:'check',name:'I am on it'}]);
  const last=()=>say(w.lines[2],[{icon:'check',name:w.ask,run:()=>this.begin(k)},...walk,...(!walk.length&&(this.h.still()||readDoors().part[k.id])?[gentle]:[]),soon]);
  if(readDoors().part[k.id]&&!this.fresh)return last();
  say(w.lines[0],[{icon:'talk',name:'Go on',run:()=>say(w.lines[1],[{icon:'talk',name:'Go on',run:last}])}])}
 start(id:string){const k=keepers.find(x=>x.id===id);if(k){this.fresh=false;this.begin(k)}return !!k}
 private begin(k:Keeper){this.drop();const s=this.souls.get(k.id)!,make=tasks[k.id],part=readDoors().part[k.id]??0;if(!make)return this.finish(k);
  const t=make({me:this.h.play.mover,scene:this.group,keeper:s,scope:this.h.scope,still:this.h.still,act:(id,o)=>this.act(id,o),part,keep:b=>keepPart(k.id,b),done:()=>this.finish(k),say:x=>{s.say(x);this.h.menu()?.say(x)},
   carry:tool=>{this.carried=tool??'';this.take(this.carried);const p=this.h.play;p.drive={...p.drive,act:(tool?'act-carry-box':null) as never,actId:p.drive.actId+1,how:tool?{upper:true}:undefined}},
   rest:(id,at)=>{const p=this.h.play;this.resting=id?{at}:null;p.drive={...p.drive,act:id as never,actId:p.drive.actId+1,how:id?{hold:true}:undefined}},resting:()=>!!this.resting,
   ride:(kind,o)=>{this.h.play.way=[];this.mounts.mount({kind,each:o.each},this.h.play.mover)},riding:()=>!!this.mounts.on,down:()=>this.mounts.down(this.h.play.hands?.now.yaw)});
  this.task={k,t,walked:false};this.said=null;if(this.lead){this.lead=null;this.guide.goHome()}if(t.along)s.go(t.along);this.h.menu()?.say(k.words.on);this.h.menu()?.hud()}
 private drop(){if(!this.task)return;this.stir();const{k,t}=this.task;t.dispose();this.task=null;this.souls.get(k.id)!.goHome()}
 /** The keeper lifts a hand, the light goes over, the door is open. */
 private finish(k:Keeper){const s=this.souls.get(k.id)!,d=doorOf(k.id)!,name=placeOf(k.id)!.name;if(this.task?.k===k){const t=this.task.t;this.task=null;window.setTimeout(()=>t.dispose(),1500)}s.halt();s.face=d;
  window.setTimeout(()=>{s.do('act-magic_1h_forward',{tool:'glow',seconds:2.3,then:()=>{s.face=null;s.say(k.words.thanks);window.setTimeout(()=>s.goHome(),5000)}});this.h.menu()?.say(k.words.thanks,5200);
   window.setTimeout(()=>{this.veils.reveal(k.id,s.hand());window.setTimeout(()=>{openWorld(k.id);this.open.add(k.id);this.bar(d);this.fresh=false;doorReady(k.id);this.said=this.waits(k.id);this.h.menu()?.hud()},1150)},900)},700)}

 // ---- the orchard, and what is found by walking ------------------------------------------------------------------------------------------
 private looked=0;private shutAt=-99;
 private care(m:P2):Offer|null{const S=this.steward,n=S.next;if(!n||this.task||!(S.on||S.done)||Math.hypot(n.at.x-m.x,n.at.z-m.z)>2.2)return null;return{word:n.action,icon:n.icon,run:()=>this.act(n.act,{tool:n.tool??'',seconds:n.tool?4.4:2.4,at:n.tool?{x:OWN.x,z:OWN.z}:undefined,then:()=>{S.step();this.own.show(S.done);S.on=!!S.next;this.h.menu()?.say(n.line,4200);this.h.menu()?.hud()}})}}
 follow(on:boolean){this.steward.on=on&&!!this.steward.next;this.h.menu()?.hud()}
 private find(dt:number,m:P2){this.looked-=dt;if(this.looked>0)return;this.looked=.6;const name=this.steward.visit(m);if(name)this.h.menu()?.say('Found: '+name+'. '+this.steward.districts.length+' of 4 districts, '+this.steward.gates.length+' of 4 gates.',3600)}

 // ---- what the player does ------------------------------------------------------------------------------------------------------------
 act(id:string,{tool='',seconds,at,then,hold}:{tool?:string;seconds:number;at?:P2;then?:()=>void;hold?:boolean}){const p=this.h.play;p.way=[];p.goal='';p.drive={...p.drive,act:id as never,actId:p.drive.actId+1,how:{hold}};this.doing={tool,until:this.t+seconds,at,then};this.take(tool)}
 private take(kind:string){for(const g of[this.tool,this.toolB])g?.removeFromParent();this.tool=this.toolB=null;if(kind){this.tool=makeTool(kind);this.group.add(this.tool);if(kind==='glow'){this.toolB=makeTool(kind);this.group.add(this.toolB)}}}
 /** Whom the view and the player turn to: somebody who is talking to them. */
 get partner():P2|null{return this.talking?.m??(this.mounts.on?null:this.task?.t.look?.()??null)}
 /** A thing in front of the player's feet wants the view further round. */
 get wide(){return !this.talking}
 /** Hands are full: no walking until it is done. */
 private faceTo:number|null=null;private waiting:(()=>boolean)|null=null;
 private rest(id:string,from=0){const p=this.h.play;p.way=[];p.goal='';this.resting={};p.drive={...p.drive,act:id as never,actId:p.drive.actId+1,how:from>.2?{from,half:.4}:undefined}}
 /** On a bench: the body is held there, and stands up again where it stood. */seated:(P2&{y:number;back:P2&{y:number}})|null=null;
 private bench(reach:number){const m=this.h.play.mover;let best:typeof SITS[number]|null=null,d=reach;for(const b of SITS){const e=Math.hypot(b.x-m.x,b.z-m.z);if(e<d&&Math.abs(b.y-m.y)<.7){d=e;best=b}}return best}
 private sit(b:typeof SITS[number]){const m=this.h.play.mover,c=Math.cos(b.yaw),s=Math.sin(b.yaw),side=Math.max(-b.w/2+.35,Math.min(b.w/2-.35,(m.x-b.x)*c-(m.z-b.z)*s));this.rest('sit');this.seated={x:b.x+c*side+s*.1,z:b.z-s*side+c*.1,y:b.y,back:{x:b.x+c*side+s*.85,z:b.z-s*side+c*.85,y:b.y}};this.faceTo=b.yaw;m.speed=0}
 /** One step on the bench; false for whoever does not sit. */
 sits(dt:number){const q=this.seated,m=this.h.play.mover;if(!q)return false;const k=1-Math.exp(-7*dt);m.x+=(q.x-m.x)*k;m.z+=(q.z-m.z)*k;m.y+=(q.y-m.y)*k;m.speed=m.want=0;return true}
 /** Everybody who is there with a body, the nearest first enough: for what lies under their feet. */
 standing(eye:Vector3){const out:{x:number;y:number;z:number;d:number}[]=[];for(const s of[...this.souls.values(),this.guide,...this.folk.all.map(o=>o.s)])if(s.body)out.push({x:s.m.x,y:s.m.y,z:s.m.z,d:Math.hypot(s.m.x-eye.x,s.m.z-eye.z)});return out.sort((a,b)=>a.d-b.d)}
 get busy(){return !!this.doing||this.through||!!this.talking||!!this.resting}
 /** A step of one's own gets one up again. */
 stir(){if(!this.resting||this.talking)return;this.resting=null;this.faceTo=null;this.waiting=null;if(this.seated){const m=this.h.play.mover,b=this.seated.back;m.x=b.x;m.z=b.z;m.y=b.y;this.seated=null}if(this.folk.joined||!this.task){this.carried='';this.take('')}this.folk.leave();const p=this.h.play;p.drive={...p.drive,act:null,actId:p.drive.actId+1,how:undefined}}
 /** One step on somebody's back; false when the player walks by themselves. */
 ridden(h:Hands,dt:number){const p=this.h.play,on=this.mounts.on;if(!on)return false;const to=this.task?.t.target() as (P2&{y?:number})|null;this.mounts.aim=on.kind==='eagle'?to?.y??null:null;const at=this.mounts.step(p.mover,h,dt);p.drive.seat=at?.seat;if(!at)this.h.menu()?.hud();return true}
 use(){const o=this.offer;if(!o)return false;this.offer=null;o.run();return true}
 get goal(){const n=this.steward.on?this.steward.next:null;return this.task?this.task.t.goal():n?{icon:n.icon,name:n.action,line:'The community orchard, '+this.steward.done+' of 6'}:this.said?.goal??null}
 get target():P2|null{return this.task?this.task.t.target():this.steward.on&&this.steward.next?this.steward.next.at:this.said?.to??null}

 // ---- the guide -----------------------------------------------------------------------------------------------------------------------
 private lookFor(id:string){const d=doorOf(id)!;this.lead={to:id,step:'go',t:0};const k=keepers.find(x=>x.id===id)!;this.guide.go(front(d,...WAIT));this.said={goal:{icon:'foot',name:'Follow '+GUIDE.who,line:'To '+k.who+', who keeps the door to '+placeOf(id)!.name},to:front(d,5.6)};this.h.menu()?.hud()}
 private ask(){const shut=doors.filter(d=>!this.freed(d.id)),m=this.h.play.mover,good=word(this.open)?.id,near=shut.sort((a,b)=>Number(b.id===good)-Number(a.id===good)||Math.hypot(a.x-m.x,a.z-m.z)-Math.hypot(b.x-m.x,b.z-m.z)).slice(0,3);
  this.talk(this.guide,GUIDE.who,'Guide',shut.length?'Shall I show you a door? Every keeper is glad to see somebody.':'All the doors know you now. It is good to have you home.',[...near.map(d=>({icon:'worlds',name:placeOf(d.id)!.name,run:()=>this.lookFor(d.id)})),{icon:'foot',name:shut.length?'I will look round first':'It is good to be here'}])}
 /** A door stands open that nobody has gone through yet. */
 private waits(id:string){return{goal:{icon:'worlds',name:'The door to '+placeOf(id)!.name+' is open',line:'Walk through the light'},to:front(doorOf(id)!,.6)}}
 /** Each time somebody comes home: one good next door, named once. */
 private idea(g:Soul,m:{x:number;z:number},hello='Welcome home. '){const r=readyDoor(),w=word(this.open);this.came=null;if(r&&doorOf(r)&&this.isOpen(r)){const t=`${hello}The door to ${placeOf(r)!.name} stands open for you. Walk through the light.`;g.face=m;g.say(t);this.h.menu()?.say(t,6000);this.said=this.waits(r);this.h.menu()?.hud();window.setTimeout(()=>{if(!this.lead)g.goHome()},8000);return}if(!w)return;const text=hello+w.text;g.face=m;g.say(text);this.h.menu()?.say(text,6000);const till=this.t+IDEA;this.said={goal:w.goal,to:front(doorOf(w.id)!,5.6),until:()=>this.freed(w.id)||this.t>till};this.h.menu()?.hud();window.setTimeout(()=>{if(!this.lead)g.goHome()},8000)}
 private walkGuide(dt:number){const p=this.h.play,m=p.mover,g=this.guide,L=this.lead;
  if(this.came==='here'){this.came='wait';if(!L&&(this.fresh||word(this.open))&&!up(m))awaits(g,m)}
  if(p.goal){/* led to a keeper already: nobody steps in the way */if(this.came){this.came=null;g.goHome()}if(!L)return}
  if(this.came==='wait'&&!this.fresh&&!L&&p.since>1.6&&!this.task&&!this.talking&&g.body&&sees(g,m))return this.idea(g,m);
  if(!L){if(this.fresh&&p.since>1.6&&!this.task&&g.body&&sees(g,m)){this.fresh=false;this.lead={to:'living-earth',step:'greet',t:0};g.face=m;g.go(m.z>66?{x:m.x-1.25,z:Math.max(66,m.z-3.4)}:{x:m.x+Math.sin(m.yaw)*3,z:m.z+Math.cos(m.yaw)*3});}else if(g.to(m)<3.4&&!g.way.length)g.face=m;else if(g.face&&g.to(m)>5)g.face=null;return}
  L.t+=dt;
  if(L.step==='greet'){g.face=m;const near=g.to(m)<4.6;if(near&&!this.wake){this.wake=L.t;met();g.halt();g.do('wave',{seconds:2});g.say(GUIDE.hello);this.h.menu()?.say(GUIDE.hello,6000)}
   if(this.wake&&L.t>this.wake+5.6||L.t>22){this.came=null;if(this.freed(L.to)){this.lead=null;if(word(this.open))this.idea(g,m,'');else g.goHome();return}g.say(GUIDE.come);this.h.menu()?.say(GUIDE.come,3500);this.lookFor('living-earth')}return}
  const d=doorOf(L.to)!,far=g.to(m);
  if(L.step==='go'){// she waits where the player falls behind, and goes on when they come
   if(far>9&&g.way.length){g.halt();g.face=m;L.t=0}else if(!g.way.length&&g.to(front(d,...WAIT))>1.2&&far<6){g.face=null;g.go(front(d,...WAIT),far<2.5&&m.speed>2.5)}
   if(far>9&&L.t>25){L.step='lost'}
   if(g.to(front(d,...WAIT))<=1.2&&!g.way.length){g.face=m;if(far<6){L.step='there';L.t=0;const k=keepers.find(x=>x.id===L.to)!,t=L.to==='living-earth'?GUIDE.here:`This is ${k.who}, ${k.role.toLowerCase()}.`;g.say(t);this.h.menu()?.say(t,4500);this.said={goal:{icon:'talk',name:'Talk to '+k.who,line:k.role+' at the door to '+placeOf(k.id)!.name},to:front(d,4.75,1.85),until:()=>this.freed(k.id)}}}}
  else if(L.t>6||L.step==='lost'){if(L.step==='lost')this.said=null;this.lead=null;g.goHome();this.h.menu()?.hud()}}

 private heard=0;
 /** What is heard here; nothing while the menu is open. */
 hear(eye:{x:number;y:number;z:number},resting:boolean){const m=this.h.play.mover,dt=Math.max(0,Math.min(.2,this.t-this.heard));this.heard=this.t;this.sound.tick(resting?1:dt,{me:m,eye,to:this.front,hour:this.folk.hour,dusk:this.folk.dusk,feast:!!this.folk.feast,crouch:!!m.crouch,resting,calm:this.h.still()})}
 // ---- one step ------------------------------------------------------------------------------------------------------------------------
 tick(dt:number,camera:Camera){
  this.t+=dt;const p=this.h.play,m=p.mover,eye=camera.position;camera.getWorldDirection(this.front);
  p.sense.current.listening=!!this.talking?.speaking&&!FEEL.still;
  this.walkGuide(dt);
  for(const[id,s]of this.souls){const d=s.to(m),k=this.talking===s||this.task?.k.id===id&&!s.way.length;if(!s.way.length&&s.doing!=='act-magic_1h_forward'){if(k||d<4.2)s.face=m;else if(s.face&&d>6&&!this.task)s.face=null}
   // she goes ahead to where the task is, and waits for whoever comes along
   if(this.task?.k.id===id&&this.task.t.along&&!this.task.walked){const a=this.task.t.along;if(s.to(a)<.6){this.task.walked=true;s.halt()}else if(d>9&&s.way.length)s.halt();else if(d<6&&!s.way.length)s.go(a,m.speed>2.4)}
   s.tick(dt,eye,this.front)}
  if(this.faceTo!==null){const by=Math.atan2(Math.sin(this.faceTo-m.yaw),Math.cos(this.faceTo-m.yaw));m.yaw+=Math.sign(by)*Math.min(Math.abs(by),dt*4)}if(this.waiting?.()){this.waiting=null;this.stir()}
  this.guide.tick(dt,eye,this.front);this.folk.tick(dt,eye,this.front,m,(this.guide.body?1:0)+[...this.souls.values()].filter(s=>s.body&&s.to(m)<30).length,p.since>=0);this.wings.tick(dt,p.since<0?{x:eye.x,z:eye.z-9}:m,this.h.still(),this.folk.dusk);if(p.since>=0){this.hear(eye,false);this.find(dt,m)}this.mounts.idle(dt,eye);this.own.tick(dt);if(this.mounts.on)this.garden.release();this.garden.tick(dt);this.task?.t.tick(dt);this.veils.still(this.h.still());this.veils.tick(dt,eye);
  if(this.said?.until?.())this.said=null;
  // --- the hands ---
  const D=this.doing;if(D){if(D.at){const want=Math.atan2(D.at.x-m.x,D.at.z-m.z),by=Math.atan2(Math.sin(want-m.yaw),Math.cos(want-m.yaw));m.yaw+=Math.sign(by)*Math.min(Math.abs(by),dt*4)}if(this.t>=D.until){this.doing=null;this.take('');p.drive={...p.drive,act:null,actId:p.drive.actId+1,how:this.carried?{upper:true}:undefined,...(this.carried?{act:'act-carry-box' as never}:{})};if(this.carried)this.take(this.carried);D.then?.()}}
  if(this.tool){const b=this.h.body();if(b){if(!this.arms||!this.arms.hands[0].parent)this.arms=armsOf(b);if(this.arms)holdTool(D?D.tool:this.carried,this.arms,this.tool,this.toolB)}}
  // --- what the hand can do here ---
  let offer:Offer|null=null;if(!D&&!this.talking&&p.since>1){offer=this.task?.t.offer()??null;if(this.mounts.on)offer=this.mounts.leaving?null:this.mounts.on.kind==='horse'?{word:'Get off',icon:'foot',run:()=>this.mounts.down(p.hands?.now.yaw)}:{word:'Fly back down',icon:'foot',run:()=>this.mounts.down()};else if(!offer&&this.garden.held)offer=this.garden.offer();else if(!offer&&this.folk.joined&&this.resting)offer=this.folk.offer(m,2.6);else if(!offer&&!this.resting){let best=2.9;for(const k of keepers){const s=this.souls.get(k.id)!,d=s.to(m);if(d<best&&!s.way.length){best=d;offer={word:'Talk to '+k.who,icon:'talk',run:()=>this.meet(k)}}}if(this.guide.to(m)<Math.min(best,2.4)&&!this.lead)offer={word:'Talk to '+GUIDE.who,icon:'talk',run:()=>this.ask()};offer??=this.care(m)??this.folk.offer(m,2.6)??this.garden.offer();if(!offer){const b=this.bench(1.35);if(b)offer={word:'Sit down',icon:'sit',run:()=>this.sit(b)}}}}
  this.offer=offer;
  // --- through a door ---
  if(p.since>1&&!this.through&&!this.mounts.on){let inside=false;for(const d of SKY?[...doors,SKY]:doors){if(Math.abs(m.x-d.x)+Math.abs(m.z-d.z)>4||Math.abs(m.y-d.y)>1.5)continue;const a=inArch(d,m.x,m.z);if(!this.isOpen(d.id)&&!this.talking&&Math.abs(a.beside)<WIDE&&a.ahead>0&&a.ahead<.75&&m.want>.2&&this.t>this.shutAt+9){const k=keepers.find(x=>x.id===d.id)!;this.shutAt=this.t;this.h.menu()?.say(shutWord(d,this.task?.k===k?'':k.words.ask),5200);if(!this.task&&!this.lead){this.said={goal:{icon:'talk',name:'Talk to '+k.who,line:k.role+' at the door to '+placeOf(k.id)!.name},to:front(d,4.75,1.85),until:()=>this.isOpen(k.id)};this.h.menu()?.hud()}}
   if(Math.abs(a.beside)<WIDE&&Math.abs(a.ahead)<.42&&this.isOpen(d.id)){inside=true;if(!this.crossed){this.through=true;this.crossed=true;p.way=[];this.said=null;if(readyDoor()===d.id)doorReady(null);this.h.enter(d.id)}}}if(!inside)this.crossed=false}
 }
 dispose(){this.task?.t.dispose();this.mounts.dispose();this.folk.dispose();this.wings.dispose();this.own.dispose();this.garden.dispose();this.sound.dispose();for(const s of this.souls.values())s.dispose();this.guide.dispose();this.veils.dispose();this.take('');for(const f of this.shut.values())f();this.group.removeFromParent()}
}
void campaignKey;
