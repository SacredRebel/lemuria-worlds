// Shapes from code: tubes with changing thickness, joined into single meshes with painted vertices.
import * as THREE from 'three';
export type Paint=string|((t:number,a:number,p:THREE.Vector3)=>THREE.Color);
export const col=(c:string)=>new THREE.Color(c);
type P=[number,number,number];
/** What a shape is made of. It decides the relief and the shine litMaterial gives it; 'plain' (cloth, skin, leaves) gets neither. */
export type Made='plain'|'stone'|'shell'|'wood'|'metal';
const MADE:Record<Made,number>={plain:0,stone:1,shell:2,wood:3,metal:4};
/** The paints that always mean one substance. */
const BY_PAINT:Record<string,Made>={'#b7a9a4':'stone','#8d8389':'stone','#b9a79f':'stone','#d8c6b8':'stone','#f3ddcf':'shell','#f1e6d2':'shell','#e9b9a2':'shell','#c99f92':'shell','#8a5a44':'wood','#6a4236':'wood','#a9694c':'wood','#8f5f4a':'wood','#d8a552':'metal','#59636b':'metal','#6b757c':'metal','#b97468':'metal'};
export function madeOf(g:THREE.BufferGeometry,m:Made){g.setAttribute('made',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(MADE[m]),1));return g}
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
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colr,3));g.setIndex(idx);g.computeVertexNormals();const known=typeof paint==='string'&&BY_PAINT[paint];return known?madeOf(g,known):g;
}
/** Any three.js shape, painted one colour and ready to join. */
export function solid(g:THREE.BufferGeometry,paint:string,at?:{p?:P;r?:P;s?:P|number}){
 if(at){const s=at.s??1;g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(at.p??[0,0,0])),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(at.r??[0,0,0]))),typeof s==='number'?new THREE.Vector3(s,s,s):new THREE.Vector3(...s)))}
 const c=col(paint),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);
 g.setAttribute('color',new THREE.BufferAttribute(a,3));const known=BY_PAINT[paint];return known?madeOf(g,known):g;
}
export const moved=(g:THREE.BufferGeometry,x:number,y:number,z:number,yaw=0,s=1)=>g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw),new THREE.Vector3(s,s,s)));
/** Joins painted shapes into one mesh. `sway` is an optional per-shape wind weight; `made` is the substance of the shapes that do not say. */
export function join(list:(THREE.BufferGeometry|[THREE.BufferGeometry,number])[],made:Made='plain'){
 let nv=0,ni=0;const all=list.map(e=>Array.isArray(e)?e:[e,0] as [THREE.BufferGeometry,number]);
 for(const[g]of all){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
 const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),W=new Float32Array(nv),M=new Float32Array(nv).fill(MADE[made]),I=new Uint32Array(ni);let v=0,i=0;
 for(const[g,w]of all){
  const n=g.attributes.position.count;if(!g.attributes.normal)g.computeVertexNormals();
  P.set(g.attributes.position.array as Float32Array,v*3);N.set(g.attributes.normal.array as Float32Array,v*3);C.set(g.attributes.color.array as Float32Array,v*3);
  if(g.attributes.sway)W.set(g.attributes.sway.array as Float32Array,v);else W.fill(w,v,v+n);if(g.attributes.made)M.set(g.attributes.made.array as Float32Array,v);
  if(g.index)for(let k=0;k<g.index.count;k++)I[i++]=g.index.getX(k)+v;else for(let k=0;k<n;k++)I[i++]=k+v;
  v+=n;g.dispose();
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('sway',new THREE.BufferAttribute(W,1));if(M.some(x=>x>0))g.setAttribute('made',new THREE.BufferAttribute(M,1));g.setIndex(new THREE.BufferAttribute(I,1));return g;
}

// ---- Shared shading: light through moving water on everything outdoors, and wind on anything with a sway weight.
export const U={time:{value:0},wind:{value:1},water:{value:1},cam:{value:new THREE.Vector3()},/** 1 with surface relief, 0 without (weak machines). */fine:{value:1}};
/** Bright wandering lines where three bent wave sets meet. */
export const WATER=`float seaLines(vec2 p,float t){float o=0.;for(int i=0;i<2;i++){float k=float(i);vec2 q=p*(1.+k*.73)+vec2(t*.21,-t*.17)*(1.+k);
q+=.62*vec2(sin(q.y*1.31+t*.7+k),cos(q.x*1.17-t*.6));q+=.31*vec2(sin(q.y*2.7-t*.9),cos(q.x*2.3+t*.8+k));
float s=sin(q.x*1.2+q.y*.5)+sin(q.y*1.35-q.x*.45+1.7)+sin((q.x+q.y)*.85+t*.4);o+=pow(1.-min(1.,abs(s)*.62),5.);}return o*.5;}`;
/** Surface relief in metres, from the place on the object, so nothing is stretched and no picture is loaded: bedded stone with pits and
 * hairline cracks, shell with growth ridges 0.24 m apart, wood with its year rings cut open, beaten metal, sand in ripples. */
const RELIEF=`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
/** x: height in metres; y: how dark the hollow is, 0 to 1; z: shine; w: a second colour (rust green on metal, rose on shell). */
vec4 relief(float made,vec3 p,float px){
 float fine=1.-smoothstep(.006,.03,px),mid=1.-smoothstep(.018,.075,px);
 if(made<1.5){float w=vn(p*1.3),b=sin((p.y+w*.5)*17.),g=fine>0.?vn(p*38.):.5,k=abs(vn(p*2.1+7.)-.5),cr=(1.-smoothstep(0.,.007+px*.5,k))*smoothstep(.45,.7,vn(p*.8+3.))*mid,pit=smoothstep(.8,.95,vn(p*13.))*mid;return vec4(.007*b*mid+.0035*g*fine-.009*cr-.006*pit,.55*cr+.45*pit+.12*(1.-g)*fine+.1*(1.-b),.1,0.);}
 if(made<2.5){float w=vn(p*.7),y=(p.y+w*.9)/.24,r=abs(fract(y)-.5)*2.,s=sin(y*37.7+vn(p*5.)*3.);return vec4((.02*r*r+.0012*s*fine)*mid,(.3*(1.-smoothstep(0.,.3,r))+.06*s*fine)*mid,.55,vn(p*.45+3.));}
 if(made<3.5){float n=vn(p*vec3(2.6,1.1,2.6)),r=sin((n*9.+vn(p*7.)*.9)*6.283),g=fine>0.?vn(p*vec3(70.,9.,70.)):.5;return vec4((.0022*r+.0016*g)*mid,(.28*(.5-.5*r)+.22*(1.-g)*fine)*mid,.14,0.);}
 float d=vn(p*16.),v=smoothstep(.52,.72,vn(p*3.1+5.)+.18*vn(p*21.));return vec4((.004*d+.002*v)*mid,.2*(1.-d)*mid,mix(1.,.12,v),v);}
/** Ripples 0.19 m apart that wander and fork, and the grain of the sand close by. */
float sandAt(vec2 p,float px){float a=vn(vec3(p*.35,1.)),b=vn(vec3(p*.9,4.)),s=sin((p.x*.94+p.y*.34+a*2.6+b*.7)*33.),amp=smoothstep(.3,.62,vn(vec3(p*.16,9.)))*(1.-smoothstep(.02,.09,px));return .011*amp*(s+.25*sin(s*1.5+1.))+.0016*vn(vec3(p*95.,2.))*(1.-smoothstep(.003,.012,px));}
vec3 bumped(vec3 n,vec3 at,float h,float face){vec3 a=dFdx(at),b=dFdy(at),r1=cross(b,n),r2=cross(n,a);float d=dot(a,r1)*face;vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*n-g);}`;
export function litMaterial({water=true,sway=false,side=THREE.FrontSide,ground=false}:{water?:boolean;sway?:boolean;side?:THREE.Side;ground?:boolean}={}){
 const m=new THREE.MeshLambertMaterial({vertexColors:true,side});
 m.onBeforeCompile=s=>{
  s.uniforms.uTime=U.time;s.uniforms.uWind=U.wind;s.uniforms.uWater=U.water;s.uniforms.uFine=U.fine;
  s.vertexShader='uniform float uTime,uWind;attribute float sway,made;varying vec3 vSea,vRaw;varying float vMade;\n'+s.vertexShader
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
vSea=(modelMatrix*sea).xyz;vRaw=position;vMade=made;`);
  s.fragmentShader='uniform float uTime,uWater,uFine;varying vec3 vSea,vRaw;varying float vMade;\n'+WATER+'\n'+RELIEF+'\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
${ground?`float rip=sin(vSea.x*2.1+sin(vSea.z*.55)*1.8+sin(vSea.x*.31)*2.)*.5+.5;float near=1.-smoothstep(10.,70.,length(vViewPosition));
diffuseColor.rgb*=1.-.1*rip*near+.05*sin(vSea.x*.23+sin(vSea.z*.19)*2.);`:''}
float px=max(length(dFdx(vRaw)),length(dFdy(vRaw)));vec4 rel=vec4(0.);/* derivatives are taken outside the branches */
${ground?'if(uFine>.5&&px<.09){rel.x=sandAt(vRaw.xz,px);diffuseColor.rgb*=1.+rel.x*7.;}':`if(uFine>.5&&vMade>.5&&px<.14){rel=relief(vMade,vRaw,px);diffuseColor.rgb*=1.-.8*rel.y;
if(vMade>3.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.36,.31),rel.w*.55);else if(vMade>1.5&&vMade<2.5)diffuseColor.rgb*=mix(vec3(.97,1.,1.02),vec3(1.05,.95,.92),rel.w);}`}`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(uFine>.5)normal=bumped(normal,-vViewPosition,rel.x,gl_FrontFacing?1.:-1.);`)
   .replace('#include <opaque_fragment>',`
#if NUM_DIR_LIGHTS>0
/* Shine: the sun's own light as it arrives here, shadow included, narrowed round the mirror direction. Shell adds a film of colour at a slant. */
if(rel.z>0.){vec3 eyeward=normalize(vViewPosition),lit=reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.05));float nh=max(0.,dot(normal,normalize(directionalLights[0].direction+eyeward))),slant=pow(1.-max(0.,dot(normal,eyeward)),3.);
vec3 tint=vMade>3.5?diffuseColor.rgb*1.6:vec3(1.);outgoingLight+=lit*tint*rel.z*(vMade>3.5?1.5*pow(nh,38.):.5*pow(nh,26.));if(vMade>1.5&&vMade<2.5)outgoingLight+=reflectedLight.indirectDiffuse*slant*(.5+.5*cos(6.283*(slant*1.4+rel.w*2.+vec3(0.,.33,.67))))*.5;}
#endif
${water?'float far1=1.-smoothstep(40.,190.,length(vViewPosition));outgoingLight+=diffuseColor.rgb*vec3(1.,.93,.78)*seaLines(vSea.xz*.42+vSea.y*vec2(.37,.29),uTime)*uWater*(.25+.75*far1);':''}
#include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=>[water,sway,ground].join();return m;
}
export const glowMaterial=(c:string,side:THREE.Side=THREE.FrontSide)=>new THREE.MeshBasicMaterial({color:c,side,toneMapped:false});
