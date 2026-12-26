// The calls: missions a traveller answers in Skysea, alone or with others. Pure rules, no three.js and no network.
// Whatever is done is one bit in a small number, so players agree by joining their numbers together: nothing can be
// undone, order does not matter, and someone who arrives late is brought up to date by the next message they hear.
// Calls are play. They give no points, tokens or standing of any kind.
import {PLACES,SHELL,SPOTS,clamp,type CallId} from './plan';
export type {CallId} from './plan';
export type Spot={x:number;z:number;/** The top of the Spire, not the sand below it. */top?:boolean};
export type Look='lantern'|'pod'|'shoot'|'shard'|'bell'|'none';
type Base={id:string;text:string;/** Shown instead when others are here. */shared?:string};
export type Step=Base&(
 |{kind:'tend';verb:string;look:Look;r:number;spots:readonly Spot[]}
 |{kind:'light';source:Spot;r:number;spots:readonly Spot[]}
 |{kind:'reach';at:Spot;r:number}
 |{kind:'still';at:Spot;r:number;secs:number;riding?:boolean}
 |{kind:'pair';spots:readonly [Spot,Spot];r:number;secs:number}
 |{kind:'ride';rings:readonly Spot[];secs:number}
 |{kind:'lead';strays:readonly Spot[];home:Spot;r:number});
