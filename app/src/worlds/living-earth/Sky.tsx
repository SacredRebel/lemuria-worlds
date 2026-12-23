// Sky, sun, moon, stars, haze and falling rain. Everything follows the shared air (air.ts) frame by frame.
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import {BackSide,BufferAttribute,BufferGeometry,Color,DirectionalLight,Fog,HemisphereLight,LineSegments,Mesh,ShaderMaterial} from 'three';
import type {Air} from './air';
import {hash} from './scatter';

/** Light by the sun's height (sine): sky above, sky at the horizon, glow, sunlight, light from the sky and from the ground, and their strengths. */
const LIGHT:[number,string,string,string,string,number,string,string,number][]=[
 [-.3 ,'#0c1a35','#22344f','#101a30','#ffb070',0  ,'#7f98cc','#39424c',1.15],
 [-.1 ,'#1b2f5c','#5b5a72','#b0604a','#ff9a5c',0  ,'#8d9fd0','#4a4648',1.2],
 [0   ,'#3f5f96','#e0a07a','#ff9b5a','#ff9d58',.55,'#b9bfdc','#7c6656',1.45],
 [.12 ,'#5686bd','#f3cfa0','#ffbf7a','#ffc281',2  ,'#d3dcec','#a48a62',1.75],
 [.35 ,'#4a86c4','#d6e2e4','#ffe9c4','#ffe9c8',2.75,'#e0ecf4','#b09c70',1.9],
 [1   ,'#3d7dc2','#c9dfe9','#fff6e0','#fff6e6',2.95,'#e4f0f8','#b3a074',1.95],
];
const ROWS=LIGHT.map(([s,a,b,c,d,e,f,g,h])=>({s,top:new Color(a),low:new Color(b),glow:new Color(c),sun:new Color(d),power:e,air:new Color(f),earth:new Color(g),fill:h}));
const mixed={top:new Color(),low:new Color(),glow:new Color(),sun:new Color(),air:new Color(),earth:new Color(),power:0,fill:0};
export function lightAt(s:number){
 let i=0;while(i<ROWS.length-2&&s>ROWS[i+1].s)i++;const a=ROWS[i],b=ROWS[i+1],t=Math.min(1,Math.max(0,(s-a.s)/(b.s-a.s)));
 for(const k of['top','low','glow','sun','air','earth'] as const)mixed[k].copy(a[k]).lerp(b[k],t);
 mixed.power=a.power+(b.power-a.power)*t;mixed.fill=a.fill+(b.fill-a.fill)*t;return mixed;
}
const GREY=new Color('#9fabb3'),GREY_TOP=new Color('#7d8b98'),MOON=new Color('#b4c8f2'),grey=new Color();

