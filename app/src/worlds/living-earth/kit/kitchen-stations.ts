// Anchors from original L63-CE-06 furniture, not new architectural placements.
// Source: scripts/assets/sacred/l63-ce-06-community-kitchen-and-food-hall.json.
import {Vector3} from 'three';
import {toLocal,toWorld,type Placed} from '../terrain';
import type {CommunityAction} from './community.mjs';
type Station={x:number;z:number;y:number;w:number;d:number;yaw:number};
const prep:Station[]=[{x:-9,z:6,y:1.2,w:2.2,d:1,yaw:-Math.PI/2}];
const cook:Station[]=[[-7.09,6.5,-1],[-7.09,.25,-1],[-9.91,0,1],[-9.91,2.5,1]].map(([x,z,yaw])=>({x,z,y:1.2,w:2.4,d:.7,yaw:yaw*Math.PI/2}));
const serve:Station[]=[[0,2.5],[1.5,-2],[-1.5,-2],[-3,1]].map(([x,z])=>({x,z,y:1.05,w:1.8,d:.9,yaw:-Math.PI/2}));
export function kitchenStation(h:Placed,room:string|null,p:{x:number;y:number;z:number},action:CommunityAction):Vector3|null{
 if(!/food hall/i.test(h.name))return null;
 const list=action==='prepare'&&room==='Teaching kitchen'?prep:action==='cook'&&room==='Teaching kitchen'?cook:action==='serve'&&room==='Courtyard dining'?serve:[];
 let best:Vector3|null=null,d=.85;const local=toLocal(p,h);
 for(const s of list){
  const q=toLocal(local,s),x=Math.max(-s.w/2,Math.min(s.w/2,q.x)),z=Math.max(-s.d/2,Math.min(s.d/2,q.z)),dist=Math.hypot(q.x-x,q.z-z);
  if(dist<.12||dist>d||Math.abs(p.y-(h.pad+s.y))>1.25)continue;d=dist;
  const near=toWorld(toWorld({x,z},s),h);best=new Vector3(near.x,h.pad+s.y+.04,near.z)
 }return best
}
