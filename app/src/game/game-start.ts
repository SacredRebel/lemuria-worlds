import {activities,type Activity} from './world-activities';
import {gardenResources,plots} from './garden-challenge';
import {campaignActivities,circleLessons,courtyardGates,galleryWorlds,villageDistricts,wisdomLessons,type Campaign} from './sanctuary-campaign';
export type EntryMode='solo'|'shared';
export function canRequestShared(signedIn:boolean,configured:boolean,consented:boolean){return signedIn&&configured&&consented}

// The one guided journey of Lemuria: eight chapters built from the existing campaign state.
// Arrival (with the character) → Sanctuary and village → Seven Worlds, Black Mountain and a residence → Restoration
// → Learning → Creation → Community → Real contribution and the return to Playground.
// Everything here is practice on this device. Verified contribution happens only on Playground.
export type GoalKind='tutorial'|'garden'|'activity'|'gate'|'link'|'social'|'contribution'|'complete';
export type Objective={id:string;title:string;detail:string;done:boolean;kind:GoalKind;target?:{x:number;z:number};portalId?:string;activityId?:string;href?:string};
export type Chapter={id:string;number:number;title:string;summary:string;objectives:Objective[];done:boolean};
export type JourneyContext={createdWorld:boolean};
/** Chapters in the guided journey. */
export const JOURNEY_CHAPTERS=8;

export const gateTitles:Record<string,string>={'living-gardens':'Living gardens','water-temple':'Water sanctuary','wisdom-temple':'House of wisdom','community-circle':'Community circle'};
export const districtTitles:Record<string,string>={homesteads:'Cedar Lane',market:'Market Square',workshops:'Craft Quarter',orchard:'Community Orchard'};
const done=(c:Campaign,id:string)=>c.activities[id]?.complete===true;
const activity=(id:string)=>campaignActivities.find(a=>a.id===id)!;
const play=(c:Campaign,id:string,detail:string):Objective=>{const a=activity(id);return{id:'activity:'+id,title:a.title,detail,done:done(c,id),kind:'activity',portalId:gateForActivity(id)??a.portalId,activityId:id}};

