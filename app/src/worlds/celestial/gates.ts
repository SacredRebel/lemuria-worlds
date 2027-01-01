// THE TWELVE CELESTIAL GATES: the missions, as pure rules. No three.js, no network, no browser.
// As in Skysea's calls, everything done is one bit in a number. Players agree by joining their numbers, so nothing can
// be undone, order does not matter, and whoever arrives late is brought up to date by the next message they hear.
// Turning a dial is shared the same way: each player counts only their own turns, and the dial is the sum of them all.
// It is play. It gives no points, tokens or standing of any kind.
import {DRAFTS,NAV,figure,local,marks,type V3} from './plan';
export type Star={name:string;ra:number;dec:number};
/** Three real stars, at their catalogue places (J2000, degrees). */
export const TRIANGLE:readonly Star[]=[{name:'Vega',ra:279.2347,dec:38.7837},{name:'Altair',ra:297.6958,dec:8.8683},{name:'Deneb',ra:310.358,dec:45.2803}];
type Base={id:string;text:string;/** Shown instead when others are here. */shared?:string};
export type Look='lantern'|'seed'|'plant'|'tablet'|'chime'|'lens'|'none';
export type Step=Base&(
 |{kind:'talk';who:string;at:V3;lines:readonly string[]}
 |{kind:'tend';verb:string;look:Look;r:number;spots:readonly V3[];lines?:readonly string[]}
 |{kind:'trace';figure:string;stars:readonly V3[];edges:readonly (readonly number[])[]}
 |{kind:'rings';rings:readonly V3[];secs:number}
 |{kind:'sight';at:V3;stars:readonly Star[]}
 |{kind:'align';look:'rings'|'moons'|'mirrors'|'orbits';levers:readonly V3[];k:number;start:readonly number[];/** turns[d][j]: how far lever d moves ring j. */turns:readonly (readonly number[])[]}
 |{kind:'pair';spots:readonly [V3,V3];r:number;secs:number}
 |{kind:'riddle';at:V3;r:number;ask:readonly {q:string;a:readonly string[];ok:number}[]}
 |{kind:'sync';centre:V3;spots:readonly V3[];period:number;window:number}
 |{kind:'build';look:'solids'|'spans';pieces:readonly V3[];sockets:readonly V3[];names:readonly string[];inOrder?:boolean}
 |{kind:'melody';tones:readonly V3[];phrases:readonly (readonly number[])[]}
 |{kind:'still';at:V3;r:number;secs:number}
 |{kind:'reach';at:V3;r:number;gate?:boolean});
