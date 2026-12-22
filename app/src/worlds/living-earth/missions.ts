// Ten practice missions. Each step is met by something the player actually did in the world. They record practice on
// this device only: no XP, no tokens, no verified impact. Real contribution happens on Playground.
import type {SpeciesId} from './garden';
export type Theme='Architecture'|'Ecology'|'Education'|'Creativity'|'Community';
export type Doing=
 |{kind:'enter';place:string;model:string}|{kind:'room';place:string;room:string}|{kind:'upstairs';place:string}
 |{kind:'garden';act:'plant'|'water'|'compost'|'mulch'|'harvest';bed:number;species:SpeciesId|null}
 |{kind:'area';id:string}|{kind:'note';topic:'channel'|'gentle'|'steep'|'soil'}|{kind:'answer';id:string}
 |{kind:'place';piece:string}|{kind:'style';what:'ground'|'accent'|'name'}|{kind:'photo';spot:string}
 |{kind:'share'}|{kind:'greet'}|{kind:'rest'};
export type Step={id:string;text:string;need:number;/** Counted once per value returned; null means the action does not count. */count:(d:Doing)=>string|null;where:string|null};
export type Mission={id:string;theme:Theme;title:string;why:string;steps:Step[];learned:string};
const act=(a:string)=>(d:Doing)=>d.kind==='garden'&&d.act===a?'bed-'+d.bed:null;
const area=(...ids:string[])=>(d:Doing)=>d.kind==='area'&&(!ids.length||ids.includes(d.id))?d.id:null;
const note=(topic:string)=>(d:Doing)=>d.kind==='note'&&d.topic===topic?topic:null;
const put=(...ids:string[])=>(d:Doing)=>d.kind==='place'&&(!ids.length||ids.includes(d.piece))?d.piece:null;

export const MISSIONS:readonly Mission[]=[
 {id:'three-doors',theme:'Architecture',title:'Three open doors',why:'See how three buildings welcome people in different ways.',learned:'A good entrance tells you where you are and where to go next.',steps:[
  {id:'stand',text:'Walk into the Farm Stand',need:1,count:d=>d.kind==='enter'&&d.model==='village-01-farm-stand'?'in':null,where:'b029'},
  {id:'visitor',text:'Walk into the Visitor Centre',need:1,count:d=>d.kind==='enter'&&d.model==='village-02-visitor-centre'?'in':null,where:'b105'},
  {id:'shops',text:'Walk into a Shop Row',need:1,count:d=>d.kind==='enter'&&d.model==='village-03-shop-row'?'in':null,where:'b115'}]},
 {id:'upper-studios',theme:'Architecture',title:'Up to the studios',why:'Live-work buildings put making and selling a stair apart.',learned:'Stacking uses saves land: one roof and one footprint serve several lives.',steps:[
  {id:'climb',text:'Climb the stairs in a Shop Row',need:1,count:d=>d.kind==='upstairs'?'up':null,where:'b115'},
  {id:'rooms',text:'Discover four different Shop Row rooms',need:4,count:d=>d.kind==='room'&&/shop|caf|gallery|studio/i.test(d.room)?d.room:null,where:'b115'}]},
 {id:'living-soil',theme:'Ecology',title:'Wake the soil',why:'Healthy soil holds water and feeds everything above it.',learned:'Compost feeds soil life, mulch keeps its water, and both cost less effort than watering bare ground.',steps:[
  {id:'compost',text:'Add compost to three beds',need:3,count:act('compost'),where:'garden'},
  {id:'mulch',text:'Mulch three beds',need:3,count:act('mulch'),where:'garden'},
  {id:'water',text:'Water three beds',need:3,count:act('water'),where:'garden'}]},
 {id:'first-harvest',theme:'Ecology',title:'Seed to basket',why:'Follow a plant from seed to harvest and see what helps it.',learned:'Different roots and leaves do different jobs; a mixed bed is steadier than a single crop.',steps:[
  {id:'plant',text:'Plant three different species',need:3,count:d=>d.kind==='garden'&&d.act==='plant'?d.species:null,where:'garden'},
  {id:'rest',text:'Rest at the garden bench until morning',need:1,count:d=>d.kind==='rest'?'rest':null,where:'garden'},
  {id:'harvest',text:'Harvest three beds',need:3,count:act('harvest'),where:'garden'}]},
 {id:'follow-water',theme:'Ecology',title:'Follow the water lines',why:'Every slope decides where rain goes.',learned:'Drainage lines carry the land’s water when it comes. Keeping them planted slows it down.',steps:[
  {id:'channel',text:'Take a field note at a drainage line',need:1,count:note('channel'),where:'channel'},
  {id:'pond',text:'Walk to Water & Recreation',need:1,count:area('area-o'),where:'area-o'},
  {id:'refuge',text:'Walk to the Conservation Sanctuary',need:1,count:area('area-r'),where:'area-r'}]},
 {id:'read-slope',theme:'Education',title:'Read the slope',why:'Learn to judge ground with your own feet.',learned:'Gentle ground suits paths and beds. Steep ground is best left rooted.',steps:[
  {id:'gentle',text:'Take a field note on gentle ground',need:1,count:note('gentle'),where:null},
  {id:'steep',text:'Take a field note on steep ground',need:1,count:note('steep'),where:'area-m'},
  {id:'answer',text:'Answer the slope question in the journal',need:1,count:d=>d.kind==='answer'&&d.id==='slope'?'slope':null,where:null}]},
 {id:'wide-land',theme:'Education',title:'The whole land',why:'A plan makes more sense once you have crossed the ground it sits on.',learned:'Places on a map become real when you know the walk between them.',steps:[
  {id:'five',text:'Reach five proposed areas',need:5,count:area(),where:'nearest-area'},
  {id:'far',text:'Reach Research & Demonstration, far to the west',need:1,count:area('area-q'),where:'area-q'}]},
 {id:'make-it-yours',theme:'Creativity',title:'A place of your own',why:'Shape a small sanctuary that feels right to you.',learned:'A few well-placed things and some empty space can make a place feel calm.',steps:[
  {id:'pieces',text:'Place five different pieces',need:5,count:put(),where:'sanctuary'},
  {id:'style',text:'Choose a ground or an accent colour',need:1,count:d=>d.kind==='style'&&d.what!=='name'?'style':null,where:'sanctuary'},
  {id:'name',text:'Name your sanctuary',need:1,count:d=>d.kind==='style'&&d.what==='name'?'name':null,where:'sanctuary'}]},
 {id:'three-views',theme:'Creativity',title:'Three views',why:'Framing a view teaches you to notice light, shape and distance.',learned:'Moving a few steps changes a picture more than any setting does.',steps:[
  {id:'photos',text:'Frame a view with the photo camera in three different places',need:3,count:d=>d.kind==='photo'?d.spot:null,where:'nearest-area'}]},
 {id:'shared-table',theme:'Community',title:'The shared table',why:'Growing food is good. Sharing it is the point.',learned:'A table, a seat and something to share are enough to start a gathering.',steps:[
  {id:'share',text:'Leave two harvest baskets on the shared table',need:2,count:d=>d.kind==='share'?'each':null,where:'garden'},
  {id:'seat',text:'Place a table and a bench in your sanctuary',need:2,count:put('table','bench'),where:'sanctuary'},
  {id:'greet',text:'Wave a welcome',need:1,count:d=>d.kind==='greet'?'wave':null,where:null}]},
];
export type Progress=Record<string,Record<string,string[]>>;
const own=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
const got=(p:Progress,m:string,s:string)=>own(p,m)&&own(p[m],s)?p[m][s]:[];
export const stepCount=(p:Progress,m:Mission,s:Step)=>Math.min(s.need,got(p,m.id,s.id).length);
export const stepDone=(p:Progress,m:Mission,s:Step)=>stepCount(p,m,s)>=s.need;
export const missionDone=(p:Progress,m:Mission)=>m.steps.every(s=>stepDone(p,m,s));
export const doneCount=(p:Progress)=>MISSIONS.filter(m=>missionDone(p,m)).length;

