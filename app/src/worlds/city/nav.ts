// The way on foot from here to there: the guide walks it with the player, the people of the city walk it, and a test walks all of it.
import {ground,move,SIZE,solidsAt,toPath,type P2} from './plan';
const CELL=.5,N=SIZE*2/CELL,UNKNOWN=0,FREE=1,SHUT=2;
let known:Uint8Array|null=null,high:Float32Array|null=null;
const at=(i:number)=>-SIZE+(i+.5)*CELL;
function cell(k:number){const s=known!,h=high!;if(s[k]!==UNKNOWN)return s[k];const x=at(k%N),z=at(k/N|0),y=h[k]=ground(x,z,4.4,.2);let shut=y<-.9||Math.hypot(x,z)>SIZE-7;if(!shut)for(const q of solidsAt(x,z)){if(y+1.7<q.y0||y+.3>q.y1)continue;const ex=(q.bx??q.x)-q.x,ez=(q.bz??q.z)-q.z,t=Math.max(0,Math.min(1,((x-q.x)*ex+(z-q.z)*ez)/(ex*ex+ez*ez||1)));if(Math.hypot(x-q.x-ex*t,z-q.z-ez*t)<q.r+.36){shut=true;break}}return s[k]=shut?SHUT:FREE}
/** Something was put in the way or taken away. */
export const forget=()=>{known?.fill(UNKNOWN)};
const cellAt=(p:P2)=>{const i=Math.max(0,Math.min(N-1,Math.floor((p.x+SIZE)/CELL))),j=Math.max(0,Math.min(N-1,Math.floor((p.z+SIZE)/CELL)));return j*N+i};
function nearest(p:P2){const k=cellAt(p);if(cell(k)===FREE)return k;const i=k%N,j=k/N|0;for(let r=1;r<9;r++)for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++)if(Math.max(Math.abs(a),Math.abs(b))===r&&i+a>=0&&i+a<N&&j+b>=0&&j+b<N){const q=(j+b)*N+i+a;if(cell(q)===FREE)return q}return k}
/** Points to walk through, the last one the goal itself; empty when there is no way. Paths are liked better than grass. */
export function wayTo(from:P2,to:P2):P2[]{
 known??=new Uint8Array(N*N);high??=new Float32Array(N*N);const a=nearest(from),b=nearest(to),cost=new Map<number,number>([[a,0]]),came=new Map<number,number>(),heap:[number,number][]=[[0,a]],bi=b%N,bj=b/N|0,done=new Set<number>();
 const push=(e:[number,number])=>{heap.push(e);let i=heap.length-1;while(i){const p=i-1>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},pop=()=>{const top=heap[0],e=heap.pop()!;if(heap.length){heap[0]=e;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return top};
 while(heap.length){const[,k]=pop();if(k===b)break;if(done.has(k))continue;done.add(k);const i=k%N,j=k/N|0,c=cost.get(k)!;for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){if(!x&&!y||i+x<0||j+y<0||i+x>=N||j+y>=N)continue;const q=(j+y)*N+i+x;if(cell(q)!==FREE||done.has(q))continue;if(x&&y&&(cell(j*N+i+x)!==FREE||cell((j+y)*N+i)!==FREE))continue;if(Math.abs(high![q]-high![k])>.42)continue;
   const way=toPathCached(q),g=c+Math.hypot(x,y)*CELL*(way<0?1:way<1?1.25:1.7);if(g<(cost.get(q)??1e9)){cost.set(q,g);came.set(q,k);push([g+Math.hypot(i+x-bi,j+y-bj)*CELL,q])}}}
 if(a!==b&&!came.has(b))return[];const cells:P2[]=[];for(let k:number|undefined=b;k!==undefined;k=came.get(k))cells.push({x:at(k%N),z:at(k/N|0)});cells.reverse();
 // straight on wherever one can see it
 const out:P2[]=[];let i=0;while(i<cells.length-1){let j=Math.min(cells.length-1,i+44);while(j>i+1&&!straight(cells[i],cells[j]))j-=Math.max(1,(j-i)>>2);out.push(cells[j]);i=j}out.push({x:to.x,z:to.z});return out;
}
const ways=new Map<number,number>(),toPathCached=(k:number)=>{let d=ways.get(k);if(d===undefined){d=toPath(at(k%N),at(k/N|0)).d;ways.set(k,d)}return d};
function straight(a:P2,b:P2){const l=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(l/(CELL*.8));let last=cellAt(a);const paved=toPathCached(last)<.4;for(let i=1;i<=n;i++){const k=cellAt({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n});if(cell(k)!==FREE||Math.abs(high![k]-high![last])>.42||paved&&toPathCached(k)>.9)return false;last=k}return true}
/** Seconds on foot along a way, at this pace. */
export const walkTime=(from:P2,way:readonly P2[],pace:number)=>{let s=0,p=from;for(const q of way){s+=Math.hypot(q.x-p.x,q.z-p.z);p=q}return s/pace};
void move;