export type Call={id:CallId;title:string;/** Why it asks. Shown at the door. */why:string;steps:readonly Step[];learned:string;after?:number};
const around=(c:{x:number;z:number},r:number,n:number,from=0):Spot[]=>Array.from({length:n},(_,i)=>({x:c.x+Math.sin(from+i/n*Math.PI*2)*r,z:c.z+Math.cos(from+i/n*Math.PI*2)*r}));
/** The bowls stand across the worn way from the old lanterns. */
const way=[1,2,3,4,5].map(i=>{const z=20-i*21;return{x:9*Math.sin(z/34)+(i%2?-3.4:3.4),z}});
const {spire,ribs,pool,shell,gate}=PLACES,pearl={x:shell.x+SHELL[SHELL.length-1].x,z:shell.z+SHELL[SHELL.length-1].z};
/** A point along the middle of the Shell's curl, and the open ground before its mouth. */
const curl=(i:number)=>({x:shell.x+SHELL[i].x,z:shell.z+SHELL[i].z}),mouth={x:shell.x+SHELL[0].x*2-SHELL[6].x,z:shell.z+SHELL[0].z*2-SHELL[6].z};
export const FLAME_OUT=8.5,SCATTER=8.5;
export const CALLS:readonly Call[]=[
 {id:'lamps',title:'Light the way home',why:'Five lanterns on the worn way have gone out. Whoever is still walking cannot see the path.',learned:'A path is only a path if someone keeps it lit.',steps:[
  {id:'light',kind:'light',text:'Take the flame from the stone and light the five bowls. It dies at a gallop.',shared:'Each of you can carry a flame. Light the five bowls between you.',source:{x:SPOTS.stone.x-3,z:SPOTS.stone.z-1.5},r:3,spots:way},
  {id:'door',kind:'reach',text:'Follow the lights to the door of the Spire',at:{x:spire.x,z:spire.z+13},r:4.5},
  {id:'hum',kind:'still',text:'Stand still inside until the Spire has heard you',at:{x:spire.x,z:spire.z},r:6,secs:6}]},
 {id:'bell',title:'Answer the bell',why:'Something up there has been calling for a long time. Nobody has called back.',learned:'It was never lost. It was waiting for an answer.',steps:[
  {id:'ring',kind:'tend',verb:'Ring for them',look:'bell',r:4.2,text:'Ring the bell on the stranded buoy',spots:[SPOTS.buoy]},
  {id:'hear',kind:'still',text:'Stand under the Ribs and keep still until they answer',at:ribs,r:13,secs:8,riding:true},
  {id:'chimes',kind:'pair',text:'Two chimes, sounded together: leave the stag on one and stand on the other',shared:'Stand on the two chimes at the same time',spots:[{x:ribs.x-1,z:ribs.z-11},{x:ribs.x-1,z:ribs.z+11}],r:3,secs:2.5},
  {id:'top',kind:'reach',text:'Climb the Spire. Be there when they come over',at:{x:spire.x,z:spire.z,top:true},r:9.8}]},
 {id:'meadow',title:'Sow the sea meadow',why:'The Still Pool has lost its meadow. The seed pods drifted into the coral woods around it.',learned:'What drifts apart can be planted together.',steps:[
  {id:'pods',kind:'tend',verb:'Gather the pod',look:'pod',r:3,text:'Gather four seed pods in the woods around the pool',spots:[{x:pool.x+52,z:pool.z+18},{x:pool.x+14,z:pool.z-52},{x:pool.x-50,z:pool.z-24},{x:pool.x-22,z:pool.z+50}]},
  {id:'sow',kind:'tend',verb:'Plant it',look:'shoot',r:3,text:'Plant them around the water’s edge',spots:around(pool,26,4,.5)},
  {id:'rest',kind:'still',text:'Stand at the middle of the pool and let it settle',at:pool,r:2.6,secs:7}]},
 {id:'gallop',title:'The long gallop',why:'He remembers a run around the whole land, from when there were riders to run it.',learned:'He still knows the way. He only needed someone to ask.',steps:[
  {id:'rings',kind:'ride',text:'Ride through the eight rings before the light fades',shared:'Ride the eight rings together. Any rider can take the next one',secs:100,rings:[{x:44,z:30},{x:98,z:4},{x:124,z:-58},{x:92,z:-122},{x:34,z:-188},{x:-44,z:-128},{x:-62,z:-60},{x:-34,z:8}]},
  {id:'drink',kind:'still',text:'Let him stand in the Still Pool and drink',at:pool,r:19,secs:5,riding:true}]},
 {id:'herd',title:'The lost herd',why:'Three young ones strayed when the riders left. The old stag on the east side is still waiting for them.',learned:'Slowly is the only speed at which anyone can follow you.',steps:[
  {id:'lead',kind:'lead',text:'Find the three strays and lead them to the waiting stag. A gallop scatters them.',shared:'Three strays, and more hands to lead them. A gallop scatters them.',strays:[{x:176,z:52},{x:122,z:-112},{x:236,z:-52}],home:SPOTS.stag,r:13},
  {id:'settle',kind:'still',text:'Stay with them until they settle',at:SPOTS.stag,r:13,secs:6,riding:true}]},
 {id:'gate',title:'What the tide left',after:3,why:'Three pieces of the tide’s own ring lie scattered. The gate has a place for them.',learned:'The last line is not blank. It was kept for whoever came back.',steps:[
  {id:'shards',kind:'tend',verb:'Lift the piece',look:'shard',r:3.4,text:'Find the three pieces: the boat on the hill, the dark of the Shell, the anchor',spots:[{x:SPOTS.boat.x+4.4,z:SPOTS.boat.z+6.4},{x:pearl.x,z:pearl.z},{x:SPOTS.anchor.x+3.4,z:SPOTS.anchor.z+2.6}]},
  {id:'enter',kind:'reach',text:'Stand inside the Tide Gate. It opens at high tide; resting brings the tide',at:{x:gate.x,z:gate.z-8.3},r:6},
  {id:'set',kind:'tend',verb:'Set the pieces',look:'none',r:6,text:'Set the pieces where the last name would go',spots:[{x:gate.x,z:gate.z-8.3}]}]},
 {id:'shell',title:'A lamp in the Shell',why:'The Hollow Shell curls in on itself, and it is dark all the way down. Something small is waiting at the end.',learned:'The dark was only the part no one had walked yet.',steps:[
  {id:'light',kind:'light',text:'Carry the flame in from the mouth of the Shell and light the five bowls along the curl',shared:'Carry the flame in together and light the five bowls along the curl',source:mouth,r:3,spots:[7,16,25,33,41].map(curl)},
  {id:'sit',kind:'still',text:'Go to the end, stand still, and keep it company',at:pearl,r:4,secs:8}]},
 {id:'dawn',title:'Every light at once',after:6,why:'Five great bowls, one at each of the old places. Nobody has ever seen them all alight.',learned:'It was never one person’s light to carry.',steps:[
  {id:'five',kind:'light',text:'Carry the flame to the great bowls at the Spire, the Ribs, the Pool, the Shell and the Gate',shared:'Five great bowls, one at each old place. Share them out: a flame can be taken from any that is lit.',source:{x:SPOTS.stone.x-3,z:SPOTS.stone.z-1.5},r:3.4,spots:[{x:spire.x+6,z:spire.z+22},{x:ribs.x-22,z:ribs.z},{x:pool.x+33,z:pool.z+4},{x:mouth.x+4,z:mouth.z+6},{x:gate.x-5,z:gate.z+12}]},
  {id:'climb',kind:'reach',text:'Climb the Spire, where all five can be seen',at:{x:spire.x,z:spire.z,top:true},r:9.8},
  {id:'see',kind:'still',text:'Stand still and look',at:{x:spire.x,z:spire.z,top:true},r:9.8,secs:7}]},
];
export const callOf=(id:unknown):Call|null=>CALLS.find(c=>c.id===id)??null;
/** Some calls wait until enough others have been answered. */
export const isOpen=(c:Call,done:readonly CallId[])=>!c.after||done.filter(d=>d!==c.id).length>=c.after;
export const bitsOf=(s:Step)=>s.kind==='tend'||s.kind==='light'?s.spots.length:s.kind==='lead'?s.strays.length:1;
const start=(c:Call,i:number)=>c.steps.slice(0,i).reduce((n,s)=>n+bitsOf(s),0);
export const fullMask=(c:Call)=>2**start(c,c.steps.length)-1;
const ones=(m:number)=>{let n=0;for(let v=m;v;v&=v-1)n++;return n};

