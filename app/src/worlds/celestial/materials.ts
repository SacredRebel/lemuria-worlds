// The stone, gold, glass and turf of the kingdom. The models carry only names and how open each corner is to the sky;
// every surface is dressed here, so both the near and the far models share one set of materials.
import * as THREE from 'three';
/** Where the light comes from: a low sun that never sets. */
export const SUN=new THREE.Vector3(.80,.34,-.42).normalize();
export const U={time:{value:0},sun:{value:SUN},wind:{value:1},rise:{value:0}};
export const NOISE=`float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
/** Distance turns everything towards the colour of the air: amber near the sun, violet away from it. Below the cloud tops there is nothing. */
export const AIR=`uniform float uTime;uniform vec3 uSun;varying vec3 vW;
vec3 airColour(vec3 d){float s=max(dot(d,uSun),0.);return mix(vec3(.27,.32,.74),vec3(1.0,.55,.33),.12+.88*pow(s,3.))*mix(1.,.62,smoothstep(.0,.6,d.y));}
vec3 inAir(vec3 c,float k){vec3 v=vW-cameraPosition;float l=length(v);vec3 a=airColour(v/max(l,.001));float f=1.-exp(-pow(l*.00100,1.4));c=mix(c,a,f*k);return mix(c,vec3(.62,.50,.68),smoothstep(-34.,-60.,vW.y));}`;
export type Dress={colour:string;metal?:number;rough?:number;map?:'marble'|'rock'|'grass'|'floor';scale?:number;bump?:number;env?:number;glow?:number;opacity?:number;kind?:'rock'|'turf'|'water'|'falls'|'crystal'|'leaf'|'cloth'|'wing'|'night'|'veil';sway?:number;both?:boolean;painted?:boolean};
export const DRESS:Record<string,Dress>={
 marble:{colour:'#fff6ea',rough:.95,map:'marble',scale:.24,bump:.5},plaster:{colour:'#f4e6d2',rough:.85},floor:{colour:'#fff3e0',rough:1.15,map:'floor',scale:.36,bump:.6},
 gold:{colour:'#ffc457',metal:1,rough:.33,env:1.25},silver:{colour:'#e8eefb',metal:1,rough:.24,env:1.2},lapis:{colour:'#16348f',rough:.36,env:1.3},rose:{colour:'#b8405a',rough:.28,env:1},jade:{colour:'#2f8f78',rough:.25,env:1},
 crystal:{colour:'#bfe2ff',rough:.06,env:1.6,opacity:.42,kind:'crystal',both:true},glow:{colour:'#ffdc96',glow:3.2},sun:{colour:'#ffb84a',glow:3.6},star:{colour:'#fff0c8',glow:6},skin:{colour:'#ffe6b8',glow:1.3},moon:{colour:'#dfe3ee',rough:.95},night:{colour:'#0b123f',rough:.6,kind:'night'},
 rock:{colour:'#ffffff',rough:.95,map:'rock',scale:.075,bump:1.3,kind:'rock'},grass:{colour:'#ffffff',rough:1,map:'grass',scale:.3,bump:.8,kind:'turf'},wood:{colour:'#5d3820',rough:.5},cloth:{colour:'#7d2f4a',rough:.95},bark:{colour:'#a98250',metal:.5,rough:.45},
 leaf:{colour:'#5e9470',rough:.8,kind:'leaf',sway:.5,both:true,painted:true},foliage:{colour:'#7fb07a',rough:.75,kind:'leaf',sway:1,both:true,painted:true},pine:{colour:'#3b7a69',rough:.8,kind:'leaf',sway:.6,both:true,painted:true},bloom:{colour:'#f7adc4',rough:.75,kind:'leaf',sway:1,both:true,painted:true},gleaf:{colour:'#f4c65c',rough:.55,kind:'leaf',sway:.7,both:true,painted:true},petalA:{colour:'#ffe3f0',rough:.7,kind:'leaf',sway:1,both:true,glow:.25},petalB:{colour:'#86a8ff',rough:.7,kind:'leaf',sway:1,both:true,glow:.35},blade:{colour:'#8fbb7f',rough:.9,kind:'leaf',sway:2.2,both:true},
 water:{colour:'#2a78b8',rough:.05,env:1.5,opacity:.86,kind:'water'},falls:{colour:'#e6f3ff',rough:.4,opacity:.8,kind:'falls',both:true},veil:{colour:'#cfe4ff',rough:.4,opacity:.7,kind:'veil',both:true},
 robe:{colour:'#d8cdea',rough:.85,kind:'cloth',both:true},robein:{colour:'#232a5e',rough:.9,both:true},cape:{colour:'#2c3f9e',rough:.75,kind:'cloth',both:true},hood:{colour:'#2c3f9e',rough:.8,both:true},wing:{colour:'#bcdcff',rough:.3,opacity:.75,kind:'wing',both:true},
};
export type Skins={[k in 'marble'|'rock'|'grass'|'floor']:{map:THREE.Texture;normal:THREE.Texture;rough:THREE.Texture}}&{moon:THREE.Texture};
let skins:Skins|null=null;const made=new Map<string,THREE.MeshStandardMaterial>();
export const setSkins=(s:Skins)=>{skins=s;for(const k of['marble','rock','grass','floor'] as const)for(const t of Object.values(s[k])){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true}};
export const skinsOf=()=>skins;
export function dressed(name:string,tint?:string):THREE.MeshStandardMaterial{
 const id=name+(tint??'');const was=made.get(id);if(was)return was;const d=DRESS[name]??DRESS.marble,s=d.map&&skins?skins[d.map]:null;
 const m=new THREE.MeshStandardMaterial({name:id,color:tint??d.colour,metalness:d.metal??0,roughness:d.rough??.7,envMapIntensity:d.env??.85,side:d.both?THREE.DoubleSide:THREE.FrontSide,vertexColors:true});
 if(d.glow){m.emissive.set(tint??d.colour);m.emissiveIntensity=d.glow}
 if(d.opacity!==undefined){m.transparent=true;m.opacity=d.opacity;m.depthWrite=d.kind==='crystal'?false:d.kind==='water'}
 if(s&&d.kind!=='rock'&&d.kind!=='turf'){m.map=s.map;m.normalMap=s.normal;m.roughnessMap=s.rough;m.normalScale.setScalar(d.bump??1)}
 if(name==='moon'&&skins)m.map=skins.moon;
 m.onBeforeCompile=p=>{
  p.uniforms.uTime=U.time;p.uniforms.uSun=U.sun;p.uniforms.uWind=U.wind;const big=d.kind==='rock'||d.kind==='turf';
  if(big&&skins){p.uniforms.tA={value:skins[d.kind==='rock'?'rock':'grass'].map};p.uniforms.tN={value:skins[d.kind==='rock'?'rock':'grass'].normal};p.uniforms.tB={value:skins.rock.map}}
  p.vertexShader='uniform float uTime,uWind;varying vec3 vW,vG;\n'+p.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
#ifdef USE_MAP
vMapUv*=${(d.scale??1).toFixed(3)};
#endif
#ifdef USE_NORMALMAP
vNormalMapUv*=${(d.scale??1).toFixed(3)};
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv*=${(d.scale??1).toFixed(3)};
#endif`).replace('#include <begin_vertex>',`#include <begin_vertex>
${d.sway?`vec3 rt=vec3(0.);
#ifdef USE_INSTANCING
rt=instanceMatrix[3].xyz;
#endif
{float hh=${name==='blade'?'position.y*position.y*3.':'smoothstep(.2,4.,position.y)'};float g=sin(uTime*1.3+rt.x*.11+rt.z*.09)+.5*sin(uTime*2.7+rt.x*.4+position.y*1.3);transformed.xz+=vec2(.8,.5)*g*hh*uWind*${(d.sway*.075).toFixed(3)};transformed.y+=sin(uTime*3.1+position.x*3.+position.z*2.+rt.x)*hh*uWind*${(d.sway*.02).toFixed(3)};}`:''}
${name==='cape'?'{float q=uv.y;transformed.z-=q*q*(.05+.05*sin(uTime*3.4+uv.x*5.+q*4.))*uWind;transformed.x+=q*.03*sin(uTime*2.3+q*5.);}':''}
${name==='robe'?'{float q=smoothstep(.2,-.9,position.y);transformed.xz+=normal.xz*q*.018*sin(uTime*3.+position.y*7.+atan(position.x,position.z)*3.);}':''}
${name==='veil'?'transformed.y+=abs(position.x)*.42*sin(uTime*1.7+position.z*.6)-.1*position.z*sin(uTime*1.7);':''}`).replace('#include <project_vertex>',`#include <project_vertex>
vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
#ifdef USE_INSTANCING
wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
#endif
vW=(modelMatrix*wp).xyz;vG=normalize(mat3(modelMatrix)*wn);`);
  let f=p.fragmentShader;f='uniform float uWind;varying vec3 vG;\n'+(big?'uniform sampler2D tA,tN,tB;\n':'')+NOISE+AIR+'\n'+f;
  f=f.replace('void main() {','float sh=1.;\nvoid main() {\nif(vW.y<-61.)discard;');
  f=f.replace('#include <color_fragment>',d.painted?'diffuseColor.rgb*=mix(vec3(.42,.55,.75),vec3(1.),vColor.r)*mix(.55,1.12,vColor.r);':'sh=vColor.r;');
  if(d.kind==='leaf')f=f.replace('if(vW.y<-61.)discard;','if(vW.y<-61.)discard;{float near=length(vW-cameraPosition);if(near<4.2&&h31(vec3(gl_FragCoord.xy,1.))>smoothstep(1.4,4.2,near))discard;}');
  if(d.kind==='rock')f=f.replace('#include <map_fragment>',`vec3 bw=pow(abs(vG),vec3(5.));bw/=bw.x+bw.y+bw.z;vec3 rp=vW*.075;
vec3 ra=texture2D(tA,rp.zy).rgb*bw.x+texture2D(tA,rp.xz).rgb*bw.y+texture2D(tA,rp.xy).rgb*bw.z;vec3 rb=texture2D(tA,rp.zy*.23+.3).rgb*bw.x+texture2D(tA,rp.xz*.23).rgb*bw.y+texture2D(tA,rp.xy*.23+.6).rgb*bw.z;
float lay=vn(vec3(vW.x*.02,vW.y*.42+2.*vn(vW*.05),vW.z*.02));vec3 rc=ra*mix(vec3(.72),rb*1.45,.8);rc=mix(rc*vec3(.86,.84,1.06),rc*vec3(1.22,1.05,.92),smoothstep(.45,.75,lay));
float moss=smoothstep(.25,.75,vG.y+.35*(fbm(vW*.4)-.5));rc=mix(rc,vec3(.30,.44,.32)*(.6+ra.g*.8),moss*.75);diffuseColor.rgb*=rc;`).replace('#include <normal_fragment_maps>',`{vec3 nx=texture2D(tN,rp.zy).xyz*2.-1.,ny=texture2D(tN,rp.xz).xyz*2.-1.,nz=texture2D(tN,rp.xy).xyz*2.-1.;vec3 g=vG;vec3 pn=normalize(vec3(0.,nx.y,nx.x)*bw.x+vec3(ny.x,0.,ny.y)*bw.y+vec3(nz.x,nz.y,0.)*bw.z+g*.75);normal=normalize((viewMatrix*vec4(pn,0.)).xyz);}`);
  if(d.kind==='turf')f=f.replace('#include <map_fragment>',`vec2 gp=vW.xz;float gd=length(vViewPosition);vec3 g1=texture2D(tA,gp*.33).rgb,g2=texture2D(tA,gp*.041+.37).rgb;float big1=fbm(vec3(gp*.045,3.)),big2=vn(vec3(gp*.013,9.));
vec3 gc=mix(g1,g2,smoothstep(8.,70.,gd)*.7+.15)*(.75+g2*1.2);gc=mix(gc*vec3(.74,.95,.92),gc*vec3(1.18,1.10,.78),smoothstep(.32,.68,big1));gc=mix(gc,gc*vec3(1.05,.92,1.12),smoothstep(.55,.8,big2)*.6);
float bare=smoothstep(.93,.80,vG.y+.12*(vn(vW*.7)-.5));vec3 rk=texture2D(tB,gp*.09).rgb;gc=mix(gc,rk*.9,bare);diffuseColor.rgb*=gc;`).replace('#include <normal_fragment_maps>',`{vec3 t=texture2D(tN,vW.xz*.33).xyz*2.-1.;vec3 pn=normalize(vG+vec3(t.x,0.,t.y)*.75*(1.-smoothstep(20.,90.,gd)));normal=normalize((viewMatrix*vec4(pn,0.)).xyz);}`);
  if(d.kind==='water')f=f.replace('#include <normal_fragment_maps>',`{vec2 q=vW.xz*1.6;float e=.05,t=uTime*.6;float a=vn(vec3(q,t))+.5*vn(vec3(q*2.3,t*1.4)),b=vn(vec3(q+vec2(e,0.),t))+.5*vn(vec3((q+vec2(e,0.))*2.3,t*1.4)),c=vn(vec3(q+vec2(0.,e),t))+.5*vn(vec3((q+vec2(0.,e))*2.3,t*1.4));vec3 pn=normalize(vec3((a-b)/e*.10,1.,(a-c)/e*.10));normal=normalize((viewMatrix*vec4(pn,0.)).xyz);}`);
  if(d.kind==='falls')f=f.replace('#include <alphatest_fragment>',`{vec2 q=vec2(vMapUv0.x*7.,vMapUv0.y*2.2-uTime*1.1);float s=vn(vec3(q.x*1.6,q.y*1.3,1.))*.55+vn(vec3(q.x*4.,q.y*2.2,uTime*.3))*.45;float edge=smoothstep(0.,.10,vMapUv0.z)*smoothstep(1.,.90,vMapUv0.z);diffuseColor.a*=smoothstep(.22,.62,s)*edge*.85+edge*.15;sh=1.;}`).replace('varying vec3 vG;','varying vec3 vG,vMapUv0;');
  if(d.kind==='falls')p.vertexShader=p.vertexShader.replace('varying vec3 vW,vG;','varying vec3 vW,vG,vMapUv0;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMapUv0=vec3(uv,uv.x);');
  // shade: corners closed to the sky lose the light of the sky, and a little of the sun
  f=f.replace('#include <aomap_fragment>',d.painted?'':'reflectedLight.indirectDiffuse*=mix(.30,1.,sh);reflectedLight.indirectSpecular*=mix(sh*sh,1.,.12);reflectedLight.directDiffuse*=mix(.72,1.,sh);');
  const lit=d.kind==='leaf'?`{vec3 vd=normalize(vW-cameraPosition);float thru=pow(max(dot(vd,uSun),0.),3.);outgoingLight+=diffuseColor.rgb*vec3(1.3,.95,.6)*(.18+.9*thru)*.5;}`
   :d.kind==='crystal'?`{float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.4);float sp=pow(vn(vW*3.1+uTime*.15),7.)*1.6;outgoingLight+=vec3(.55,.78,1.)*fr*.55+vec3(1.,.86,.62)*sp*.5;diffuseColor.a=clamp(.24+fr*.62+sp*.3,0.,.93);}`
   :d.kind==='wing'?`{float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.5);float t=abs(vMapUvW.x);outgoingLight=mix(vec3(1.,.74,.38)*2.1,vec3(.40,.66,1.)*1.7,t)*(.5+.6*fr);diffuseColor.a=(.50+.42*fr)*smoothstep(0.,.05,t)*(1.-.35*t);}`
   :d.kind==='night'?`{vec3 q=normalize(vW-cameraPosition)*46.;vec3 c=floor(vW*2.2);float s=step(.93,h31(c))*smoothstep(.42,.0,length(fract(vW*2.2)-.5));outgoingLight+=vec3(.015,.03,.12)+vec3(1.,.9,.7)*s*(.9+.6*sin(uTime*2.+h31(c+3.)*40.));}`
   :name==='cape'?`{float ed=min(min(vUv.x,1.-vUv.x)*1.2,1.-vUv.y);float hem=smoothstep(.030,.022,ed)+smoothstep(.055,.050,ed)*smoothstep(.040,.045,ed);vec2 q=vUv*vec2(7.,10.);q.x+=.5*mod(floor(q.y),2.);vec2 e=abs(fract(q)-.5);float st=smoothstep(.055,.03,e.x*e.y*7.+max(e.x,e.y)*.32)*step(.07,ed)*step(.12,vUv.y);outgoingLight=mix(outgoingLight,vec3(1.,.66,.26)*(.35+.65*dot(outgoingLight,vec3(1.1))),clamp(hem+st*.85,0.,1.));}`
   :d.kind==='veil'?`outgoingLight+=vec3(.35,.55,1.)*.45;`:d.kind==='falls'?`outgoingLight+=vec3(.5,.6,.8)*.35;`:d.kind==='water'?`{float fr=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);diffuseColor.a=mix(.78,.97,fr);}`:'';
  f=f.replace('#include <opaque_fragment>',lit+`\n#include <opaque_fragment>\ngl_FragColor.rgb=inAir(gl_FragColor.rgb,1.);`);
  if(d.kind==='wing'){f=f.replace('varying vec3 vG;','varying vec3 vG,vMapUvW;');p.vertexShader=p.vertexShader.replace('varying vec3 vW,vG;','varying vec3 vW,vG,vMapUvW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMapUvW=vec3(abs(position.x)/1.75,uv.x,0.);')}
  p.fragmentShader=f};
 m.defines={...m.defines,USE_UV:''};m.customProgramCacheKey=()=>name;made.set(id,m);return m}
