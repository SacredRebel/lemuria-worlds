import {canWalk,walk,type Point,type SanctuaryManifest} from './sanctuary';
export const TABLETOP_SCALE=1/65;
export function horizontalSurface(matrix:ArrayLike<number>){return matrix.length===16&&Array.from(matrix).every(Number.isFinite)&&Math.abs(Math.hypot(matrix[4],matrix[5],matrix[6])-1)<.02&&matrix[5]>=.85&&matrix[5]<=1.001&&Math.abs(matrix[3])+Math.abs(matrix[7])+Math.abs(matrix[11])+Math.abs(matrix[15]-1)<.01}
export function teleportDestination(m:SanctuaryManifest,origin:{x:number;y:number;z:number},direction:{x:number;y:number;z:number},offset:Point):Point|null{
 if(![origin.x,origin.y,origin.z,direction.x,direction.y,direction.z,offset.x,offset.z].every(Number.isFinite))return null;
 const norm=Math.hypot(direction.x,direction.y,direction.z);
 if(norm<.001||direction.y/norm>=-.08||origin.y<=0)return null;
 const distance=-origin.y/direction.y;
 if(distance*norm>12)return null;
 const p={x:origin.x+direction.x*distance-offset.x,z:origin.z+direction.z*distance-offset.z};
 return canWalk(m,p)?p:null;
}
export function teleportOffset(target:Point,head:Point):Point{return{x:head.x-target.x,z:head.z-target.z}}

// A physical tracking jump is not virtual movement. Re-anchor at the last safe virtual point.
export function trackedWalk(m:SanctuaryManifest,last:Point,head:Point,offset:Point):{position:Point;offset:Point;corrected:boolean}{
 const requested={x:head.x-offset.x,z:head.z-offset.z};if(![head.x,head.z,offset.x,offset.z].every(Number.isFinite)||!canWalk(m,last))return {position:m.spawn,offset:teleportOffset(m.spawn,{x:0,z:0}),corrected:true};
 const dx=requested.x-last.x,dz=requested.z-last.z;const position=Math.hypot(dx,dz)>1.5?last:walk(m,last,dx,dz);const corrected=Math.hypot(position.x-requested.x,position.z-requested.z)>.001;return {position,offset:corrected?teleportOffset(position,head):offset,corrected};
}
