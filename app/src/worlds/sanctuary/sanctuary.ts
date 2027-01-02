export type Point={x:number;z:number};
export type Collider=({kind:'circle';r:number}|{kind:'box';w:number;d:number})&Point;
export type VillageDistrict=Point&{id:string;label:string;description:string};
export type SanctuaryManifest={schema:string;id:string;provenance:string;spawn:Point;bounds:{minX:number;maxX:number;minZ:number;maxZ:number};colliders:Collider[];/** The body is round against boxes (a house with walls at every angle); otherwise a square that never turns. */round?:boolean;/** Camera-only obstruction footprints (tree canopies); never used for walking. */cameraOccluders?:Collider[];/** Benches and meditation places; standable points beside each seat. */seats?:(Point&{id:string;label:string;action:'Sit'|'Meditation'})[];districts?:VillageDistrict[];/** Roofs hidden from the follow camera while the explorer is beneath them (eave footprint). */cutaways?:(Point&{id:string;materials:string[];r:number})[];portals:(Point&{id:string;title:string;category:string})[];gathering:(Point&{id:string;radius:number;capacityTarget:number})[];lighting:{hemisphere:{sky:string;ground:string;intensity:number};sun:{position:[number,number,number];intensity:number}}};
export const PLAYER_RADIUS=.35;
const stops=(c:Collider,p:Point,r:number,round?:boolean)=>c.kind==='circle'?Math.hypot(p.x-c.x,p.z-c.z)<c.r+r
 :round?Math.hypot(Math.max(0,Math.abs(p.x-c.x)-c.w/2),Math.max(0,Math.abs(p.z-c.z)-c.d/2))<r:Math.abs(p.x-c.x)<c.w/2+r&&Math.abs(p.z-c.z)<c.d/2+r;
/** Places with many colliders (a curved house has thousands of small boxes) are looked up by 2 m square instead of one by one. */
const indexes=new WeakMap<Collider[],Map<string,Collider[]>>(),MANY=400,SQUARE=2;
function nearColliders(all:Collider[],p:Point){
 if(all.length<MANY)return all;
 let index=indexes.get(all);
 if(!index){index=new Map();for(const c of all){const w=(c.kind==='circle'?c.r:c.w/2)+PLAYER_RADIUS,d=(c.kind==='circle'?c.r:c.d/2)+PLAYER_RADIUS;
  for(let i=Math.floor((c.x-w)/SQUARE);i<=Math.floor((c.x+w)/SQUARE);i++)for(let k=Math.floor((c.z-d)/SQUARE);k<=Math.floor((c.z+d)/SQUARE);k++){const key=i+','+k,at=index.get(key);if(at)at.push(c);else index.set(key,[c]);}}
  indexes.set(all,index);}
 return index.get(Math.floor(p.x/SQUARE)+','+Math.floor(p.z/SQUARE))??[];
}
export function canWalk(m:SanctuaryManifest,p:Point){
 const r=PLAYER_RADIUS,b=m.bounds;
 return Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=b.minX+r&&p.x<=b.maxX-r&&p.z>=b.minZ+r&&p.z<=b.maxZ-r&&!nearColliders(m.colliders,p).some(c=>stops(c,p,r,m.round));
}
/** A round body that meets a wall at an angle, or a rounded corner head-on, slides along it: the step is turned, a little
 * at a time to either side, until it is free, and shortened by as much as it was turned. */
const TURNS=[0,15,30,45,60,75].flatMap(a=>a?[a,-a]:[0]).map(a=>{const t=a*Math.PI/180,c=Math.cos(t);return[c*c,c*Math.sin(t)] as const;});
function slide(m:SanctuaryManifest,p:Point,dx:number,dz:number):Point{
 for(const[c,s]of TURNS){const q={x:p.x+dx*c-dz*s,z:p.z+dx*s+dz*c};if(canWalk(m,q))return q;}
 return p;
}
export function walk(m:SanctuaryManifest,p:Point,dx:number,dz:number):Point{
 if(!Number.isFinite(dx)||!Number.isFinite(dz))return p;
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18));let q=p;
 if(m.round){for(let i=0;i<n;i++)q=slide(m,q,dx/n,dz/n);return q;}
 for(let i=0;i<n;i++){const x={x:q.x+dx/n,z:q.z};if(canWalk(m,x))q=x;const z={x:q.x,z:q.z+dz/n};if(canWalk(m,z))q=z;}return q;
}
/** One step for the movement kit: whoever comes too near to something is put back beside it, so a body slides along walls and round
 * trees, and always gets out of a corner again. (`walk` above can hold somebody fast between two round things.) Never ends where `canWalk` says no. */
export function glide(m:SanctuaryManifest,p:Point,dx:number,dz:number):Point{
 if(!Number.isFinite(dx)||!Number.isFinite(dz))return p;const b=m.bounds,r=PLAYER_RADIUS,e=1e-6,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18));let q=p;
 for(let i=0;i<n;i++){let x=q.x+dx/n,z=q.z+dz/n,free=false;
  for(let k=0;k<8&&!free;k++){free=true;x=Math.min(b.maxX-r,Math.max(b.minX+r,x));z=Math.min(b.maxZ-r,Math.max(b.minZ+r,z));
   // flat sides first, corners last: where two walls meet, the corner of one must not take back the way along the other
   const edge=(c:Collider)=>Number(c.kind!=='circle'&&Math.abs(x-c.x)>c.w/2&&Math.abs(z-c.z)>c.d/2);
   for(const c of [...nearColliders(m.colliders,{x,z})].sort((a,b)=>edge(a)-edge(b))){if(!stops(c,{x,z},r,m.round))continue;free=false;const ox=x-c.x,oz=z-c.z;
    if(c.kind==='circle'){const d=Math.hypot(ox,oz)||1e-9,f=(c.r+r+e)/d;x=c.x+ox*f;z=c.z+oz*f;continue}
    const w=c.w/2,h=c.d/2,nx=Math.abs(ox)-w,nz=Math.abs(oz)-h;// how far outside each side, negative inside
    if(m.round&&nx>0&&nz>0){const d=Math.hypot(nx,nz),f=(r+e)/d;x=c.x+Math.sign(ox)*(w+nx*f);z=c.z+Math.sign(oz)*(h+nz*f)}
    else if(nx>nz)x=c.x+Math.sign(ox||1)*(w+r+e);else z=c.z+Math.sign(oz||1)*(h+r+e)}}
  if(!free||!canWalk(m,{x,z})||Math.hypot(x-q.x,z-q.z)>.36)break;q={x,z}}
 return q;
}
export function nearbyPortal(m:SanctuaryManifest,p:Point){return m.portals.find(a=>Math.hypot(a.x-p.x,a.z-p.z)<1.7)}
export const sanctuaryRoot='/worlds/lemurian-sanctuary/';