export type Mission={n:number;isle:number;title:string;why:string;steps:readonly Step[];learned:string;gift?:'flight'};
const one=(i:number,n:string)=>marks(i,n)[0],gate=(i:number,text='Step into the gate and open it'):Step=>({id:'gate',kind:'reach',text,at:one(i,'gate'),r:2.6,gate:true});
const talk=(i:number,who:string,lines:string[]):Step=>({id:'talk',kind:'talk',who,text:`Speak with ${who}`,at:one(i,'keeper'),lines});
const fig=(id:string)=>figure(id).edges,d1=DRAFTS[0],d8=DRAFTS[4],eye=(n:number)=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>+(i===j)));
const chainRow=(n:number)=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>+(j===i||j===i+1)));
export const GATES:readonly Mission[]=[
 {n:1,isle:0,title:'The Village That Kept a Light',why:'Twelve gates once joined these islands to the Grand Council. They went dark one by one. This village is the last with a flame.',learned:'A road begins wherever someone keeps a light.',steps:[
  talk(0,'Wen the lamplighter',['You came up through the clouds. Nobody has done that since the gates went dark.','The Architects joined twelve islands with twelve gates, and hung the Council in the middle. When people stopped walking between them, the gates forgot how to open.','Help me light the road. Then walk out the Lamp on the blue court, star to star. The first gate still remembers it.']),
  {id:'light',kind:'tend',verb:'Light it',look:'lantern',r:2.4,text:'Light the five lanterns along the road',spots:marks(0,'lantern')},
  {id:'lamp',kind:'trace',figure:'lamp',text:'On the blue court, walk from star to star and draw the Wanderer’s Lamp',shared:'Draw the Wanderer’s Lamp together: each of you can walk a different line',stars:marks(0,'star'),edges:fig('lamp')},gate(0)]},
 {n:2,isle:1,title:'Seeds of Comets',why:'The gardens were planted with what comets dropped on their way past. Nothing has been sown for an age.',learned:'What falls from far away can still take root.',steps:[
  talk(1,'Sefa the gardener',['Hear that? Neither do I. It used to hum all night.','Four comet seeds are lying about the garden, one of them inside the glass house. Bring them up to the round beds.','After that, let the garden lift you. Its breath rises by the wall there. Jump, and open your wings.']),
  {id:'seeds',kind:'tend',verb:'Gather the seed',look:'seed',r:2.6,text:'Gather four comet seeds around the garden',spots:marks(1,'seed')},
  {id:'sow',kind:'tend',verb:'Plant it',look:'plant',r:2.4,text:'Plant them in the four round beds on the first terrace',spots:marks(1,'planter')},
  {id:'glide',kind:'rings',secs:60,text:'Step into the rising air, open your wings, and glide through the four rings',shared:'Glide through the four rings. Anyone can take the next one',rings:[{x:d1.x,y:d1.y+15,z:d1.z},local(1,8,17,-27),local(1,-9,13,-29),local(1,-22,8,-21)]},
  {id:'hum',kind:'still',text:'Stand under the Tree of Worlds and listen',at:one(1,'listen'),r:3.4,secs:5},gate(1)]},
 {n:3,isle:2,title:'Three Bright Ones',why:'From here the Architects measured the sky before they built in it. The great telescope has not moved since.',learned:'To find your place, look for what does not change.',steps:[
  talk(2,'Ilo the watcher',['Everything here was measured against three stars. Lose them and you lose the islands.','They are real, you know. Vega, Altair and Deneb. People far below see the same three on summer nights.','Climb to the dome. Put your eye to the glass and find them again.']),
  {id:'climb',kind:'reach',text:'Climb the ramp around the tower to the dome',at:one(2,'scope'),r:3.2},
  {id:'sight',kind:'sight',text:'Look through the telescope and find Vega, Altair and Deneb',at:one(2,'scope'),stars:TRIANGLE},gate(2)]},
 {n:4,isle:3,title:'The Rings of the Architects',why:'Under the golden dome hang three rings, one inside another. When they agree, the temple wakes.',learned:'Nothing here turns alone.',gift:'flight',steps:[
  talk(3,'Auren of the gold house',['Go in, go in. It was built for people, not for dust.','Three levers, three rings. Pull one and its neighbour moves too. Bring every bright bead to the top.','Then two must stand on the two plates. If you are alone, leave an echo of yourself on one. The old builders did.']),
  {id:'rings',kind:'align',look:'rings',text:'Turn the levers until the bright bead of every ring stands at the top',shared:'Turn the levers together until every bright bead stands at the top',levers:marks(3,'lever'),k:8,start:[3,6,2],turns:chainRow(3)},
  {id:'plates',kind:'pair',text:'Hold both plates at once: leave your echo on one and stand on the other',shared:'Stand on the two plates at the same time',spots:marks(3,'plate').slice(0,2) as unknown as [V3,V3],r:1.5,secs:2.5},gate(3)]},
 {n:5,isle:4,title:'What the Tablets Say',why:'The library holds one account of why the gates closed. It was written on three tablets and shelved apart.',learned:'They did not close the gates. They only stopped using them.',steps:[
  talk(4,'Mirel the reader',['Whisper, please. The books are asleep.','Three blue tablets, one below and two along the gallery. The stair follows the wall.','Read them, then come to the desk and tell me what you make of it.']),
  {id:'tablets',kind:'tend',verb:'Read the tablet',look:'tablet',r:2.2,text:'Find and read the three blue tablets',spots:marks(4,'tablet'),lines:['“We set the Council in the middle, so that no island would be nearer to it than another.”','“Each gate opens to a different kindness: a light kept, a seed sown, a star remembered.”','“No one shut the gates. One evening no one came through, and they waited, and slept.”']},
  {id:'answers',kind:'riddle',text:'Answer Mirel’s three questions at the great globe',at:one(4,'desk'),r:3.4,ask:[{q:'Why does the Council hang in the middle?',a:['To watch every island','So no island is nearer than another','To be closest to the stars'],ok:1},{q:'What opens a gate?',a:['A key of gold','A spoken password','A kindness done'],ok:2},{q:'Who closed them?',a:['Nobody. They fell asleep waiting','The Council, in anger','A storm from below'],ok:0}]},gate(4)]},
 {n:6,isle:5,title:'Five Moons and One Night',why:'The moon temple once kept time for all twelve islands. Its five small moons have lost their order.',learned:'Every part of the moon was always there.',steps:[
  talk(5,'Noa the night keeper',['Soft feet. She is resting.','Five moons on five dark plates. Put them back in their order, from new to full, left to right as you come up the steps.','Then watch the beam. Strike each bell stand just as the light passes over it.']),
  {id:'phases',kind:'align',look:'moons',text:'Set the five moons in order, new to full, from left to right',levers:marks(5,'phase'),k:5,start:[2,4,1,3,3],turns:eye(5)},
  {id:'beam',kind:'sync',text:'Strike each stand as the moonbeam passes over it',shared:'Take a stand each, and strike it as the moonbeam passes',centre:one(5,'moon'),spots:marks(5,'lever'),period:9,window:.5},gate(5)]},
 {n:7,isle:6,title:'A Lens for the Morning',why:'Four mirrors used to catch the first light and pass it on. They have been facing away from one another for a long time.',learned:'Light is only ever passed along.',steps:[
  talk(6,'Teo of the terraces',['You are warm already. Good. That is the first half of the work.','Each stand turns its own mirror a little, and the one across from it twice as far. Turn all four to face the lens.','Then climb up and open the lens itself.']),
  {id:'mirrors',kind:'align',look:'mirrors',text:'Turn the four mirrors until every beam meets at the lens',shared:'One stand each: turn the four mirrors until every beam meets at the lens',levers:marks(6,'lever'),k:8,start:[3,5,6,2],turns:[[1,0,2,0],[0,1,0,2],[2,0,1,0],[0,2,0,1]]},
  {id:'lens',kind:'tend',verb:'Open the lens',look:'lens',r:3.4,text:'Climb to the top terrace and open the lens',spots:[one(6,'lens')]},gate(6)]},
 {n:8,isle:7,title:'Five Perfect Shapes',why:'Only five solid shapes have every face and every corner the same. The Architects used them as corner stones.',learned:'There are exactly five. There were never going to be more.',steps:[
  talk(7,'Kesh the measurer',['Four faces, six, eight, twelve, twenty. There is no sixth. I have looked.','They have wandered off around the island. Carry each one back to the stand with its number.','Do take care with the round one. It rolls.']),
  {id:'solids',kind:'build',look:'solids',text:'Carry the five shapes to the stands that carry their number of faces',shared:'Share out the five shapes and carry each to its stand',pieces:marks(7,'piece'),sockets:marks(7,'socket'),names:['4 faces','6 faces','8 faces','12 faces','20 faces']},
  {id:'centre',kind:'still',text:'Stand among them until the star above begins to turn',at:local(7,0,1,8.4),r:4,secs:4},gate(7)]},
 {n:9,isle:8,title:'Where the Water Climbs',why:'All the water of the kingdom starts here, and all of it falls. The Architects said it finds its way back.',learned:'It was never falling. It was going around.',steps:[
  talk(8,'Oru of the spray',['What? Speak up! It is lovely and loud here!','Ring the three crystal chimes to wake the wind. Then ride it, up through the rings, all the way to the top.','Drink from the spring. It has seen every island twice.']),
  {id:'chimes',kind:'tend',verb:'Ring the chime',look:'chime',r:2.8,text:'Ring the three crystal chimes',spots:marks(8,'chime')},
  {id:'climb',kind:'rings',secs:75,text:'Ride the wind up through the five rings',rings:[{x:d8.x,y:d8.y+12,z:d8.z},{x:d8.x,y:d8.y+23,z:d8.z},local(8,-10,24,2),local(8,-3,22,12),local(8,3,19,19)]},
  {id:'spring',kind:'still',text:'Stand by the spring at the top of the falls',at:one(8,'source'),r:3.6,secs:5},gate(8)]},
 {n:10,isle:9,title:'Drawing the Old Sky',why:'The old constellations were walked before they were ever written down. Two of them have been forgotten by everyone but the floor.',learned:'A constellation is only a promise to see it the same way.',steps:[
  talk(9,'Irie the star-walker',['There are no pictures up there, you know. Only points. We are the lines.','Walk me the Two Herons. Then the Crown of Hours. Both can be drawn without lifting your foot.','When they are done, stand in the middle and look straight up.']),
  {id:'heron',kind:'trace',figure:'heron',text:'Walk out the Two Herons',shared:'Walk out the Two Herons together',stars:marks(9,'star'),edges:fig('heron')},
  {id:'crown',kind:'trace',figure:'crown',text:'Now the Crown of Hours',shared:'Now the Crown of Hours, between you',stars:marks(9,'crown'),edges:fig('crown')},
  {id:'zenith',kind:'still',text:'Stand in the middle of the court',at:one(9,'zenith'),r:2.4,secs:5},gate(9)]},
 {n:11,isle:10,title:'The Clock of Worlds',why:'A map of the old sky lies in the floor, and four small planets still circle above it, each at its own idea of the time.',learned:'Every few thousand years, everything lines up. Or someone lines it up.',steps:[
  talk(10,'Pell the pathfinder',['Mind your head. That one is nearly solid.','Four levers for four orbits. Each lever drags the next orbit along. Bring all four planets in line with the Council.','Then let the sun’s hand go round, and strike each stand as it points to you.']),
  {id:'orbits',kind:'align',look:'orbits',text:'Turn the four orbits until all the planets point to the Council',shared:'A lever each: bring all four planets in line with the Council',levers:marks(10,'lever'),k:8,start:[5,2,7,3],turns:chainRow(4)},
  {id:'hand',kind:'sync',text:'Strike each stand as the sun’s hand points to it',shared:'Take a stand each, and strike it as the sun’s hand points to you',centre:one(10,'orrery'),spots:marks(10,'lever'),period:10,window:.5},gate(10)]},
 {n:12,isle:11,title:'The Song That Holds It Up',why:'The Architects tuned the islands before they raised them. The tune is still in the stones, and it needs hands.',learned:'It was a song for more than one.',steps:[
  talk(11,'Lio the listener',['Ah, an instrument! No, I meant you.','The eight blue stones each hold a note. I will play a line; you play it back. Three lines, that is all it is.','Then two plates again, for the last chord. After that, only the bridge is left to build.']),
  {id:'song',kind:'melody',text:'Listen, then play the line back on the eight stones',shared:'Listen, then play the line back. Share the notes between you',tones:marks(11,'tone'),phrases:[[0,2,4],[4,5,4,2],[0,4,7,5,4]]},
  {id:'chord',kind:'pair',text:'Hold the last chord: leave your echo on one plate and stand on the other',shared:'Hold the last chord: stand on the two plates together',spots:marks(11,'plate').slice(0,2) as unknown as [V3,V3],r:1.5,secs:3},gate(11)]},
 {n:13,isle:12,title:'The Grand Council',why:'Twelve gates are open. One bridge is missing.',learned:'The seats are empty because they were kept for whoever came.',steps:[
  {id:'bridge',kind:'build',look:'spans',inOrder:true,text:'Carry the four crystal spans from Resonance and build the bridge to the Council',shared:'Four spans, more hands: build the bridge to the Council together',pieces:marks(11,'spanpiece'),sockets:feet(),names:['First span','Second span','Third span','Last span']},
  {id:'enter',kind:'reach',text:'Cross the bridge and enter the council chamber',at:one(12,'heart'),r:9},
  {id:'light',kind:'still',text:'Stand at the heart of the chamber and let all twelve lights arrive',at:one(12,'heart'),r:5.2,secs:9}]},
];
/** Where each length of the last bridge is laid: a little before its foot, on what is already built. */
function feet():V3[]{const I=marks(12,'heart')[0],f=[0,1,2,3].map(j=>spanFoot(j));return f.map(p=>{const d=Math.hypot(p.x-I.x,p.z-I.z)||1;return{x:p.x+(p.x-I.x)/d*1.6,y:p.y,z:p.z+(p.z-I.z)/d*1.6}})}
function spanFoot(j:number):V3{const b=NAV.bridges.find(b=>b.part===j)!,p=b.marks.foot[0];return{x:p[0],y:p[1],z:p[2]}}

