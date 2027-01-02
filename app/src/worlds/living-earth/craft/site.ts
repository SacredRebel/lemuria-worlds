// The everyday things of the settlement and the Temple of Resonance as data (world.json `life` and `temple`, made by
// scripts/assets/living-earth-daily.mjs and import-resonance.mjs), and what of them stops a walker. Pure: no React, no three.js.
import {hash} from '../hash';
import type {Solid} from '../movement';
import type {PlantKind} from '../nature/species';
import type {Plant} from '../scatter';
import {toWorld,type EarthWorld,type Ground} from '../terrain';
import {PIECES,PLANTER,POTS,type PieceId} from './pieces';

export type Piece=[kind:PieceId,x:number,z:number,yaw:number];
export type Life={pieces:Piece[];/** Plants at the foot of walls: kind, x, z, size. */beds:[PlantKind,number,number,number][];/** Rails on walks above a drop: x, z, turn, height of the walk. */rails:[number,number,number,number][]};
/** A hall the map shows on a candidate site. `walls`: x, z, width, depth, turn, bottom, top in its own frame. */
export type Temple={id:string;name:string;line:string;note:string;x:number;z:number;yaw:number;w:number;d:number;pad:number;blend:number;walls:number[][]};
const numbers=(l:unknown[])=>l.every(n=>typeof n==='number'&&Number.isFinite(n));
export const lifeFits=(l:Life)=>[l.pieces,l.beds,l.rails].every(Array.isArray)&&l.pieces.every(p=>p[0] in PIECES&&numbers(p.slice(1)))&&l.beds.every(b=>numbers(b.slice(1)))&&l.rails.every(numbers);
export const templeFits=(t:Temple)=>numbers([t.x,t.z,t.yaw,t.w,t.d,t.pad,t.blend])&&Array.isArray(t.walls)&&t.walls.every(numbers);

/** Walls as rows of circles, close enough that nobody slips between them. What hangs above a head or lies under a foot is left out. */
export function templeSolids(t:Temple):Solid[]{
 return t.walls.flatMap(([x,z,w,d,yaw,low,high])=>{if(low>1.9||high<.2)return[];const long=Math.max(w,d)/2,r=Math.max(.12,Math.min(w,d)/2),n=Math.max(1,Math.ceil((long-r)*2/Math.min(r*1.5,.5))),along=w>=d;
  return Array.from({length:n+1},(_,i)=>{const s=long<=r?0:(i/n*2-1)*(long-r);return{...toWorld(toWorld(along?{x:s,z:0}:{x:0,z:s},{x,z,yaw}),t),r}})});
}
const of=([kind,x,z,yaw]:Piece)=>PIECES[kind].solid.map(([a,b,r])=>({...toWorld({x:a,z:b},{x,z,yaw}),r}));
/** Everything here that a walker goes round, kept by square so that asking costs nothing. */
export function craftSolids(w:Pick<EarthWorld,'life'|'temple'>):(x:number,z:number)=>readonly Solid[]{
 const cells=new Map<string,Solid[]>(),put=(s:Solid)=>{for(let i=Math.floor((s.x-3)/8);i<=Math.floor((s.x+3)/8);i++)for(let k=Math.floor((s.z-3)/8);k<=Math.floor((s.z+3)/8);k++){const q=i+','+k,l=cells.get(q);if(l)l.push(s);else cells.set(q,[s])}};
 w.life?.pieces.flatMap(of).forEach(put);w.life?.rails.flatMap(([x,z,yaw])=>of(['railing',x,z,yaw])).forEach(put);if(w.temple)templeSolids(w.temple).forEach(put);
 const none:Solid[]=[];return(x,z)=>(cells.get(Math.floor(x/8)+','+Math.floor(z/8))??none).filter(s=>Math.abs(s.x-x)<3&&Math.abs(s.z-z)<3);
}
/** What grows at the walls, in the planters and in the pots, in sets of 70 m, where the ground has arrived. */
export function craftPlants(g:Ground):Map<string,Plant[]>{
 const sets=new Map<string,Plant[]>(),l=g.world.life,put=(kind:PlantKind,x:number,z:number,up:number,size:number,n:number)=>{if(!g.ready(x,z))return;const k=Math.round(x/70)+','+Math.round(z/70),s=sets.get(k)??[];sets.set(k,s);s.push({kind,x,z,y:g.land(x,z)+up,size,yaw:hash(n,1,720)*6.283,tone:hash(n,2,720)})};
 l?.beds.forEach(([kind,x,z,size],i)=>put(kind,x,z,-.03,size,i));
 l?.pieces.forEach(([kind,x,z,yaw],i)=>{const at=(a:number,b:number)=>toWorld({x:a,z:b},{x,z,yaw}),n=5000+i*8;
  if(kind==='planter')for(let k=0;k<5;k++){const p=at((k-2)*PLANTER.w*.19,(k%2?.1:-.1)),up=PLANTER.h-.07+g.land(x,z)-g.land(p.x,p.z);put((['black-sage','monkeyflower','encelia','buckwheat','wildrye'] as const)[(i+k)%5],p.x,p.z,up,.42+.24*hash(i,k,721),n+k)}
  if(kind==='pots')POTS.forEach(([a,b,r],k)=>{const p=at(a,b);put((['black-sage','sage','monkeyflower'] as const)[(i+k)%3],p.x,p.z,r*1.55+g.land(x,z)-g.land(p.x,p.z),r*2.1,n+k)})});
 return sets;
}
