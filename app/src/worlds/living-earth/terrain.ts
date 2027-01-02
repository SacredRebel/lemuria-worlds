// The real ground of the Black Mountain proposal, streamed in tiles around the player. Heights come from the pinned
// geographic pack (scripts/assets/build-living-earth.mjs): metres, x east, z south, y up, from a local origin.
// Pure data and maths: no React, no three.js.
import type {Water} from './water';
import type {FarmSite} from './nature/plots';
import {gardenPaths} from './nature/botanical';
import {Ways,waysFit,type WaysData} from './ways';
import {planFits,type Masterplan} from './masterplan/plan';
import {lifeFits,templeFits,type Life,type Temple} from './craft/site';
/** Which generated family a building model comes from: /worlds/<folder>/<model>.glb. */
export const FOLDERS=['village','residences','sacred','drawn','resort','estates','resonance'] as const;
export type Folder=typeof FOLDERS[number];
/** `recorded`: the model's generator records this map building. `concept`: our own labelled placement on a box or site
 * the map shows. It is not approved, surveyed or permitted. */
export type Basis='recorded'|'concept';
export type Placed={id:string;model:string;name:string;folder:Folder;district:string;basis:Basis;x:number;z:number;yaw:number;w:number;d:number;pad:number;blend?:number};
export const modelUrl=(b:Pick<Placed,'folder'|'model'>,far=false)=>'/worlds/'+b.folder+'/'+b.model+(far?'-lod1':'')+'.glb';
export type Area={id:string;name:string;type:string;x:number;z:number};
export type Spot={x:number;z:number;r:number;pad:number};
/** Where a community project of the game stands. `pad` is null where the ground is never levelled. */
export type CivicSite={id:string;x:number;z:number;r:number;pad:number|null;yaw:number};
export type EarthWorld={schema:'lemuria.living-earth.v1';credit:string;status:string;
 grid:{cols:number;rows:number;cell:number;x0:number;z0:number;low:number;range:number};
 tile:{cells:number;cols:number;rows:number};overview:{step:number;cols:number;rows:number};
 buildings:Placed[];/** Models that have no honest spot, and why. */notPlaced?:{model:string;why:string}[];
 /** Drawn models with no site, shown together in the concept yard; readWorld adds them to `buildings`. */yard?:Placed[];
 /** The Lemuria World Resort (L66): concept buildings in their own level clearings; readWorld adds them too. */resort?:Placed[];
 /** The founding estates round their green (L78-01): clearings of the game as well; readWorld adds them too. */estates?:Placed[];/** Places, street furniture, gates and the twenty districts (masterplan/plan.ts); older land files have none. */masterplan?:Masterplan;/** Everyday things by the doors and walks, and the Temple of Resonance on the map's candidate site (craft/site.ts). */life?:Life;temple?:Temple;
 /** Level clearings for the seven concept worlds (story places, not the land plan). */worlds?:{id:string;title:string;x:number;z:number;r:number;pad:number}[];/** Plants round a model's buildings, by model, in the building's frame: kind, x, z, size (1 is the family's usual oak or shrub). */gardens?:Record<string,[kind:'oak'|'shrub'|'sage',x:number,z:number,size:number][]>;areas:Area[];channels:number[][];/** Recorded standing water; older land files have none. */waters?:Water[];civic?:CivicSite[];/** The regenerative plots of the game (nature/plots.ts); older land files have none. */farm?:FarmSite[];/** Roads, footpaths, bridges and the botanical garden (ways.ts); older land files have none. */ways?:WaysData;grounds:{garden:Spot;sanctuary:Spot};spawn:{x:number;z:number}};
/** Level ground under something: a turned rectangle at height y that eases back into the slope over `blend` metres. */
export type Pad={x:number;z:number;yaw:number;hx:number;hz:number;y:number;blend:number;
 /** Worked out once by padsFor: no weight beyond `reach` of the middle, with 5 m to spare. */reach?:number;c?:number;s?:number;/** Level but not trodden bare: the meadow grows on. */green?:boolean};

export const earthRoot='/worlds/living-earth/';
export const kitRoot='/worlds/earth-kit/'; // finished files kept in the repository; the folder above is made at build
const finite=(...v:unknown[])=>v.every(n=>typeof n==='number'&&Number.isFinite(n));

