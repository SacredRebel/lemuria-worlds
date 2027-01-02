// How the Lyran worlds look: skies, surfaces and water. Colours are linear and match the Blender kit (assets/source/lyra/kit.py).
import * as THREE from 'three';
import type {Plan,RealmId} from './plan';
type C=readonly [number,number,number];
export type Mood={top:C;mid:C;low:C;nebula:C;stars:number;sun:readonly [number,number,number];sunColour:C;sunPower:number;ambient:number;fog:number;/** Turns the city's stone into this world's own. */tint:Partial<Record<string,{c:C;rough?:number;glow?:number}>>;
 planets:readonly {at:readonly [number,number,number];r:number;c:C;d:C;ring?:boolean}[]};
const P={violet:{at:[-900,900,-2600],r:.115,c:[.42,.35,1],d:[.07,.05,.3],ring:true},teal:{at:[1500,1250,-2400],r:.055,c:[.12,.75,.8],d:[.01,.12,.2]},moon:{at:[300,1500,-2600],r:.03,c:[.8,.76,.7],d:[.2,.18,.18]},gold:{at:[-1400,1000,-1800],r:.16,c:[1,.66,.3],d:[.35,.12,.05],ring:true}} as const;
export const MOODS:Record<RealmId,Mood>={
 aurelia:{top:[.025,.07,.27],mid:[.34,.3,.52],low:[1.05,.6,.34],nebula:[.7,.25,.5],stars:.5,sun:[-.5,.55,.62],sunColour:[1,.83,.6],sunPower:4.2,ambient:1,fog:.0011,tint:{},planets:[P.violet,P.teal,P.moon]},
 arcturus:{top:[.012,.012,.09],mid:[.06,.05,.32],low:[.32,.3,.85],nebula:[.1,.35,.8],stars:1,sun:[-.4,.5,.6],sunColour:[.78,.82,1],sunPower:2.8,ambient:1,fog:.0045,tint:{stone:{c:[.16,.15,.42],rough:.35},smooth:{c:[.34,.36,.8],rough:.18},relief:{c:[.4,.42,.85],rough:.3},gold:{c:[.75,.82,1]},floor:{c:[.22,.24,.6],rough:.12},leaf:{c:[.12,.2,.6],glow:.25},wood:{c:[.12,.08,.3]},ground:{c:[.11,.1,.32],rough:.5}},planets:[P.gold,P.teal]},
 pleiades:{top:[.03,.16,.34],mid:[.2,.48,.6],low:[1,.74,.6],nebula:[.7,.25,.45],stars:.25,sun:[.55,.5,.45],sunColour:[1,.9,.7],sunPower:3.8,ambient:1.15,fog:.0042,tint:{ground:{c:[.09,.24,.07],rough:.95},plaster:{c:[.8,.6,.5]},leaf:{c:[.07,.3,.12]}},planets:[P.moon,{at:[-1300,900,-1500],r:.09,c:[.5,.85,.95],d:[.08,.2,.35]}]},
 aerie:{top:[.05,.17,.5],mid:[.25,.5,.85],low:[1,.86,.68],nebula:[.4,.4,.5],stars:.1,sun:[.6,.42,.3],sunColour:[1,.88,.66],sunPower:4.4,ambient:1.25,fog:.0028,tint:{ground:{c:[.13,.24,.08],rough:.95}},planets:[P.violet,P.moon]},
 sirius:{top:[.01,.05,.12],mid:[.03,.22,.34],low:[.3,.66,.66],nebula:[.05,.4,.45],stars:.7,sun:[-.35,.6,-.4],sunColour:[.82,.95,1],sunPower:3.1,ambient:1.1,fog:.0065,tint:{stone:{c:[.22,.36,.38]},smooth:{c:[.5,.68,.66]},relief:{c:[.55,.7,.66]},floor:{c:[.3,.5,.52],rough:.15},ground:{c:[.42,.44,.36],rough:.9},leaf:{c:[.03,.24,.2]}},planets:[P.violet,P.gold]},
 moon:{top:[.004,.005,.014],mid:[.012,.014,.035],low:[.05,.055,.1],nebula:[.12,.08,.25],stars:1.6,sun:[.7,.35,.35],sunColour:[1,.95,.88],sunPower:3.8,ambient:1.2,fog:.0016,tint:{stone:{c:[.28,.27,.28]},smooth:{c:[.38,.37,.37]},relief:{c:[.4,.38,.36]},floor:{c:[.25,.25,.27]},gold:{c:[.55,.45,.32],rough:.6},ground:{c:[.2,.195,.2],rough:1},leaf:{c:[.1,.1,.1]}},planets:[{at:[-700,1000,-2000],r:.3,c:[1,.72,.36],d:[.2,.32,.38]}]},
 sun:{top:[.035,.02,.12],mid:[.3,.13,.2],low:[1,.52,.24],nebula:[1,.45,.2],stars:.8,sun:[.05,.95,.1],sunColour:[1,.8,.52],sunPower:1.5,ambient:.6,fog:.0016,tint:{stone:{c:[.6,.48,.34]},smooth:{c:[.72,.62,.5],rough:.35},floor:{c:[.5,.4,.3],rough:.16},ground:{c:[.6,.5,.36],rough:.2}},planets:[P.violet,P.teal,P.gold,P.moon,{at:[1700,600,1400],r:.09,c:[.4,.9,.5],d:[.05,.25,.12]},{at:[-1700,700,1300],r:.07,c:[.9,.9,1],d:[.3,.35,.6]}]},
};
export const NOISE=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float h31(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vn3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn3(p);p=p*2.03+7.1;a*=.5;}return s;}`;
/** A whole sky on one ball: gradient, nebula, stars, sun and sister worlds. Nothing in it is an upscaled picture. */
export function makeSky(){
 const n=6,uniforms={uTime:{value:0},uTop:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uLow:{value:new THREE.Color()},uNeb:{value:new THREE.Color()},uStars:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color()},uDim:{value:1},uP:{value:Array.from({length:n},()=>new THREE.Vector4(0,-1,0,0))},uPC:{value:Array.from({length:n},()=>new THREE.Color())},uPD:{value:Array.from({length:n},()=>new THREE.Color())},uRing:{value:Array(n).fill(0)}};
 const mat=new THREE.ShaderMaterial({uniforms,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:true,vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`uniform float uTime,uStars,uDim;uniform vec3 uTop,uMid,uLow,uNeb,uSun,uSunC;uniform vec4 uP[${n}];uniform vec3 uPC[${n}],uPD[${n}];uniform float uRing[${n}];varying vec3 vD;
