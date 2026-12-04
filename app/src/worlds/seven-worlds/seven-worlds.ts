import original from './data/seven-worlds.v1.json';
import master from '../sanctuary/data/manifest.json';
import {canWalk as walkable,type SanctuaryManifest,type Collider} from '../sanctuary/sanctuary';
export type Gate={x:number;z:number;to:string};
export type SevenWorld={id:string;title:string;description:string;category:string;model:string;spawn:{x:number;z:number};bound:number;colliders:({kind:string;x:number;z:number;r?:number;w?:number;d?:number})[];portals:Gate[];triangles:number;tabletopScale:number};
const masterManifest=master as unknown as SanctuaryManifest;
export const sevenWorlds:SevenWorld[]=original.worlds.map(w=>w.id==='lemurian-sanctuary'?{...w,model:'/worlds/lemurian-sanctuary/sanctuary.glb',spawn:masterManifest.spawn,colliders:masterManifest.colliders,triangles:master.stats.triangles}:w);
export function xrManifest(w:SevenWorld):SanctuaryManifest{
 const bounds=w.id==='lemurian-sanctuary'?masterManifest.bounds:{minX:-w.bound,maxX:w.bound,minZ:-w.bound,maxZ:w.bound};
 const colliders:Collider[]=w.colliders.map(c=>c.kind==='circle'?{kind:'circle',x:c.x,z:c.z,r:c.r??0}:{kind:'box',x:c.x,z:c.z,w:c.w??0,d:c.d??0});
 return {schema:'lemuria-world-asset/v1',id:w.id,provenance:'procedural concept; not surveyed',spawn:w.spawn,bounds,colliders,cameraOccluders:w.id==='lemurian-sanctuary'?masterManifest.cameraOccluders:undefined,portals:w.portals.map((p,i)=>({...p,id:'gate-'+i,title:sevenWorlds.find(v=>v.id===p.to)?.title??p.to,category:sevenWorlds.find(v=>v.id===p.to)?.category??w.category})),gathering:[],lighting:{hemisphere:{sky:'#fff2dc',ground:'#53684a',intensity:2},sun:{position:[20,35,10],intensity:2.1}}};
}
export function canWalk(w:SevenWorld,x:number,z:number){return walkable(xrManifest(w),{x,z})}
export function nearPortal(w:SevenWorld,x:number,z:number){return w.portals.find(p=>Math.hypot(p.x-x,p.z-z)<2.4)}
