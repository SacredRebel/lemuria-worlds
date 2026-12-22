// L61-07 Start Game: destination choice, first-journey steps, compass bearing and save status.
// Built on the existing campaign save and existing routes; no new engine, loader or registry.
// Everything here is practice on this device. Verified contribution happens only on Playground.
import {gardenResources} from './garden-challenge';
import {campaignKey,campaignActivities,type Campaign} from './sanctuary-campaign';
import {nextPracticeGoal,type JourneyContext} from './game-start';

/** Feature flag. On unless the build sets VITE_START_GAME=off, so it can be withdrawn without a code change. */
export function startGameEnabled(flag:string|undefined=import.meta.env.VITE_START_GAME){return flag!=='off'}

export type DestinationId='sanctuary'|'living-earth'|'village'|'residences'|'black-mountain'|'future-earth'|'seven-worlds';
export type Destination={id:DestinationId;title:string;summary:string;firstActivity:string;status:string;href:string;minutes:number};
/** Where a game can start. The Sanctuary opens inside the portal; the rest are existing routes of this site. */
export const DESTINATIONS:readonly Destination[]=[
 {id:'sanctuary',title:'Central Lemurian Sanctuary',summary:'The guided start: learn to move, restore a garden and find the four gates.',firstActivity:'Plant and water a garden plot west of the centre.',status:'Concept world',href:'/portal?depth=world',minutes:30},
 {id:'living-earth',title:'Living Earth',summary:'One open landscape: walk the whole land, enter the village, grow a garden and shape your own sanctuary.',firstActivity:'Walk into the Farm Stand, then follow the compass.',status:'Proposal: not surveyed, georeferenced, acquired or entitled',href:'/worlds/living-earth',minutes:40},
 {id:'village',title:'Lemuria Village',summary:'Walk the farm stand, visitor centre and shop row, and enter their rooms.',firstActivity:'Walk into the Farm Stand and discover a room.',status:'Concept buildings; not built or approved',href:'/worlds/living-earth?place=village',minutes:15},
 {id:'residences',title:'Founders Collection',summary:'Ten residence design studies you can walk through, door by door.',firstActivity:'Choose a residence and walk in through its front door.',status:'Design studies',href:'/worlds/living-earth?place=founders',minutes:15},
 {id:'black-mountain',title:'Black Mountain Ranch proposal',summary:'Phases, buildings and ideas for a regenerative ranch.',firstActivity:'Open a phase and read one building’s idea.',status:'Proposal: not surveyed, georeferenced, acquired or entitled',href:'/worlds/black-mountain',minutes:10},
 {id:'future-earth',title:'Future Earth',summary:'Explore regenerative projects and places on the living globe.',firstActivity:'Open a place and read what it is restoring.',status:'Concept and published projects',href:'/worlds/future-earth',minutes:10},
 {id:'seven-worlds',title:'The Seven Worlds',summary:'Seven landscapes of Lemuria, from forest to coast.',firstActivity:'Enter one world and walk to a station.',status:'Concept worlds',href:'/worlds',minutes:20},
];
export const isDestination=(v:unknown):v is DestinationId=>DESTINATIONS.some(d=>d.id===v);
export const destination=(id:DestinationId)=>DESTINATIONS.find(d=>d.id===id)!;
/** First-time players are steered to the guided start; returning players to where they last went. */
export function suggestedDestination(last:StartRecord|null):DestinationId{return last?.destination??'sanctuary'}