${NOISE}
void main(){vec3 d=normalize(vD);float y=d.y;vec3 c=mix(uLow,uMid,smoothstep(0.,.34,y));c=mix(c,uTop,smoothstep(.2,.75,y));
float nb=fbm3(d*2.3+vec3(0.,uTime*.0015,0.)),n2=fbm3(d*5.1+nb*2.);float cloud=smoothstep(.45,.82,nb*.75+n2*.35)*smoothstep(-.02,.3,y);c+=uNeb*cloud*(.35+.9*n2*n2);
vec3 q=d*190.;vec3 id=floor(q);float r=h31(id);vec3 f=fract(q)-.5;float st=step(.985,r)*smoothstep(.34,.0,length(f));c+=st*uStars*smoothstep(.05,.45,y)*(.5+1.6*fract(r*917.))*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),fract(r*331.));
float s=max(0.,dot(d,uSun));c+=uSunC*(pow(s,900.)*22.+pow(s,60.)*.45+pow(s,7.)*.16);
for(int i=0;i<${n};i++){float R=uP[i].w;if(R<=0.)continue;vec3 a=uP[i].xyz;float k=dot(d,a);if(k<.2)continue;vec3 off=d/k-a;float l=length(off)/R;
 vec3 nn=vec3(0.);if(l<1.){vec3 e=off/R;nn=normalize(e-a*sqrt(1.-l*l));float t=fbm3(nn*3.2+a*9.);t=mix(t,.5+.5*sin(nn.y*16.+t*7.),.42);float li=smoothstep(-.18,.75,dot(nn,uSun)),ed=1.-smoothstep(.985,1.,l);vec3 pc=mix(uPD[i],uPC[i],smoothstep(.22,.75,t))*(.1+1.05*li)+uPC[i]*pow(l,7.)*.5*li;c=mix(c,pc+c*.32,ed);}
 else c+=uPC[i]*.16*exp(-(l-1.)*9.);
 if(uRing[i]>0.){vec3 u=normalize(cross(a,vec3(.25,1.,.1))),v=cross(u,a);vec2 g=vec2(dot(off,u),dot(off,v))/R;g.y=(g.y+g.x*.18)*4.6;float rr=length(g);float band=smoothstep(1.35,1.42,rr)*smoothstep(2.15,2.05,rr)*(.35+.65*vn(vec2(rr*26.,3.)));if(!(l<1.&&g.y>0.))c=mix(c,mix(uPC[i],vec3(1.,.86,.66),.6)*.85,band*.55);}}