export function journeyChapters(c:Campaign,ctx:JourneyContext={createdWorld:false}):Chapter[]{
 const j=c.journey,restored=gardenResources(c.garden).restored,plot=plots.find(p=>c.garden[p.id]!==2);
 const chapters:Omit<Chapter,'done'|'number'>[]=[
  {id:'arrival',title:'Arrival',summary:'Learn to move, look around and interact.',objectives:[
   {id:'moved',title:'Take your first steps',detail:'Walk with WASD or the arrow keys, the on-screen pad, or a gamepad stick.',done:j.moved,kind:'tutorial'},
   {id:'camera',title:'Try the camera',detail:'Press Camera for a free view you can drag around, then press it again to return to the follow view.',done:j.camera,kind:'tutorial'},
   {id:'interacted',title:'Interact with the world',detail:'Walk west to a garden plot and press E, Interact, or the gamepad A / Cross button.',done:j.interacted,kind:'tutorial',target:{x:plots[0].x,z:plots[0].z}},
  ]},
  {id:'discovery',title:'Discovery',summary:'Find the four gates of the Sanctuary courtyard and walk the four village districts.',objectives:[
   ...courtyardGates.map(id=>({id:'gate:'+id,title:'Find the '+gateTitles[id]+' gate',detail:'Walk to the golden gate. Its marker appears on the local map.',done:j.gates.includes(id),kind:'gate' as const,portalId:id})),
   {id:'districts',title:'Walk the village districts · '+j.districts.length+'/4',detail:'Open the full Sanctuary and visit '+villageDistricts.filter(d=>!j.districts.includes(d)).map(d=>districtTitles[d]).join(', ')+'.',done:j.districts.length===villageDistricts.length,kind:'link',href:'/sanctuary?quest=1'},
  ]},
  {id:'exploration',title:'Exploration',summary:'Travel the seven worlds, open the Black Mountain Ranch proposal, walk into a residence concept and visit Lemuria Village.',objectives:[
   {id:'worlds',title:'Explore the seven worlds · '+j.worlds.length+'/'+galleryWorlds.length,detail:j.worlds.length===galleryWorlds.length?'All seven worlds explored.':'Open the Seven Worlds gallery and enter '+galleryWorlds.filter(id=>!j.worlds.includes(id)).length+' more.',done:j.worlds.length===galleryWorlds.length,kind:'link',href:'/worlds'},
   {id:'black-mountain',title:'Visit the Black Mountain Ranch proposal',detail:'A concept only: not surveyed, not georeferenced, not acquired and not entitled.',done:j.blackMountain,kind:'link',href:'/worlds/black-mountain'},
   {id:'residence',title:'Walk into a residence concept',detail:'Open the Founders Collection, choose a residence and walk in through its door.',done:j.residence,kind:'link',href:'/worlds/residences'},
   {id:'village',title:'Visit Lemuria Village',detail:'Open the village and tour the farm stand, visitor centre and shop row. Concept buildings sized from the Black Mountain twin; not built or approved.',done:j.village,kind:'link',href:'/worlds/village'},
  ]},
  {id:'restoration',title:'Restoration',summary:'Restore the living garden and complete two regeneration activities.',objectives:[
   {id:'garden',title:'Restore the garden plots · '+restored+'/3',detail:plot?(c.garden[plot.id]===1?'Water':'Plant')+' the '+plot.id+' plot west of the centre.':'All three plots are restored.',done:restored===3,kind:'garden',target:plot?{x:plot.x,z:plot.z}:undefined},
   play(c,'water','Walk to the Water sanctuary gate and interact to begin.'),
   play(c,'community','Walk to the Community circle gate and interact to begin.'),
  ]},
  {id:'learning',title:'Learning',summary:'Study biodiversity, regenerative architecture and renewable energy, then read your field notes.',objectives:[
   play(c,'restore','Lesson at the House of wisdom gate: ecological restoration and biodiversity.'),
   play(c,'build','Lesson at the House of wisdom gate: regenerative architecture.'),
   play(c,'energy','Lesson at the House of wisdom gate: renewable energy.'),
  ]},
  {id:'creation',title:'Creation',summary:'Compose and save a world in the World Builder, then learn how a story is produced with Majestic Studios.',objectives:[
   {id:'world',title:'Compose and save a world',detail:'Open the World Builder, start from a template, arrange assets and choose Save on this device.',done:ctx.createdWorld,kind:'link',href:'/world-builder?quest=1'},
   play(c,'studio','Lesson at the Community circle gate: creative production. Majestic Studios is a proposed space, not a built studio.'),
  ]},
  {id:'community',title:'Community',summary:'Meet other travelers and see what the community has published.',objectives:[
   {id:'social',title:'Open Meet and the community board',detail:'Press Meet in the top bar to see travelers, chat and published events.',done:j.social,kind:'social'},
  ]},
  {id:'contribution',title:'Real contribution',summary:'Make a personal stewardship commitment, then find an authorized Playground mission and learn how evidence and independent steward review work.',objectives:[
   play(c,'steward','Lesson at the Community circle gate: personal development and stewardship.'),
   {id:'contribution',title:'Open the real contribution board',detail:'Press Missions in the top bar. Real missions are accepted, evidenced and reviewed on Playground.',done:j.contribution,kind:'contribution'},
  ]},
 ];
 return chapters.map((ch,i)=>({...ch,number:i+1,done:ch.objectives.every(o=>o.done)}));
}

export type Goal=Objective&{chapter:number;chapterTitle:string;progress:number;total:number};
export function nextPracticeGoal(campaign:Campaign,ctx?:JourneyContext):Goal{
 const chapters=journeyChapters(campaign,ctx);const ch=chapters.find(x=>!x.done);
 if(!ch)return{id:'complete',title:'Keep regenerating',detail:'Every chapter is complete. Replay activities for first-try insight, tend the village orchard, explore the seven worlds and check Playground for newly published missions.',done:true,kind:'complete',chapter:JOURNEY_CHAPTERS,chapterTitle:'Journey complete',progress:1,total:1};
 const goal=ch.objectives.find(o=>!o.done)!;
 return{...goal,chapter:ch.number,chapterTitle:ch.title,progress:ch.objectives.filter(o=>o.done).length,total:ch.objectives.length};
}

