import raw from './data/world-detail.v1.json';
import {canWalk,walk,type Point,type SanctuaryManifest} from '../sanctuary/sanctuary';
import {clampRoom,toRoom,fromRoom} from './seven-world-network';
export type WorldDetail={title:string;detail:string;mission:string;point:Point;gathering:Point;sky:string;ground:string;sun:string;fog:string;intensity:number};
const details:Record<string,WorldDetail>=raw;
export function worldDetail(id:string):WorldDetail|undefined{return Object.prototype.hasOwnProperty.call(details,id)?details[id]:undefined}
export function detailUrl(id:string){return worldDetail(id)?'/worlds/detail/'+id+'.glb':undefined}
export function stationNearby(station:WorldDetail,p:Point){return Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-station.point.x,p.z-station.point.z)<2}
export function galleryStep(m:SanctuaryManifest,p:Point,dx:number,dz:number,origin?:Point){
 if(!canWalk(m,p)||!Number.isFinite(dx)||!Number.isFinite(dz)||Math.hypot(dx,dz)>2)return p;
 const n=walk(m,p,dx,dz);if(!origin)return n;
 const bounded=fromRoom(clampRoom(toRoom(n,origin)),origin);
 return canWalk(m,bounded)?bounded:p;
}