c=mix(c,uLow*.55,smoothstep(0.,-.3,y));gl_FragColor=vec4(c*uDim,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),mat);mesh.frustumCulled=false;mesh.renderOrder=-10;
 return{mesh,uniforms,set(m:Mood){uniforms.uTop.value.setRGB(...m.top);uniforms.uMid.value.setRGB(...m.mid);uniforms.uLow.value.setRGB(...m.low);uniforms.uNeb.value.setRGB(...m.nebula);uniforms.uStars.value=m.stars;uniforms.uSun.value.set(...m.sun).normalize();uniforms.uSunC.value.setRGB(...m.sunColour);
  uniforms.uP.value.forEach((v,i)=>{const p=m.planets[i];if(!p){v.w=0;return}const d=new THREE.Vector3(...p.at).normalize();v.set(d.x,d.y,d.z,p.r);uniforms.uPC.value[i].setRGB(...p.c);uniforms.uPD.value[i].setRGB(...p.d);uniforms.uRing.value[i]=p.ring?1:0})}};
}
/** Where roofs are: two storeys per half metre, read in the surface shader to keep daylight out of rooms. */
export function roomMap(plan:Plan):THREE.DataTexture{
 const{x0,z0,nx,nz,rooms}=plan.walk,d=new Uint8Array(nx*nz*4),e=(y:number)=>Math.max(1,Math.min(255,Math.round((y+16)*4)));
 for(const[a,b,c,f,g,h]of rooms)for(let j=Math.max(0,Math.floor((c-z0)*2));j<Math.min(nz,Math.ceil((h-z0)*2));j++)for(let i=Math.max(0,Math.floor((a-x0)*2));i<Math.min(nx,Math.ceil((f-x0)*2));i++){const k=(j*nx+i)*4,s=!d[k+1]||Math.abs(d[k]-e(b))<16?k:k+2;d[s]=d[s+1]?Math.min(d[s],e(b)):e(b);d[s+1]=Math.max(d[s+1],e(g))}
 const t=new THREE.DataTexture(d,nx,nz,THREE.RGBAFormat);t.needsUpdate=true;return t;
}
const LOOK:Record<string,{c:C;m:number;r:number;e?:number;tex?:[string,number,string?];a?:number}>={stone:{c:[.78,.58,.36],m:0,r:.88,tex:['ashlar',1,'ashlar-n']},smooth:{c:[.88,.76,.58],m:0,r:.62,tex:['sand',.5,'sand-n']},relief:{c:[.95,.78,.54],m:0,r:.72,tex:['relief',1,'relief-n']},gold:{c:[1,.68,.27],m:.95,r:.3},bronze:{c:[.46,.27,.13],m:1,r:.4},lapis:{c:[.05,.13,.5],m:.1,r:.22},turquoise:{c:[.04,.42,.43],m:.1,r:.26},crystal:{c:[.3,.8,1],m:.1,r:.06,e:.5,a:.82},violet:{c:[.42,.22,.95],m:.1,r:.08,e:.5,a:.86},glow:{c:[1,.76,.4],m:0,r:.5,e:3.2},floor:{c:[.8,.66,.48],m:0,r:.3,tex:['floor',1,'floor-n']},cloth:{c:[.7,.2,.12],m:0,r:.95},stars:{c:[1,1,1],m:.05,r:.6,e:.35,tex:['stars',1]},silver:{c:[.85,.88,.95],m:1,r:.22},dark:{c:[.12,.1,.1],m:0,r:.45},leaf:{c:[.09,.25,.06],m:0,r:.75},plaster:{c:[.88,.78,.63],m:0,r:.92,tex:['sand',.7]},wood:{c:[.27,.14,.065],m:0,r:.8},glass:{c:[.5,.85,.95],m:.2,r:.05,a:.35},ground:{c:[.55,.42,.26],m:0,r:.96,tex:['sand',.6,'sand-n']}};
export type Shared={time:{value:number};near:{value:THREE.Vector3};wake:{value:number};rooms:{value:THREE.Texture|null};box:{value:THREE.Vector4};indoor:{value:number};/** 1: surfaces have relief and grain up close; 0: not (phones). */fine:{value:number}};
export const makeShared=():Shared=>({time:{value:0},near:{value:new THREE.Vector3()},wake:{value:0},rooms:{value:null},box:{value:new THREE.Vector4(0,0,1,1)},indoor:{value:0},fine:{value:1}});
const ROOF=`uniform sampler2D uRooms;uniform vec4 uBox;uniform float uIndoor;varying vec3 vWorld;
float roof1(vec2 g){vec4 t=texture2D(uRooms,(g+.5)*uBox.zw)*255.;float y=(vWorld.y+16.)*4.;return max(step(t.r,y)*step(y,t.g)*step(.5,t.g),step(t.b,y)*step(y,t.a)*step(.5,t.a));}
float roof(){if(uIndoor<.5)return 0.;vec2 g=(vWorld.xz-uBox.xy)*2.-.5,i=floor(g),f=g-i;return mix(mix(roof1(i),roof1(i+vec2(1,0)),f.x),mix(roof1(i+vec2(0,1)),roof1(i+vec2(1,1)),f.x),f.y);}`;
/** What each substance does up close, worked out from the place in the world, so nothing is stretched and no picture is loaded.
 * Writes f: height in metres, darkness of the hollows, change of roughness, and the share of a second colour `t`. `px` is the
 * size of a pixel on the surface in metres; each part fades out before it is finer than that. */
