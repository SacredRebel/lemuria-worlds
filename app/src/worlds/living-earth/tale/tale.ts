// The rules of the story: what is saved, what counts, what opens. Pure, so every quest can be tested without a picture.
// It records play only. Nothing here is verified work, has value, or gives any right to land.
import type {Doing} from '../missions';
import type {Garden} from '../garden';
import {isKeep,ITEMS,PEOPLE,SITES,TAKES,TONES,type Item,type KeepId,type LineId,type PersonId,type SiteId,type SiteKind,type Tone} from './places';
import {readPavilion,type Pavilion} from './pavilion';
import {LESSONS,type LessonId} from './lessons';
import {RANG,SEATS,SIGHTS,TOUR} from './arrival';
import type {PlotId} from '../nature/plots';

export const LINES:readonly LineId[]=['story','village','garden','water','makers','learning','wellness','homes','far','commons','together','arrival','temple'];
export type MadeId='tea'|'basket'|'lantern'|'seedball'|'birdbox'|'tile';
export const RECIPES:readonly{id:MadeId;name:string;many:string;needs:Partial<Record<Item,number>>;note:string}[]=[
 {id:'tea',name:'Herb tea',many:'cups of herb tea',needs:{herb:2},note:'A warm drink and a reason to sit down.'},{id:'basket',name:'Reed basket',many:'reed baskets',needs:{reed:3},note:'Start with a cross, then go round until it argues back.'},
 {id:'lantern',name:'Clay lantern',many:'clay lanterns',needs:{clay:1,wood:1},note:'Pierced on one side, so it lights the path and not the sky.'},{id:'seedball',name:'Seed ball',many:'seed balls',needs:{clay:1,seed:1},note:'Seed wrapped in clay waits safely for rain.'},
 {id:'birdbox',name:'Bird box',many:'bird boxes',needs:{wood:2},note:'A small door, facing away from the afternoon sun.'},{id:'tile',name:'Thumbprint tile',many:'thumbprint tiles',needs:{clay:2},note:'Press a thumb in while it is wet.'}];
export const recipe=(id:MadeId)=>RECIPES.find(r=>r.id===id)!;
export type ChoiceId='dry'|'oak'|'promise';
export const CHOICES:Record<ChoiceId,readonly{id:string;label:string}[]>={
 dry:[{id:'soil',label:'Cover the soil first'},{id:'creek',label:'Leave the creek its share'},{id:'tank',label:'Keep a store for people'}],
 oak:[{id:'leave',label:'The oak stays where it fell'},{id:'share',label:'Half for the roof, half for the owls'},{id:'beam',label:'The oak becomes the roof'}],
 promise:[{id:'listen',label:'We will ask the land first'},{id:'table',label:'There will always be one more chair'},{id:'mend',label:'We will mend before we make'}]};
export type Tale={intro:boolean;follow:string;quests:Partial<Record<LineId,number>>;steps:Record<string,string[]>;choice:Partial<Record<ChoiceId,string>>;met:PersonId[];trust:Partial<Record<PersonId,number>>;sites:Partial<Record<SiteId,number>>;
 pack:Record<Item,number>;made:Record<MadeId,number>;taken:{day:number;ids:string[]};found:KeepId[];lessons:LessonId[];song:Tone[];pavilion:Pavilion|null;party:{day:number;site:SiteId}|null;parties:number;gifts:number;
 /** The first chapter: places found, things played, seats sat in, and the next stop of a guided visit (0 when there is none). */sights:string[];rang:string[];sat:string[];tour:number};
export const PACK_MOST=12,TRUST_MOST=9;
const zero=<K extends string>(ids:readonly K[])=>Object.fromEntries(ids.map(i=>[i,0])) as Record<K,number>;
export const freshTale=():Tale=>({intro:false,follow:'story',quests:{},steps:{},choice:{},met:[],trust:{},sites:{},pack:zero(ITEMS.map(i=>i.id)),made:zero(RECIPES.map(r=>r.id)),taken:{day:0,ids:[]},found:[],lessons:[],song:[],pavilion:null,party:null,parties:0,gifts:0,sights:[],rang:[],sat:[],tour:0});

