// The masterplan of Living Earth as data (world.json `masterplan`, made by scripts/assets/living-earth-masterplan.mjs): new places,
// street furniture, gates to virtual explorers, the twenty districts and the walk through them. Pure: no React, no three.js.
import {toWorld,type EarthWorld} from '../terrain';

export type PlaceKind='gateway'|'plaza'|'portal'|'quiet'|'moon'|'pool'|'rain'|'orchard'|'forest'|'stage'|'court'|'green'|'signature'|'terrace'|'paddock'|'overlook'|'hidden';
export type Place={id:string;name:string;kind:PlaceKind;line:string;x:number;z:number;r:number;pad:number;yaw:number;/** Directions from which paths arrive, in the place's own frame: 0 is its front (+z), a quarter turn is +x. */gates:number[];explorer?:string;/** Direction of the water beside it, in its own frame. */water?:number};
export type Explorer={id:string;name:string;path:string;about:string};
export type FurnitureKind='tree'|'bench'|'planter'|'stall'|'table';
export const STANDING={recorded:'Recorded geography',proposal:'Proposed masterplan',game:'Game architecture'} as const;
export type Standing=keyof typeof STANDING;
export type Reading={slope:number;falls:string;backed:string;ridge:number;opens:string;winterSun:number;drainage:number;road:number};
export type Harmony=Record<'backing'|'facing'|'sun'|'water'|'approach'|'gentle'|'wayOut',boolean>;
export type District={n:number;id:string;name:string;standing:Standing;letters:string;at:{x:number;z:number;to:{x:number;z:number}};r:number;members:string[];reading:Reading;harmony:Harmony;ways:number};
export type Access={id:string;name:string;by:'path'|'explorer';/** The path that reaches it, or the explorer that shows it. */via:string;metres:number};
export type Masterplan={note:string;acres:{recorded:number;brief:number};/** Metres from the ceremonial proposal, which is not in the plan, to the nearest new place, path or piece. */apart:number;places:Place[];furniture:[FurnitureKind,number,number,number][];explorers:Explorer[];/** Places a portal ground leads to: the great ring first. */portals:string[];districts:District[];access:Access[];/** District ids in the order of the grand walk. */walk:string[]};

export const planOf=(w:EarthWorld)=>w.masterplan;
/** Refuses a plan this build cannot draw; an older land file has none. */
export const planFits=(m:Masterplan)=>Array.isArray(m.places)&&m.places.every(p=>[p.x,p.z,p.r,p.pad,p.yaw,...p.gates].every(Number.isFinite))&&Array.isArray(m.furniture)&&m.furniture.every(f=>f.length===4&&f.slice(1).every(n=>Number.isFinite(n)))&&Array.isArray(m.districts)&&Array.isArray(m.explorers)&&m.explorers.every(e=>/^\/[a-z-]+(\/[a-z-]+)*$/.test(e.path));

/** Where one can always walk round inside a place, as a share of its radius; the other places are open in the middle. */
export const ROUND:Partial<Record<PlaceKind,number>>={plaza:.55,portal:.53,quiet:.62,moon:.57,pool:.62,rain:.75,stage:.88,court:.6,green:.58,signature:.6,paddock:.93,forest:.49};
export type Gate={x:number;z:number;yaw:number;explorer:string;great:boolean};
/** The angles of the six small gates of the portal ground, clear of the paths that come in. */
export const PORTAL_AT=[52,86,120,-52,-86,-120].map(a=>a*Math.PI/180);
/** Every standing gate to a virtual explorer, on the land. */
export function gatesOf(m:Masterplan|undefined):Gate[]{
 if(!m)return[];
 return m.places.flatMap(p=>{
  const put=(x:number,z:number,turn:number,explorer:string,great=false):Gate=>({...toWorld({x,z},p),yaw:p.yaw+turn,explorer,great});
  if(p.kind==='portal')return m.portals.map((e,i)=>i===0?put(0,-7,0,e,true):put(Math.sin(PORTAL_AT[i-1])*p.r*.74,Math.cos(PORTAL_AT[i-1])*p.r*.74,PORTAL_AT[i-1]+Math.PI,e));
  if(p.kind==='hidden'&&p.explorer)return[put(0,-2.6,0,p.explorer)];
  if(p.kind==='signature'&&p.explorer){const a=freeAngle(p.gates,Math.PI);return[put(Math.sin(a)*p.r*.8,Math.cos(a)*p.r*.8,a+Math.PI,p.explorer)]}
  return[]});
}
const apart=(a:number,b:number)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
/** The direction nearest to `want` that keeps `keep` radians from every path, as far as they leave room. */
export function freeAngle(gates:readonly number[],want:number,keep=.5){let best=want,score=Infinity;for(let i=0;i<48;i++){const a=want+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/24,s=apart(a,want)+gates.reduce((n,g)=>n+Math.max(0,keep-apart(a,g))*20,0);if(s<score-1e-9){score=s;best=a}}return best}
/** Whether something `wide` metres across at `r` metres and angle `a` would stand in the way of a path. */
export const inGate=(gates:readonly number[],a:number,r:number,wide=1)=>gates.some(g=>apart(a,g)<Math.min(1.2,(2.3+wide/2)/Math.max(1,r)));

/** The gate somebody stands at, if any. */
export function gateAt(gates:readonly Gate[],at:{x:number;z:number}):Gate|null{let best:Gate|null=null,d=Infinity;for(const g of gates){const e=Math.hypot(g.x-at.x,g.z-at.z);if(e<(g.great?4.4:2.7)&&e<d){d=e;best=g}}return best}
/** The district a point lies in: the nearest whose ground reaches it. */
export function districtAt(m:Masterplan|undefined,at:{x:number;z:number}):District|null{let best:District|null=null,d=Infinity;for(const q of m?.districts??[]){const e=Math.hypot(q.at.to.x-at.x,q.at.to.z-at.z)/q.r;if(e<1&&e*q.r<d){d=e*q.r;best=q}}return best}