const CRAFT:Record<string,string>={
 // Beaten metal: dents 60 mm across, one hammer blow each; brown-green rust in sheltered places; polished where hands and feet go.
 bronze:'float d=vn3(p*17.),v=smoothstep(.5,.74,vn3(p*2.3+5.)*.8+vn3(p*19.)*.25);f=vec4((.0035*d+.0012*v)*mid,.18*(1.-d)*mid+.1*v,.34*v-.08*d,v*.62);t=vec3(.085,.2,.165);',
 gold:'float d=vn3(p*23.),s=vn3(p*vec3(210.,26.,210.));f=vec4((.0013*d+.0002*s*fine)*mid,.12*(1.-d)*mid,.16*(vn3(p*3.)-.4)+.1*s*fine,0.);',
 silver:'float d=vn3(p*23.),v=smoothstep(.55,.8,vn3(p*3.7));f=vec4(.0022*d*mid,.1*(1.-d)*mid+.25*v,.28*v,0.);',
 // Blue stone in slabs: white veins that fork, flecks of pyrite a few millimetres wide, a polish that varies.
 lapis:'float w=vn3(p*1.7),k=abs(vn3(p*2.6+w*2.)-.5),c=smoothstep(.5,.85,fbm3(p*1.9+w*1.5)),v=(1.-smoothstep(0.,.05,k))*(1.-smoothstep(.0,.05,k))*smoothstep(.5,.8,vn3(p*.9+3.))*.55+c*.5,py=step(.86,vn3(p*85.))*fine;f=vec4(-.0006*v*mid,.35*(1.-w)*(1.-v),.1*w+.14*v,v*.34+py*.8);t=py>.5?vec3(.75,.55,.22):vec3(.5,.55,.68);',
 turquoise:'float w=vn3(p*3.1),k=abs(vn3(p*7.+w*2.)-.5),v=(1.-smoothstep(0.,.05+px*2.,k))*mid;f=vec4(-.0012*v,.1*(1.-w),.25*v,v*.75);t=vec3(.09,.055,.035);',
 // Dressed stone: veins, and the fine marks of the last rubbing.
 smooth:'float w=vn3(p*.8),k=abs(vn3(p*1.35+w*2.4)-.5),v=(1.-smoothstep(0.,.011+px*.4,k))*mid;f=vec4(.0007*vn3(p*90.)*fine-.0008*v,.13*w,.1*v-.12*w,v*.34);t=vec3(.36,.25,.16);',
 plaster:'float d=vn3(p*vec3(5.,7.,5.)),g=vn3(p*70.);f=vec4((.003*d+.0005*g*fine)*mid,.1*(1.-d)+.05*g*fine,0.,0.);',
 wood:'float n=vn3(p*vec3(2.6,1.1,2.6)),r=sin((n*9.+vn3(p*7.)*.9)*6.283),g=vn3(p*vec3(75.,10.,75.));f=vec4((.0016*r+.0012*g*fine)*mid,(.26*(.5-.5*r)+.2*(1.-g)*fine)*mid,-.12*r*mid,0.);',
 // Plain weave, 5 mm a thread: each thread passes over one and under the next. Dye takes unevenly.
 cloth:'vec3 an=abs(normalize(cross(dFdx(vWorld),dFdy(vWorld))));vec2 q=(an.y>an.x&&an.y>an.z?p.xz:an.x>an.z?p.zy:p.xy)*628.3;float c=step(0.,sin(q.x*.5)*sin(q.y*.5)),over=mix(abs(sin(q.x*.5)),abs(sin(q.y*.5)),c);f=vec4(.0011*over*thread+.003*vn3(p*9.)*mid,.3*(1.-over)*thread+.14*vn3(p*2.2),0.,0.);'};