export const bitsOf=(s:Step)=>s.kind==='tend'?s.spots.length:s.kind==='trace'?s.edges.length:s.kind==='sight'?s.stars.length:s.kind==='riddle'?s.ask.length:s.kind==='sync'?s.spots.length:s.kind==='build'?s.pieces.length:s.kind==='melody'?s.phrases.length:1;
const start=(m:Mission,i:number)=>m.steps.slice(0,i).reduce((n,s)=>n+bitsOf(s),0);
export const fullMask=(m:Mission)=>2**start(m,m.steps.length)-1;

// ---- What others are told, short enough to ride in a place name: mission ':' what is done ':' my own turns of the dials.
export const runTag=(m:Mission,mask:number,turns:readonly number[])=>`g${m.n}:${mask.toString(16)}${turns.some(Boolean)?':'+turns.map(t=>(t%1296).toString(36).padStart(2,'0')).join(''):''}`;
export function readRun(tag:unknown):{mission:Mission;mask:number;turns:number[]}|null{
 const m=typeof tag==='string'?/^g([1-9]|1[0-3]):([0-9a-f]{1,8})(?::((?:[0-9a-z]{2}){1,6}))?$/.exec(tag):null;if(!m)return null;const mission=GATES[+m[1]-1],mask=parseInt(m[2],16);
 return mask<=fullMask(mission)?{mission,mask,turns:(m[3]?.match(/../g)??[]).map(t=>parseInt(t,36))}:null;
}
export type Actor=V3&{id:string;speed:number;run?:string|null;act?:string};
export type View={me:Actor;others:readonly Actor[];/** A standing light left behind by a player who is alone. */echo:V3|null;/** Seconds, the same for everyone here. */clock:number};
export type Event='mark'|'step'|'done'|'thread'|'ring'|'late'|'turn'|'solved'|'lift'|'wrong'|'miss'|'echo'|'phrase'|'scope'|'talk'|'ask';
const near=(a:V3,b:V3,r:number,h=2.6)=>Math.hypot(a.x-b.x,a.z-b.z)<=r&&Math.abs(a.y-b.y)<=h;
/** Where the turning beam points, as a yaw. */
export const beamYaw=(s:Extract<Step,{kind:'sync'}>,clock:number)=>(clock/s.period*Math.PI*2)%(Math.PI*2);
export const beamGap=(s:Extract<Step,{kind:'sync'}>,i:number,clock:number)=>{const p=s.spots[i],a=Math.atan2(p.x-s.centre.x,p.z-s.centre.z)-beamYaw(s,clock);return Math.atan2(Math.sin(a),Math.cos(a))};
export class Run{
 held=0;ring=0;clock=0;/** The star my thread hangs from. */from=-1;carry=-1;turns:number[]=[];played:number[]=[];/** Turns made by others, kept after they leave. */private heard=new Map<string,number[]>();private solved=0;index:number;
 constructor(readonly mission:Mission,public mask=0){this.index=this.at()}
 private at(){for(let i=0,b=0;i<this.mission.steps.length;i++){const n=bitsOf(this.mission.steps[i]);for(let k=0;k<n;k++)if(!(this.mask>>>(b+k)&1))return i;b+=n}return this.mission.steps.length}
 get step():Step|null{return this.mission.steps[this.index]??null}
 get done(){return this.index>=this.mission.steps.length}
 has(i:number,step=this.index){return Boolean(this.mask>>>(start(this.mission,step)+i)&1)}
 get count(){const s=this.step;if(!s)return{done:0,of:0};if(s.kind==='rings')return{done:this.ring,of:s.rings.length};if(s.kind==='align'){const v=this.dials();return{done:v.filter(q=>q===0).length,of:v.length}}const of=bitsOf(s);let n=0;for(let i=0;i<of;i++)n+=+this.has(i);return{done:n,of}}
 mark(i:number,out:Event[]){const b=2**(start(this.mission,this.index)+i);if(this.mask&b)return;this.mask=(this.mask|b)>>>0;out.push('mark');this.moved(out)}
 private moved(out:Event[]){const n=this.at();if(n!==this.index){this.index=n;this.held=this.ring=this.clock=this.solved=0;this.from=this.carry=-1;this.turns=[];this.played=[];this.heard.clear();out.push(this.done?'done':'step')}}
 /** What someone else at the same gate has done. A finished mission never finishes for a player who has not begun it. */
 join(mask:number,out:Event[]=[]):Event[]{if(this.done||(mask===fullMask(this.mission)&&!this.mask)||((this.mask|mask)>>>0)===this.mask)return out;this.mask=(this.mask|mask)>>>0;out.push('mark');this.moved(out);return out}
 get tag(){return runTag(this.mission,this.mask,this.turns)}
 /** How far each ring is from its place, 0 when it is right. */
 dials():number[]{const s=this.step;if(s?.kind!=='align')return[];const all=[this.turns,...this.heard.values()];return s.start.map((v,j)=>{let t=v;for(const q of all)s.turns.forEach((row,d)=>t+=row[j]*(q[d]??0));return(t%s.k+s.k)%s.k})}
 /** Places to show and point at now. */
 targets(me?:V3):V3[]{const s=this.step;if(!s)return[];
  switch(s.kind){case'tend':return s.spots.filter((_,i)=>!this.has(i));case'trace':{const open=s.edges.filter((_,i)=>!this.has(i));if(this.from<0)return[...new Set(open.flat())].map(i=>s.stars[i]);return open.filter(e=>e.includes(this.from)).map(e=>s.stars[e[0]===this.from?e[1]:e[0]])}
   case'rings':return[s.rings[this.ring]];case'align':return[...s.levers];case'pair':return[...s.spots];case'sync':return s.spots.filter((_,i)=>!this.has(i));
   case'build':return this.carry>=0?[s.sockets[this.carry]]:s.inOrder?s.pieces.filter((_,i)=>i===this.count.done):s.pieces.filter((_,i)=>!this.has(i));
   case'melody':return[s.tones.reduce((a,p)=>({x:a.x+p.x/s.tones.length,y:p.y,z:a.z+p.z/s.tones.length}),{x:0,y:0,z:0})];default:return[s.at]}}
 /** What the use button offers here. */
 offer(v:View):{label:string;use:()=>Event[]}|null{const s=this.step,m=v.me;if(!s)return null;const go=(f:(o:Event[])=>void)=>()=>{const o:Event[]=[];f(o);return o};
  switch(s.kind){
   case'talk':return near(m,s.at,3.6)?{label:'Speak',use:()=>['talk']}:null;
   case'riddle':return near(m,s.at,s.r)?{label:'Answer',use:()=>['ask']}:null;
   case'sight':return near(m,s.at,2.8)?{label:'Look through the telescope',use:()=>['scope']}:null;
   case'tend':{const i=s.spots.findIndex((p,k)=>!this.has(k)&&near(m,p,s.r,3.4));return i<0?null:{label:s.verb,use:go(o=>this.mark(i,o))}}
   case'align':{const d=s.levers.findIndex(p=>near(m,p,1.9));return d<0?null:{label:s.look==='moons'?'Turn this moon':'Turn the lever',use:go(o=>{while(this.turns.length<s.levers.length)this.turns.push(0);this.turns[d]++;o.push('turn')})}}
   case'pair':{if(v.others.length&&!v.echo)return null;return s.spots.some(p=>near(m,p,s.r))?{label:v.echo?'Move your echo here':'Leave your echo here',use:()=>['echo']}:null}
   case'sync':{const i=s.spots.findIndex(p=>near(m,p,1.9));if(i<0||this.has(i))return null;return{label:'Strike',use:go(o=>{if(Math.abs(beamGap(s,i,v.clock))<=s.window)this.mark(i,o);else o.push('miss')})}}
   case'build':{if(this.carry>=0){const i=s.sockets.findIndex(p=>near(m,p,2.6));return i<0?null:{label:s.look==='spans'?'Lay the span':'Set it here',use:go(o=>{if(i!==this.carry){o.push('wrong');return}this.carry=-1;this.mark(i,o)})}}
    const i=s.pieces.findIndex((p,k)=>!this.has(k)&&(!s.inOrder||k===this.count.done)&&near(m,p,2.6));return i<0?null:{label:s.look==='spans'?'Lift the span':`Carry it (${s.names[i]})`,use:go(o=>{this.carry=i;o.push('lift')})}}
   default:return null}}
 /** A star held steady in the glass. */
 sighted(i:number):Event[]{const o:Event[]=[];if(this.step?.kind==='sight')this.mark(i,o);return o}
 answer(i:number,a:number):Event[]{const s=this.step,o:Event[]=[];if(s?.kind!=='riddle'||!s.ask[i])return o;if(s.ask[i].ok===a)this.mark(i,o);else o.push('wrong');return o}
 heardAll():Event[]{const o:Event[]=[];if(this.step?.kind==='talk')this.mark(0,o);return o}
 get phrase(){const s=this.step;if(s?.kind!=='melody')return null;const i=s.phrases.findIndex((_,k)=>!this.has(k));return i<0?null:{i,notes:s.phrases[i]}}
 /** A note, played by anyone here. */
 note(n:number):Event[]{const o:Event[]=[],p=this.phrase;if(!p)return o;if(p.notes[this.played.length]===n){this.played.push(n);if(this.played.length===p.notes.length){this.played=[];o.push('phrase');this.mark(p.i,o)}}else{this.played=p.notes[0]===n?[n]:[];o.push('wrong')}return o}
 /** Someone else's step: their turns of the dials, and what they have finished. */
 hear(id:string,run:string|null|undefined,out:Event[]=[]):Event[]{const r=readRun(run);if(!r||r.mission!==this.mission)return out;const was=this.index;this.join(r.mask,out);if(this.index===was&&this.step?.kind==='align'&&r.mask===this.mask&&r.turns.length){const old=this.heard.get(id)??[];this.heard.set(id,r.turns.map((t,i)=>Math.max(t,old[i]??0)))}return out}
 tick(dt:number,v:View):Event[]{const s=this.step,out:Event[]=[];if(!s)return out;const all=[v.me,...v.others];
  switch(s.kind){
   case'reach':if(near(v.me,s.at,s.r,3.2)||(!s.gate&&v.others.some(a=>near(a,s.at,s.r,3.2))))this.mark(0,out);break;
   case'still':{const ok=near(v.me,s.at,s.r)&&v.me.speed<.4;this.held=ok?this.held+dt:Math.max(0,this.held-dt*2);if(this.held>=s.secs)this.mark(0,out);break}
   case'pair':{const on=s.spots.map(p=>all.some(a=>near(a,p,s.r))||Boolean(v.echo&&near(v.echo,p,s.r)));this.held=on[0]&&on[1]?this.held+dt:0;if(this.held>=s.secs)this.mark(0,out);break}
   case'trace':{const i=s.stars.findIndex(p=>near(v.me,p,1.05,1.2));if(i>=0&&i!==this.from){const e=this.from<0?-1:s.edges.findIndex((q,k)=>!this.has(k)&&q.includes(i)&&q.includes(this.from));const was=this.from;this.from=i;if(e>=0){this.mark(e,out)}else if(was!==i)out.push('thread')}break}
   case'rings':if(this.ring>0&&(this.clock+=dt)>s.secs){this.ring=0;this.clock=0;out.push('late')}else if(all.some(a=>{const q=s.rings[this.ring];return Math.hypot(a.x-q.x,a.y+.9-q.y,a.z-q.z)<3.6})){this.ring++;out.push('ring');if(this.ring>=s.rings.length){this.ring=s.rings.length-1;this.mark(0,out)}}break;
   case'align':if(this.dials().every(q=>q===0)){this.solved+=dt;if(this.solved>1.1){out.push('solved');this.mark(0,out)}}else this.solved=0;break;
  }return out}
}
