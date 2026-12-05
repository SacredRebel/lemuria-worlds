export type Point={x:number;z:number};
export type Collider=({kind:'circle';r:number}|{kind:'box';w:number;d:number})&Point;
export type VillageDistrict=Point&{id:string;label:string;description:string};
export type SanctuaryManifest={schema:string;id:string;provenance:string;spawn:Point;bounds:{minX:number;maxX:number;minZ:number;maxZ:number};colliders:Collider[];/** Camera-only obstruction footprints (tree canopies); never used for walking. */cameraOccluders?:Collider[];/** Benches and meditation places; standable points beside each seat. */seats?:(Point&{id:string;label:string;action:'Sit'|'Meditation'})[];districts?:VillageDistrict[];portals:(Point&{id:string;title:string;category:string})[];gathering:(Point&{id:string;radius:number;capacityTarget:number})[];lighting:{hemisphere:{sky:string;ground:string;intensity:number};sun:{position:[number,number,number];intensity:number}}};
export const PLAYER_RADIUS=.35;
export function canWalk(m:SanctuaryManifest,p:Point){
 const r=PLAYER_RADIUS,b=m.bounds;
 return Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.x>=b.minX+r&&p.x<=b.maxX-r&&p.z>=b.minZ+r&&p.z<=b.maxZ-r&&!m.colliders.some(c=>c.kind==='circle'?Math.hypot(p.x-c.x,p.z-c.z)<c.r+r:Math.abs(p.x-c.x)<c.w/2+r&&Math.abs(p.z-c.z)<c.d/2+r);
}
export function walk(m:SanctuaryManifest,p:Point,dx:number,dz:number):Point{
 if(!Number.isFinite(dx)||!Number.isFinite(dz))return p;
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18));let q=p;
 for(let i=0;i<n;i++){const x={x:q.x+dx/n,z:q.z};if(canWalk(m,x))q=x;const z={x:q.x,z:q.z+dz/n};if(canWalk(m,z))q=z;}return q;
}
export function nearbyPortal(m:SanctuaryManifest,p:Point){return m.portals.find(a=>Math.hypot(a.x-p.x,a.z-p.z)<1.7)}
export const sanctuaryRoot='/worlds/lemurian-sanctuary/';
/** Shortest walkable route on a grid anchored at the start, ending within `reach` of the goal. Null if unreachable. */
export function findPath(m:SanctuaryManifest,from:Point,to:Point,reach=1.5,step=.5):Point[]|null{
 if(!canWalk(m,from)||![to.x,to.z].every(Number.isFinite))return null;
 const key=(i:number,j:number)=>i+','+j,at=(i:number,j:number)=>({x:from.x+i*step,z:from.z+j*step});
 const prev=new Map<string,string|null>([[key(0,0),null]]);const queue:[number,number][]=[[0,0]];
 for(let h=0;h<queue.length&&h<40000;h++){
  const [i,j]=queue[h];const p=at(i,j);
  if(Math.hypot(p.x-to.x,p.z-to.z)<reach){const path:Point[]=[];let k:string|null=key(i,j);while(k){const [a,b]=k.split(',').map(Number);path.unshift(at(a,b));k=prev.get(k)??null}return path.slice(1)}
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]] as const){const n=key(i+di,j+dj);if(prev.has(n))continue;const q=at(i+di,j+dj),mid={x:(p.x+q.x)/2,z:(p.z+q.z)/2};if(!canWalk(m,q)||!canWalk(m,mid))continue;prev.set(n,key(i,j));queue.push([i+di,j+dj])}
 }
 return null;
}