// ---- What others are told: the call and its number, as the tail of a place name ('skysea' + ':' + 'bell:3').
export const BASE='skysea';
export const runTag=(id:CallId,mask:number)=>id+':'+mask.toString(16);
export function readRun(tag:unknown):{call:Call;mask:number}|null{
 const m=typeof tag==='string'?/^([a-z]{3,8}):([0-9a-f]{1,4})$/.exec(tag):null,call=m&&callOf(m[1]);if(!m||!call)return null;
 const mask=parseInt(m[2],16);return mask<=fullMask(call)?{call,mask}:null;
}

/** What is already done of the calls that were begun: `with` one more word about a call, `without` once it is answered. */
export const runOf=(runs:readonly string[],id:CallId)=>runs.map(readRun).find(r=>r?.call.id===id)?.mask??0;
export const withoutRun=(runs:readonly string[],id:CallId)=>runs.filter(t=>!t.startsWith(id+':'));
export const withRun=(runs:readonly string[],r:{call:Call;mask:number})=>[...withoutRun(runs,r.call.id),runTag(r.call.id,r.mask)];

export type Actor={id:string;x:number;y:number;z:number;speed:number;riding:boolean;act?:string;run?:string|null};
export type View={me:Actor;/** The player's own stag while nobody is riding him. */stag:{x:number;z:number}|null;others:readonly Actor[];/** Height of the Spire's top deck. */top:number};
export type Stray={x:number;z:number;yaw:number;speed:number;by:string|null;home:boolean;hurried:number};
export type Event='mark'|'step'|'done'|'flame'|'out'|'scatter'|'late'|'ring'|'follow';
const near=(a:{x:number;z:number},b:{x:number;z:number},r:number)=>Math.hypot(a.x-b.x,a.z-b.z)<=r;
const atSpot=(a:{x:number;y:number;z:number},s:Spot,r:number,top:number)=>near(a,s,r)&&(!s.top||Math.abs(a.y-top)<3);
export class Run{
 flame=false;held=0;ring=0;clock=0;strays:Stray[]=[];private was=-1;
 constructor(readonly call:Call,public mask=0){this.index=this.at()}
 index:number;
 private at(){for(let i=0,b=0;i<this.call.steps.length;i++){const n=bitsOf(this.call.steps[i]),want=(2**n-1)*2**b;if((this.mask&want)!==want)return i;b+=n}return this.call.steps.length}
 get step():Step|null{return this.call.steps[this.index]??null}
 get done(){return this.index>=this.call.steps.length}
 has(i:number){return Boolean(this.mask>>(start(this.call,this.index)+i)&1)}
 get count(){const s=this.step;if(!s)return{done:0,of:0};if(s.kind==='ride')return{done:this.ring,of:s.rings.length};const of=bitsOf(s);return{done:Array.from({length:of},(_,i)=>this.has(i)).filter(Boolean).length,of}}
 private mark(i:number,out:Event[]){const b=2**(start(this.call,this.index)+i);if(this.mask&b)return;this.mask|=b;out.push('mark');this.moved(out)}
 private moved(out:Event[]){const n=this.at();if(n!==this.index){this.index=n;this.held=0;this.ring=0;this.clock=0;this.flame=false;out.push(this.done?'done':'step')}}
 /** What someone else in the same call has done. A finished run never finishes for a player who has not begun. */
 join(mask:number,out:Event[]=[]):Event[]{if(this.done||(mask===fullMask(this.call)&&!this.mask)||(this.mask|mask)===this.mask)return out;this.mask|=mask;out.push('mark');this.moved(out);return out}
 /** Places to show and point at now. */
 targets():Spot[]{const s=this.step;if(!s)return[];
  if(s.kind==='tend')return s.spots.filter((_,i)=>!this.has(i));if(s.kind==='light')return this.flame?s.spots.filter((_,i)=>!this.has(i)):[s.source];
  if(s.kind==='pair')return[...s.spots];if(s.kind==='ride')return[s.rings[this.ring]];
  if(s.kind==='lead')return this.strays.some(q=>q.by==='me')?[s.home]:this.strays.length?this.strays.filter(q=>!q.home&&!q.by):s.strays.filter((_,i)=>!this.has(i));return[s.at]}
 /** What the use button offers here. */
 offer(v:View):{label:string;use:()=>Event[]}|null{const s=this.step,m=v.me;if(!s)return null;
  if(s.kind==='tend'){const i=s.spots.findIndex((p,k)=>!this.has(k)&&atSpot(m,p,s.r,v.top));return i<0?null:{label:s.verb,use:()=>{const o:Event[]=[];this.mark(i,o);return o}}}
  if(s.kind==='light'){
   if(this.flame){const i=s.spots.findIndex((p,k)=>!this.has(k)&&near(m,p,s.r));return i<0?null:{label:'Light it',use:()=>{const o:Event[]=[];this.mark(i,o);return o}}}
   return near(m,s.source,s.r)||s.spots.some((p,k)=>this.has(k)&&near(m,p,s.r))?{label:'Take the flame',use:()=>{this.flame=true;return['flame']}}:null}
  if(s.kind==='lead'){const q=this.strays.find(q=>!q.home&&!q.by&&near(m,q,4.5));return q?{label:'Call it softly',use:()=>{q.by='me';q.hurried=0;return['follow']}}:null}
  return null}
 tick(dt:number,v:View):Event[]{
  const s=this.step,out:Event[]=[],all=[v.me,...v.others];if(!s)return out;
  if(this.was!==this.index){this.was=this.index;if(s.kind==='lead')this.strays=s.strays.map((p,i)=>({...p,yaw:i*2,speed:0,by:null,home:this.has(i),hurried:0}))}
  if(this.flame&&v.me.speed>FLAME_OUT){this.flame=false;out.push('out')}
  if(s.kind==='reach'){if(all.some(a=>atSpot(a,s.at,s.r,v.top)))this.mark(0,out)}
  else if(s.kind==='still'){const ok=atSpot(v.me,s.at,s.r,v.top)&&v.me.speed<.4&&(s.riding||!v.me.riding);this.held=ok?this.held+dt:Math.max(0,this.held-dt*2);if(this.held>=s.secs)this.mark(0,out)}
  else if(s.kind==='pair'){const on=s.spots.map(p=>[...all.map(a=>near(a,p,s.r)?a.id:''),v.stag&&near(v.stag,p,s.r)?'stag':''].filter(Boolean));const ok=on[0].length>0&&on[1].length>0;this.held=ok?this.held+dt:0;if(this.held>=s.secs)this.mark(0,out)}
  else if(s.kind==='ride'){
   if(this.ring>0&&(this.clock+=dt)>s.secs){this.ring=0;this.clock=0;out.push('late')}
   else if(all.some(a=>a.riding&&near(a,s.rings[this.ring],5.5))){this.ring++;out.push('ring');if(this.ring>=s.rings.length){this.ring=s.rings.length-1;this.mark(0,out)}}}
  else if(s.kind==='lead')this.herd(dt,v,s,out);
  return out}
 private herd(dt:number,v:View,s:Extract<Step,{kind:'lead'}>,out:Event[]){
  for(const a of v.others)if(a.act==='heart'){const q=this.strays.find(q=>!q.home&&!q.by&&near(a,q,6));if(q){q.by=a.id;q.hurried=0}}
  let row=0;
  for(const[i,q]of this.strays.entries()){
   if(this.step!==s)return;const settled=q.home||this.has(i);let to:{x:number;z:number}|null=null,gap=2.6;
   if(settled){q.home=true;q.by=null;to={x:s.home.x+Math.sin(i*2.1+.6)*4.6,z:s.home.z+Math.cos(i*2.1+.6)*4.6};gap=.5}
   else if(q.by){const a=q.by==='me'?v.me:v.others.find(o=>o.id===q.by);if(!a){q.by=null}else{q.hurried=a.speed>SCATTER?q.hurried+dt:0;if(q.hurried>.7||!near(a,q,34)){q.by=null;if(a===v.me)out.push('scatter')}else{to=a;gap=2.8+1.7*row++}}}
   const d=to?Math.hypot(to.x-q.x,to.z-q.z):0,want=to&&d>gap?clamp((d-gap)*1.6,.8,7.4):0;q.speed+=clamp(want-q.speed,-dt*9,dt*6);
   if(to&&q.speed>.05&&d>.01){q.yaw+=clamp(Math.atan2(Math.sin(Math.atan2(to.x-q.x,to.z-q.z)-q.yaw),Math.cos(Math.atan2(to.x-q.x,to.z-q.z)-q.yaw)),-dt*3.4,dt*3.4);const k=Math.min(d,q.speed*dt);q.x+=(to.x-q.x)/d*k;q.z+=(to.z-q.z)/d*k}
   if(!settled&&near(q,s.home,s.r)){q.home=true;q.by=null;this.mark(i,out)}
  }}
}
export const progressOf=(r:Run)=>ones(r.mask)/ones(fullMask(r.call));
