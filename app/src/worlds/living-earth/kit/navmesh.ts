// A walking mesh for three-pathfinding, cut from the real ground: a grid of cells laid on the terrain height, with
// every cell dropped that touches something blocked (a building's footprint, a tree trunk, a steep bank).
// Pure maths on a BufferGeometry: no React, no scene.
import {BufferAttribute,BufferGeometry} from 'three';

export type NavInput={cx:number;cz:number;half:number;cell:number;height:(x:number,z:number)=>number;blocked:(x:number,z:number)=>boolean;
 /** Rise over run a cell may have at most (default 0.7, about 35°). */steep?:number};

/** Indexed triangles, normals up, sharing the grid's vertices so the cells join into one walkable surface. */
export function navGeometry(o:NavInput):BufferGeometry{
 const n=Math.round(2*o.half/o.cell),x0=o.cx-o.half,z0=o.cz-o.half,w=n+1,steep=(o.steep??.7)*o.cell;
 const pos=new Float32Array(w*w*3),open=new Uint8Array(w*w);
 for(let r=0;r<=n;r++)for(let c=0;c<=n;c++){const i=r*w+c,x=x0+c*o.cell,z=z0+r*o.cell;pos[i*3]=x;pos[i*3+1]=o.height(x,z);pos[i*3+2]=z;open[i]=o.blocked(x,z)?0:1}
 const index:number[]=[];
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){
  const a=r*w+c,b=a+1,d=a+w,e=d+1;
  if(!open[a]||!open[b]||!open[d]||!open[e]||o.blocked(x0+(c+.5)*o.cell,z0+(r+.5)*o.cell))continue;
  const ys=[pos[a*3+1],pos[b*3+1],pos[d*3+1],pos[e*3+1]];if(Math.max(...ys)-Math.min(...ys)>steep)continue;
  index.push(a,d,b,b,d,e);// counter-clockwise seen from above
 }
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(pos,3));g.setIndex(index);return g;
}
