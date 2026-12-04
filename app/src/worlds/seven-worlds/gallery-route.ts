import type {Point,SanctuaryManifest} from '../sanctuary/sanctuary';
import {canWalk,walk} from '../sanctuary/sanctuary';
const STEP=1,MAX_NODES=18000;
const moves=[[0,-STEP],[STEP,0],[0,STEP],[-STEP,0]] as const;
export type GalleryRoute={points:Point[];distance:number;arrived:boolean};
export function galleryRoute(m:SanctuaryManifest,start:Point,target:Point,radius:number):GalleryRoute|null{
 if(!canWalk(m,start)||![target.x,target.z,radius].every(Number.isFinite)||radius<=0||radius>3)return null;
 const reached=(p:Point)=>Math.hypot(p.x-target.x,p.z-target.z)<radius;
 if(reached(start))return{points:[start],distance:0,arrived:true};
 const key=(x:number,z:number)=>x+','+z;
 const queue=[{x:0,z:0,parent:-1}],seen=new Set([key(0,0)]);
 for(let i=0;i<queue.length&&queue.length<=MAX_NODES;i++){
  const q=queue[i],p={x:start.x+q.x,z:start.z+q.z};
  for(const [dx,dz] of moves){
   const x=q.x+dx,z=q.z+dz,k=key(x,z);
   if(seen.has(k))continue;
   const next={x:start.x+x,z:start.z+z},actual=walk(m,p,dx,dz);
   if(Math.hypot(actual.x-next.x,actual.z-next.z)>1e-6)continue;
   seen.add(k);queue.push({x,z,parent:i});
   if(reached(next)){
    const points:Point[]=[];let at=queue.length-1;
    while(at>=0){const v=queue[at];points.push({x:start.x+v.x,z:start.z+v.z});at=v.parent}
    points.reverse();return{points,distance:(points.length-1)*STEP,arrived:false};
   }
   if(queue.length>=MAX_NODES)return null;
  }
 }
 return null;
}
export function routeInstruction(route:GalleryRoute|null):string{
 if(!route)return 'No clear route found. Try moving to an open path.';
 if(route.arrived)return 'You are within interaction range.';
 const a=route.points[0],b=route.points[1];if(!a||!b)return 'Choose a destination.';
 const dx=b.x-a.x,dz=b.z-a.z;
 return Math.abs(dx)>Math.abs(dz)?dx>0?'Follow the path east':'Follow the path west':dz>0?'Follow the path south':'Follow the path north';
}
