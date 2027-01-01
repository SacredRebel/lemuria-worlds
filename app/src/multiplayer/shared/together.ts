// What the player can do with others right now, in words: what lies within reach, who asks them something, and what their own body
// does while it happens. The rules are in kinds/; the room decides; this file only offers, asks and shows.
import {placeRoute} from '../live/places';
import type {Live} from '../live/live';
import type {Peer,Pose} from '../live/protocol';
import {away,type Json,type Where} from './contract';
import {BEDS,DOORS,LAMPS,MEADOW,SEATS,SOIL,STONES} from './spots';
import {cellOf,plantSize,thirsty,type Door,type Lamp,type Plant,type PlantId,type Seat,type Soil,type Stone} from './kinds/simple';
import {DUOS,type Bag,type Duo,type DuoKind,type Group,type Item,type Pile,type Trade} from './kinds/people';
import {isUp,MISSIONS,missionOf,spotFor,inLine,type Mission,type Run} from './kinds/mission';
import type {Answer,SharedStore} from './store';
type Reads=Pick<SharedStore,'get'|'all'>;
export type Me=Where&{alias:string;yaw:number};
export type Offer={id:string;label:string;thing:string;wish:Json;/** The move the body makes when it is done. */move?:string;/** Nearer and more pressing things come first. */far:number};
export type Question={id:string;/** Who asks. */by:string;who:string;text:string;yes:string;no:string;thing:string;say:{yes:Json;no:Json};/** When it ends by itself. */until:number|null;/** Saying yes takes this player there. */go?:{place:string;x:number;y:number;z:number;label:string}};
export const DUO_WORDS:Record<DuoKind,{ask:string;say:string;move:readonly [string,string];/** How far apart they stand. */apart:number}>={
 dance:{ask:'Dance together',say:'wants to dance with you',move:['act-swing_dance','act-swing_dance'],apart:1.35},
 hug:{ask:'Hug',say:'offers you a hug',move:['act-magic_heal','act-magic_heal'],apart:.56},
 lift:{ask:'Lift the light together',say:'wants to lift the light with you',move:['act-lift-box','act-lift-box'],apart:1.3},
 highfive:{ask:'High five',say:'holds up a hand for a high five',move:['help-one-arm','help-one-arm'],apart:.8},
 sit:{ask:'Sit down together',say:'invites you to sit down together',move:['sit-ground-idle','sit-ground-idle'],apart:1.5}};
