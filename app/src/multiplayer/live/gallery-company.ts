// The Seven Worlds inside a shared world: each of them is a place, 'world:living-gardens'. Future Earth stays out, as decided.
// SevenWorlds.tsx keeps its own walker; this only reads it, and puts it beside a friend on arriving.
import {useEffect,useRef} from 'react';
import {usePlace} from './usePlace';
import {useLive,useLiveState} from './LiveProvider';
import {worldPlace} from './places';
import type {Motion} from '../../worlds/sanctuary/courtyard-motion';
type P={x:number;z:number};
export function useGallery(o:{id:string;ready:boolean;busy:boolean;motion:{current:Motion};canWalk:(p:P)=>boolean;move:(p:P)=>void;change:(id:string)=>void}){
 const shared=o.id!=='future-earth',place=worldPlace(o.id),{live}=useLive(),now=useRef(o);now.current=o;useLiveState(live);
 const to=live?.arrival?.place.startsWith('world:')?live.arrival.place.slice(6):null;
 // A friend stands in another of the seven: this page shows that world first, and arriving follows once it is there.
 useEffect(()=>{if(to&&to!==o.id&&!o.busy)now.current.change(to)},[to,o.id,o.busy]);
 const on=usePlace({place,on:shared&&o.ready,yaw:()=>now.current.motion.current.view??now.current.motion.current.yaw,
  pose:()=>{const m=now.current.motion.current,v=Math.min(20,m.speed);return{x:m.x,y:m.y,z:m.z,yaw:m.yaw,speed:v,act:m.y>.25?'air':v>3.1?'run':v>.15?'walk':'idle'}},
  go:(x,z)=>{const q=now.current,m=q.motion.current,at=[{x,z},{x:x+.8,z},{x:x-.8,z},{x,z:z+.8},{x,z:z-.8}].find(q.canWalk);if(!at)return;Object.assign(m,at,{vx:0,vz:0,speed:0,path:[]});q.move(at)}});
 return shared&&on?.inside?{live:on,place}:null;
}
