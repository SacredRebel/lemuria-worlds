// The walkable net of the land as a graph: footpaths, the crossings between them, and the way round the inside of each new place.
// The map, the acceptance walk and the tests all ask here, so "reachable" means the same thing everywhere. Pure.
import type {EarthWorld} from '../terrain';
import {ROUND} from './plan';
type P={x:number;z:number};
export class Net{
 readonly at:P[]=[];private next:[number,number][][]=[];private cells=new Map<string,number[]>();
 constructor(w:EarthWorld){
  const add=(x:number,z:number)=>{const i=this.at.push({x,z})-1;this.next.push([]);const k=Math.floor(x/8)+','+Math.floor(z/8),l=this.cells.get(k);if(l)l.push(i);else this.cells.set(k,[i]);return i};
  const join=(a:number,b:number)=>{const d=Math.hypot(this.at[a].x-this.at[b].x,this.at[a].z-this.at[b].z);this.next[a].push([b,d]);this.next[b].push([a,d])};
  for(const p of w.ways?.paths??[]){let last=-1;for(let i=0;i<p.points.length;i+=4){const n=add(p.points[i],p.points[i+1]);if(last>=0)join(last,n);last=n}
   // A path begins or ends on another one: tie both ends to whatever lies beside them.
   for(const n of[last,last-p.points.length/4+1])for(const o of this.near(this.at[n],5))if(o!==n)join(n,o)}
  for(const p of w.masterplan?.places??[]){const share=ROUND[p.kind],rim=this.near(p,p.r+8);
   if(!share){const c=add(p.x,p.z);for(const o of rim)join(c,o);continue}
   const n=16,ring=Array.from({length:n},(_,i)=>add(p.x+Math.sin(i/n*Math.PI*2)*p.r*share,p.z+Math.cos(i/n*Math.PI*2)*p.r*share));ring.forEach((q,i)=>join(q,ring[(i+1)%n]));
   for(const o of rim){let best=ring[0],d=Infinity;for(const q of ring){const e=Math.hypot(this.at[q].x-this.at[o].x,this.at[q].z-this.at[o].z);if(e<d){d=e;best=q}}join(o,best)}}
 }
 near(p:P,r:number){const out:number[]=[],c=Math.ceil(r/8),i=Math.floor(p.x/8),k=Math.floor(p.z/8);for(let a=-c;a<=c;a++)for(let b=-c;b<=c;b++)for(const n of this.cells.get((i+a)+','+(k+b))??[])if(Math.hypot(this.at[n].x-p.x,this.at[n].z-p.z)<=r)out.push(n);return out}
 nearest(p:P,most=60){let best=-1,d=Infinity;for(const n of this.near(p,most)){const e=Math.hypot(this.at[n].x-p.x,this.at[n].z-p.z);if(e<d){d=e;best=n}}return best}
 /** Metres along the net from one point to every other; Infinity where no walk leads. */
 from(start:number){const far=new Float64Array(this.at.length).fill(Infinity),back=new Int32Array(this.at.length).fill(-1),heap:[number,number][]=[[0,start]];far[start]=0;
  while(heap.length){const[d,q]=heap[0],last=heap.pop()!;if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[c][0]>=last[0])break;heap[i]=heap[c];i=c}heap[i]=last}
   if(d>far[q])continue;for(const[n,l]of this.next[q])if(d+l<far[n]){far[n]=d+l;back[n]=q;let i=heap.push([d+l,n])-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=d+l)break;heap[i]=heap[p];i=p}heap[i]=[d+l,n]}}
  return{far,back}}
 /** The walk from one place to another along paths only, or null. */
 walk(a:P,b:P):{points:P[];metres:number}|null{const s=this.nearest(a),e=this.nearest(b);if(s<0||e<0)return null;const{far,back}=this.from(s);if(!Number.isFinite(far[e]))return null;const out:P[]=[];for(let q=e;q>=0;q=back[q])out.push(this.at[q]);return{points:out.reverse(),metres:far[e]}}
}