/** The device record of the last start: which destination and when. Strictly validated on read. */
export type StartRecord={destination:DestinationId;at:string};
export const startKey=(scope:string)=>'lemuria:start:v1:'+scope;
export function decodeStart(raw:string|null):StartRecord|null{
 if(!raw||raw.length>256)return null;
 try{const v=JSON.parse(raw) as unknown;if(!v||typeof v!=='object')return null;const {destination:d,at}=v as Record<string,unknown>;
  if(!isDestination(d)||typeof at!=='string'||!/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(at)||Number.isNaN(Date.parse(at)))return null;return{destination:d,at}}catch{return null}
}
export function readStart(storage:Pick<Storage,'getItem'>,scope:string){try{return decodeStart(storage.getItem(startKey(scope)))}catch{return null}}
export function writeStart(storage:Pick<Storage,'setItem'>,scope:string,id:DestinationId,now=new Date()):StartRecord|null{
 if(!isDestination(id))return null;const rec={destination:id,at:now.toISOString()};try{storage.setItem(startKey(scope),JSON.stringify(rec));return rec}catch{return null}
}

/** The dashboard button that opens the arrival screen: it says what the main button there will say. */
export function startLabel(scope:string,storage?:Pick<Storage,'getItem'>){
 if(!startGameEnabled())return 'Enter Lemuria';
 try{const s=storage??localStorage;return readStart(s,scope)||s.getItem(campaignKey(scope))!==null?'Resume Game':'Start Game'}catch{return 'Start Game'}
}

/** A plain-language "how long ago", for save status. Never a precise clock time of another person. */
export function ago(iso:string,now=Date.now()){const s=Math.max(0,Math.round((now-Date.parse(iso))/1000));if(!Number.isFinite(s))return 'earlier';if(s<45)return 'just now';const m=Math.round(s/60);if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+' h ago';const d=Math.round(h/24);return d+(d===1?' day ago':' days ago')}

/** The resume line: where the player was and what is next. */
export function resumeLine(c:Campaign,last:StartRecord|null,ctx?:JourneyContext){
 const g=nextPracticeGoal(c,ctx);const where=last?destination(last.destination).title:'the Sanctuary';
 return g.kind==='complete'?'Journey complete · return to '+where:'Chapter '+g.chapter+' · '+g.chapterTitle+' · next: '+g.title;
}

export type FirstStep={id:'account'|'self'|'destination'|'move'|'explore'|'activity'|'saved';title:string;done:boolean};
/** The first-time journey of P0, each step read from state that already exists. */
export function firstSteps(s:{signedIn:boolean;hasSelf:boolean;started:boolean;campaign:Campaign;saved:boolean}):FirstStep[]{
 const j=s.campaign.journey;const anyActivity=campaignActivities.some(a=>s.campaign.activities[a.id]?.complete)||gardenResources(s.campaign.garden).restored>0;
 return[
  {id:'account',title:s.signedIn?'Signed in with Playground':'Playing as a guest on this device',done:true},
  {id:'self',title:'Choose your Higher Self',done:s.hasSelf},
  {id:'destination',title:'Choose a destination and start',done:s.started},
  {id:'move',title:'Learn to move and look around',done:j.moved&&j.camera},
  {id:'explore',title:'Explore: find a gate or interact',done:j.interacted||j.gates.length>0},
  {id:'activity',title:'Complete a first activity',done:anyActivity},
  {id:'saved',title:'Progress saved on this device',done:s.saved&&anyActivity},
 ];
}

/** Bearing from one point to another in degrees, 0 = north (−z), clockwise. Null when standing on it. */
export function bearing(from:{x:number;z:number},to:{x:number;z:number}):number|null{
 const dx=to.x-from.x,dz=to.z-from.z;if(![dx,dz].every(Number.isFinite)||Math.hypot(dx,dz)<1e-6)return null;
 return (Math.atan2(dx,-dz)*180/Math.PI+360)%360;
}
export function cardinal(deg:number){return ['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(deg/45)%8]}
/** Map coordinates for the Sanctuary walk bounds (x −8…8, z −7…7) in a 0…100 box, inset 8 % so edge markers stay whole. */
export function toMap(p:{x:number;z:number}){const f=(v:number,lo:number,span:number)=>8+84*Math.max(0,Math.min(1,(v-lo)/span));return{left:f(p.x,-8,16),top:f(p.z,-7,14)}}
