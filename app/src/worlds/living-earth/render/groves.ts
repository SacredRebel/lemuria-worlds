// Which of the nearby plants are worth drawing, and how finely. Every tree and bush of the detailed tiles is one entry; each
// picture (the screen, the pond's mirror, a shadow) takes only the ones it can see, near ones with all their leaves and far
// ones with fewer, larger ones. Pure numbers: no React, no scene.
import {BufferAttribute,BufferGeometry,Color,Euler,Matrix4,Quaternion,Vector3} from 'three';
import type {Plant} from '../scatter';
import {isTree,topOf} from '../nature/species';

/** One shape's plants, ready to copy: a matrix and a colour each, the ball round it, and the tile it stands on. */
export type Stock={n:number;at:Float32Array;tone:Float32Array;ball:Float32Array;tile:Uint16Array};
const m=new Matrix4(),q=new Quaternion(),e=new Euler(),v=new Vector3(),s=new Vector3(),c=new Color();
export function stock(tiles:readonly{plants:readonly Plant[]}[],want:(p:Plant)=>boolean):Stock{
 const own:[Plant,number][]=[];tiles.forEach((t,i)=>{for(const p of t.plants)if(want(p))own.push([p,i])});
 const out:Stock={n:own.length,at:new Float32Array(own.length*16),tone:new Float32Array(own.length*3),ball:new Float32Array(own.length*4),tile:new Uint16Array(own.length)};
 own.forEach(([p,tile],i)=>{const tree=isTree(p.kind),high=topOf(p.kind),tall=.86+p.tone*.3,t=.8+p.tone*.38;
  q.setFromEuler(e.set(0,p.yaw,0));m.compose(v.set(p.x,p.y-(tree?.1:.06),p.z),q,s.set(p.size,p.size*tall,p.size)).toArray(out.at,i*16);c.setRGB(t*(.94+p.tone*.14),t,t*.95).toArray(out.tone,i*3);
  // A tree is about as wide as tall and stands on the ground; a bush reaches less far.
  out.ball.set([p.x,p.y+p.size*(tree?.6*high:.3),p.z,p.size*(tree?1.05*high:.95)],i*4);out.tile[i]=tile});
 return out;
}
/** Six planes of a view, [x,y,z,w] each, pointing inward, from projection times view. */
export function planes(k:ArrayLike<number>,out:Float32Array=new Float32Array(24)):Float32Array{
 let i=0;for(const[r,g]of[[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]] as const){const x=k[3]+g*k[r],y=k[7]+g*k[4+r],z=k[11]+g*k[8+r],w=k[15]+g*k[12+r];const l=Math.hypot(x,y,z)||1;out[i++]=x/l;out[i++]=y/l;out[i++]=z/l;out[i++]=w/l}
 return out;
}
export type Into={at:Float32Array;tone:Float32Array|null;n:number};
/** Copies what is in view into one list per step of detail. `steps` are the distances where the next, plainer list begins; beyond the last nothing is drawn. */
export function pick(from:Stock,eye:{x:number;y:number;z:number},view:Float32Array|null,shown:ArrayLike<number>|null,steps:readonly number[],into:readonly Into[]){
 for(const t of into)t.n=0;const B=from.ball,far=steps.map(d=>d*d),most=far[far.length-1];
 for(let i=0;i<from.n;i++){
  if(shown&&!shown[from.tile[i]])continue;const x=B[i*4],y=B[i*4+1],z=B[i*4+2],r=B[i*4+3],dx=x-eye.x,dy=y-eye.y,dz=z-eye.z,d=dx*dx+dy*dy+dz*dz;if(d>most)continue;
  if(view){let out=false;for(let k=0;k<24;k+=4)if(view[k]*x+view[k+1]*y+view[k+2]*z+view[k+3]<-r){out=true;break}if(out)continue}
  let l=0;while(d>far[l])l++;const to=into[l],n=to.n++;for(let k=0;k<16;k++)to.at[n*16+k]=from.at[i*16+k];if(to.tone)for(let k=0;k<3;k++)to.tone[n*3+k]=from.tone[i*3+k];
 }
}
/** A tree with every `keep`-th spray of leaves, each `grow` times as wide so the crown stays closed, and without its thinnest twigs. */
export function thinned(from:BufferGeometry,keep:number,grow:number,twig:number):BufferGeometry{
 const P=from.getAttribute('position'),L=from.getAttribute('leaf'),names=Object.keys(from.attributes),out=new Map(names.map(n=>[n,[] as number[]])),A=new Vector3(),X=new Vector3(),Y=new Vector3(),Z=new Vector3(),M=new Vector3();let sprays=0,leaves=0;
 for(let i=0;i<P.count;i++)if(L.getX(i)>.5){M.add(X.fromBufferAttribute(P,i));leaves++}M.divideScalar(leaves||1);
 const copy=(i:number,p?:Vector3)=>{for(const n of names){const a=from.getAttribute(n),to=out.get(n)!;if(n==='position'&&p)to.push(p.x,p.y,p.z);else for(let k=0;k<a.itemSize;k++)to.push(a.getComponent(i,k))}};
 for(let i=0;i<P.count;){
  if(L.getX(i)>.5){if(sprays++%keep===0){A.set(0,0,0);for(let k=0;k<6;k++)A.add(X.fromBufferAttribute(P,i+k));A.divideScalar(6);
   // A wider spray sits a little further in, so the crown keeps its edge.
   const half=X.fromBufferAttribute(P,i).distanceTo(A),out=Y.subVectors(A,M).length();Y.multiplyScalar(out?-Math.min(.5,(grow-1)*half*.72/out):0);for(let k=0;k<6;k++)copy(i+k,X.fromBufferAttribute(P,i+k).sub(A).multiplyScalar(grow).add(A).add(Y))}i+=6;continue}
  X.fromBufferAttribute(P,i);Y.fromBufferAttribute(P,i+1);Z.fromBufferAttribute(P,i+2);if(Math.min(X.distanceTo(Y),Y.distanceTo(Z),Z.distanceTo(X))>twig)for(let k=0;k<3;k++)copy(i+k);i+=3;
 }
 const g=new BufferGeometry();for(const n of names)g.setAttribute(n,new BufferAttribute(new Float32Array(out.get(n)!),from.getAttribute(n).itemSize));g.computeBoundingSphere();return g;
}