/** Adds what every surface shares: metres-true pictures, and rooms that are darker than the square outside. */
export function dress(m:THREE.MeshStandardMaterial,s:Shared,o:{uv?:number;pulse?:boolean;leaf?:boolean;made?:string}={}){
 const craft=CRAFT[o.made??''];
 m.onBeforeCompile=q=>{q.uniforms.uRooms=s.rooms;q.uniforms.uBox=s.box;q.uniforms.uIndoor=s.indoor;q.uniforms.uTime=s.time;q.uniforms.uNear=s.near;q.uniforms.uWake=s.wake;q.uniforms.uFine=s.fine;
  q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWorld;uniform float uTime;')
   .replace('#include <project_vertex>',`#include <project_vertex>
{vec4 ww=vec4(transformed,1.);
#ifdef USE_INSTANCING
ww=instanceMatrix*ww;
#endif
vWorld=(modelMatrix*ww).xyz;${o.leaf?'mvPosition.xy+=vec2(sin(uTime*1.4+vWorld.x*.6+vWorld.z*.4+vWorld.y*.8),cos(uTime*1.1+vWorld.z*.7)*.5)*.045;gl_Position=projectionMatrix*mvPosition;':''}}`);
  q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\n'+ROOF+(o.pulse?'uniform float uTime,uWake;uniform vec3 uNear;':'')).replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>\nfloat rf=roof();{vec3 warm=vec3(.95,.68,.42)*.34;irradiance=mix(irradiance,irradiance*.05+warm,rf);\n#if defined(USE_ENVMAP)\nradiance*=1.-.72*rf;iblIrradiance*=1.-.93*rf;\n#endif\n}');
  if(craft)q.fragmentShader=q.fragmentShader.replace('#include <common>','#include <common>\nuniform float uFine;'+NOISE.replace(/^[^\n]*\n[^\n]*\n/,'')).replace('#include <color_fragment>',`#include <color_fragment>
vec4 f=vec4(0.);{vec3 p=vWorld,t=vec3(0.);float px=max(length(dFdx(p)),length(dFdy(p))),mid=1.-smoothstep(.02,.08,px),fine=1.-smoothstep(.003,.014,px),thread=1.-smoothstep(.0012,.0035,px);if(uFine>.5){${craft}diffuseColor.rgb=mix(diffuseColor.rgb*(1.-f.y),t,f.w);}}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+f.z,.05,1.);')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(uFine>.5){vec3 a=dFdx(vViewPosition),b=dFdy(vViewPosition),r1=cross(b,normal),r2=cross(normal,a);float d=dot(a,r1)*(gl_FrontFacing?1.:-1.);normal=normalize(abs(d)*normal+sign(d)*(dFdx(f.x)*r1+dFdy(f.x)*r2));}`);
  if(o.pulse)q.fragmentShader=q.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float d=length(vWorld-uNear);totalEmissiveRadiance*=.75+.25*sin(uTime*1.1+vWorld.y*.7+vWorld.x*.13)+1.5*exp(-d*d*.02)+uWake*3.*exp(-pow((d-uWake*0.-mod(uTime*18.,90.))*.12,2.));}');
 };m.customProgramCacheKey=()=>'lyra'+(o.pulse?'p':'')+(o.leaf?'l':'')+(craft?o.made:'');return m;
}
export type Surfaces={get:(name:string,mood:Mood)=>THREE.MeshStandardMaterial;tex:(name:string)=>THREE.Texture;dispose:()=>void};
export function makeSurfaces(base:string,s:Shared,aniso:number):Surfaces{
 const tex=new Map<string,THREE.Texture>(),mats=new Map<string,THREE.MeshStandardMaterial>(),loader=new THREE.TextureLoader();
 const load=(n:string)=>{let t=tex.get(n);if(!t){t=loader.load(base+n+'.webp');t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;if(!n.endsWith('-n')&&n!=='land')t.colorSpace=THREE.SRGBColorSpace;tex.set(n,t)}return t},scaled=(n:string,k:number)=>{const id=n+'*'+k;let t=tex.get(id);if(!t){const b=load(n);t=b.clone();t.source=b.source;t.repeat.set(k*64,k*64);t.wrapS=t.wrapT=THREE.RepeatWrapping;tex.set(id,t)}return t};
 return{tex:load,get(name,mood){
   const key=name+':'+Object.keys(MOODS).find(k=>MOODS[k as RealmId]===mood);let m=mats.get(key);if(m)return m;const l=LOOK[name]??LOOK.smooth,t=mood.tint[name],c=t?.c??l.c;
   m=new THREE.MeshStandardMaterial({color:new THREE.Color(...c),metalness:l.m,roughness:t?.rough??l.r,vertexColors:true,envMapIntensity:l.m>.5?1.15:.8});
   if(l.tex){m.map=scaled(l.tex[0],l.tex[1]);if(l.tex[2]){m.normalMap=scaled(l.tex[2],l.tex[1]);m.normalScale.setScalar(name==='relief'?1.5:.9)}}
   const e=t?.glow??l.e;if(e){m.emissive.setRGB(...(name==='stars'?[1,.75,.35] as const:c));m.emissiveIntensity=e;if(name==='stars'){m.emissiveMap=m.map;m.emissive.setRGB(.9,.8,.6)}}if(l.a){m.transparent=true;m.opacity=l.a;m.depthWrite=l.a>.6}
   if(name==='leaf'||name==='cloth')m.side=THREE.DoubleSide;
   // Carved panels lie on the wall behind them: from far off the two must not fight.
   if(name==='relief'){m.polygonOffset=true;m.polygonOffsetFactor=-2;m.polygonOffsetUnits=-8}
   dress(m,s,{pulse:['crystal','violet','glow'].includes(name),leaf:name==='leaf'||name==='cloth',made:name});mats.set(key,m);return m},
  dispose(){for(const t of tex.values())t.dispose();for(const m of mats.values())m.dispose()}};
}
/** Water: two crossing ripple maps, the sky on it, threads of light that drift with it. */
export function waterMaterial(s:Shared,ripples:THREE.Texture,o:{deep:C;shine:C;threads:number;flow:number}){
 return new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),uTime:s.time,uRip:{value:ripples},uDeep:{value:new THREE.Color(...o.deep)},uShine:{value:new THREE.Color(...o.shine)},uSky:{value:new THREE.Color()},uSun:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color()},uThreads:{value:o.threads},uFlow:{value:o.flow},uNear:s.near},fog:true,
  vertexShader:`varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
  fragmentShader:`uniform float uTime,uThreads,uFlow;uniform sampler2D uRip;uniform vec3 uDeep,uShine,uSky,uSun,uSunC,uNear;varying vec3 vW;\n#include <common>\n#include <fog_pars_fragment>\n${NOISE}