/** Refuses a world file this build cannot walk on; a missing file is served as HTML by static hosts. */
export function readWorld(v:unknown):EarthWorld{
 const raw=v as EarthWorld,w=raw&&typeof raw==='object'&&Array.isArray(raw.yard)&&Array.isArray(raw.buildings)?{...raw,buildings:[...raw.buildings,...raw.yard,...(Array.isArray(raw.resort)?raw.resort:[]),...(Array.isArray(raw.estates)?raw.estates:[])]}:raw;
 if(!w||typeof w!=='object'||w.schema!=='lemuria.living-earth.v1'||!w.grid||!w.tile||!w.overview||!w.grounds||
  !finite(w.grid.cols,w.grid.rows,w.grid.cell,w.grid.x0,w.grid.z0,w.grid.low,w.grid.range,w.tile.cells,w.tile.cols,w.tile.rows,w.overview.step,w.overview.cols,w.overview.rows)||
  !Array.isArray(w.buildings)||!w.buildings.length||w.buildings.some(b=>!FOLDERS.includes(b.folder)||!/^[a-z0-9-]+$/.test(b.model)||!finite(b.x,b.z,b.yaw,b.w,b.d,b.pad))||!Array.isArray(w.areas)||(w.waters!==undefined&&(!Array.isArray(w.waters)||w.waters.some(q=>!finite(q.level,q.bank?.x,q.bank?.z,q.bank?.yaw)||!Array.isArray(q.ring)||q.ring.length<6||q.ring.length%2!==0||!finite(...q.ring))))||(w.farm!==undefined&&(!Array.isArray(w.farm)||w.farm.some(q=>!finite(q.x,q.z,q.r)||(q.pad!==null&&!finite(q.pad)))))||(w.ways!==undefined&&!waysFit(w.ways))||(w.masterplan!==undefined&&!planFits(w.masterplan))||(w.life!==undefined&&!lifeFits(w.life))||(w.temple!==undefined&&!templeFits(w.temple))||!Array.isArray(w.channels))throw Error('The land file is missing or from another version.');
 return w;
}
/** Local coordinates of a world point in a frame turned by `yaw` (three.js rotation.y), and back. */
export function toLocal(p:{x:number;z:number},o:{x:number;z:number;yaw:number}){const c=Math.cos(o.yaw),s=Math.sin(o.yaw),x=p.x-o.x,z=p.z-o.z;return{x:c*x-s*z,z:s*x+c*z}}
export function toWorld(p:{x:number;z:number},o:{x:number;z:number;yaw:number}){const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return{x:o.x+c*p.x+s*p.z,z:o.z-s*p.x+c*p.z}}

export function padWeight(p:Pad,x:number,z:number){
 const dx=x-p.x,dz=z-p.z;if(p.reach!==undefined&&(dx>p.reach||dx<-p.reach||dz>p.reach||dz<-p.reach))return 0;
 const c=p.c??Math.cos(p.yaw),s=p.s??Math.sin(p.yaw),out=Math.hypot(Math.max(0,Math.abs(c*dx-s*dz)-p.hx),Math.max(0,Math.abs(s*dx+c*dz)-p.hz));
 if(out<=0)return 1;if(out>=p.blend)return 0;
 const t=1-out/p.blend;return t*t*(3-2*t);
}
/** Furthest a pad may change the ground from its middle; wider ground is laid as several pads side by side. */
export const PAD_REACH=36;
const FINE=3.6;
/** How far the ground lies below a house's own floor, for a model that brings its forecourt and garden floor with it: the
 * Signature Estate's lie up to 155 mm under its rooms, whose floor would else be at the very height of the land. */
