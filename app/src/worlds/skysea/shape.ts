// Shapes from code: tubes with changing thickness, joined into single meshes with painted vertices.
import * as THREE from 'three';
export type Paint=string|((t:number,a:number,p:THREE.Vector3)=>THREE.Color);
export const col=(c:string)=>new THREE.Color(c);
type P=[number,number,number];
type LoftOptions={sides?:number;steps?:number;up?:P;paint?:Paint;ripple?:(t:number,a:number)=>number};
/** A smooth tube through `points`; each radius is one number or [sideways, up]. Ends close when the radius is 0. */
export function loft(points:P[],radii:(number|[number,number])[],{sides=10,steps=points.length*3,up=[0,1,0],paint='#ffffff',ripple}:LoftOptions={}){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),false,'centripetal'),n=points.length-1,U=new THREE.Vector3(...up);
 const pos:number[]=[],colr:number[]=[],idx:number[]=[],c=new THREE.Vector3(),T=new THREE.Vector3(),S=new THREE.Vector3(),N=new THREE.Vector3(),v=new THREE.Vector3(),flat=typeof paint==='string'?col(paint):null;
 for(let i=0;i<=steps;i++){
  const t=i/steps,q=t*n,k=Math.min(n-1,Math.floor(q)),f=q-k,s=f*f*(3-2*f),ra=radii[k],rb=radii[k+1],at=(r:number|[number,number],j:0|1)=>typeof r==='number'?r:r[j];
  curve.getPoint(t,c);curve.getTangent(t,T);S.crossVectors(U,T);if(S.lengthSq()<1e-5)S.set(1,0,0);S.normalize();N.crossVectors(T,S);
  for(let j=0;j<sides;j++){
   const a=j/sides*Math.PI*2,w=ripple?ripple(t,a):1,rx=(at(ra,0)+(at(rb,0)-at(ra,0))*s)*w,ry=(at(ra,1)+(at(rb,1)-at(ra,1))*s)*w;
   v.copy(c).addScaledVector(S,Math.cos(a)*rx).addScaledVector(N,Math.sin(a)*ry);pos.push(v.x,v.y,v.z);
   const p=flat??(paint as Exclude<Paint,string>)(t,a,v);colr.push(p.r,p.g,p.b);
   if(i<steps){const A=i*sides+j,B=i*sides+(j+1)%sides;idx.push(A,B,A+sides,B,B+sides,A+sides)}
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colr,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
/** Any three.js shape, painted one colour and ready to join. */
export function solid(g:THREE.BufferGeometry,paint:string,at?:{p?:P;r?:P;s?:P|number}){
 if(at){const s=at.s??1;g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(at.p??[0,0,0])),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(at.r??[0,0,0]))),typeof s==='number'?new THREE.Vector3(s,s,s):new THREE.Vector3(...s)))}
 const c=col(paint),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);
 g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;
}
export const moved=(g:THREE.BufferGeometry,x:number,y:number,z:number,yaw=0,s=1)=>g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw),new THREE.Vector3(s,s,s)));
/** Joins painted shapes into one mesh. `sway` is an optional per-shape wind weight. */
export function join(list:(THREE.BufferGeometry|[THREE.BufferGeometry,number])[]){
 let nv=0,ni=0;const all=list.map(e=>Array.isArray(e)?e:[e,0] as [THREE.BufferGeometry,number]);
 for(const[g]of all){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
 const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),W=new Float32Array(nv),I=new Uint32Array(ni);let v=0,i=0;
 for(const[g,w]of all){
  const n=g.attributes.position.count;if(!g.attributes.normal)g.computeVertexNormals();
  P.set(g.attributes.position.array as Float32Array,v*3);N.set(g.attributes.normal.array as Float32Array,v*3);C.set(g.attributes.color.array as Float32Array,v*3);
  if(g.attributes.sway)W.set(g.attributes.sway.array as Float32Array,v);else W.fill(w,v,v+n);
  if(g.index)for(let k=0;k<g.index.count;k++)I[i++]=g.index.getX(k)+v;else for(let k=0;k<n;k++)I[i++]=k+v;
  v+=n;g.dispose();
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('sway',new THREE.BufferAttribute(W,1));g.setIndex(new THREE.BufferAttribute(I,1));return g;
}

// ---- Shared shading: light through moving water on everything outdoors, and wind on anything with a sway weight.
export const U={time:{value:0},wind:{value:1},water:{value:1},cam:{value:new THREE.Vector3()}};
/** Bright wandering lines where three bent wave sets meet. */
export const WATER=`float seaLines(vec2 p,float t){float o=0.;for(int i=0;i<2;i++){float k=float(i);vec2 q=p*(1.+k*.73)+vec2(t*.21,-t*.17)*(1.+k);
q+=.62*vec2(sin(q.y*1.31+t*.7+k),cos(q.x*1.17-t*.6));q+=.31*vec2(sin(q.y*2.7-t*.9),cos(q.x*2.3+t*.8+k));
float s=sin(q.x*1.2+q.y*.5)+sin(q.y*1.35-q.x*.45+1.7)+sin((q.x+q.y)*.85+t*.4);o+=pow(1.-min(1.,abs(s)*.62),5.);}return o*.5;}`;
export function litMaterial({water=true,sway=false,side=THREE.FrontSide,ground=false}:{water?:boolean;sway?:boolean;side?:THREE.Side;ground?:boolean}={}){
 const m=new THREE.MeshLambertMaterial({vertexColors:true,side});
 m.onBeforeCompile=s=>{
  s.uniforms.uTime=U.time;s.uniforms.uWind=U.wind;s.uniforms.uWater=U.water;
  s.vertexShader='uniform float uTime,uWind;attribute float sway;varying vec3 vSea;\n'+s.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
${sway?`vec3 root=vec3(0.);
#ifdef USE_INSTANCING
root=instanceMatrix[3].xyz;
#endif
float gust=sin(uTime*1.1+root.x*.07+root.z*.05)+.5*sin(uTime*2.3+position.y+root.x*.3);
transformed.xz+=vec2(.8,.45)*gust*sway*uWind*.16;transformed.y+=sin(uTime*2.9+position.x*2.+position.z*1.7+root.z)*sway*uWind*.05;`:''}`)
   .replace('#include <project_vertex>',`#include <project_vertex>
vec4 sea=vec4(transformed,1.);
#ifdef USE_INSTANCING
sea=instanceMatrix*sea;
#endif
vSea=(modelMatrix*sea).xyz;`);
  s.fragmentShader='uniform float uTime,uWater;varying vec3 vSea;\n'+WATER+'\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
${ground?`float rip=sin(vSea.x*2.1+sin(vSea.z*.55)*1.8+sin(vSea.x*.31)*2.)*.5+.5;float near=1.-smoothstep(10.,70.,length(vViewPosition));
diffuseColor.rgb*=1.-.1*rip*near+.05*sin(vSea.x*.23+sin(vSea.z*.19)*2.);`:''}`)
   .replace('#include <opaque_fragment>',`${water?'float far1=1.-smoothstep(40.,190.,length(vViewPosition));outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.78)*seaLines(vSea.xz*.42+vSea.y*vec2(.37,.29),uTime)*uWater*(.25+.75*far1);':''}
#include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>[water,sway,ground].join();return m;
}
export const glowMaterial=(c:string,side:THREE.Side=THREE.FrontSide)=>new THREE.MeshBasicMaterial({color:c,side,toneMapped:false});