/** What the rules can see of the rest of the game. */
export type World={learned:readonly string[];areas:readonly string[];seen:readonly string[];day:number;hour:number;garden:Garden};
export type TaleEvent=Doing
 |{kind:'talk';who:PersonId;node:string}|{kind:'at';place:string}|{kind:'mend';site:SiteId;stage:number}|{kind:'take';item:Item}|{kind:'make';id:MadeId}|{kind:'give';who:PersonId;id:MadeId}
 |{kind:'lesson';id:LessonId}|{kind:'keep';id:KeepId}|{kind:'song'}|{kind:'design'}|{kind:'party';site:SiteId}|{kind:'evening'}|{kind:'with';what:'wave'|'bed'}|{kind:'sit';seat:string;/** Another traveller sat there too. */with:boolean}|{kind:'plot';plot:PlotId;act:string;spot:number};
export type TaleStep={id:string;text:string;need:number;where:string|null;/** Counts something the player did while this quest is open. */on?:(e:TaleEvent)=>string|null;/** Counts something that stays true, so work done early is never asked for twice. */have?:(t:Tale,w:World)=>number;/** Waits for the steps before it. */last?:boolean;talk?:{who:PersonId;node:string}};
export type Quest={id:string;line:LineId;title:string;by:PersonId;why:string;steps:TaleStep[];learned:string};

export const finished=(t:Tale,l:LineId)=>t.quests[l]??0;
export const toneList=(t:Tale):Tone[]=>{const n=finished(t,'story');return TONES.filter(q=>n>=TONE_AT[q.id]).map(q=>q.id)};
/** The story quest after which a tone is heard. */
export const TONE_AT:Record<Tone,number>={soil:2,table:3,hand:4,water:5,breath:7,mind:8,shelter:9};
export const trust=(t:Tale,w:PersonId)=>t.trust[w]??0;
export const siteStage=(t:Tale,s:SiteId)=>t.sites[s]??0;

// ---- Mending ----
export const COSTS:Record<SiteKind,readonly[Partial<Record<Item,number>>,Partial<Record<Item,number>>,Partial<Record<Item,number>>]>={
 spring:[{}, {stone:3}, {reed:2,seed:1}],stream:[{}, {stone:2}, {reed:3}],ground:[{}, {wood:2}, {seed:2}],path:[{}, {stone:3}, {herb:2}]};
const VERB:Record<SiteKind,readonly[string,string,string]>={spring:['Clear the silt','Set the ring of stones','Plant the edge'],stream:['Clear the brush','Lay stones to slow the water','Plant reeds along it'],ground:['Loosen the packed soil','Lay fallen wood across the slope','Sow native seed'],path:['Clear the way','Reset the stones','Plant herbs between them']};
const AFTER:Record<SiteKind,readonly[string,string,string]>={
 spring:['Under the silt the stones are still in their places. Somebody knew what they were doing.','The ring holds. Water gathers in it instead of wandering off.','Roots will keep the edge from now on.'],
 stream:['With the tangle gone you can see where the water wants to go.','Slower water drops its silt and soaks in, so the ground below stays damp for longer.','Reeds shade the water and their roots hold the bank.'],
 ground:['Loose soil can breathe again, and the next rain can get in.','Wood laid along the slope stops rain running and feeds the soil as it rots.','Native seed knows this summer. It needs one good start, then very little.'],
 path:['The old line was there all along.','Level stones shed water to the sides, where plants can use it.','Every footstep will release a little scent.']};