export const SUNK:Record<string,number>={'estate-lemuria-signature-estate':.17};
/** Level ground for every walk-in building and for the two practice grounds. */
export function padsFor(w:EarthWorld):Pad[]{
 const all:Pad[]=[...w.buildings.map(b=>({x:b.x,z:b.z,yaw:b.yaw,hx:b.w/2+4,hz:b.d/2+4.5,y:b.pad-(SUNK[b.model]??0),blend:b.blend??6})),
  ...[w.grounds.garden,w.grounds.sanctuary].map(g=>({x:g.x,z:g.z,yaw:0,hx:g.r,hz:g.r,y:g.pad,blend:7})),
  ...(w.civic??[]).flatMap(s=>s.pad===null?[]:[{x:s.x,z:s.z,yaw:0,hx:s.r,hz:s.r,y:s.pad,blend:5}]),
  ...(w.farm??[]).flatMap(s=>s.pad===null?[]:[{x:s.x,z:s.z,yaw:0,hx:s.r,hz:s.r,y:s.pad,blend:6,green:true}]),
  ...(w.ways?.botanical?[{x:w.ways.botanical.x,z:w.ways.botanical.z,yaw:0,hx:w.ways.botanical.r,hz:w.ways.botanical.r,y:w.ways.botanical.pad,blend:6,green:true}]:[]),
  ...(w.masterplan?.places??[]).map(g=>({x:g.x,z:g.z,yaw:0,hx:g.r,hz:g.r,y:g.pad,blend:7,/* meadow up to the paving, which keeps it off itself (MasterplanView.tsx) */green:true})),
  ...(w.temple?[{x:w.temple.x,z:w.temple.z,yaw:w.temple.yaw,hx:w.temple.w/2+4,hz:w.temple.d/2+4.5,y:w.temple.pad,blend:w.temple.blend,/* Grass up to its paving, */green:true},{/* none in the hall. */x:w.temple.x,z:w.temple.z,yaw:w.temple.yaw,hx:w.temple.w/2+.6,hz:w.temple.d/2+.6,y:w.temple.pad,blend:.8}]:[]),
  ...(w.worlds??[]).map(g=>({x:g.x,z:g.z,yaw:0,hx:g.r,hz:g.r,y:g.pad,blend:8}))];
 return all.flatMap(p=>{
  // Same height and no gap, so the parts meet as one level floor.
  const rim=p.blend+FINE;let nx=1,nz=1;while(Math.hypot(p.hx/nx+rim,p.hz/nz+rim)>PAD_REACH&&nx*nz<16)if(p.hx/nx>=p.hz/nz)nx++;else nz++;
  const hx=p.hx/nx,hz=p.hz/nz,c=Math.cos(p.yaw),s=Math.sin(p.yaw),out:Pad[]=[];
  for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){const m=nx*nz===1?p:toWorld({x:(2*i+1-nx)*hx,z:(2*k+1-nz)*hz},p);out.push({...p,x:m.x,z:m.z,hx,hz,c,s,reach:Math.hypot(hx,hz)+p.blend+5})}
  return out;
 });
}
const PAD_CELL=32;

