// What lies on the ground close to a walker: leaf litter and acorns under crowns, fallen branches and logs, cobbles along
// drainage lines. Pure and repeatable. It follows the trees that really stand there, so a bare hill has none of it.
import {inGarden} from './botanical';
import {hash,type Channels,type Plant} from '../scatter';
import type {Ground} from '../terrain';
import {isTree} from './species';
export const FLOOR=['litter','twig','log','stone'] as const;
export type FloorKind=typeof FLOOR[number];
export type Lying={kind:FloorKind;x:number;z:number;size:number;yaw:number;tone:number};
export const FLOOR_MOST:Record<'rich'|'light',Record<FloorKind,number>>={rich:{litter:700,twig:190,log:14,stone:260},light:{litter:140,twig:40,log:5,stone:70}};
export const FLOOR_REACH={rich:26,light:14};
/** How deep the litter is under these trees, 0 to 1: the sound of a step and the look of the ground. */
export function litterAt(trees:readonly Plant[],x:number,z:number){let v=0;for(const t of trees){if(!isTree(t.kind))continue;const r=t.size*.68,d=Math.hypot(t.x-x,t.z-z);if(d<r)v=Math.max(v,Math.min(1,(1-d/r)*1.8))}return v}
export function floorIn(g:Ground,c:Channels,trees:readonly Plant[],at:{x:number;z:number},reach:number,most:Record<FloorKind,number>):Lying[]{
 const out:Lying[]=[],left={...most},near=trees.filter(t=>isTree(t.kind)&&Math.hypot(t.x-at.x,t.z-at.z)<reach+t.size).sort((a,b)=>Math.hypot(a.x-at.x,a.z-at.z)-Math.hypot(b.x-at.x,b.z-at.z));
 const lay=(kind:FloorKind,x:number,z:number,size:number,i:number,k:number,n:number)=>{const d=Math.hypot(x-at.x,z-at.z);if(left[kind]<=0||d>reach||!g.ready(x,z)||c.near(x,z)<.9&&kind!=='stone'||g.ways.edge(x,z)<.25||inGarden(g.world,x,z))return;left[kind]--;out.push({kind,x,z,size:size*Math.min(1,(reach-d)/(reach*.3)+.1),yaw:hash(i,k,n+3)*6.283,tone:hash(i,k,n+5)})};
 for(const t of near){const i=Math.round(t.x*10),k=Math.round(t.z*10),r=t.size*.66,n=Math.round(t.size*t.size*1.1);
  for(let q=0;q<n;q++){const a=hash(i,k,500+q)*6.283,d=r*Math.sqrt(hash(i,k,600+q));lay('litter',t.x+Math.cos(a)*d,t.z+Math.sin(a)*d,.5+.55*hash(i,k,700+q),i,k,800+q)}
  for(let q=0;q<Math.round(t.size*.9);q++){const a=hash(i,k,900+q)*6.283,d=r*(.25+.85*hash(i,k,920+q));lay('twig',t.x+Math.cos(a)*d,t.z+Math.sin(a)*d,.35+.75*hash(i,k,940+q),i,k,960+q)}
  // About one large tree in five has dropped a limb. It stays: dead wood feeds the soil and shelters lizards.
  if(t.size>5&&hash(i,k,980)<.2){const a=hash(i,k,981)*6.283;lay('log',t.x+Math.cos(a)*r*.8,t.z+Math.sin(a)*r*.8,1.3+1.6*hash(i,k,982),i,k,983)}}
 const cell=1.1,n=Math.ceil(reach/cell),ci=Math.round(at.x/cell),ck=Math.round(at.z/cell);
 for(let i=ci-n;i<=ci+n&&left.stone>0;i++)for(let k=ck-n;k<=ck+n;k++){const x=(i+hash(i,k,1000)-.5)*cell,z=(k+hash(i,k,1001)-.5)*cell;if(Math.hypot(x-at.x,z-at.z)>reach)continue;const d=c.near(x,z),odds=d<3.2?.62:d<8?.14:.012;if(hash(i,k,1002)<odds)lay('stone',x,z,.07+.3*hash(i,k,1003)**2,i,k,1004)}
 return out;
}
