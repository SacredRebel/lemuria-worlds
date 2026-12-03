import type {Piece} from '../builder/world-builder';
export const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
export function snap(v:number,step:number){return Math.round(v/step)*step}
export function editPiece(p:Piece,patch:Partial<Pick<Piece,'x'|'z'|'rotation'|'scale'>>,grid:boolean):Piece{
 const next={...p};for(const k of ['x','z','rotation','scale'] as const){const v=patch[k];if(typeof v!=='number'||!Number.isFinite(v))continue;next[k]=k==='rotation'?clamp(grid?snap(v,15):v,-180,180):k==='scale'?clamp(grid?snap(v,.1):v,.5,2):clamp(grid?snap(v,1):v,-15,15)}
 return next;
}
export function stickVector(axes:readonly number[],dt:number,forward:{x:number;z:number},speed=.8){
 if(!Number.isFinite(dt)||dt<=0||!Number.isFinite(speed)||speed<=0)return{x:0,z:0};
 const pair=axes.length>=4?axes.slice(2,4):axes.slice(0,2);if(pair.length!==2||!pair.every(Number.isFinite))return{x:0,z:0};
 let [x,z]=pair;const mag=Math.hypot(x,z);if(mag<.22)return{x:0,z:0};
 const len=Math.hypot(forward.x,forward.z);if(!Number.isFinite(len)||len<.001)return{x:0,z:0};
 x/=Math.max(1,mag);z/=Math.max(1,mag);const fx=forward.x/len,fz=forward.z/len;const t=Math.min(dt,.05)*Math.min(speed,1);
 return{x:(-fz*x-fx*z)*t,z:(fx*x-fz*z)*t};
}
export function freshHit(now:number,at:number){return Number.isFinite(now)&&Number.isFinite(at)&&now>=at&&now-at<=250}
export type SpatialTarget={id:string;x:number;z:number;y:number;radius:number};
export function raySelection(origin:{x:number;y:number;z:number},direction:{x:number;y:number;z:number},items:SpatialTarget[],offset:{x:number;z:number},head:{x:number;z:number}):string|null{
 const len=Math.hypot(direction.x,direction.y,direction.z);if(!Number.isFinite(len)||len<.001)return null;
 const dx=direction.x/len,dy=direction.y/len,dz=direction.z/len;let best=Infinity,id:string|null=null;
 for(const t of items){if(Math.hypot(t.x+offset.x-head.x,t.z+offset.z-head.z)>4)continue;
 const x=t.x+offset.x-origin.x,y=t.y-origin.y,z=t.z+offset.z-origin.z,proj=x*dx+y*dy+z*dz;
 if(proj<0||proj>5||proj>=best)continue;
 if(Math.hypot(x-proj*dx,y-proj*dy,z-proj*dz)<=t.radius){best=proj;id=t.id}}
 return id;
}
export function spatialVoiceGain(distance:number,consented:boolean,blocked:boolean,muted:boolean){return !consented||blocked||muted||!Number.isFinite(distance)||distance<0?0:clamp(1-distance/5,0,1)}
