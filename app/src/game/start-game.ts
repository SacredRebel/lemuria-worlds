// Where a game starts and where it goes on, the compass bearing and how long ago a game was saved.
// Built on the existing campaign save and existing routes; no new engine, loader or registry.
// Everything here is practice on this device. Verified contribution happens only on Playground.
import {campaignKey} from './sanctuary-campaign';

export type DestinationId='sanctuary'|'living-earth'|'village'|'residences'|'black-mountain'|'future-earth'|'seven-worlds';
export type Destination={id:DestinationId;title:string;summary:string;firstActivity:string;status:string;href:string;minutes:number};
/** Where a game can start. The Sanctuary opens inside the portal; the rest are existing routes of this site. */
export const DESTINATIONS:readonly Destination[]=[
 {id:'sanctuary',title:'Central Lemurian Sanctuary',summary:'The guided start: learn to move, restore a garden and find the four gates.',firstActivity:'Plant and water a garden plot west of the centre.',status:'Concept world',href:'/portal?depth=world',minutes:30},
 {id:'living-earth',title:'Living Earth',summary:'One open landscape: walk the whole land, enter the village, grow a garden and shape your own sanctuary.',firstActivity:'Walk into the Farm Stand, then follow the compass.',status:'Proposal: not surveyed, georeferenced, acquired or entitled',href:'/worlds/living-earth',minutes:40},
 {id:'village',title:'Lemuria Village',summary:'Walk the farm stand, visitor centre and shop row, and enter their rooms.',firstActivity:'Walk into the Farm Stand and discover a room.',status:'Concept buildings; not built or approved',href:'/worlds/village',minutes:15},
 {id:'residences',title:'Founders Collection',summary:'Ten residence design studies you can walk through, door by door.',firstActivity:'Choose a residence and walk in through its front door.',status:'Design studies',href:'/worlds/residences',minutes:15},
 {id:'black-mountain',title:'Black Mountain Ranch proposal',summary:'Phases, buildings and ideas for a regenerative ranch.',firstActivity:'Open a phase and read one building’s idea.',status:'Proposal: not surveyed, georeferenced, acquired or entitled',href:'/worlds/black-mountain',minutes:10},
 {id:'future-earth',title:'Future Earth',summary:'Explore regenerative projects and places on the living globe.',firstActivity:'Open a place and read what it is restoring.',status:'Concept and published projects',href:'/worlds/future-earth',minutes:10},
 {id:'seven-worlds',title:'The Seven Worlds',summary:'Seven landscapes of Lemuria, from forest to coast.',firstActivity:'Enter one world and walk to a station.',status:'Concept worlds',href:'/worlds',minutes:20},
];
export const isDestination=(v:unknown):v is DestinationId=>DESTINATIONS.some(d=>d.id===v);
export const destination=(id:DestinationId)=>DESTINATIONS.find(d=>d.id===id)!;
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

/** What Enter does: go on where this player last was, or start on the land. The map is ours, so it opens in the game. */
export function enterPlan(storage:Pick<Storage,'getItem'>,scope:string){
 let last:StartRecord|null=null,journey=false;
 try{last=readStart(storage,scope);journey=storage.getItem(campaignKey(scope))!==null}catch{/* storage blocked: a new game */}
 const id=last?.destination??(journey?'sanctuary':'living-earth'),d=destination(id);
 return{id,title:d.title,href:id==='black-mountain'?'/portal/map':d.href,returning:Boolean(last)||journey,at:last?.at??null};
}

/** A plain-language "how long ago", for save status. Never a precise clock time of another person. */
export function ago(iso:string,now=Date.now()){const s=Math.max(0,Math.round((now-Date.parse(iso))/1000));if(!Number.isFinite(s))return 'earlier';if(s<45)return 'just now';const m=Math.round(s/60);if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+' h ago';const d=Math.round(h/24);return d+(d===1?' day ago':' days ago')}

/** Bearing from one point to another in degrees, 0 = north (−z), clockwise. Null when standing on it. */
export function bearing(from:{x:number;z:number},to:{x:number;z:number}):number|null{
 const dx=to.x-from.x,dz=to.z-from.z;if(![dx,dz].every(Number.isFinite)||Math.hypot(dx,dz)<1e-6)return null;
 return (Math.atan2(dx,-dz)*180/Math.PI+360)%360;
}
export function cardinal(deg:number){return ['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(deg/45)%8]}