/** Every activity played at a courtyard gate, in order: the House of Wisdom teaches its lessons before its own
 * activity; the Community circle runs its own activity before the creative and stewardship lessons. */
export function activitiesAtGate(portalId:string):Activity[]{
 const own=activities.filter(a=>a.portalId===portalId);
 if(portalId==='wisdom-temple')return [...wisdomLessons,...own];
 if(portalId==='community-circle')return [...own,...circleLessons];
 return own;
}
/** The activity a gate opens: the first unfinished one there, else the gate's own activity for replay. */
export function activityForGate(portalId:string,campaign:Campaign):Activity|undefined{
 return activitiesAtGate(portalId).find(a=>!done(campaign,a.id))??activities.find(a=>a.portalId===portalId);
}
/** The courtyard gate where an activity is played. */
export function gateForActivity(id:string){return wisdomLessons.some(a=>a.id===id)?'wisdom-temple':circleLessons.some(a=>a.id===id)?'community-circle':activities.find(a=>a.id===id)?.portalId}

/** Field notes: the approved lesson feedback, unlocked by finishing the activity that teaches it. */
export const fieldNoteTopics=[['soil','Soil','garden'],['water','Water','water'],['biodiversity','Biodiversity','restore'],['architecture','Regenerative architecture','build'],['community','Community stewardship','community'],['energy','Renewable energy','energy'],['creative','Creative production','studio'],['stewardship','Personal stewardship','steward']] as const;
export function fieldNotes(c:Campaign){return fieldNoteTopics.map(([id,title,activityId])=>{const a=activity(activityId);return{id,title,activityId,activityTitle:a.title,unlocked:done(c,activityId),notes:a.rounds.map(r=>r.choices.find(x=>x.correct)!.feedback)}})}

/** Simulated achievements. Never verified XP, tokens, land access or physical impact. */
export function practiceAchievements(c:Campaign,orchardDone:boolean){
 const j=c.journey;const firstTry=campaignActivities.filter(a=>c.activities[a.id]?.complete&&c.activities[a.id].attempts===a.rounds.length);
 return[
  {id:'steward',title:'Sanctuary Steward',detail:'Garden restored and the four gate activities completed.',earned:gardenResources(c.garden).restored===3&&activities.every(a=>done(c,a.id))},
  {id:'pathfinder',title:'Pathfinder',detail:'All four courtyard gates and all four village districts visited.',earned:j.gates.length===courtyardGates.length&&j.districts.length===villageDistricts.length},
  {id:'scholar',title:'Field scholar',detail:'All '+fieldNoteTopics.length+' field notes unlocked.',earned:fieldNotes(c).every(n=>n.unlocked)},
  {id:'insight',title:'First-try insight · '+firstTry.length+'/'+campaignActivities.length,detail:'Activities completed without a wrong answer. Restart any activity to try again.',earned:firstTry.length===campaignActivities.length},
  {id:'orchard',title:'Orchard keeper',detail:'The village orchard sapling planted and watered.',earned:orchardDone},
  {id:'creative-steward',title:'Creative steward',detail:'Renewable energy, Majestic Studios and stewardship lessons completed.',earned:['energy','studio','steward'].every(id=>done(c,id))},
 ];
}

export function directionTo(x:number,z:number,target:{x:number;z:number}){const dx=target.x-x,dz=target.z-z;if(![dx,dz].every(Number.isFinite))return 'Find the marked location';if(Math.hypot(dx,dz)<1.35)return 'You are nearby';return Math.abs(dx)>Math.abs(dz)?dx<0?'Head west':'Head east':dz<0?'Head north':'Head south'}
