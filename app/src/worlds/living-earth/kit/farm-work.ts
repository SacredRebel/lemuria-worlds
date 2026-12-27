import {Vector3} from 'three';
import type {Ground} from '../terrain';
import type {Sim} from '../Play';
import {farmSite,SPOTS,spotOf,type Act} from '../nature/plots';
import type {WorkKind} from '../../../avatar-pack/work-props';
/** Reach only when close to the actual modeled bed surface. A generic clip remains available farther away. */
export function farmReach(g:Ground,k:number,act:Act,p:{x:number;y:number;z:number;yaw:number}):Vector3|undefined{
 const {plot,i}=spotOf(k),s=farmSite(g.world,plot),o=SPOTS[plot]?.[i];if(!s||!o)return;
 const centre={x:s.x+o.x,z:s.z+o.z},x=plot==='field'?Math.max(centre.x-9,Math.min(centre.x+9,p.x)):centre.x,z=centre.z;
 const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d>2.6||d<.01)return;
 const reach=Math.min(d,.65),tx=p.x+dx/d*reach,tz=p.z+dz/d*reach;
 if(!g.ready(tx,tz))return;
 const y=g.height(tx,tz)+(act==='harvest'&&plot==='orchard'?1.15:act==='water'?.65:.75);
 if(Math.abs(y-(p.y+1.15))>.7)return;
 return new Vector3(tx,y,tz);
}
export function beginWork(s:Sim,prop:WorkKind,at?:Vector3){s.work={prop,until:performance.now()+2200,at};s.kitAct={act:'work',actId:(s.kitAct?.actId??0)+1}}
