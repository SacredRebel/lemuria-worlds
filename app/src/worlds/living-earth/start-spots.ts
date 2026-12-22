// Named places a player can start at or travel to: /worlds/living-earth?at=<place-id>. One list for links, the Map's
// Travel buttons and other apps, read from the generated land so no position is written twice. Pure.
import {toWorld,type EarthWorld} from './terrain';
type P={x:number;z:number};
/** Stand at x, z and look towards `to`. */
export type StartSpot={id:string;label:string;kind:'place'|'building'|'area';x:number;z:number;to:P};
const MODELS:Record<string,string>={'village-01-farm-stand':'Farm Stand','village-02-visitor-centre':'Visitor Centre','village-03-shop-row':'Shop Row'};
/** Readable names for the buildings there is one of. */
const ALIASES:Record<string,string>={'farm-stand':'b029','visitor-centre':'b105'};

export function startSpots(w:EarthWorld):StartSpot[]{
 const g=w.grounds.garden,s=w.grounds.sanctuary;
 return[
  {id:'village',label:'Lemuria Village',kind:'place',x:14,z:-21,to:{x:0,z:0}},
  {id:'garden',label:'Garden',kind:'place',x:g.x,z:g.z+9,to:{x:g.x,z:g.z}},
  {id:'sanctuary',label:'Your sanctuary',kind:'place',x:s.x,z:s.z+10,to:{x:s.x,z:s.z}},
  // Outside the front door, where the mission compass also points.
  ...w.buildings.map((b):StartSpot=>({id:b.id,label:MODELS[b.model]??'Building',kind:'building',...toWorld({x:0,z:b.d/2+4},b),to:{x:b.x,z:b.z}})),
  // Beside the marker. The village is area L: it keeps its own arrival point.
  ...w.areas.map((a):StartSpot=>a.id==='area-l'?{id:a.id,label:'Lemuria Village',kind:'area',x:14,z:-21,to:{x:0,z:0}}:{id:a.id,label:a.name,kind:'area',x:a.x+5,z:a.z+5,to:{x:a.x,z:a.z}}),
 ];
}
/** Camera yaw that faces the spot's subject; the body faces the other way round (yaw + π). */
export const spotYaw=(s:StartSpot)=>Math.atan2(s.x-s.to.x,s.z-s.to.z);
/** The place a link asks for, or null for none, an unknown one, or more than one `at`. */
export function startAt(search:string,w:EarthWorld):StartSpot|null{
 const all=new URLSearchParams(search).getAll('at');if(all.length!==1)return null;
 const id=Object.hasOwn(ALIASES,all[0])?ALIASES[all[0]]:all[0];return startSpots(w).find(s=>s.id===id)??null;
}