/** Applies one action. The same bed, room or place never counts twice; "each" is a repeatable act. */
export function record(p:Progress,d:Doing):{progress:Progress;stepped:{mission:Mission;step:Step}[];finished:Mission[]}{
 let next=p;const stepped:{mission:Mission;step:Step}[]=[],finished:Mission[]=[];
 for(const m of MISSIONS){const before=missionDone(p,m);
  for(const s of m.steps){const v=s.count(d);if(v===null)continue;
   const have=got(next,m.id,s.id);if(have.length>=s.need||(v!=='each'&&have.includes(v)))continue;
   next={...next,[m.id]:{...(own(next,m.id)?next[m.id]:{}),[s.id]:[...have,v]}};
   if(stepDone(next,m,s))stepped.push({mission:m,step:s});
  }
  if(!before&&missionDone(next,m))finished.push(m);
 }
 return{progress:next,stepped,finished};
}
/** The followed mission if it is unfinished, else the first unfinished one. */
export function current(p:Progress,followed:string|null){return MISSIONS.find(m=>m.id===followed&&!missionDone(p,m))??MISSIONS.find(m=>!missionDone(p,m))??null}
export const nextStep=(p:Progress,m:Mission|null)=>m?.steps.find(s=>!stepDone(p,m,s))??null;

export const QUESTION={id:'slope',ask:'Heavy rain falls on a bare, steep slope. What helps most?',options:[
 {text:'Deep-rooted plants and cover on the slope',right:true,reply:'Yes. Roots hold the soil and cover breaks the fall of the rain, so more water soaks in.'},
 {text:'A smooth, hard surface',right:false,reply:'That sends water downhill faster and moves the problem below. Try again.'},
 {text:'Digging the slope loose',right:false,reply:'Loose bare soil washes away first. Try again.'}]} as const;