const VERT='varying vec3 v;void main(){v=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}';
const FRAG=`uniform vec3 top,low,glow,sun,moon,lit;uniform float time,cloud,rain,night;varying vec3 v;
float h(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.5+n(p*2.1+7.)*.27+n(p*4.6+3.)*.15+n(p*9.7)*.08;}
void main(){
 vec3 d=normalize(v);float u=max(d.y,0.);vec3 c=mix(low,top,pow(u,.5));
 float s=max(dot(d,sun),0.),clear=1.-rain*.95;
 c+=glow*(pow(s,6.)*.16+pow(s,48.)*.22)*clear;c+=lit*smoothstep(.99955,.9998,s)*6.*clear;
 c+=glow*.22*pow(1.-u,9.)*pow(max(0.,dot(normalize(d.xz+1e-4),normalize(sun.xz+1e-4))),3.)*clear;
 if(night>.01&&d.y>0.){
  vec3 a=abs(d);vec2 q=(a.y>a.x&&a.y>a.z?d.xz/a.y+3.:a.x>a.z?d.yz/a.x+9.:d.xy/a.z+17.)*62.;vec2 g=floor(q);float r=h(g);
  vec2 o=q-g-.5-(vec2(h(g+11.),h(g+23.))-.5)*.6;c+=vec3(.85,.92,1.)*smoothstep(.94,1.,r)*exp(-dot(o,o)*(70.+90.*h(g+5.)))*1.5*night*smoothstep(0.,.22,d.y)*(1.-cloud*.7)*clear;
  float m=dot(d,moon);c+=vec3(.86,.92,1.)*night*clear*(smoothstep(.99962,.9998,m)*(.9+.25*n(d.xy*190.))+pow(max(m,0.),420.)*.28+pow(max(m,0.),18.)*.05);
 }
 if(d.y>.012){
  vec2 q=d.xz/(d.y+.16)*1.25+vec2(time*.006,time*.0022);float k=fbm(q),e=mix(.68,.2,cloud),t=smoothstep(e,e+.24,k)*smoothstep(.012,.16,d.y);
  float under=fbm(q+sun.xz*.16);vec3 day=mix(low*.92,lit*.98+.04,clamp(.62+(k-under)*2.4,0.,1.)),dark=mix(top*.7+vec3(.012,.015,.022),day,1.-night);
  c=mix(c,mix(dark,low*mix(.92,.6,smoothstep(.45,.9,k)),rain*.9),t*mix(.82,.97,rain));
 }
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function Sky({air,where,shadow,view}:{air:Air;where:()=>{x:number;y:number;z:number};shadow:boolean;view:number}){
 const dome=useRef<Mesh>(null),lamp=useRef<DirectionalLight>(null),fill=useRef<HemisphereLight>(null);
 const material=useMemo(()=>new ShaderMaterial({side:BackSide,depthWrite:false,fog:false,vertexShader:VERT,fragmentShader:FRAG,uniforms:{top:{value:new Color()},low:{value:new Color()},glow:{value:new Color()},lit:{value:new Color()},sun:{value:air.sun},moon:{value:air.moon},time:air.time,cloud:air.cloud,rain:air.rain,night:{value:0}}}),[air]);
 useEffect(()=>()=>material.dispose(),[material]);
 useFrame(({camera,scene})=>{
  const m=lightAt(air.sun.y),u=material.uniforms,dull=Math.min(1,air.rain.value*1.25),over=Math.max(dull,air.cloud.value*.35),bright=.16+.84*air.day.value;
  u.top.value.copy(m.top).lerp(grey.copy(GREY_TOP).multiplyScalar(bright),dull*.8);u.low.value.copy(m.low).lerp(grey.copy(GREY).multiplyScalar(bright),dull*.8);u.glow.value.copy(m.glow);u.lit.value.copy(m.sun);
  for(const k of['top','low','glow','lit'] as const)air.sky[k].copy(u[k].value);
  u.night.value=Math.min(1,Math.max(0,(-.02-air.sun.y)/.16));
  dome.current?.position.copy(camera.position);
  if(scene.fog instanceof Fog){scene.fog.color.copy(u.low.value).lerp(u.top.value,.14);scene.fog.near=view*.1*(1-dull*.85);scene.fog.far=view*(1-dull*.62)}
  if(fill.current){fill.current.color.copy(m.air);fill.current.groundColor.copy(m.earth);fill.current.intensity=m.fill*(1-dull*.12)}
  const l=lamp.current;if(!l)return;
  // One shadow light: the sun, then the moon. Both are at zero where they change over, so nothing flips.
  const bySun=air.sun.y>-.045,dir=bySun?air.sun:air.moon,p=where();
  if(bySun){l.color.copy(m.sun);l.intensity=m.power*Math.min(1,Math.max(0,(air.sun.y+.045)/.05))*(1-over*.8)}
  else{l.color.copy(MOON);l.intensity=1.05*Math.min(1,(-.045-air.sun.y)/.12)*Math.min(1,Math.max(0,air.moon.y/.12))*(1-over*.7)}
  const y=Math.max(.09,dir.y);l.position.set(p.x+dir.x*70,p.y+y*70,p.z+dir.z*70);l.target.position.set(p.x,p.y,p.z);l.target.updateMatrixWorld();
 });
 return<><mesh ref={dome} material={material} renderOrder={-1} frustumCulled={false}><sphereGeometry args={[50,32,20]}/></mesh><hemisphereLight ref={fill}/><directionalLight ref={lamp} castShadow={shadow} shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-.0005} shadow-normalBias={.05} shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={34} shadow-camera-bottom={-34} shadow-camera-near={5} shadow-camera-far={160}/></>;
}

/** Rain around the camera: one draw of short lines that wrap as they fall. Not drawn indoors or with reduced motion; the sky and wet ground still show it. */
export function Rain({air,count,indoors}:{air:Air;count:number;indoors:()=>boolean}){
 const mesh=useMemo(()=>{
  const p=new Float32Array(count*6),e=new Float32Array(count*2);
  for(let i=0;i<count;i++)for(let k=0;k<2;k++){p.set([hash(i,1)*26,hash(i,2)*15,hash(i,3)*26],i*6+k*3);e[i*2+k]=k+hash(i,4)*.9}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(p,3));g.setAttribute('end',new BufferAttribute(e,1));
  const m=new ShaderMaterial({transparent:true,depthWrite:false,uniforms:{fall:{value:0},rain:air.rain,lean:air.wind,day:air.day},
   vertexShader:'attribute float end;uniform float fall,rain,lean;varying float a;void main(){float k=floor(end),r=fract(end);vec3 b=vec3(26.,15.,26.),c=cameraPosition-b*.5,q=position;q.y-=fall*(9.+3.*r);q.x+=fall*lean*3.;q=c+mod(q-c,b);q.y+=k*.42;q.x-=k*lean*.14;float d=length(q-cameraPosition);a=(r/.9<rain*1.3?1.:0.)*(1.-smoothstep(8.,13.,d))*smoothstep(.6,2.,d)*(.35+.65*k);gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
   fragmentShader:'uniform float day;varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.42,.5,.62),vec3(.86,.91,.95),day),a*.34);}'});
  const l=new LineSegments(g,m);l.frustumCulled=false;l.renderOrder=5;l.visible=false;return l;
 },[air,count]);
 useEffect(()=>()=>{mesh.geometry.dispose();(mesh.material as ShaderMaterial).dispose()},[mesh]);
 useFrame((_,dt)=>{mesh.visible=!air.reduced&&air.rain.value>.02&&!indoors();if(!mesh.visible)return;const u=(mesh.material as ShaderMaterial).uniforms;u.fall.value+=Math.min(dt,.1)});
 return<primitive object={mesh}/>;
}