export const verbOf=(k:SiteKind,n:number)=>VERB[k][Math.min(2,n)];
/** What each stage asks for and who lends it. Meeting a person is enough to borrow their tool. */
export const TOOLS=[{id:'gloves',name:'Gloves and trowel',from:'idris'},{id:'lever',name:'Stone lever',from:'kofi'}] as const;
export const hasTool=(t:Tale,id:typeof TOOLS[number]['id'])=>t.met.includes(TOOLS.find(q=>q.id===id)!.from);
/** The neighbours wait at the place until the work is done: a garden day is little more than a minute, and nothing here hurries anyone. */
export const partyHere=(t:Tale,s:SiteId)=>t.party?.site===s;
const listed=(n:Partial<Record<Item,number>>)=>Object.entries(n).map(([k,v])=>{const i=ITEMS.find(q=>q.id===k)!;return v+' '+(v===1?i.name.toLowerCase():i.many)}).join(' and ');
export const costLine=(k:SiteKind,n:number)=>listed(COSTS[k][Math.min(2,n)]);
export type Done={tale:Tale;ok:boolean;text:string;event?:TaleEvent};
export function mend(t:Tale,id:SiteId):Done{
 const s=SITES.find(q=>q.id===id)!,n=siteStage(t,id),no=(text:string):Done=>({tale:t,ok:false,text});if(n>=3)return no(s.done);
 const help=partyHere(t,id);
 if(!help){
  if(!hasTool(t,'gloves'))return no(s.was+' You would need gloves and a trowel. Idris, by the garden, lends theirs.');
  if(n===1&&!hasTool(t,'lever'))return no('These stones need a lever. Kofi at the Makers’ Barn has one.');
  const cost=COSTS[s.kind][n];if(Object.entries(cost).some(([k,v])=>t.pack[k as Item]<v!))return no('This needs '+listed(cost)+'. You have '+Object.keys(cost).map(k=>t.pack[k as Item]+' '+ITEMS.find(q=>q.id===k)!.name.toLowerCase()).join(' and ')+'.');
  const pack={...t.pack};for(const[k,v]of Object.entries(cost))pack[k as Item]-=v!;t={...t,pack};
 }else t={...t,party:null,parties:Math.min(999,t.parties+1)};
 return{tale:{...t,sites:{...t.sites,[id]:n+1}},ok:true,text:(help?'Many hands: done before the tea was cold. ':'')+AFTER[s.kind][n]+(n===2?' '+s.done:''),event:{kind:'mend',site:id,stage:n+1}};
}
/** Who comes to a mending day: the three people who know the player best. */
export const helpers=(t:Tale)=>PEOPLE.filter(p=>trust(t,p.id)>0).sort((a,b)=>trust(t,b.id)-trust(t,a.id)).slice(0,3).map(p=>p.id);
export function callParty(t:Tale,s:SiteId,day:number):Done{
 if(helpers(t).length<2)return{tale:t,ok:false,text:'A mending day needs at least two neighbours who know you. Bring someone something first.'};
 if(siteStage(t,s)>=3)return{tale:t,ok:false,text:'That place is already mended.'};
 return{tale:{...t,party:{day,site:s}},ok:true,text:'The neighbours are on their way to '+SITES.find(q=>q.id===s)!.name.toLowerCase()+'. They bring the tools and the materials. They will wait for you.'};
}

// ---- Gathering, making, giving ----
export const takenToday=(t:Tale,id:string,day:number)=>t.taken.day===day&&t.taken.ids.includes(id);
export function take(t:Tale,id:string,day:number):Done{
 const k=TAKES.find(q=>q.id===id);if(!k)return{tale:t,ok:false,text:'There is nothing here.'};const i=ITEMS.find(q=>q.id===k.item)!;
 if(takenToday(t,id,day))return{tale:t,ok:false,text:'You took some today. Leave the rest until tomorrow.'};if(t.pack[k.item]>=PACK_MOST)return{tale:t,ok:false,text:'Your pack holds '+PACK_MOST+' '+i.many+'. Use some first.'};
 const n=Math.min(PACK_MOST,t.pack[k.item]+3);return{tale:{...t,pack:{...t.pack,[k.item]:n},taken:{day,ids:[...(t.taken.day===day?t.taken.ids:[]),id]}},ok:true,text:'+'+(n-t.pack[k.item])+' '+i.name.toLowerCase()+' ('+n+'). '+i.from,event:{kind:'take',item:k.item}};
}
export const canMake=(t:Tale,id:MadeId)=>t.made[id]<PACK_MOST&&Object.entries(recipe(id).needs).every(([k,v])=>t.pack[k as Item]>=v!);
export function make(t:Tale,id:MadeId):Done{
 const r=recipe(id);if(!canMake(t,id))return{tale:t,ok:false,text:t.made[id]>=PACK_MOST?'You have plenty of these.':r.name+' needs '+listed(r.needs)+'.'};
 const pack={...t.pack};for(const[k,v]of Object.entries(r.needs))pack[k as Item]-=v!;
 return{tale:{...t,pack,made:{...t.made,[id]:t.made[id]+1}},ok:true,text:r.name+' made. '+r.note,event:{kind:'make',id}};
}
export function give(t:Tale,who:PersonId,id:MadeId):Done{
 if(t.made[id]<1)return{tale:t,ok:false,text:'You have none of those.'};
 return{tale:{...t,made:{...t.made,[id]:t.made[id]-1},gifts:Math.min(9999,t.gifts+1),trust:{...t.trust,[who]:Math.min(TRUST_MOST,trust(t,who)+1)}},ok:true,text:recipe(id).name+' given.',event:{kind:'give',who,id}};
}