export class Ground{
 readonly pads:Pad[];/** Roads and footpaths: how they lie in the ground, and what is a deck. */readonly ways:Ways;
 private tiles=new Map<string,Uint16Array>();private drafts=new Map<string,Uint16Array>();
 private byCell=new Map<string,Pad[]>();
 constructor(readonly world:EarthWorld,private overview:Uint16Array){
  const o=world.overview;if(overview.length!==o.cols*o.rows)throw Error('The land overview is incomplete.');
  this.pads=padsFor(world);this.ways=new Ways(world.ways,world.ways?.botanical?gardenPaths(world.ways.botanical):[]);
  for(const p of this.pads){const r=p.reach!;for(let i=Math.floor((p.x-r)/PAD_CELL);i<=Math.floor((p.x+r)/PAD_CELL);i++)for(let k=Math.floor((p.z-r)/PAD_CELL);k<=Math.floor((p.z+r)/PAD_CELL);k++){const key=i+','+k,at=this.byCell.get(key);if(at)at.push(p);else this.byCell.set(key,[p])}}
 }
 /** Every pad that can change the ground at a point (padWeight is 0 for all others). */
 padsAt(x:number,z:number){return this.byCell.get(Math.floor(x/PAD_CELL)+','+Math.floor(z/PAD_CELL))}
 key(x:number,z:number){const{grid:g,tile:t}=this.world,s=g.cell*t.cells;return Math.floor((x-g.x0)/s)+'-'+Math.floor((z-g.z0)/s)}
 has(key:string){return this.tiles.has(key)}
 get loaded(){return this.tiles.size}
 /** `drawn` false: its heights are known, but nobody walks there until it is drawn as well. */
 add(key:string,data:Uint16Array,drawn=true){const n=this.world.tile.cells+1;if(data.length!==n*n)throw Error('Land tile '+key+' is incomplete.');this.drafts.delete(key);(drawn?this.tiles:this.drafts).set(key,data)}
 drop(key:string){this.tiles.delete(key);this.drafts.delete(key)}
 /** Inside the mapped land, one step in from its edge. */
 inside(x:number,z:number,edge=12){const g=this.world.grid;return x>g.x0+edge&&z>g.z0+edge&&x<g.x0+(g.cols-1)*g.cell-edge&&z<g.z0+(g.rows-1)*g.cell-edge}
 /** Whether the detailed ground here has arrived. Nobody walks on ground that has not. */
 ready(x:number,z:number){return this.inside(x,z)&&this.tiles.has(this.key(x,z))}
 tileOrigin(key:string){const[i,k]=key.split('-').map(Number),{grid:g,tile:t}=this.world;return{x:g.x0+i*t.cells*g.cell,z:g.z0+k*t.cells*g.cell}}
 private metres(v:number){return this.world.grid.low+v/65534*this.world.grid.range}
 /** Same split as the drawn triangles (corner b to corner c), so feet meet the surface exactly. */
 private surface(a:number,b:number,c:number,d:number,u:number,v:number){return this.metres(u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v))}
 far(x:number,z:number){
  const{grid:g,overview:o}=this.world,s=g.cell*o.step,c=Math.max(0,Math.min(o.cols-1.001,(x-g.x0)/s)),r=Math.max(0,Math.min(o.rows-1.001,(z-g.z0)/s));
  const i=Math.floor(c),k=Math.floor(r),q=this.overview,n=k*o.cols+i;
  return this.surface(q[n],q[n+1],q[n+o.cols],q[n+o.cols+1],c-i,r-k);
 }
 /** Recorded ground, before any building pad. */
 natural(x:number,z:number){
  const at=this.key(x,z),data=this.tiles.get(at)??this.drafts.get(at);if(!data)return this.far(x,z);
  const{grid:g,tile:t}=this.world,s=t.cells*g.cell,n=t.cells+1;
  const c=((x-g.x0)%s)/g.cell,r=((z-g.z0)%s)/g.cell,i=Math.min(t.cells-1,Math.floor(c)),k=Math.min(t.cells-1,Math.floor(r)),q=k*n+i;
  return this.surface(data[q],data[q+1],data[q+n],data[q+n+1],c-i,r-k);
 }
 /** What the player stands on: a bridge deck, or the ground. */
 height(x:number,z:number){return this.ways.deck(x,z)??this.land(x,z)}
 /** The ground itself: recorded height, with footpaths laid into it, levelled where a building or practice ground sits. */
 land(x:number,z:number){
  const h=this.ways.land(x,z,this.natural(x,z)),near=this.padsAt(x,z);if(!near)return h;let top=0,sum=0,mix=0;
  for(const p of near){const w=padWeight(p,x,z);if(w>0){top=Math.max(top,w);sum+=w;mix+=w*p.y}}
  return top>0?h*(1-top)+mix/sum*top:h;
 }
 /** Uphill gradient (rise over run along x and z). */
 slope(x:number,z:number,d=.8){return{x:(this.height(x+d,z)-this.height(x-d,z))/(2*d),z:(this.height(x,z+d)-this.height(x,z-d))/(2*d)}}
 /** A 5 m cell that a pad reshapes is drawn at 1 m instead. */
 fine(cx:number,cz:number){return this.ways.shapes(cx,cz)||(this.padsAt(cx,cz)??[]).some(p=>{const q=toLocal({x:cx,z:cz},p);return Math.hypot(Math.max(0,Math.abs(q.x)-p.hx),Math.max(0,Math.abs(q.z)-p.hz))<p.blend+FINE})}
}

/** Detailed tiles to keep around a point, nearest first. */
export function wantedTiles(w:EarthWorld,x:number,z:number,radius:number){
 const s=w.grid.cell*w.tile.cells,out:{key:string;d:number}[]=[];
 for(let k=0;k<w.tile.rows;k++)for(let i=0;i<w.tile.cols;i++){
  const ox=w.grid.x0+i*s,oz=w.grid.z0+k*s,d=Math.hypot(Math.max(ox-x,0,x-ox-s),Math.max(oz-z,0,z-oz-s));
  if(d<=radius)out.push({key:i+'-'+k,d});
 }
 return out.sort((a,b)=>a.d-b.d).map(t=>t.key);
}

const bytes=async(url:string,signal?:AbortSignal)=>{
 const r=await fetch(url,{signal});if(!r.ok||/html/i.test(r.headers.get('content-type')??''))throw Error('The land could not be loaded.');
 const b=await r.arrayBuffer(),v=new DataView(b),out=new Uint16Array(b.byteLength>>1);
 for(let i=0;i<out.length;i++)out[i]=v.getUint16(i*2,true);return out;
};
export async function loadGround(signal?:AbortSignal){
 const r=await fetch(earthRoot+'world.json',{signal});if(!r.ok)throw Error('The land could not be loaded.');
 let json:unknown;try{json=await r.json()}catch{throw Error('The land file is missing from this build.')}
 return new Ground(readWorld(json),await bytes(earthRoot+'overview.bin',signal));
}
export const loadTile=(key:string,signal?:AbortSignal)=>bytes(earthRoot+'tiles/'+key+'.bin',signal);
