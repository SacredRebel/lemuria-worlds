// Sky, far mountains, the lake and its falls, and the small lights that drift: the city's sky, water and falling water, laid out for the island.
import {AdditiveBlending,BufferAttribute,BufferGeometry,CircleGeometry,DoubleSide,Group,Mesh,MeshBasicMaterial,MeshLambertMaterial,PlaneGeometry,Points,PointsMaterial,RingGeometry,SphereGeometry,type Object3D} from 'three';
import {fallMaterial,glowMaterial,picture,puff,skyMaterial,waterMaterial} from '../city/look';
import {chance} from './draw';
import {BAND,lumps,QUIET,rock,SUMMIT,THINGS,Z} from './land';

/** The lake's level: under the jetty, over the island's foot. */
export const LAKE=.35;
const attr=(g:BufferGeometry,name:string,data:number[],size:number)=>g.setAttribute(name,new BufferAttribute(new Float32Array(data),size));

export function heaven(){const m=new Mesh(new SphereGeometry(880,32,16),skyMaterial());m.frustumCulled=false;m.renderOrder=1;return m}

/** Three ranges of mountains, each further one paler in the air. */
export function ranges(light:boolean){
 const all=new Group(),m=new MeshLambertMaterial({vertexColors:true,map:picture('stone'),fog:false}),seg=light?84:180,rows=light?5:12;
 // The land beyond the lake, so that no water and no gap shows between the ranges.
 const land=new Mesh(new RingGeometry(208,700,64,1).rotateX(-Math.PI/2),new MeshLambertMaterial({color:'#5d7078',fog:false}));land.position.y=LAKE-.15;all.add(land);
 // The haze is painted in: each range further off is bluer and paler.
 for(const[R,wide,high,seed,haze]of[[210,70,26,1,.22],[330,110,66,5,.45],[500,150,130,11,.66]]){
  const p:number[]=[],c:number[]=[],uv:number[]=[],ix:number[]=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=seg;i++){const a=(i%seg)/seg*6.2832,v=j/rows,r=R+wide*v,x=r*Math.sin(a),z=r*Math.cos(a);
   const ridge=1-Math.abs(lumps(x*.011+seed,z*.011)),jag=1-Math.abs(lumps(x*.04,z*.04+seed)),k=Math.sin(Math.min(1,v*1.3)*1.5708)*(1-.5*Math.max(0,v-.75)*4);
   const y=high*k*(.15+ridge*ridge*.9+jag*jag*.22+.25*Math.max(0,lumps(a*3+seed,seed)))-1;p.push(x,y,z);uv.push(i/seg*Math.round(R/14),y/26+v*2);
   const t=y/high,wood=[.10,.17,.12],stone=[.24,.25,.28],snow=[.9,.88,.9],q=Math.min(1,Math.max(0,(t-.18)*3)),s=Math.min(1,Math.max(0,(t-.62+lumps(x*.05,z*.05)*.14)*6));
   c.push(...[0,1,2].map(e=>((wood[e]*(1-q)+stone[e]*q)*(1-s)+snow[e]*s)*(1-haze)*.9+[.27,.38,.56][e]*haze))}
  for(let j=0;j<rows;j++)for(let i=0;i<seg;i++){const k=j*(seg+1)+i;ix.push(k,k+seg+1,k+1,k+1,k+seg+1,k+seg+2)}
  const g=new BufferGeometry();attr(g,'position',p,3);attr(g,'color',c,3);attr(g,'uv',uv,2);g.setIndex(ix);g.computeVertexNormals();all.add(new Mesh(g,m))}
 return all;
}

/** The lake: the city's water, shallow and foaming where the rock comes up under it. */
export function lake(){
 const radii=[0,14,24,31,37,41,44,47,50,53,56,60,65,72,82,98,130,175,214],seg=96,p:number[]=[],uv:number[]=[],flow:number[]=[],ix:number[]=[];
 for(const r of radii)for(let i=0;i<=seg;i++){const a=i/seg*6.2832,x=r*Math.sin(a),z=r*Math.cos(a)+4,depth=Math.abs(x)<70&&Math.abs(z)<75?LAKE-rock(x,z):6;p.push(x,LAKE,z);uv.push(x/20,z/20);flow.push(.16,.09,Math.min(1,Math.max(0,depth/4)))}
 for(let j=0;j<radii.length-1;j++)for(let i=0;i<seg;i++){const k=j*(seg+1)+i;ix.push(k,k+seg+1,k+1,k+1,k+seg+1,k+seg+2)}
 const g=new BufferGeometry();attr(g,'position',p,3);attr(g,'uv',uv,2);attr(g,'flow',flow,3);g.setIndex(ix);
 const water=waterMaterial();water.fragmentShader=water.fragmentShader.replace('mix(.80,.97,smoothstep(.0,.5,edge))','mix(.36,.52,smoothstep(.0,.5,edge))+fr*.35');water.depthWrite=false;
 const mesh=new Mesh(g,water);mesh.renderOrder=2;
 const bed=new Mesh(new CircleGeometry(640,32).rotateX(-Math.PI/2),new MeshBasicMaterial({color:'#27505e',fog:false}));bed.position.y=-80;
 return[mesh,bed] as Object3D[];
}
/** The same things again, upside down under the water: the island's own reflection. */
export const mirrored=(meshes:Mesh[])=>meshes.map(o=>{const m=new Mesh(o.geometry,o.material);m.scale.y=-1;m.position.y=2*LAKE;return m});

