// The sea overhead, the pearl that lights it, and everything that swims or flies under it.
import * as THREE from 'three';
import {HIGH,PLACES,ease,highTide,mix,pearlHeight,rng,wrap1,type Land} from './plan';
import {U,WATER,col,join,litMaterial,loft,solid} from './shape';

type Key={p:number;zen:string;mid:string;hor:string;sun:string;sunI:number;top:string;low:string;hemI:number;water:number};
const KEYS:Key[]=[
 {p:0,zen:'#0b3a4d',mid:'#3f8a94',hor:'#f2b79a',sun:'#ffb58a',sunI:1.1,top:'#7fb4bd',low:'#c79a86',hemI:1.35,water:.3},
 {p:.17,zen:'#0f5563',mid:'#43a09f',hor:'#f0c9a6',sun:'#ffdcb0',sunI:2.3,top:'#a5d6d6',low:'#d9b088',hemI:1.6,water:.75},
 {p:HIGH,zen:'#14707a',mid:'#66bdb2',hor:'#f7dfbd',sun:'#fff3df',sunI:3,top:'#c4ece6',low:'#e2bf92',hemI:1.75,water:1.15},
 {p:.64,zen:'#10495f',mid:'#4f8f9c',hor:'#f3b58e',sun:'#ffc48c',sunI:2.2,top:'#9cc6cf',low:'#d8a07e',hemI:1.5,water:.7},
 {p:.79,zen:'#0c2c4a',mid:'#3d5f86',hor:'#e08a7c',sun:'#ff9576',sunI:.9,top:'#7d92b8',low:'#a87476',hemI:1.15,water:.3},
 {p:.9,zen:'#061b36',mid:'#154468',hor:'#3f6f86',sun:'#8fcaff',sunI:.95,top:'#6a9fc6',low:'#50688a',hemI:1.5,water:.3},
];
const C=()=>new THREE.Color();
export function buildSky(){
 const now={zen:C(),mid:C(),hor:C(),sun:C(),top:C(),low:C(),sunI:1,hemI:1,water:1,dir:new THREE.Vector3(0,1,0),night:0,high:0};
 const uniforms={uZen:{value:now.zen},uMid:{value:now.mid},uHor:{value:now.hor},uSun:{value:now.sun},uDir:{value:now.dir},uTime:U.time,uCam:U.cam,uNight:{value:0},uHigh:{value:0},uLow:{value:0}};
 const dome=new THREE.Mesh(new THREE.SphereGeometry(900,48,32),new THREE.ShaderMaterial({uniforms,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`uniform vec3 uZen,uMid,uHor,uSun,uDir,uCam;uniform float uTime,uNight,uHigh,uLow;varying vec3 vD;
#include <common>
${WATER}
float dots(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float h=fract(sin(dot(i,vec2(127.1,311.7)))*43758.5);f+=.35*vec2(sin(h*40.+uTime*.2),cos(h*70.+uTime*.17));return step(.72,h)*(1.-smoothstep(.0,.09,length(f)))*(.5+.5*sin(uTime*(.6+h)+h*50.));}
void main(){vec3 d=normalize(vD);float y=max(d.y,0.),h=1.-uLow*.6;
vec3 c=mix(uHor,uMid,smoothstep(0.,.3,y));c=mix(c,uZen,smoothstep(.2,.95,y));
float s=dot(d,uDir),a=acos(clamp(s,-1.,1.)),up=smoothstep(-.12,.05,uDir.y);
vec2 p=(d.xz/(y+.09)*150.*h+uCam.xz)*.021;float swell=sin(p.x*.55+uTime*.12+sin(p.y*.4)*1.4)*sin(p.y*.48-uTime*.1);
float fade=smoothstep(.02,.34,y),l=seaLines(p,uTime*.55)*fade;
c*=1.+swell*.13*fade;c+=mix(uMid,uSun,.55)*l*(.32+.5*uLow+1.1*exp(-a*2.6)*up);
c+=uSun*up*(.5*exp(-a*5.)+.2*exp(-a*1.7));
float wob=.0014*sin(d.x*46.+uTime)*sin(d.z*41.-uTime*.8);
float ring=(1.-smoothstep(.0,.011,abs(a-.135-wob))),ring2=(1.-smoothstep(.0,.007,abs(a-.2+wob)))*uHigh,disc=(1.-smoothstep(.07,.078,a));
vec3 nacre=mix(vec3(1.,.93,.86),vec3(.8,.93,.95),.5+.5*sin(a*90.+d.x*30.+uTime*.2));nacre=mix(nacre,vec3(1.,.8,.82),.35*smoothstep(.02,.075,a));
c=mix(c,nacre*(2.1+.9*uHigh),disc*up*.96);c+=(uSun*1.1+.2)*(ring*(.75+uHigh)+ring2)*up;
c+=vec3(.35,.8,1.)*dots(d.xz/(y+.12)*9.)*uNight*smoothstep(.05,.3,y)*1.6;
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));
 dome.frustumCulled=false;dome.renderOrder=-1;
 const t=C(),lerp=(o:THREE.Color,a:string,b:string,f:number)=>o.set(a).lerp(t.set(b),f);
 return{dome,now,uniforms,set(p:number,ending=0){
  p=wrap1(p);let i=KEYS.length-1;for(let k=0;k<KEYS.length;k++)if(KEYS[k].p<=p)i=k;const a=KEYS[i],b=KEYS[(i+1)%KEYS.length],f=ease(0,1,(p-a.p)/((b.p||1)-a.p||1));
  for(const k of['zen','mid','hor','sun','top','low'] as const)lerp(now[k],a[k],b[k],f);
  now.sunI=mix(a.sunI,b.sunI,f)+ending;now.hemI=mix(a.hemI,b.hemI,f)+ending*.5;now.water=mix(a.water,b.water,f)+ending*.8;
  const h=pearlHeight(p),east=p<HIGH*2?1-p/HIGH:-1;now.night=ease(.8,.87,p)*(1-ease(.95,1,p));now.high=Math.max(ending,highTide(p)?1:ease(HIGH-.11,HIGH-.055,p)*(1-ease(HIGH+.055,HIGH+.11,p)));
  now.dir.set(east*.92,h,.34*(1-Math.abs(h)*.55)).normalize();
  uniforms.uNight.value=now.night;uniforms.uHigh.value=now.high;uniforms.uLow.value=ending;return now;
 }};
}

/** Long soft shafts of light hanging from the surface. */
export function buildShafts(land:Land,count=26){
 const r=rng(77),g=new THREE.CylinderGeometry(1,2.3,1,10,1,true);g.translate(0,.5,0);
 const uniforms={uSun:{value:C()},uAmount:{value:1},uTime:U.time,uCam:U.cam};
 const m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:`varying float vY;varying float vF;varying float vS;varying vec3 vV;varying vec3 vN2;uniform vec3 uCam;
void main(){vY=position.y;vec4 w=instanceMatrix*vec4(position,1.);vec3 o=instanceMatrix[3].xyz;vS=o.x*.7+o.z;vF=smoothstep(14.,60.,distance(o.xz,uCam.xz))*(1.-smoothstep(170.,300.,distance(o.xz,uCam.xz)));vV=normalize(uCam-w.xyz);vN2=normalize(vec3(position.x,0.,position.z));gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform vec3 uSun;uniform float uAmount,uTime;varying float vY,vF,vS;varying vec3 vV,vN2;
void main(){float e=pow(abs(dot(normalize(vV.xz+1e-4),vN2.xz)),4.);float a=e*smoothstep(0.,.18,vY)*(1.-smoothstep(.3,1.,vY))*vF*(.5+.5*sin(uTime*.35+vS))*uAmount*.036;gl_FragColor=vec4(uSun*a,1.);
#include <colorspace_fragment>
}`}),count);
 const o=new THREE.Object3D();for(let i=0;i<count;i++){const a=i/count*6.283+r()*.3,d=30+Math.sqrt(r())*230,x=Math.cos(a)*d,z=Math.sin(a)*d,w=2.5+r()*5;o.position.set(x,land.height(x,z)-2,z);o.rotation.set((r()-.5)*.16,r()*6,(r()-.5)*.16);o.scale.set(w,125,w);o.updateMatrix();m.setMatrixAt(i,o.matrix)}
 m.frustumCulled=false;return{mesh:m,uniforms};
}

function whaleShape(){
 const back=col('#2f5a70'),belly=col('#d9e6df'),paint=(_:number,a:number)=>back.clone().lerp(belly,ease(.15,.75,-Math.sin(a))*.85);
 const body=loft([[0,.2,-17],[0,.35,-13],[0,.3,-7],[0,0,0],[0,-.2,6],[0,-.1,11],[0,.2,14.2],[0,.35,15.4]],[[.25,.3],[.75,.95],[1.9,2],[3,2.7],[3.15,2.7],[2.5,2.1],[1.3,1.1],0],{sides:18,steps:40,paint});
 const fin=(s:number)=>loft([[2.3*s,-1,5.5],[5.4*s,-2,3.6],[8.2*s,-2.6,.6],[9.4*s,-2.6,-1.6]],[[1.3,.32],[1.25,.24],[.8,.15],0],{sides:8,steps:12,up:[0,1,0],paint:'#3a667a'});
 const fluke=(s:number)=>loft([[0,.2,-16.4],[2.4*s,.35,-18],[4.8*s,.5,-20.2]],[[1.4,.3],[1.2,.18],0],{sides:8,steps:9,paint:'#2f5a70'});
 const fold=Array.from({length:7},(_,i)=>loft([[(i-3)*.55,-1.7,12.4],[(i-3)*.72,-2.72+Math.abs(i-3)*.14,7],[(i-3)*.66,-2.72+Math.abs(i-3)*.14,1]],[.05,.09,.02],{sides:4,steps:8,paint:'#9fb9b6'}));
 return join([body,fin(1),fin(-1),fluke(1),fluke(-1),...fold,solid(new THREE.SphereGeometry(.17,8,6),'#0a1a22',{p:[2.35,-.35,10.9]}),solid(new THREE.SphereGeometry(.17,8,6),'#0a1a22',{p:[-2.35,-.35,10.9]})]);
}
export type Whale={mesh:THREE.Mesh;r:number;y:number;speed:number;a:number;cx:number;cz:number;size:number};
export function buildWhales(){
 const g=whaleShape(),group=new THREE.Group(),mat=litMaterial();const base=mat.onBeforeCompile;
 mat.onBeforeCompile=(s,r)=>{base(s,r);s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat ph=modelMatrix[3].x*.02+uTime*.75;float bz=(6.-transformed.z)/23.;transformed.y+=sin(ph+bz*2.6)*bz*abs(bz)*3.2;if(abs(transformed.x)>3.2)transformed.y+=sin(ph*.8)*(abs(transformed.x)-3.2)*.35;')};mat.customProgramCacheKey=()=>'whale';
 const list:Whale[]=[{r:120,y:70,speed:.021,a:.4,cx:10,cz:-40,size:1.7},{r:112,y:62,speed:.021,a:.18,cx:10,cz:-40,size:.72},{r:190,y:96,speed:-.013,a:3.6,cx:-20,cz:10,size:2.3},{r:70,y:104,speed:.017,a:5,cx:-90,cz:90,size:1.5}].map(w=>{const mesh=new THREE.Mesh(g,mat);mesh.scale.setScalar(w.size);mesh.frustumCulled=false;group.add(mesh);return{...w,mesh}});
 const to=new THREE.Vector3(),e=new THREE.Vector3();
 return{group,list,update(dt:number,time:number,call:number,centre:THREE.Vector3){for(const[i,w]of list.entries()){
  w.a+=w.speed*dt*(1+call*4);const a=w.a,pose=(q:number,o:THREE.Vector3)=>{o.set(w.cx+Math.cos(q)*w.r,w.y+5*Math.sin(q*2.3+i),w.cz+Math.sin(q)*w.r);if(call>0){const cr=24+i*8;o.lerp(e.set(centre.x+Math.cos(q)*cr,centre.y+17+i*9,centre.z+Math.sin(q)*cr),call)}return o};
  pose(a,w.mesh.position);pose(a+.02*Math.sign(w.speed),to);w.mesh.lookAt(to);w.mesh.rotateZ(Math.sign(w.speed)*(.14+.06*Math.sin(time*.3+i)))}}};
}

/** Paper-lantern jellies. They hang in the middle air and brighten as the light goes. */
export function buildJellies(land:Land,count=34){
 const bell=new THREE.SphereGeometry(1,14,8,0,6.283,0,1.75),parts=[solid(bell,'#ffffff')];for(let i=0;i<6;i++){const a=i/6*6.283;parts.push(solid(new THREE.PlaneGeometry(.13,2.6,1,6).translate(0,-1.3,0),'#ffffff',{p:[Math.cos(a)*.6,-.1,Math.sin(a)*.6],r:[0,-a,0]}))}
 const g=join(parts),r=rng(31),uniforms={uTime:U.time,uNight:{value:0},uFog:{value:C()}},m=new THREE.InstancedMesh(g,new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:`uniform float uTime;varying float vY,vR,vD;varying vec3 vT;
void main(){vec3 o=instanceMatrix[3].xyz,p=position;float t=uTime*1.3+o.x,b=sin(t);vY=p.y;if(p.y>-.2){p.xz*=1.+.13*b;p.y*=1.-.1*b;}else{p.xz+=vec2(sin(uTime*1.1+p.y*2.+o.z),cos(uTime*.9+p.y*1.7))*.2*-p.y*.6;}
vec4 w=instanceMatrix*vec4(p,1.);w.y+=sin(uTime*.25+o.z)*2.5+b*.2;w.xz+=vec2(sin(uTime*.08+o.x),cos(uTime*.07+o.z))*5.;vec4 v=viewMatrix*w;vec3 n=normalize(mat3(viewMatrix)*mat3(instanceMatrix)*normal);vR=1.-abs(dot(n,normalize(-v.xyz)));vD=-v.z;vT=mix(vec3(1.,.66,.55),vec3(.45,.85,1.),fract(o.x*.37));gl_Position=projectionMatrix*v;}`,
 fragmentShader:`uniform float uNight;uniform vec3 uFog;varying float vY,vR,vD;varying vec3 vT;void main(){float a=vY>-.2?.16+.6*vR*vR:.34*(1.+vY*.36);a*=(.55+.6*uNight)*(1.-smoothstep(120.,260.,vD));gl_FragColor=vec4(mix(vT,vec3(1.),.35*vR)*(.75+.8*uNight),a);
#include <colorspace_fragment>
}`}),count);
 const o=new THREE.Object3D();for(let i=0;i<count;i++){const a=r()*6.283,d=35+Math.sqrt(r())*225,x=Math.cos(a)*d,z=Math.sin(a)*d;o.position.set(x,land.height(x,z)+15+r()*26,z);o.scale.setScalar(.7+r()*1.7);o.updateMatrix();m.setMatrixAt(i,o.matrix)}
 m.frustumCulled=false;return{mesh:m,uniforms};
}

type Bird={p:THREE.Vector3;v:THREE.Vector3;off:number;rx:number;rz:number;spot:THREE.Vector3};
type Flock={birds:Bird[];cx:number;cz:number;landed:boolean;clock:number};
/** Three flocks of white terns. They circle, come down together, and lift when someone gets close. */
export function buildTerns(land:Land,each=13){
 const wing=(s:number)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.14,0,0,-.12,.34*s,.02,-.05,0,0,.14,.34*s,.02,-.05,.3*s,.02,.1,.3*s,.02,.1,.34*s,.02,-.05,.78*s,0,-.16],3));g.computeVertexNormals();return solid(g,'#f6f3ea')};
 const g=join([loft([[0,0,-.34],[0,.01,-.1],[0,.02,.12],[0,.05,.24],[0,.03,.36]],[.015,.07,.08,.055,0],{sides:6,steps:10,paint:(t)=>col(t>.86?'#e8763a':t>.72?'#2d3a44':'#fbf8f0')}),wing(1),wing(-1)]);
 const flap=new THREE.InstancedBufferAttribute(new Float32Array(3*each*2),2);g.setAttribute('flap',flap);
 const mat=litMaterial({side:THREE.DoubleSide,water:false}),base=mat.onBeforeCompile;mat.onBeforeCompile=(s,q)=>{base(s,q);s.vertexShader='attribute vec2 flap;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat wx=abs(transformed.x);if(wx>.12){float k=(wx-.05);transformed.y+=sin(flap.x-wx*1.5)*k*1.1*flap.y;transformed.x*=mix(.3,1.,flap.y);transformed.z-=k*.35*(1.-flap.y);}')};mat.customProgramCacheKey=()=>'tern';
 const mesh=new THREE.InstancedMesh(g,mat,3*each);mesh.frustumCulled=false;const r=rng(3),o=new THREE.Object3D(),want=new THREE.Vector3(),look=new THREE.Vector3();
 const homes:[number,number][]=[[26,-8],[-104,58],[PLACES.gate.x-34,PLACES.gate.z-30]];
 const flocks:Flock[]=homes.map(([cx,cz],f)=>({cx,cz,landed:f===0,clock:8+f*9,birds:Array.from({length:each},(_,i)=>{const a=r()*6.283,d=1+r()*6,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,spot=new THREE.Vector3(x,land.height(x,z)+.09,z);return{p:f===0?spot.clone():new THREE.Vector3(x,land.height(x,z)+14+r()*5,z),v:new THREE.Vector3(1,0,0),off:i/each*6.283+r()*.4,rx:15+r()*12,rz:13+r()*10,spot}})}));
 return{mesh,flocks,update(dt:number,time:number,me:THREE.Vector3){let i=0,near=0;
  for(const f of flocks){f.clock-=dt;const d=Math.hypot(me.x-f.cx,me.z-f.cz);
   if(f.landed&&(d<15||f.clock<0)){f.landed=false;f.clock=24+r()*18;if(d<40)near=1}
   else if(!f.landed&&f.clock<0){if(d<24)f.clock=5;else{f.landed=true;f.clock=22+r()*20}}
   for(const b of f.birds){
    const a=time*.42+b.off;if(f.landed)want.copy(b.spot);else want.set(f.cx+Math.cos(a)*b.rx,land.height(f.cx,f.cz)+13+3.5*Math.sin(a*1.7+b.off),f.cz+Math.sin(a)*b.rz);
    look.copy(want).sub(b.p);const l=look.length(),down=f.landed&&l<.08;
    if(!down){const sp=f.landed?Math.min(8,1+l*1.3):9.5;look.multiplyScalar(sp/Math.max(l,.001));b.v.lerp(look,1-Math.exp(-dt*(f.landed&&l<3?6:2.2)));b.p.addScaledVector(b.v,dt);const h=land.height(b.p.x,b.p.z)+.09;if(b.p.y<h)b.p.y=h;if(f.landed&&l<.3)b.p.lerp(want,Math.min(1,dt*6))}
    o.position.copy(b.p);const vh=Math.hypot(b.v.x,b.v.z);o.rotation.set(down?-.12:-Math.atan2(b.v.y,vh+.01)*.6,Math.atan2(b.v.x,b.v.z),0,'YXZ');if(down&&Math.sin(time*3+b.off*9)>.93)o.rotation.x=.5;o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
    flap.setXY(i,time*(b.v.y>.5?15:9)+b.off*7,down?0:1);i++}}
  mesh.instanceMatrix.needsUpdate=true;flap.needsUpdate=true;return near}};
}
