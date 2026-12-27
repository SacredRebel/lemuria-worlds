// Genesis: The Awakening of Living Earth. Practice missions in four chapters. Each step is met by something the player
// actually did in the world. They record practice only: no XP, no tokens, no verified impact. Real contribution happens
// on Playground.
import type {SpeciesId} from './garden';
import {seedCredit,type SeedStage} from './seed-tomorrow.mjs';
import type {WorkId} from './civic';
export type Theme='Architecture'|'Ecology'|'Education'|'Creativity'|'Community';
export type Doing=
 |{kind:'enter';place:string;model:string;folder?:string}|{kind:'room';place:string;room:string;folder?:string}|{kind:'upstairs';place:string}
 |{kind:'garden';act:'plant'|'water'|'compost'|'mulch'|'harvest';bed:number;species:SpeciesId|null}
 |{kind:'area';id:string}|{kind:'note';topic:'channel'|'gentle'|'middling'|'steep'|'soil'}|{kind:'answer';id:string}
 |{kind:'place';piece:string}|{kind:'style';what:'ground'|'accent'|'name'}|{kind:'photo';spot:string}
 |{kind:'share'}|{kind:'greet'}|{kind:'rest'}|{kind:'work';id:WorkId;stage:number}|{kind:'choice';about:string}
 |{kind:'seed-tomorrow';stage:SeedStage;bed:number}
 |{kind:'seen';species:string}|{kind:'hour';part:'dawn'|'dusk'|'night'}|{kind:'film'}|{kind:'raise'}|{kind:'balance'};
export type Step={id:string;text:string;need:number;/** Counted once per value returned; null means the action does not count. */count:(d:Doing)=>string|null;where:string|null};
export type Chapter=1|2|3|4;
export const CAMPAIGN='Genesis: The Awakening of Living Earth';
export const CHAPTERS:Record<Chapter,{title:string;about:string}>={
 1:{title:'Arrival',about:'Meet the land and the places people would share.'},2:{title:'Living ground',about:'Wake the soil, slow the water and bring life back.'},
 3:{title:'A village that works',about:'Build what a small community needs, one visit at a time.'},4:{title:'Awakening',about:'Make it yours, see it whole and share it.'}};
export type Mission={id:string;chapter:Chapter;theme:Theme;title:string;why:string;steps:Step[];learned:string};
const act=(a:string)=>(d:Doing)=>d.kind==='garden'&&d.act===a?'bed-'+d.bed:null;
const area=(...ids:string[])=>(d:Doing)=>d.kind==='area'&&(!ids.length||ids.includes(d.id))?d.id:null;
const note=(topic:string)=>(d:Doing)=>d.kind==='note'&&d.topic===topic?topic:null;
const built=(id:WorkId)=>(d:Doing)=>d.kind==='work'&&d.id===id?'stage-'+d.stage:null;
/** A building project: three stages, a day apart. */
const raise=(id:WorkId,text:string):Step=>({id,text:text+', one stage a day',need:3,count:built(id),where:'work:'+id});
const put=(...ids:string[])=>(d:Doing)=>d.kind==='place'&&(!ids.length||ids.includes(d.piece))?d.piece:null;

