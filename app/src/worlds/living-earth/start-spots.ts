// Every named place a link can start at: /worlds/living-earth?at=<place id> (`?place=` means the same). One list for
// links, the Map's Travel buttons and other apps, read from the generated land so no position is written twice. Pure.
import {isWork,workOf} from './civic';
import {toLocal,toWorld,type EarthWorld} from './terrain';
type P={x:number;z:number};
/** Stand at x, z and look towards `to`. */
export type StartSpot={id:string;label:string;kind:'place'|'building'|'project'|'area';x:number;z:number;to:P};
/** Readable names for buildings there is only one of. */
const ALIASES:Readonly<Record<string,string>>={'farm-stand':'b029','visitor-centre':'b105','octave-hearth':'s-l63-sg-01'};
const VILLAGE={label:'Lemuria Village',x:14,z:-21,to:{x:0,z:0}};

/** 5 m to a corner of an area's marker: the first corner that is not in or against a building. */
function beside(w:EarthWorld,a:P):P{
 const all=[[5,5],[-5,5],[5,-5],[-5,-5]].map(([x,z])=>({x:a.x+x,z:a.z+z}));
 return all.find(p=>w.buildings.every(b=>{const q=toLocal(p,b);return Math.abs(q.x)>b.w/2+2||Math.abs(q.z)>b.d/2+2}))??all[0];
}

export function startSpots(w:EarthWorld):StartSpot[]{
 const g=w.grounds.garden,s=w.grounds.sanctuary;
 return[
  {id:'village',kind:'place',...VILLAGE},
  {id:'garden',label:'Garden',kind:'place',x:g.x,z:g.z+9,to:{x:g.x,z:g.z}},
  {id:'sanctuary',label:'Your sanctuary',kind:'place',x:s.x,z:s.z+10,to:{x:s.x,z:s.z}},
  // In front of the door side, just past the door side's terraces and still on the building's level ground.
  ...w.buildings.map((b):StartSpot=>({id:b.id,label:b.name,kind:'building',...toWorld({x:0,z:b.d/2+5},b),to:{x:b.x,z:b.z}})),
  ...(w.civic??[]).flatMap((c):StartSpot[]=>c.id==='commons'||isWork(c.id)?[{id:c.id,label:isWork(c.id)?workOf(c.id).name:'The commons',kind:'project',...toWorld({x:0,z:c.r+1.5},c),to:{x:c.x,z:c.z}}]:[]),
  // Beside the marker. The village is area L and keeps its own arrival point.
  ...w.areas.map((a):StartSpot=>a.id==='area-l'?{id:a.id,kind:'area',...VILLAGE}:{id:a.id,label:a.name,kind:'area',...beside(w,a),to:{x:a.x,z:a.z}}),
 ];
}
/** The place a link asks for, or null for none, an unknown one, or more than one. */
export function startAt(q:URLSearchParams,w:EarthWorld):StartSpot|null{
 const all=[...q.getAll('at'),...q.getAll('place')];if(all.length!==1)return null;
 const id=Object.hasOwn(ALIASES,all[0])?ALIASES[all[0]]:all[0];return startSpots(w).find(s=>s.id===id)??null;
}