/** Water that comes out of the rock under the first bend and falls into the lake, with spray at its foot. */
export function falls(){
 const p:number[]=[],uv:number[]=[],ix:number[]=[],spray:Mesh[]=[],mist=new MeshBasicMaterial({map:puff(),color:'#eef6fa',transparent:true,opacity:.55,depthWrite:false,side:DoubleSide});
 for(const[x,top,wide]of[[9,6.6,3.4],[15.5,8.4,1.7]]){
  const o=p.length/3,n=14,front=(X:number,y:number)=>{let z=Z(0)+BAND+.2;while(z<70&&rock(X,z)>y-.2)z+=.15;return z};let out=0;
  for(let j=0;j<=n;j++){const v=j/n,y=top-(top-LAKE)*v,w=wide*(.6+.55*v);out=Math.max(out+.02,front(x,y)+.3);for(let i=0;i<=3;i++){const t=i/3-.5;p.push(x+t*w,y,out-.5*t*t);uv.push(i/3,1-v)}}
  for(let j=0;j<n;j++)for(let i=0;i<3;i++){const k=o+j*4+i;ix.push(k,k+4,k+1,k+1,k+4,k+5)}
  for(const[dx,dy,s]of[[-.6,.3,2.2],[.8,.5,1.7],[.1,1,1.4]]){const q=new Mesh(new PlaneGeometry(s*1.6,s),mist);q.position.set(x+dx*wide*.5,LAKE+dy,out+.5);spray.push(q)}
 }
 const g=new BufferGeometry();attr(g,'position',p,3);attr(g,'uv',uv,2);g.setIndex(ix);
 const sheet=new Mesh(g,fallMaterial());sheet.renderOrder=3;return[sheet,...spray];
}

/** Fireflies round the old tree: warm sparks that wander. */
export function fireflies(many:number){
 const r=chance(151),home:number[]=[];for(let i=0;i<many;i++){const a=r()*6.283,d=1+r()*5.5;home.push(THINGS.tree.x+Math.cos(a)*d,SUMMIT+.4+r()*3.6,THINGS.tree.z+Math.sin(a)*d)}
 const g=new BufferGeometry();attr(g,'position',home,3);
 const dots=new Points(g,new PointsMaterial({map:puff(),color:'#ffd77a',size:.2,transparent:true,depthWrite:false,blending:AdditiveBlending,toneMapped:false}));dots.frustumCulled=false;
 return{dots,drift(t:number){const p=g.getAttribute('position') as BufferAttribute;for(let i=0;i<many;i++)p.setXYZ(i,home[i*3]+Math.sin(t*.31+i*2.1)*.6,home[i*3+1]+Math.sin(t*.57+i)*.35,home[i*3+2]+Math.cos(t*.27+i*1.3)*.6);p.needsUpdate=true}};
}
/** Morning through the quiet hall's round window: a shaft of light and where it lands. */
export function windowLight(){
 const x=QUIET.at,y=SUMMIT+2.2,z=QUIET.z0+.5,land=2.9,shaft=glowMaterial('#ffdfae',.26);shaft.side=DoubleSide;
 const patch=new Mesh(new PlaneGeometry(2.6,3).rotateX(-Math.PI/2),glowMaterial('#ffd291',.95));patch.position.set(x+.5,SUMMIT+.13,z+land);
 const tilt=Math.atan2(land,y-SUMMIT),long=Math.hypot(land,y-SUMMIT);
 const beams=[0,1].map(i=>{const g=new PlaneGeometry(1.7,long*1.5);if(i)g.rotateY(Math.PI/2);const m=new Mesh(g,shaft);m.position.set(x+.25,(y+SUMMIT)/2,z+land/2);m.rotation.x=-tilt;return m});
 return[patch,...beams];
}