void main(){vec2 p=vW.xz;vec3 a=texture2D(uRip,p*.06+vec2(uTime*uFlow*.012,uTime*.006)).xyz*2.-1.,b=texture2D(uRip,p*.17+vec2(uTime*uFlow*.02,-uTime*.013)).xyz*2.-1.;vec3 n=normalize(vec3((a.x+b.x)*.42,1.,(a.y+b.y)*.42)),v=normalize(cameraPosition-vW);if(v.y<0.)n=-n;
float fr=.03+.97*pow(1.-max(0.,dot(n,v)),5.);vec3 r=reflect(-v,n);vec3 sky=mix(uSky,uShine*.6+uSky*.4,clamp(r.y,0.,1.));vec3 c=mix(uDeep,sky,fr);c+=uSunC*pow(max(0.,dot(r,uSun)),240.)*6.;
float t=vn(vec2(p.x*.05-uTime*uFlow*.12+a.x*.6,p.y*.42+b.y*.5));float th=smoothstep(.045,0.,abs(t-.5))*uThreads;c+=uShine*th*(.35+1.4*exp(-dot(vW-uNear,vW-uNear)*.012));gl_FragColor=vec4(c,mix(.86,1.,fr));
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`});
}
/** The skin of a star gate. */
export function gateMaterial(s:Shared,c:THREE.ColorRepresentation){
 return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{uTime:s.time,uC:{value:new THREE.Color(c)},uOn:{value:1}},vertexShader:'varying vec2 vP;void main(){vP=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uTime,uOn;uniform vec3 uC;varying vec2 vP;${NOISE}
void main(){float r=length(vP),a=atan(vP.y,vP.x);float w=vn(normalize(vP+1e-5)*2.2+vec2(sin(r*5.-uTime)*1.5,r*4.-uTime*.8)+20.)*.6+vn(vP*7.+uTime*.3)*.4;float arms=pow(.5+.5*sin(a*3.+r*9.-uTime*1.6+w*3.),3.);vec3 c=mix(uC*.12,uC,arms*.8+.2*w)+vec3(1.,.95,.85)*(smoothstep(.75,1.,r)*.7+exp(-r*r*14.)*.8);float al=(1.-smoothstep(.97,1.,r))*(.55+.4*arms)*uOn;gl_FragColor=vec4(c*1.3,al);
#include <colorspace_fragment>
}`});
}