// ---- Reading a save ----
type Obj=Record<string,unknown>;const obj=(v:unknown):Obj=>v&&typeof v==='object'&&!Array.isArray(v)?v as Obj:{};
const int=(v:unknown,hi:number)=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(hi,Math.floor(v))):0;
const own=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
const some=<K extends string>(v:unknown,ids:readonly K[])=>Array.isArray(v)?ids.filter(i=>v.includes(i)):[];
const counts=<K extends string>(v:unknown,ids:readonly K[],most:number,all:boolean)=>{const o=obj(v),out:Partial<Record<K,number>>={};for(const i of ids){const n=own(o,i)?int(o[i],most):0;if(all||n)out[i]=n}return out};
/** Checks every field, like the rest of the save. `quests` is passed in so this file does not depend on the quest list. */
export function readTale(v:unknown,quests:readonly Quest[],started:boolean):Tale{
 const f=freshTale();if(v===undefined)return{...f,follow:started?'genesis':'story'};
 const t=obj(v),c=obj(t.choice),k=obj(t.taken),p=obj(t.party),s=obj(t.steps),done=counts(t.quests,LINES,99,false),steps:Record<string,string[]>={};
 for(const l of LINES){const all=quests.filter(q=>q.line===l),n=Math.min(all.length,done[l]??0);if(n)done[l]=n;else delete done[l];const q=all[n];if(!q)continue;
  for(const st of q.steps){const key=q.id+'.'+st.id;if(!own(s,key)||!Array.isArray(s[key]))continue;const have=[...new Set((s[key] as unknown[]).filter((x):x is string=>typeof x==='string'&&/^[\p{L}\p{N}][\p{L}\p{N} '’&,.()/:°-]{0,63}$/u.test(x)))].slice(0,st.need);if(have.length)steps[key]=have}}
 const site=SITES.find(q=>q.id===p.site);
 return{intro:t.intro===true,follow:t.follow==='genesis'||t.follow==='free'||LINES.includes(t.follow as LineId)?t.follow as string:'story',quests:done,steps,
  choice:Object.fromEntries((Object.keys(CHOICES) as ChoiceId[]).filter(i=>own(c,i)&&CHOICES[i].some(o=>o.id===c[i])).map(i=>[i,c[i]])),
  met:some(t.met,PEOPLE.map(q=>q.id)),trust:counts(t.trust,PEOPLE.map(q=>q.id),TRUST_MOST,false),sites:counts(t.sites,SITES.map(q=>q.id),3,false),
  pack:counts(t.pack,ITEMS.map(q=>q.id),PACK_MOST,true) as Tale['pack'],made:counts(t.made,RECIPES.map(q=>q.id),PACK_MOST,true) as Tale['made'],
  taken:{day:int(k.day,99999),ids:some(k.ids,TAKES.map(q=>q.id))},found:Array.isArray(t.found)?[...new Set(t.found.filter(isKeep))]:[],lessons:some(t.lessons,LESSONS.map(q=>q.id)),
  song:Array.isArray(t.song)&&t.song.length===7&&new Set(t.song).size===7&&t.song.every(x=>TONES.some(q=>q.id===x))?t.song as Tone[]:[],pavilion:readPavilion(t.pavilion),party:site&&int(p.day,99999)?{day:int(p.day,99999),site:site.id}:null,parties:int(t.parties,999),gifts:int(t.gifts,9999),
  sights:some(t.sights,SIGHTS.map(q=>q.id)),rang:some(t.rang,RANG),sat:some(t.sat,SEATS.map(q=>q.id)),tour:int(t.tour,TOUR.length)};
}
