import {Vector3} from 'three';
import type {Ground} from '../terrain';
import type {Sim} from '../Play';
import {farmSite,SPOTS,spotOf,type Act,type Patch} from '../nature/plots';
import {lookOf,sizeAt,stands} from '../nature/crops';
import {hash} from '../scatter';
import type {WorkKind} from '../../../avatar-pack/work-props';
/** Contact candidates use the same seed, placement and fruit formula as Farm.tsx. The hand solver may still limit reach. */
export function farmReach(g:Ground,k:number,act:Act,p:{x:number;y:number;z:number;yaw:number},patch:Patch,rich:boolean):Vector3|undefined{
 const {plot,i}=spotOf(k),site=farmSite(g.world,plot),o=SPOTS[plot]?.[i];if(!site||!o)return;
 const cx=site.x+o.x,cz=site.z+o.z,lift=plot==='field'?.16:plot==='herbs'?.14:0;
 const candidates:Vector3[]=[];
 if(act==='harvest'&&patch.crop){
  const look=lookOf(patch.crop),size=sizeAt(patch);
  for(const [j,t] of stands(plot,k,look.n).entries()){
   const x=cx+t.x,z=cz+t.z;if(!g.ready(x,z))continue;
   const y=g.height(x,z)+lift-.03,h=look.tall*size*t.size,f=look.dots;
   if(f&&patch.growth>=.9){for(let d=0;d<(rich?f.n:Math.ceil(f.n/2));d++){const rnd=(n:number)=>hash(k*131+j*17+d,n,1500),a=rnd(1)*6.283,u=look.shape==='tree'?-.35+1.1*rnd(2):.15+.8*rnd(2),r=Math.sqrt(Math.max(0,1-u*u))*look.wide*h*.5*(look.shape==='tuft'?.5:.98),mid=look.shape==='tree'?.64:.5,half=look.shape==='tree'?.34:.5;
    candidates.push(new Vector3(x+Math.cos(a)*r,y+h*(mid+half*u),z+Math.sin(a)*r))}}
   else candidates.push(new Vector3(x,y+h*.65,z));
  }
 }else{
  const dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz);
  const r=plot==='orchard'?1.9:plot==='forest'?1.7:plot==='herbs'?1.3:2.2;
  const x=plot==='field'?cx+Math.max(-9,Math.min(9,dx)):cx+dx/Math.max(d,r)*r,z=plot==='field'?cz+Math.max(-.65,Math.min(.65,dz)):cz+dz/Math.max(d,r)*r;
  if(g.ready(x,z))candidates.push(new Vector3(x,g.height(x,z)+lift+(act==='water'?.28:.12),z));
 }
 const shoulder=new Vector3(p.x+Math.cos(p.yaw)*.17,p.y+1.22,p.z-Math.sin(p.yaw)*.17);
 let best:Vector3|undefined,dist=.84;
 for(const q of candidates){const n=q.distanceTo(shoulder);if(n<dist){dist=n;best=q}}
 return best
}
export function beginWork(s:Sim,prop:WorkKind,at?:Vector3){s.work={prop,until:performance.now()+2200,at};s.kitAct={act:'work',actId:(s.kitAct?.actId??0)+1}}