/** Light that is only added: beams, rings, threads and marks. */
export function lightMaterial(colour:string,strength=1,o:{fade?:'column'|'none';side?:THREE.Side}={}){
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:o.side??THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(colour)},k:{value:strength},uTime:U.time},
  vertexShader:`varying vec2 vU;varying vec3 vP,vN,vV;void main(){vU=uv;vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vP=position;vec4 w=modelMatrix*p;vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform vec3 c;uniform float k,uTime;varying vec2 vU;varying vec3 vP,vN,vV;void main(){float a=1.;${o.fade==='column'?'a=pow(max(1.-vU.y,0.),1.6)*pow(abs(dot(normalize(vN),vV)),1.6)*(.8+.2*sin(uTime*3.-vU.y*18.));':''}gl_FragColor=vec4(c*k*a,1.);}`});return m}

/** Drawn straight to the screen, hand-written light needs the same exposure as everything else. Behind the glow pass this does nothing. */
export function exposed(root:THREE.Object3D){root.traverse(o=>{const m=(o as THREE.Mesh).material as THREE.ShaderMaterial|undefined;if(!m?.isShaderMaterial||m.glslVersion===THREE.GLSL3||m.fragmentShader.includes('tonemapping_fragment'))return;const i=m.fragmentShader.lastIndexOf('}');m.fragmentShader=m.fragmentShader.slice(0,i)+'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';m.needsUpdate=true})}
