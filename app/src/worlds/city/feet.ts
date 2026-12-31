// The light city's shadow under whoever moves: a soft dark shape that lies on the ground and points away from the sun. One thing to
// draw for everybody, instead of a second shadow light that asks every point of the picture. (After the note realism-performance-budgets.)
import {BufferAttribute,BufferGeometry,Mesh,MeshBasicMaterial} from 'three';
import {puff,SUN} from './look';
import {ground} from './plan';
const MOST=18,NX=2,NZ=4,V=(NX+1)*(NZ+1);
export class Feet{
 readonly mesh:Mesh;private at=new Float32Array(MOST*V*3);
 constructor(){const g=new BufferGeometry(),uv=new Float32Array(MOST*V*2),ix:number[]=[];for(let n=0;n<MOST;n++)for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const k=n*V+j*(NX+1)+i;uv[k*2]=i/NX;uv[k*2+1]=j/NZ;if(i<NX&&j<NZ)ix.push(k,k+NX+1,k+1,k+1,k+NX+1,k+NX+2)}
  g.setAttribute('position',new BufferAttribute(this.at,3));g.setAttribute('uv',new BufferAttribute(uv,2));g.setIndex(ix);
  this.mesh=new Mesh(g,new MeshBasicMaterial({map:puff(),color:'#17120c',transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));this.mesh.frustumCulled=false;this.mesh.renderOrder=1.5}
 /** Where people stand now; `up`: how far above the ground (a jump), the shape grows faint. `dusk`: the sun is gone, only the touch of the feet stays. */
 lay(who:readonly{x:number;y:number;z:number}[],dusk:number){
  const l=Math.hypot(SUN.x,SUN.z),dx=-SUN.x/l,dz=-SUN.z/l,long=1.55*(1-.55*dusk);let n=0;for(const p of who){if(n===MOST)break;const y0=ground(p.x,p.z,p.y),up=Math.max(0,p.y-y0),s=1/(1+up*1.4);if(up>5)continue;
   for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const a=(-.32+j/NZ*long)*s+up*.6,b=(i/NX-.5)*1.05*s,x=p.x+dx*a-dz*b,z=p.z+dz*a+dx*b,k=(n*V+j*(NX+1)+i)*3,h=ground(x,z,y0+.4);this.at[k]=x;this.at[k+1]=(Math.abs(h-y0)<.5?h:y0)+.025;this.at[k+2]=z}n++}
  const g=this.mesh.geometry;g.setDrawRange(0,n*NX*NZ*6);g.attributes.position.needsUpdate=true;(this.mesh.material as MeshBasicMaterial).opacity=.8*(1-.5*dusk)}
 dispose(){this.mesh.geometry.dispose();(this.mesh.material as MeshBasicMaterial).dispose()}
}
