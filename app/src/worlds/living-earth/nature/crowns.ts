// One draw call of camera-facing plant outlines, for everything too far away for its leaves.
import {BufferAttribute,InstancedBufferAttribute,InstancedBufferGeometry,Mesh,type Material} from 'three';
import {SORT,SPECIES_OF,topOf} from './species';
import type {Plant} from '../scatter';
export type Crowns={mesh:Mesh;most:number;begin:()=>void;/** False when full. */add:(p:Plant,swell?:number)=>boolean;end:()=>void;readonly count:number;dispose:()=>void};
export function crowns(material:Material,most:number):Crowns{
 const g=new InstancedBufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0]),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(12),3));g.setAttribute('uv',new BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));g.setIndex([0,1,2,0,2,3]);
 const seat=new InstancedBufferAttribute(new Float32Array(most*3),3),tree=new InstancedBufferAttribute(new Float32Array(most*4),4);g.setAttribute('seat',seat);g.setAttribute('tree',tree);g.instanceCount=0;const mesh=new Mesh(g,material);mesh.frustumCulled=false;let n=0;
 return{mesh,most,begin(){n=0},get count(){return n},add(p,swell=1){if(n>=most)return false;const s=SPECIES_OF[p.kind],tall=p.size*topOf(p.kind)*(.86+p.tone*.3)*(1+(swell-1)*.4);seat.setXYZ(n,p.x,p.y-.06*p.size,p.z);tree.setXYZW(n,p.size*topOf(p.kind)*s.wide*1.12*swell,tall*1.06,.8+p.tone*.4,SORT[p.kind]);n++;return true},
  end(){g.instanceCount=n;for(const a of[seat,tree]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}},dispose(){g.dispose()}};
}
