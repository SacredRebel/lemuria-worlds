// The ground, coral trees and sea grass.
import * as THREE from 'three';
import {CELLS,COLOURS,EDGE,HALF,Land,clamp,ease,meadow,mix,noise,plantTrees,rng,type Tree} from './plan';
import {U,WATER,col,join,litMaterial,loft,solid} from './shape';

export function buildGround(land:Land){
 const group=new THREE.Group(),mat=litMaterial({ground:true}),n=land.n,N=8,span=CELLS/N;
 const sand=col(COLOURS.ground),pale=col('#f3e2c2'),grass=col('#7fa58a'),deep=col('#4f8a80'),rock=col('#a98a86'),c=new THREE.Color();
 for(let tz=0;tz<N;tz++)for(let tx=0;tx<N;tx++){
  const m=span+1,pos=new Float32Array(m*m*3),colr=new Float32Array(m*m*3),nor=new Float32Array(m*m*3),idx:number[]=[];let any=false;
  for(let k=0;k<m;k++)for(let i=0;i<m;i++){
   const gx=tx*span+i,gz=tz*span+k,x=gx*land.cell-HALF,z=gz*land.cell-HALF,y=land.data[gz*n+gx],q=k*m+i;
   if(Math.hypot(x,z)<EDGE+26)any=true;
   const h=(a:number,b:number)=>land.data[clamp(gz+b,0,CELLS)*n+clamp(gx+a,0,CELLS)],nx=h(-1,0)-h(1,0),nz=h(0,-1)-h(0,1),l=Math.hypot(nx,2*land.cell,nz);
   pos.set([x,y,z],q*3);nor.set([nx/l,2*land.cell/l,nz/l],q*3);
   const g=meadow(x,z),steep=ease(.12,.34,1-2*land.cell/l);
   c.copy(sand).lerp(pale,ease(2,14,y)*.6+.2*noise(x/9,z/9)).lerp(grass,g*.62).lerp(deep,g*.3*ease(0,.6,noise(x/23+4,z/23))).lerp(rock,steep*.8);
   colr.set([c.r,c.g,c.b],q*3);
   if(i<span&&k<span)idx.push(q,q+m,q+1,q+1,q+m,q+m+1);
  }
  if(!any)continue;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('color',new THREE.BufferAttribute(colr,3));g.setIndex(idx);
  const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=true;group.add(mesh);
 }
 return group;
}