/** A practice chosen outside Living Earth: it leads the way once the player stands on the land. */
let wish:string|null=null;
export const wishMission=(id:string)=>{wish=id};
export const takeWish=()=>{const w=wish;wish=null;return w};
export const MISSIONS:readonly Mission[]=[
 {id:'three-doors',chapter:1,theme:'Architecture',title:'Three open doors',why:'See how three buildings welcome people in different ways.',learned:'A good entrance tells you where you are and where to go next.',steps:[
  {id:'stand',text:'Walk into the Farm Stand',need:1,count:d=>d.kind==='enter'&&d.model==='village-01-farm-stand'?'in':null,where:'b029'},
  {id:'visitor',text:'Walk into the Visitor Centre',need:1,count:d=>d.kind==='enter'&&d.model==='village-02-visitor-centre'?'in':null,where:'b105'},
  {id:'shops',text:'Walk into a Shop Row',need:1,count:d=>d.kind==='enter'&&d.model==='village-03-shop-row'?'in':null,where:'b115'}]},
 {id:'upper-studios',chapter:1,theme:'Architecture',title:'Up to the studios',why:'Live-work buildings put making and selling a stair apart.',learned:'Stacking uses saves land: one roof and one footprint serve several lives.',steps:[
  {id:'climb',text:'Climb the stairs in a Shop Row',need:1,count:d=>d.kind==='upstairs'?'up':null,where:'b115'},
  {id:'rooms',text:'Discover four different Shop Row rooms',need:4,count:d=>d.kind==='room'&&/shop|caf|gallery|studio/i.test(d.room)?d.room:null,where:'b115'}]},
 {id:'read-slope',chapter:1,theme:'Education',title:'Read the slope',why:'Learn to judge ground with your own feet.',learned:'Gentle ground suits paths and beds. Steep ground is best left rooted.',steps:[
  {id:'gentle',text:'Take a field note on gentle ground',need:1,count:note('gentle'),where:null},
  {id:'steep',text:'Take a field note on steep ground',need:1,count:note('steep'),where:'area-m'},
  {id:'answer',text:'Answer the slope question in the journal',need:1,count:d=>d.kind==='answer'&&d.id==='slope'?'slope':null,where:null}]},
 {id:'founders-home',chapter:1,theme:'Architecture',title:'Inside a founders home',why:'See how a concept home could sit with its slope, its courtyard and its light.',learned:'A home that follows the ground needs less of it moved.',steps:[
  {id:'in',text:'Walk into a founders home on the hillside',need:1,count:d=>d.kind==='enter'&&d.folder==='residences'?'in':null,where:'folder:residences'},
  {id:'rooms',text:'Discover four rooms in founders homes',need:4,count:d=>d.kind==='room'&&d.folder==='residences'?d.room:null,where:'folder:residences'}]},
 {id:'seed-of-tomorrow',chapter:2,theme:'Ecology',title:'THE SEED OF TOMORROW',why:'Choose an empty digital practice bed on gentle ground away from drainage. Read its modeled soil and water, prepare it, and select a low-water plant. This is a teaching garden, not a field survey or planting plan.',learned:'You surveyed one practice bed, improved its soil and cover, managed water, chose a low-water plant and observed modeled growth. Real planting requires site-specific species identification, water and soil assessment, permission and follow-up. A virtual plant is not a physical tree.',steps:[
  {id:'survey',text:'At the garden, stand near an empty bed and take a field note. Choose gentle ground away from drainage.',need:1,count:()=>null,where:'garden'},
  {id:'compost',text:'Compost that same bed (modeled soil life at least 40%)',need:1,count:()=>null,where:'garden'},
  {id:'mulch',text:'Mulch the surveyed bed',need:1,count:()=>null,where:'garden'},
  {id:'water',text:'Water that bed to modeled moisture between 30% and 75%; wait if too wet',need:1,count:()=>null,where:'garden'},
  {id:'plant',text:'Plant sage or yarrow in that bed, with cover and suitable modeled moisture',need:1,count:()=>null,where:'garden'},
  {id:'observe',text:'Rest or let a garden day pass, then take another field note at that bed after visible growth',need:1,count:()=>null,where:'garden'}]},
 {id:'living-soil',chapter:2,theme:'Ecology',title:'Wake the soil',why:'Healthy soil holds water and feeds everything above it.',learned:'Compost feeds soil life, mulch keeps its water, and both cost less effort than watering bare ground.',steps:[
  {id:'compost',text:'Add compost to three beds',need:3,count:act('compost'),where:'garden'},
  {id:'mulch',text:'Mulch three beds',need:3,count:act('mulch'),where:'garden'},
  {id:'water',text:'Water three beds',need:3,count:act('water'),where:'garden'}]},
 {id:'first-harvest',chapter:2,theme:'Ecology',title:'Seed to basket',why:'Follow a plant from seed to harvest and see what helps it.',learned:'Different roots and leaves do different jobs; a mixed bed is steadier than a single crop.',steps:[
  {id:'plant',text:'Plant three different species',need:3,count:d=>d.kind==='garden'&&d.act==='plant'?d.species:null,where:'garden'},
  {id:'rest',text:'Rest at the garden bench until morning',need:1,count:d=>d.kind==='rest'?'rest':null,where:'garden'},
  {id:'harvest',text:'Harvest three beds',need:3,count:act('harvest'),where:'garden'}]},
 {id:'follow-water',chapter:2,theme:'Ecology',title:'Follow the water lines',why:'Every slope decides where rain goes.',learned:'Drainage lines carry the land’s water when it comes. Keeping them planted slows it down.',steps:[
  {id:'channel',text:'Take a field note at a drainage line',need:1,count:note('channel'),where:'channel'},
  {id:'pond',text:'Walk to Water & Recreation',need:1,count:area('area-o'),where:'area-o'},
  {id:'refuge',text:'Walk to the Conservation Sanctuary',need:1,count:area('area-r'),where:'area-r'}]},
 {id:'food-forest',chapter:2,theme:'Ecology',title:'Plant a food forest',why:'Trees, shrubs and ground cover can feed people and soil on the same ground.',learned:'A food forest is slow at first and generous later. Early mulch and water decide how well it starts.',steps:[
  raise('food-forest','Plant the food forest')]},
 {id:'living-line',chapter:2,theme:'Ecology',title:'A line of life',why:'Hedges and planted water lines join habitats that open ground keeps apart.',learned:'Slowed water and connected cover help each other: roots hold water, and water keeps roots alive.',steps:[
  raise('creek','Plant the water line'),raise('hedgerow','Plant the hedgerow')]},
 {id:'small-wings',chapter:2,theme:'Ecology',title:'Who lives here',why:'You notice more animals when you stop and look.',learned:'Animals follow food, cover and water. Change those and you change who visits.',steps:[
  {id:'three',text:'Stand still near wildlife and notice three different kinds',need:3,count:d=>d.kind==='seen'?d.species:null,where:null}]},
 {id:'catch-rain',chapter:3,theme:'Community',title:'Keep the rain',why:'One wet day can carry a community through many dry ones, if there is somewhere to keep it.',learned:'Storing water and using less of it work best together.',steps:[
  raise('rain-tanks','Build the rain tanks'),{id:'choose',text:'Choose how the community uses water, under Journey, Neighbours',need:1,count:d=>d.kind==='choice'&&d.about==='water'?'water':null,where:null}]},
 {id:'sun-power',chapter:3,theme:'Education',title:'A day of sun',why:'See why making power and keeping it are two different jobs.',learned:'Panels follow the sun, people do not. Storage joins the two, and needing less makes both smaller.',steps:[
  raise('solar-roof','Build the solar roof'),raise('battery','Build the battery shed')]},
 {id:'earth-walls',chapter:3,theme:'Architecture',title:'Walls of earth',why:'People have built with the ground beneath them for thousands of years.',learned:'Earth walls hold the day’s warmth for the night. They ask for dry feet and a good hat.',steps:[
  raise('earth-home','Build the earthen homes')]},
 {id:'clean-again',chapter:3,theme:'Ecology',title:'Water, used twice',why:'Washing water can grow something before it leaves.',learned:'Plants, gravel and time do most of the cleaning. Real systems need testing and permits.',steps:[
  raise('reed-bed','Build the reed bed')]},
 {id:'seeds-kept',chapter:3,theme:'Education',title:'A library of seeds',why:'Every saved seed is a lesson someone already learned.',learned:'Seed that is grown, saved and shared every year stays suited to its place.',steps:[
  raise('seed-library','Build the seed library')]},
 {id:'open-kitchen',chapter:3,theme:'Community',title:'The open kitchen',why:'Eating together turns neighbours into a community.',learned:'Shared cooking saves fuel, food and evenings alone.',steps:[
  raise('open-kitchen','Build the open kitchen')]},
 {id:'shared-table',chapter:3,theme:'Community',title:'The shared table',why:'Growing food is good. Sharing it is the point.',learned:'A table, a seat and something to share are enough to start a gathering.',steps:[
  {id:'share',text:'Leave two harvest baskets on the shared table',need:2,count:d=>d.kind==='share'?'each':null,where:'garden'},
  {id:'seat',text:'Place a table and a bench in your sanctuary',need:2,count:put('table','bench'),where:'sanctuary'},
  {id:'greet',text:'Wave a welcome',need:1,count:d=>d.kind==='greet'?'wave':null,where:null}]},
 {id:'wide-land',chapter:4,theme:'Education',title:'The whole land',why:'A plan makes more sense once you have crossed the ground it sits on.',learned:'Places on a map become real when you know the walk between them.',steps:[
  {id:'five',text:'Reach five proposed areas',need:5,count:area(),where:'nearest-area'},
  {id:'far',text:'Reach Research & Demonstration, far to the west',need:1,count:area('area-q'),where:'area-q'}]},
 {id:'make-it-yours',chapter:4,theme:'Creativity',title:'A place of your own',why:'Shape a small sanctuary that feels right to you.',learned:'A few well-placed things and some empty space can make a place feel calm.',steps:[
  {id:'pieces',text:'Place five different pieces',need:5,count:put(),where:'sanctuary'},
  {id:'style',text:'Choose a ground or an accent colour',need:1,count:d=>d.kind==='style'&&d.what!=='name'?'style':null,where:'sanctuary'},
  {id:'name',text:'Name your sanctuary',need:1,count:d=>d.kind==='style'&&d.what==='name'?'name':null,where:'sanctuary'}]},
 {id:'three-views',chapter:4,theme:'Creativity',title:'Three views',why:'Framing a view teaches you to notice light, shape and distance.',learned:'Moving a few steps changes a picture more than any setting does.',steps:[
  {id:'photos',text:'Frame a view with the photo camera in three different places',need:3,count:d=>d.kind==='photo'?d.spot:null,where:'nearest-area'}]},
 {id:'hearth-house',chapter:4,theme:'Architecture',title:'Eight around a hearth',why:'Walk a house where geometry shapes the rooms, not just the ornament.',learned:'Eight equal sides give every room the same distance to the shared centre.',steps:[
  {id:'in',text:'Walk into the Octave Hearth House',need:1,count:d=>d.kind==='enter'&&d.place==='s-l63-sg-01'?'in':null,where:'s-l63-sg-01'},
  {id:'rooms',text:'Discover three of its rooms',need:3,count:d=>d.kind==='room'&&d.place==='s-l63-sg-01'?d.room:null,where:'s-l63-sg-01'}]},
 {id:'night-walk',chapter:4,theme:'Education',title:'Dusk to dark',why:'The same path is a different place after sunset.',learned:'Eyes adapt in the dark when lights stay low, and night animals need that dark too.',steps:[
  {id:'dusk',text:'Be outdoors at dusk',need:1,count:d=>d.kind==='hour'&&d.part==='dusk'?'dusk':null,where:null},
  {id:'night',text:'Be outdoors at night',need:1,count:d=>d.kind==='hour'&&d.part==='night'?'night':null,where:null},
  {id:'light',text:'Choose how bright the community’s nights are',need:1,count:d=>d.kind==='choice'&&d.about==='light'?'light':null,where:null}]},
 {id:'first-film',chapter:4,theme:'Creativity',title:'Your first shot',why:'A moving camera can explain a place in one breath.',learned:'A slow move with one clear subject says more than a fast one with five.',steps:[
  {id:'film',text:'Set two camera points in Film mode and play the shot',need:1,count:d=>d.kind==='film'?'film':null,where:null}]},
 {id:'living-balance',chapter:4,theme:'Community',title:'Living balance',why:'A community lasts when its needs and its land can both go on.',learned:'Balance is not a finish line. It is many small choices that keep fitting together.',steps:[
  {id:'balance',text:'Meet every need for five days running, with eight people',need:1,count:d=>d.kind==='balance'?'balance':null,where:null}]},
 {id:'many-hands',chapter:4,theme:'Community',title:'Many hands',why:'Some things cannot be lifted alone. This mission needs another traveller.',learned:'Taking turns is how a frame goes up safely, and how trust does too.',steps:[
  {id:'raise',text:'Raise the commons frame with another traveller, taking turns',need:1,count:d=>d.kind==='raise'?'raise':null,where:'commons'}]},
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
  for(const s of m.steps){const v=m.id==='seed-of-tomorrow'?(d.kind==='seed-tomorrow'&&s.id===d.stage?seedCredit(next[m.id]??{},d.stage,d.bed):null):s.count(d);if(v===null)continue;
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

/** What a player has practised, worked out from finished missions. It opens a few more sanctuary pieces and nothing else. */
export const THEMES:readonly Theme[]=['Architecture','Ecology','Education','Creativity','Community'];
export const practised=(p:Progress,t:Theme)=>MISSIONS.filter(m=>m.theme===t&&missionDone(p,m)).length;
export const LEVELS=['New to this','Practising','Confident','Guiding others'] as const;
export function skill(p:Progress,t:Theme){const all=MISSIONS.filter(m=>m.theme===t).length,done=practised(p,t);return{theme:t,done,all,level:LEVELS[done===0?0:done>=all?3:done>=Math.ceil(all/2)?2:1]}}
export const chapterDone=(p:Progress,c:Chapter)=>MISSIONS.filter(m=>m.chapter===c).every(m=>missionDone(p,m));

export const QUESTION={id:'slope',ask:'Heavy rain falls on a bare, steep slope. What helps most?',options:[
 {text:'Deep-rooted plants and cover on the slope',right:true,reply:'Yes. Roots hold the soil and cover breaks the fall of the rain, so more water soaks in.'},
 {text:'A smooth, hard surface',right:false,reply:'That sends water downhill faster and moves the problem below. Try again.'},
 {text:'Digging the slope loose',right:false,reply:'Loose bare soil washes away first. Try again.'}]} as const;
