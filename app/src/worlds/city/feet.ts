// The light city's shadow under whoever moves: a soft dark shape that lies on the ground and points away from the sun. One thing to
// draw for everybody, instead of a second shadow light that asks every point of the picture. (After the note realism-performance-budgets.)
import {BufferAttribute,BufferGeometry,DataTexture,DoubleSide,LinearFilter,Mesh,MeshBasicMaterial} from 'three';
import {SUN} from './look';
import {ground} from './plan';
const MOST=18,NX=2,NZ=4,V=(NX+1)*(NZ+1),BACK=.42,WIDE=1.05,LONG=1.9;
/** Dark where the soles touch, and a body's shape that runs out away from the sun: in metres round the feet. */
function shape(){const w=32,h=64,d=new Uint8Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=(i/(w-1)-.5)*WIDE,a=j/(h-1)*LONG-BACK,edge=Math.min(1,Math.min(i,w-1-i)/4,Math.min(j,h-1-j)/4),touch=Math.exp(-((x/.21)**2+(a/.17)**2)),far=Math.max(0,a)/(LONG-BACK),body=a<-.1?0:Math.min(1,(a+.1)/.12)*.8*(1-far)**.8*Math.exp(-((x/(.17+.1*far))**2)*1.2),k=(j*w+i)*4;d[k]=d[k+1]=d[k+2]=255;d[k+3]=255*edge*(1-(1-touch*.85)*(1-body))}
 const t=new DataTexture(d,w,h);t.magFilter=t.minFilter=LinearFilter;t.needsUpdate=true;return t}
export class Feet{
 readonly mesh:Mesh;private map=shape();private at=new Float32Array(MOST*V*3);
 constructor(){const g=new BufferGeometry(),uv=new Float32Array(MOST*V*2),ix:number[]=[];for(let n=0;n<MOST;n++)for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const k=n*V+j*(NX+1)+i;uv[k*2]=i/NX;uv[k*2+1]=j/NZ;if(i<NX&&j<NZ)ix.push(k,k+NX+1,k+1,k+1,k+NX+1,k+NX+2)}
  g.setAttribute('position',new BufferAttribute(this.at,3));g.setAttribute('uv',new BufferAttribute(uv,2));g.setIndex(ix);
  this.mesh=new Mesh(g,new MeshBasicMaterial({map:this.map,color:'#17120c',transparent:true,opacity:.9,depthWrite:false,side:DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));this.mesh.frustumCulled=false;this.mesh.renderOrder=1.5}
 /** Where people stand now; `up`: how far above the ground (a jump), the shape grows faint. `dusk`: the sun is gone, only the touch of the feet stays. */
 lay(who:readonly{x:number;y:number;z:number}[],dusk:number){
  const l=Math.hypot(SUN.x,SUN.z),dx=-SUN.x/l,dz=-SUN.z/l,long=1-.5*dusk;let n=0;for(const p of who){if(n===MOST)break;const y0=ground(p.x,p.z,p.y),up=Math.max(0,p.y-y0),s=1/(1+up*1.4);if(up>5)continue;
   for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const a=(j/NZ*LONG-BACK)*long*s+up*.6,b=(i/NX-.5)*WIDE*s,x=p.x+dx*a-dz*b,z=p.z+dz*a+dx*b,k=(n*V+j*(NX+1)+i)*3,h=ground(x,z,y0+.4);this.at[k]=x;this.at[k+1]=(Math.abs(h-y0)<.5?h:y0)+.025;this.at[k+2]=z}n++}
  const g=this.mesh.geometry;g.setDrawRange(0,n*NX*NZ*6);g.attributes.position.needsUpdate=true;(this.mesh.material as MeshBasicMaterial).opacity=.9*(1-.5*dusk)}
 dispose(){this.map.dispose();this.mesh.geometry.dispose();(this.mesh.material as MeshBasicMaterial).dispose()}
}