/** Heights and grass cover as a texture, so the grass can find the ground on the graphics card. */
function landTexture(land:Land){
 const n=land.n,d=new Uint16Array(n*n*4),h=THREE.DataUtils.toHalfFloat;
 for(let k=0;k<n;k++)for(let i=0;i<n;i++){const q=k*n+i,x=i*land.cell-HALF,z=k*land.cell-HALF;d[q*4]=h(land.data[q]);d[q*4+1]=h(meadow(x,z));d[q*4+3]=h(1)}
 const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
/** One patch of grass that follows the player: each tuft wraps around to the far side as you move. */
export function buildGrass(land:Land,most=15000){
 const pos:number[]=[],idx:number[]=[],r=rng(5),size=64;
 for(let b=0;b<4;b++){const a=b*1.7,x=Math.cos(b*2.4)*.16,z=Math.sin(b*2.4)*.16,h=.75+.25*((b*7)%4)/3,w=.024,q=pos.length/3;
  pos.push(x-Math.cos(a)*w,0,z-Math.sin(a)*w,x+Math.cos(a)*w,0,z+Math.sin(a)*w,x-Math.cos(a)*w*.7+.03,h*.55,z,x+Math.cos(a)*w*.7+.03,h*.55,z,x+.12*Math.cos(b*3),h,z+.12*Math.sin(b*3));
  idx.push(q,q+1,q+2,q+1,q+3,q+2,q+2,q+3,q+4)}
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);
 const seed=new Float32Array(most*4);for(let i=0;i<most;i++)seed.set([r()*size,r()*size,r(),r()],i*4);
 g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));g.instanceCount=most;
 const uniforms={...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),uLand:{value:landTexture(land)},uLight:{value:new THREE.Color()},uShade:{value:new THREE.Color()},uTime:U.time,uWind:U.wind,uWater:U.water,uCam:U.cam,uFeet:{value:new THREE.Vector3()}};
 const m=new THREE.ShaderMaterial({uniforms,fog:true,side:THREE.DoubleSide,vertexShader:`
attribute vec4 seed;uniform sampler2D uLand;uniform float uTime,uWind;uniform vec3 uCam,uFeet;varying vec3 vC;varying vec3 vW;varying float vH;
#include <fog_pars_vertex>
void main(){const float S=${size.toFixed(1)};vec2 at=mod(seed.xy-uCam.xz,S)-S*.5+uCam.xz;
vec4 l=texture2D(uLand,((at+${HALF.toFixed(1)})/${(HALF*2).toFixed(1)}*${CELLS.toFixed(1)}+.5)/${(CELLS+1).toFixed(1)});
float d=length(at-uCam.xz),keep=step(seed.z*.9+.06,l.g)*(1.-smoothstep(S*.36,S*.5,d));
float s=(.45+seed.w*.75)*keep,a=seed.w*40.;vec3 p=position;p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;p*=vec3(1.+seed.z,1.,1.+seed.z)*s;
float bend=position.y*position.y*s;p.xz+=vec2(.8,.45)*(sin(uTime*1.4+at.x*.22+at.y*.13)*.5+.35+.25*sin(uTime*3.1+at.x*1.1))*bend*.42*uWind;
vec2 off=at-uFeet.xz;float push=1.-smoothstep(.3,1.5,length(off));p.xz+=normalize(off+.001)*push*bend*.9;p.y*=1.-push*.45;
vec4 w=vec4(at.x+p.x,l.r-.09+p.y,at.y+p.z,1.);vW=w.xyz;vH=position.y;vC=mix(vec3(.62,.55,.4),mix(vec3(.3,.56,.48),vec3(.42,.66,.5),seed.w),smoothstep(0.,.35,position.y));vC=mix(vC,mix(vec3(.78,.84,.56),vec3(1.,.62,.52),step(.72,seed.z)),smoothstep(.4,1.,position.y)*.85);
vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,fragmentShader:`uniform vec3 uLight,uShade;uniform float uTime,uWater;varying vec3 vC;varying vec3 vW;varying float vH;
#include <common>
#include <fog_pars_fragment>
${WATER}
void main(){vec3 c=vC*(uShade+uLight*(.35+.65*vH)+vec3(1.,.93,.78)*seaLines(vW.xz*.42+vW.y*.11,uTime)*uWater*vH);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`});
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;return{mesh,uniforms,geometry:g,most};
}

const bark=['#f2d5cb','#d9a59f'],reds=['#e2506a','#f0707c','#c73a5c','#ff9a86','#d6466f'];
type Clump={x:number;y:number;z:number;r:number;f:number};
/** Coral grown into the shape of a tree: pale branches that fork, with fans of small red leaves. */
function coralTree(kind:number,level:0|1|2){
 const near=level===0;
 const r=rng(40+kind),parts:(THREE.BufferGeometry|[THREE.BufferGeometry,number])[]=[],clumps:Clump[]=[];
 const wood=(t:number)=>col(bark[0]).lerp(col(bark[1]),.5+.5*Math.sin(t*9));
 const H=[4.2,3.6,6.4][kind],lean=[.5,1.1,.3][kind];
 const trunk:[number,number,number][]=[[0,-.5,0],[lean*.3,H*.33,.15],[lean*.6,H*.66,-.15],[lean,H,0]];
 parts.push(loft(trunk,near?[.42,.27,.22,.16]:[.4,.26,.2,.12],{sides:near?8:4,steps:near?10:3,paint:wood}));
 const arms=[6,7,8][kind];
 for(let i=0;i<arms;i++){
  const a=i/arms*6.283+r()*.6,y0=H*mix(.42,.95,kind===2?i/arms:.4+r()*.55),len=[2,2.9,1.7][kind]*(.75+r()*.5),rise=[1.5,.75,.9][kind]*(.7+r()*.6),x0=lean*(y0/H);
  const tip:[number,number,number]=[x0+Math.cos(a)*len,y0+rise,Math.sin(a)*len];
  if(near)parts.push(loft([[x0,y0,0],[x0+Math.cos(a)*len*.5,y0+rise*.3,Math.sin(a)*len*.5],tip],[.13,.09,.03],{sides:5,steps:5,paint:wood}));
  clumps.push({x:tip[0],y:tip[1]+.15,z:tip[2],r:[1.35,1.5,1.05][kind]*(.8+r()*.4),f:[.68,.3,.62][kind]});
 }
 clumps.push({x:lean,y:H+[1.2,.7,1][kind],z:0,r:[1.6,1.7,1.1][kind],f:[.72,.32,.85][kind]});
 const mid=new THREE.Vector3(lean*.6,H*.75,0);
 if(!near){
  for(const c of clumps){const g=new THREE.IcosahedronGeometry(c.r*1.08,level===1?1:0),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),k=1+.16*Math.sin(x*4.1+c.x*3)*Math.sin(y*5.3)+.12*Math.sin(z*6.1+x*3);q.setXYZ(i,x*k,y*k,z*k)}g.scale(1,c.f*1.15,1);g.translate(c.x,c.y,c.z);g.computeVertexNormals();
   const n=g.attributes.position.count,a=new Float32Array(n*3),w=col(reds[Math.floor(r()*3)]);for(let i=0;i<n;i++){const f=Math.floor(i/3),k=.74+.3*(((f*37)%11)/11)+.14*Math.sign(g.attributes.normal.getY(i));a.set([w.r*k,w.g*k,w.b*k],i*3)}g.setAttribute('color',new THREE.BufferAttribute(a,3));parts.push([g,.5])}
  return join(parts);
 }
 const P:number[]=[],Nn:number[]=[],C:number[]=[],v=new THREE.Vector3(),nn=new THREE.Vector3(),A=new THREE.Vector3(),B=new THREE.Vector3(),leaf=new THREE.Color();
 for(const c of clumps)for(let i=0;i<[96,104,74][kind];i++){
  const u=r()*2-1,a=r()*6.283,s=Math.sqrt(1-u*u),q=c.r*(.62+.42*Math.sqrt(r()));v.set(c.x+Math.cos(a)*s*q,c.y+u*q*c.f,c.z+Math.sin(a)*s*q);
  nn.set(v.x-c.x,(v.y-c.y)/c.f,v.z-c.z).normalize().lerp(A.copy(v).sub(mid).normalize(),.45).normalize();
  A.set(r()-.5,r()-.5,r()-.5).cross(nn).normalize();B.crossVectors(nn,A);const L=.2+r()*.15,W=L*.55;
  const q4=[v.clone().addScaledVector(A,L),v.clone().addScaledVector(B,W).addScaledVector(nn,.07),v.clone().addScaledVector(A,-L*.8),v.clone().addScaledVector(B,-W).addScaledVector(nn,.07)];
  leaf.set(reds[Math.floor(r()*reds.length)]).multiplyScalar(.72+.36*clamp((v.y-c.y)/(c.r*c.f)*.5+.5));
  for(const k of[0,1,2,0,2,3]){P.push(q4[k].x,q4[k].y,q4[k].z);Nn.push(nn.x,nn.y,nn.z);C.push(leaf.r,leaf.g,leaf.b)}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
 parts.push([g,1]);return join(parts);
}
/** Every tree of a kind shares one shape. Close trees get leaves; far ones a simple crown. Re-sorted as you move. */
export function buildTrees(land:Land){
 const trees=plantTrees(),group=new THREE.Group(),near=litMaterial({sway:true,side:THREE.DoubleSide}),far=litMaterial({sway:true}),at=new THREE.Vector3(1e9,0,0),heading=new THREE.Vector3();
 const pack=trees.map((t:Tree)=>{const y=land.height(t.x,t.z)-.1;return{...t,m:new THREE.Matrix4().compose(new THREE.Vector3(t.x,y,t.z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),t.yaw),new THREE.Vector3(t.s,t.s*(.92+t.tint*.2),t.s)),c:new THREE.Color().setHSL(.02+t.tint*.04,.35,.86+t.tint*.12)}});
 const sets=[0,1,2].map(k=>{const of=pack.filter(t=>t.kind===k),mk=(level:0|1|2)=>{const i=new THREE.InstancedMesh(coralTree(k,level),level?far:near,of.length);i.frustumCulled=false;i.castShadow=i.receiveShadow=!level;i.setColorAt(0,new THREE.Color());group.add(i);return i};return{of,levels:[mk(0),mk(1),mk(2)]}});
 return{group,trees:pack,update(cam:THREE.Vector3,dir:THREE.Vector3,reach:number,force=false){
  if(!force&&at.distanceToSquared(cam)<9&&heading.dot(dir)>.995)return false;at.copy(cam);heading.copy(dir);const l=Math.hypot(dir.x,dir.z)||1,fx=dir.x/l,fz=dir.z/l,flat=l>.75;
  for(const s of sets){const n=[0,0,0];for(const t of s.of){const dx=t.x-cam.x,dz=t.z-cam.z,d=Math.hypot(dx,dz);
   if(flat&&d>26&&(dx*fx+dz*fz)<d*.12)continue;const q=d<reach?0:d<reach*2.3?1:2;s.levels[q].setMatrixAt(n[q],t.m);s.levels[q].setColorAt(n[q]++,t.c)}
   s.levels.forEach((m,i)=>{m.count=n[i];m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true})}return true;
 }};
}
/** Small reef life between the trees: fans, sponges, starfish and pebbles. */
export function buildReef(land:Land,count=520){
 const r=rng(63),group=new THREE.Group(),mat=litMaterial({sway:true,side:THREE.DoubleSide});
 const fan:[THREE.BufferGeometry,number][]=Array.from({length:9},(_,i)=>{const a=(i-4)*.24,l=.62+.22*Math.cos(i*2);return[loft([[0,-.05,0],[Math.sin(a)*l*.5,Math.cos(a)*l*.5,.03*Math.sin(i)],[Math.sin(a*1.35)*l,Math.cos(a)*l*1.1,0]],[.035,.026,.01],{sides:4,steps:5,up:[0,0,1],paint:(t)=>col('#8a4f8f').lerp(col('#f0a0c0'),t)}),.25]});
 const tubes=Array.from({length:5},(_,i)=>{const a=i*2.4,q=.05+.05*i,h=.26+.13*((i*3)%5);return loft([[Math.cos(a)*q,-.1,Math.sin(a)*q],[Math.cos(a)*q*1.6,h*.6,Math.sin(a)*q*1.6],[Math.cos(a)*q*2,h,Math.sin(a)*q*2],[Math.cos(a)*q*2,h-.06,Math.sin(a)*q*2]],[.05,.07,.085,.045],{sides:7,steps:8,up:[1,0,0],paint:(t)=>col('#e58d4e').lerp(col('#ffd9a0'),t)})});
 const star=Array.from({length:5},(_,i)=>{const a=i/5*6.283;return loft([[0,.03,0],[Math.cos(a)*.12,.035,Math.sin(a)*.12],[Math.cos(a)*.25,.012,Math.sin(a)*.25]],[[.07,.035],[.045,.03],0],{sides:6,steps:5,paint:'#f2784f'})});
 const pebbles=Array.from({length:4},(_,i)=>solid(new THREE.IcosahedronGeometry(.1+.07*i,1),['#b7a9a4','#d9c7b6','#8f8a92','#c7a58f'][i],{p:[Math.cos(i*2.2)*.3,.02,Math.sin(i*2.2)*.3],s:[1.2,.55,1]}));
 const o=new THREE.Object3D(),tint=new THREE.Color(),sets:{m:THREE.InstancedMesh;all:{x:number;z:number;m:THREE.Matrix4;c:THREE.Color}[]}[]=[];
 for(const[k,g]of[join(fan),join(tubes),join(star),join(pebbles)].entries()){const n=Math.floor(count*[.3,.22,.18,.3][k]),m=new THREE.InstancedMesh(g,mat,n);const all:{x:number;z:number;m:THREE.Matrix4;c:THREE.Color}[]=[];m.receiveShadow=true;m.frustumCulled=false;
  for(let i=0;i<n;){const a=r()*6.283,d=Math.sqrt(r())*(EDGE-12),x=Math.cos(a)*d,z=Math.sin(a)*d;if(noise(x/24+k*7,z/24)<r()*.8-.5)continue;const s=land.slope(x,z);o.position.set(x,land.height(x,z),z);o.rotation.set(Math.atan(s.z),r()*6.283,-Math.atan(s.x));o.scale.setScalar((.8+r()*1.1)*(k<2?1.25:1));o.updateMatrix();m.setMatrixAt(i,o.matrix);tint.setHSL(r(),.25,.82+r()*.15);m.setColorAt(i,tint);all.push({x,z,m:o.matrix.clone(),c:tint.clone()});i++}group.add(m);sets.push({m,all})}
 return{group,update(x:number,z:number){for(const s of sets){let n=0;for(const e of s.all)if(Math.hypot(e.x-x,e.z-z)<75){s.m.setMatrixAt(n,e.m);s.m.setColorAt(n++,e.c)}s.m.count=n;s.m.instanceMatrix.needsUpdate=true;s.m.instanceColor!.needsUpdate=true}}};
}
/** Leaves that let go of the coral trees and drift with the wind, always around the player. */
export function buildPetals(land:Land,most=520){
 const g=new THREE.InstancedBufferGeometry(),r=rng(9);g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.065,.036,0,0,0,0,-.065,-.036,0,0],3));g.setIndex([0,1,2,0,2,3]);
 const seed=new Float32Array(most*4);for(let i=0;i<most;i++)seed.set([r(),r(),r(),r()],i*4);g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));g.instanceCount=most;
 const uniforms={...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),uTime:U.time,uCam:U.cam,uLight:{value:new THREE.Color()},uRise:{value:0}};
 const m=new THREE.ShaderMaterial({uniforms,fog:true,side:THREE.DoubleSide,vertexShader:`attribute vec4 seed;uniform float uTime,uRise;uniform vec3 uCam;varying vec3 vC;
#include <fog_pars_vertex>
void main(){vec3 B=vec3(46.,15.,46.),d=vec3(uTime*1.1,-uTime*(.55+seed.w*.4)+uRise*(3.+seed.x*3.),uTime*.6);
vec3 at=mod(seed.xyz*B+d-uCam,B)-B*.5+uCam;float a=uTime*(1.+seed.w*2.)+seed.x*30.,b=uTime*(.7+seed.y)+seed.z*20.;
at.xz+=vec2(sin(a*.6),cos(b*.7))*.5;vec3 p=position*(.8+seed.w)*smoothstep(1.2,3.6,distance(at,uCam));p.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.yz;p.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*p.xz;
vC=mix(vec3(.78,.1,.18),vec3(1.,.4,.34),seed.w);vec4 mvPosition=viewMatrix*vec4(at+p,1.);gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,fragmentShader:`uniform vec3 uLight;varying vec3 vC;
#include <common>
#include <fog_pars_fragment>
void main(){gl_FragColor=vec4(vC*uLight,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`});
 const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;return{mesh,uniforms,geometry:g,most};
}