export const ITEM_WORDS:Record<Item,string>={shell:'Shell',feather:'Feather','river-stone':'River stone',flower:'Flower',apple:'Apple',ribbon:'Ribbon',seed:'Seed',lantern:'Small lantern'};
export const pileWords=(p:Pile)=>Object.entries(p).map(([k,n])=>n+' × '+ITEM_WORDS[k as Item].toLowerCase()).join(', ')||'nothing yet';
export const PLANT_WORDS:Record<PlantId,string>={apple:'an apple tree',sage:'sage',lily:'lilies'};
const kindOf=(key:string)=>(key.split('-')[0] in PLANT_WORDS?key.split('-')[0]:'apple') as PlantId;
export const ahead=(m:Me,d=1.3)=>({x:m.x+Math.sin(m.yaw)*d,z:m.z+Math.cos(m.yaw)*d});
/** Everything within reach, most pressing first. */
export function offers(s:Reads,me:Me,t:number):Offer[]{
 const out:Offer[]=[],add=(thing:string,label:string,wish:Json,far:number,move?:string)=>out.push({id:thing+JSON.stringify(wish),thing,label,wish,far,move});if(me.place!==MEADOW.place)return out;
 const near=(all:Readonly<Record<string,Where>>,most:number,f:(key:string,d:number)=>void)=>{for(const[k,at]of Object.entries(all)){const d=away(me,at);if(d<=most)f(k,d)}};
 let busy=false;
 for(const k of Object.keys(STONES)){const o=s.get<Stone>('stone:'+k);if(!o)continue;if(o.hold.includes(me.alias)){busy=true;add('stone:'+k,o.up?'Set the stone down':'Let go of the stone',{do:'down'},-5)}else{const d=away(me,o.at);if(d<=3&&o.hold.length<2)add('stone:'+k,o.hold.length?'Take the other end of the stone':'Take one end of the stone',{do:'hold'},d-1)}}
 for(const m of MISSIONS){const r=s.get<Run>('mission:'+m.id);if(r)for(const o of missionOffers(m,r,me,t))out.push(o)}
 if(busy)return out.sort((a,b)=>a.far-b.far);
 near(DOORS,4,(k,d)=>{const o=s.get<Door>('door:'+k);if(o)add('door:'+k,o.open?'Close the gate':'Open the gate',{do:o.open?'shut':'open'},d,'open-door')});
 const mine=s.all<Seat>('seat').find(([,o])=>o.who===me.alias);if(mine)add(mine[0],'Stand up',{do:'rise'},-4);else near(SEATS,2.2,(k,d)=>{if(!s.get<Seat>('seat:'+k)?.who)add('seat:'+k,'Sit down',{do:'sit'},d)});
 near(LAMPS,3.2,(k,d)=>{const o=s.get<Lamp>('lamp:'+k);if(o)add('lamp:'+k,o.lit?'Let the lamp rest':'Light the lamp',{do:o.lit?'rest':'light'},d,'interact')});
 near(BEDS,3.2,(k,d)=>{const o=s.get<Plant>('plant:'+k);if(!o)return;if(!o.what)add('plant:'+k,'Plant '+PLANT_WORDS[kindOf(k)],{do:'plant',what:kindOf(k)},d,'farm-plantseed');else if(thirsty(o,t))add('plant:'+k,'Water '+(o.what==='apple'?'the apple tree':'the '+o.what),{do:'water'},d,'farm-watering')});
 const p=ahead(me);if(cellOf(p.x,p.z)!==null){const at={x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100};add('soil:meadow','Dig here',{do:'dig',...at},2,'act-dig');add('soil:meadow','Heap up earth',{do:'fill',...at},2.1,'act-dig')}
 return out.sort((a,b)=>a.far-b.far);
}
export function missionOffers(m:Mission,r:Run,me:Me,t:number):Offer[]{
 const thing='mission:'+m.id,o=(label:string,wish:Json,far:number,move?:string):Offer=>({id:thing+JSON.stringify(wish),thing,label,wish,far,move}),d=Math.hypot(me.x-m.at.x,me.z-m.at.z),h=r.team.find(x=>x.who===me.alias);
 if(r.stage>=m.stages.length)return d<11&&t-r.ended>8000?[o('Begin '+m.title.toLowerCase()+' again',{do:'again'},d)]:[];
 if(!h||h.away)return d<13&&(r.team.length<m.most||r.team.some(x=>x.away))?[o(h?'Go on with '+m.title.toLowerCase():'Join: '+m.title,{do:'join'},d-4)]:[];
 if(r.stage<0)return r.team.filter(x=>!x.away).length>=m.from?[o('Begin: '+m.title,{do:'begin'},-2)]:[];
 const part=m.stages[r.stage].parts.find(p=>p.job===h.job),at=spotFor(m,r,me.alias);if(!part||!at||Math.hypot(me.x-at.x,me.z-at.z)>2.1)return[];
 if(part.how==='hold')return h.on?[o('Let go',{do:'release'},-3)]:[o(part.label,{do:'press'},-3)];
 if(part.how==='press')return part.while&&!isUp(r,t)?[]:[o(part.label,{do:'press'},-3,'hammering')];
 if(part.how==='both')return[o(part.label,{do:'press'},-3,'interact')];
 const line=inLine(r),i=line.indexOf(me.alias),has=r.buckets.includes(i);
 if(!has)return i===0&&r.buckets.length+(r.did.line??0)<part.times?[o('Fill a bucket',{do:'press'},-3,'act-pick-low')]:[];
 return i===line.length-1?[o('Pour it out',{do:'press'},-3,'farm-watering')]:r.buckets.includes(i+1)?[]:[o('Pass the bucket on',{do:'press'},-3,'interact')];
}
/** One line that says what this player should do now. */
export function hint(m:Mission,r:Run,me:Me,t:number,name:(a:string)=>string):string{
 const h=r.team.find(x=>x.who===me.alias&&!x.away),here=r.team.filter(x=>!x.away);if(r.stage>=m.stages.length){const others=r.helped.filter(w=>w!==me.alias).map(name),mine=r.helped.includes(me.alias);return m.thanks+(others.length?` ${mine?'You did it with':'Thank you,'} ${others.join(', ')}.`:mine?' Well done.':'')}
 if(!h)return m.about;if(r.stage<0)return here.length<m.from?'You are ready. One more person is needed.':'Everybody is ready. Begin when you like.';
 const part=m.stages[r.stage].parts.find(p=>p.job===h.job),at=spotFor(m,r,me.alias);if(!part||!at)return m.stages[r.stage].say;if(Math.hypot(me.x-at.x,me.z-at.z)>2.1)return'Go to your place. It shines on the ground.';
 if(part.how==='hold')return!h.on?'Take hold.':isUp(r,t)?'It is up. Hold on while the pegs go in.':'Hold on. More hands are needed.';
 if(part.how==='press')return isUp(r,t)?'The frame is up. Now!':'Wait until the frame is up.';if(part.how==='both')return'Both locks in the same moment. Count to three together.';
 const line=inLine(r),i=line.indexOf(me.alias);return r.buckets.includes(i)?i===line.length-1?'Pour it over the dry bed.':'Pass it to '+name(line[i+1])+'.':i===0?'Fill the next bucket.':'A bucket is on its way from '+name(line[i-1])+'.';
}
export class Together{
 /** The last call to gather that was answered. */private gathered=0;
 version=0;offers:Offer[]=[];questions:Question[]=[];follow=false;wheel=false;/** Looking on: where the eyes meet the ground. Set by what is drawn (SharedThings.tsx). */aim:()=>{x:number;y:number;z:number}|null=()=>null;
 pings:{id:number;name:string;x:number;y:number;z:number;at:number;place:string}[]=[];
 private subs=new Set<()=>void>();private timer:number;private key='';private gone='';private duoOn='';private hands='';private seat='';private told=new Map<string,string>();private n=0;private led='';private ledAt=0;
 constructor(private live:Live){
  this.timer=window.setInterval(()=>this.tick(),150);
  live.client.onPoint=(from,at)=>live.client.hushed.has(from)?undefined:this.ping(live.snap.peers.find(p=>p.id===from)?.name??'Somebody',at);
  live.holds=id=>{const d=this.duo();return Boolean(d&&(d.from===id||d.to===id))};
 }
 dispose(){window.clearInterval(this.timer)}
 subscribe=(f:()=>void)=>{this.subs.add(f);return()=>{this.subs.delete(f)}};stamp=()=>this.version;
 changed(){this.version++;for(const f of this.subs)f()}
 /** What is shared. Null without the room server: Playground's own way knows none of it. */
 get store():SharedStore|null{const l=this.live.client.line;return l&&this.live.inside&&l.store.me?l.store:null}
 get time(){return this.live.client.roomNow()}
 get alias(){return this.live.snap.me??''}
 name=(a:string)=>a===this.alias?'you':this.live.snap.peers.find(p=>p.id===a)?.name??'somebody';
 me():Me{const p=this.live.me();return{alias:this.alias,place:p.place,x:p.x,y:p.y,z:p.z,yaw:p.yaw}}
 // ---- Reading ----
 group():[string,Group]|null{return this.store?.all<Group>('group').find(([,g])=>g.in.includes(this.alias))??null}
 /** The move for two that is going on with this player in it. */
 duo(of=this.alias):Duo|null{return this.store?.all<Duo>('duo').find(([,d])=>d.stage==='on'&&(d.from===of||d.to===of))?.[1]??null}
 /** Where somebody in a move for two is drawn: face to face, at the distance the move was made for. Nobody is really moved. */
 stand(id:string,at:{x:number;z:number}):{x:number;z:number;yaw:number}|null{
  const d=this.duo(id);if(!d||this.time<d.at-500)return null;const other=d.from===id?d.to!:d.from!,apart=DUO_WORDS[d.what!].apart,mine=other===this.alias,o=mine?this.live.me():this.live.client.tracks.get(other)?.seen;if(!o)return null;
  const dx=at.x-o.x,dz=at.z-o.z,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l,yaw=Math.atan2(-ux,-uz);if(mine)return{x:o.x+ux*apart,z:o.z+uz*apart,yaw};const mx=(at.x+o.x)/2,mz=(at.z+o.z)/2;return{x:mx+ux*apart/2,z:mz+uz*apart/2,yaw};
 }
 trade():[string,Trade]|null{return this.store?.all<Trade>('trade').find(([,x])=>x.stage!=='none'&&(x.a?.who===this.alias||x.b?.who===this.alias)&&!(x.stage==='asked'&&x.b?.who===this.alias))??null}
 bag():Pile{return this.store?.get<Bag>('bag:'+this.alias)?.has??{}}
 /** The mission this player helps with, or stands beside. */
 mission():[Mission,Run]|null{
  const s=this.store;if(!s)return null;const me=this.me(),all=MISSIONS.map(m=>[m,s.get<Run>('mission:'+m.id)] as const).filter((x):x is [Mission,Run]=>x[1]!==null),mine=all.find(([m,r])=>r.stage<m.stages.length&&r.team.some(h=>h.who===me.alias&&!h.away));
  const done=all.find(([m,r])=>r.stage>=m.stages.length&&r.helped.includes(me.alias)&&this.time-r.ended<25_000);return mine??done??(me.place!==MEADOW.place?null:all.find(([m])=>Math.hypot(me.x-m.at.x,me.z-m.at.z)<13)??null);
 }
 /** Everyone close enough for something that two people do. */
 close():Peer[]{const me=this.live.me();return this.live.snap.peers.filter(p=>p.place===me.place&&me.place!=='menu').map(p=>({p,d:Math.hypot(p.x-me.x,p.z-me.z)})).filter(q=>q.d<5).sort((a,b)=>a.d-b.d).map(q=>q.p)}
 private asked():Question[]{
  const s=this.store,me=this.alias,t=this.time;if(!s)return[];const out:Question[]=[];
  for(const[id,g]of s.all<Group>('group')){
   if((g.asked[me]??0)>t&&!g.in.includes(me))out.push({id:id+'ask',by:g.lead??'',who:this.name(g.lead??''),text:'asks you to come along in a group of '+(g.in.length+1),yes:'Come along',no:'Not now',thing:id,say:{yes:{do:'yes'},no:{do:'no'}},until:g.asked[me]});
   const c=g.gather,here=this.me();if(c&&c.by!==me&&g.in.includes(me)&&t<c.at+30_000&&this.gathered!==c.at&&here.place!=='menu'&&!(here.place===c.place&&Math.hypot(here.x-c.x,here.z-c.z)<12))out.push({id:id+'gather'+c.at,by:c.by,who:this.name(c.by),text:'asks the group to gather',yes:'Go there',no:'Not now',thing:id,say:{yes:null,no:null},until:c.at+30_000,go:c});
   const q=g.trip;if(q&&!q.gone&&g.in.includes(me)&&!q.ready.includes(me)&&!q.stay.includes(me))out.push({id:id+'trip'+q.by,by:q.by,who:this.name(q.by),text:'is leaving for '+q.label+'. Ready?',yes:'Ready',no:'I stay here',thing:id,say:{yes:{do:'ready'},no:{do:'stay'}},until:q.goes});
  }
  for(const[id,d]of s.all<Duo>('duo'))if(d.stage==='asked'&&d.to===me)out.push({id:id+d.at,by:d.from!,who:this.name(d.from!),text:DUO_WORDS[d.what!].say,yes:'Yes',no:'Not now',thing:id,say:{yes:{do:'yes'},no:{do:'no'}},until:d.at+15_000});
  for(const[id,x]of s.all<Trade>('trade'))if(x.stage==='asked'&&x.b?.who===me)out.push({id:id+x.at,by:x.a!.who,who:this.name(x.a!.who),text:x.gift?'wants to give you '+pileWords(x.a!.gives):'wants to trade with you',yes:x.gift?'Take it':'Trade',no:'Not now',thing:id,say:{yes:{do:'yes'},no:{do:'no'}},until:x.at+30_000});
  return out.filter(q=>!this.live.client.hushed.has(q.by));
 }
 // ---- Doing ----
 async wish(thing:string,wish:Json):Promise<Answer>{const s=this.store;if(!s){const a={ok:false as const,reason:'This needs the room, which is resting right now.'};this.live.say(a.reason);return a}const a=await s.wish(thing,wish);if(a.ok===false&&a.reason)this.live.say(a.reason);this.tick();return a}
 async take(o:Offer){const at=this.me();if(o.thing.startsWith('mission:')||o.move)this.live.perform(o.move??null);if(o.thing==='soil:meadow')void at;return this.wish(o.thing,o.wish)}
 answer(q:Question,yes:boolean){this.questions=this.questions.filter(x=>x!==q);this.changed();if(q.go){this.gathered=q.until!-30_000;if(yes)this.live.travel(q.go);return Promise.resolve({ok:true as const})}return this.wish(q.thing,yes?q.say.yes:q.say.no)}
 async invite(who:string){let g=this.group();if(!g){const a=await this.wish('group:'+this.alias,{do:'begin'});if(!a.ok)return;g=this.group()}if(!g)return;const a=await this.wish(g[0],{do:'ask',who});if(a.ok)this.live.say('You asked '+this.name(who)+' to come along.')}
 async askDuo(who:string,what:DuoKind){const a=await this.wish('duo:'+this.alias,{do:'ask',who,what});if(a.ok)this.live.say('You asked '+this.name(who)+'.')}
 async askTrade(who:string,gift?:Pile){const now=this.trade();if(now&&(now[1].stage==='done'||now[1].stage==='off')&&now[0]==='trade:'+this.alias)await this.wish(now[0],{do:'clear'});const a=await this.wish('trade:'+this.alias,{do:'ask',who,...(gift?{gift}:{})});if(a.ok)this.live.say((gift?'You hold it out to ':'You asked ')+this.name(who)+'.')}
 /** Everybody in the group is asked; whoever is ready comes along. */
 trip(to:Where,label:string){const g=this.group();return g?this.wish(g[0],{do:'trip',to,label:label.slice(0,40)}):Promise.resolve()}
 gather(){const g=this.group(),me=this.me();if(g&&me.place!=='menu')void this.wish(g[0],{do:'gather',to:{place:me.place,x:me.x,y:me.y,z:me.z},label:'Here with '+this.live.snap.name})}
 /** Look here. */
 point(){const at=this.aim();if(!at)return;if(this.live.client.line?.up)this.live.client.line.send({type:'point',x:r(at.x),y:r(at.y),z:r(at.z)});this.ping(this.live.snap.name??'You',at);this.live.perform('act-magic_1h_forward')}
 private ping(name:string,at:{x:number;y:number;z:number}){this.pings=[...this.pings.slice(-5),{id:++this.n,name,x:at.x,y:at.y,z:at.z,at:Date.now(),place:this.live.me().place}];this.changed()}
 // ---- Following what the room says ----
 private tick(){
  const s=this.store;if(!s){if(this.key||this.questions.length||this.offers.length){this.key='';this.offers=[];this.questions=[];this.rest();this.changed()}return}
  const me=this.me(),t=this.time,o=offers(s,me,t).slice(0,3),q=this.asked(),m=this.mission(),old=this.pings.length;this.pings=this.pings.filter(p=>Date.now()-p.at<6000);
  this.body(s,me);this.journeys(s);this.news(s);
  const key=s.version+'|'+o.map(x=>x.id+x.label).join()+'|'+q.map(x=>x.id).join()+'|'+(m?hint(m[0],m[1],me,t,this.name):'')+this.close().map(p=>p.id).join();
  if(key!==this.key||old!==this.pings.length){this.key=key;this.offers=o;this.questions=q;this.changed()}
 }
 private stood=0;private rest(){if(this.hands){this.hands='';this.live.carry(false)}this.seat='';this.duoOn='';this.follow=false}
 /** What this player's own body does while hands are full, in a dance, or on a seat. */
 private body(s:SharedStore,me:Me){
  const stone=s.all<Stone>('stone').find(([,o])=>o.up&&o.hold.includes(me.alias)),run=this.mission(),bucket=run&&run[1].stage>=0&&run[1].buckets.includes(inLine(run[1]).indexOf(me.alias)),lifts=run&&run[1].team.some(h=>h.who===me.alias&&h.on>0&&h.job==='lift'&&!h.away)&&run[1].stage<run[0].stages.length;
  const hands=stone?'stone':bucket?'bucket':lifts?'frame':'';if(hands!==this.hands){this.hands=hands;this.live.carry(Boolean(hands))}
  // People who stand and hold a stone or a frame face it, and do not go on holding out their arms to where they walked.
  const p=this.live.me(),now=performance.now();if(!(stone||hands==='frame')||p.speed>.2)this.stood=now;else if(now-this.stood>350){this.stood=now;const other=stone?.[1].hold.find(h=>h!==me.alias),at=other?this.live.client.tracks.get(other)?.seen:run?.[0].at,yaw=at?Math.atan2(at.x-me.x,at.z-me.z):null;if(yaw!==null&&Math.cos(yaw-p.yaw)<.9)this.live.turn(yaw)}
  const d=this.duo(),on=d?d.from+''+d.at:'';if(on!==this.duoOn){this.duoOn=on;if(d){const other=d.from===me.alias?d.to!:d.from!,p=this.live.snap.peers.find(x=>x.id===other),at=this.live.client.tracks.get(other)?.seen??p;this.live.perform(DUO_WORDS[d.what!].move[d.from===me.alias?0:1],at?{yaw:Math.atan2(at.x-me.x,at.z-me.z)}:{})}else this.live.perform(null)}
  const seat=s.all<Seat>('seat').find(([,o])=>o.who===me.alias)?.[0]??'';if(seat!==this.seat){const was=this.seat;this.seat=seat;if(seat){const k=SEATS[seat.slice(5)];if(k)this.live.perform('sit',{yaw:k.yaw,x:k.x,z:k.z})}else if(was)this.live.perform(null)}
  // Whoever gets up and walks off has left the seat.
  else if(seat){const k=SEATS[seat.slice(5)];if(k&&away(me,k)>1)void s.wish(seat,{do:'rise'})}
 }
 /** The group goes: only whoever said they are ready. */
 private journeys(s:SharedStore){
  const mine=this.group();if(!mine){this.follow=false;return}const g=mine[1],q=g.trip;
  if(q?.gone&&q.ready.includes(this.alias)){const key=mine[0]+q.goes;if(key!==this.gone){this.gone=key;const i=g.in.indexOf(this.alias),a=i/Math.max(1,g.in.length)*Math.PI*2;this.live.travel({...q.to,x:q.to.x+Math.sin(a)*1.4,z:q.to.z+Math.cos(a)*1.4,label:q.label})}}
  if(!this.follow||!g.lead||g.lead===this.alias)return;const p=this.live.snap.peers.find(x=>x.id===g.lead),me=this.live.me();if(!p||!placeRoute(p.place)||me.place==='menu')return;
  const far=p.place!==me.place||Math.hypot(p.x-me.x,p.z-me.z)>60;if(far&&Date.now()-this.ledAt>6000&&!this.live.arrival){this.ledAt=Date.now();this.led=p.place;this.live.travelTo(p)}void s;
 }
 private news(s:SharedStore){
  const say=(id:string,now:string,text:string)=>{const was=this.told.get(id);this.told.set(id,now);if(was!==undefined&&was!==now&&text)this.live.say(text)};
  const g=this.group()?.[1];if(g){say('gather',g.gather?String(g.gather.at):'',g.gather&&g.gather.by!==this.alias?this.name(g.gather.by)+' asks the group to gather.':'');say('group',g.in.slice().sort().join(),'Your group: '+g.in.map(this.name).join(', ')+'.')}else{this.told.delete('group');this.told.delete('gather')}
 }
}
const r=(n:number)=>Math.round(n*100)/100;
export {DUOS,missionOf,plantSize,SOIL,type Soil,type Pose};
