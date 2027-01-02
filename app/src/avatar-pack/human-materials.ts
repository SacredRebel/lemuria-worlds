// How Lemuria's people are lit and coloured, on three's own standard material:
//  skin   light bleeds past the shadow's edge, red the furthest (a wrap per colour), and skin's true reflectance of 2.8 %;
//  hair   two streaks of shine across the strands (Kajiya-Kay);
//  eyes   smooth and wet;  cloth  a faint edge of fibres.
// The packed mask made by people_textures.py says which is where, so one body stays one draw call.
import {Color,Mesh,MeshStandardMaterial,ShaderChunk,SkinnedMesh,Vector2,Vector3,Vector4,type Object3D} from 'three';
import type {PersonLook} from './people';
import {breathShape} from './breath-shape';
import {rim} from './rim';

type Means=Partial<Record<'skin'|'skinBody'|'hair'|'cards'|'top'|'bottom',number[]>>;
type Info={part:'body'|'head'|'eyes'|'hair'|'sheet';mean:Means};
export type Dress={/** A robe lies on top: whatever shows of the shirt at a bent elbow has the colour of the robe. */under:(on:boolean)=>void;materials:MeshStandardMaterial[];apply:(look:PersonLook)=>void;/** How far belly and chest are filled, 0..1; `floor` (world height) is where lying hair and heels stop instead of going into the ground. */breath:(belly:number,chest:number,floor?:number)=>void;/** How deep the clothed trunk is in front at belly and chest (breath-shape.ts). */front:number[]};
const MARK:Record<Info['part'],number>={body:0,head:1,eyes:2,hair:3,sheet:4};

const PARS=/* glsl */`
uniform vec4 lmOn; uniform float lmRobe; uniform vec3 lmSkinTo, lmHairTo, lmTopTo, lmLowTo, lmSkinMean, lmSkinMean2, lmHairMean, lmTopMean, lmLowMean;
float lmSkin=0., lmHair=0., lmCloth=0.; vec3 lmUp=vec3(0.,1.,0.);
vec3 lmDye(vec3 c, vec3 to, vec3 mean, float keep){ float l=dot(c,vec3(.2126,.7152,.0722))/max(dot(mean,vec3(.2126,.7152,.0722)),.004); vec3 shade=mix(vec3(l),c/max(mean,vec3(.004)),keep); return to*pow(clamp(shade,0.,3.2),vec3(.85)); }
`;
const COLOUR=/* glsl */`
#ifdef USE_ROUGHNESSMAP
{ vec3 m=texelRoughness.rgb; float body=LM_PART==0?1.:0.; vec3 mean=lmSkinMean;
  #if LM_PART==4
   vec2 u=vRoughnessMapUv; body=(u.x<.5&&u.y<.5)?1.:0.; if(u.y>.5) m=vec3(0.,.6,1.);
  #endif
  lmSkin=m.r; mean=mix(lmSkinMean,lmSkinMean2,body);
  lmHair=(1.-body)*m.b*(1.-m.r); lmCloth=body*(1.-m.r);
  float top=lmCloth*smoothstep(.62,.9,m.b), low=lmCloth*(1.-smoothstep(.1,.38,m.b));
  diffuseColor.rgb=mix(diffuseColor.rgb,lmDye(diffuseColor.rgb,lmSkinTo,mean,.75),lmSkin*lmOn.x);
  diffuseColor.rgb=mix(diffuseColor.rgb,lmDye(diffuseColor.rgb,lmHairTo,lmHairMean,.2),lmHair*lmOn.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,lmDye(diffuseColor.rgb,lmTopTo,lmTopMean,.1),top*lmOn.z);
  diffuseColor.rgb=mix(diffuseColor.rgb,lmTopTo*.93,lmCloth*lmRobe);
  diffuseColor.rgb=mix(diffuseColor.rgb,lmDye(diffuseColor.rgb,lmLowTo,lmLowMean,.1),low*lmOn.w*(1.-lmRobe)); }
#elif LM_PART==3
 lmHair=1.; diffuseColor.rgb=mix(diffuseColor.rgb,lmDye(diffuseColor.rgb,lmHairTo,lmHairMean,.2),lmOn.y);
#endif
lmUp=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
`;
const DIFFUSE='reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
const LIGHT=/* glsl */`
{ float raw=dot(geometryNormal,directLight.direction); vec3 w=vec3(.32,.14,.08); vec3 soft=clamp((vec3(raw)+w)/((1.+w)*(1.+w)),0.,1.);
  vec3 fall=mix(vec3(dotNL),soft,lmSkin); float edge=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),3.);
  reflectedLight.directDiffuse += directLight.color*fall*(1.+lmCloth*.55*edge)*BRDF_Lambert(material.diffuseColor);
  if(lmHair>.01){ vec3 t=lmUp-geometryNormal*dot(lmUp,geometryNormal); t/=max(length(t),.05); vec3 h=normalize(directLight.direction+geometryViewDir);
    vec3 a=normalize(t+geometryNormal*.12), b=normalize(t-geometryNormal*.16); float da=dot(a,h), db=dot(b,h);
    float s=pow(max(0.,sqrt(max(0.,1.-da*da))),90.), s2=pow(max(0.,sqrt(max(0.,1.-db*db))),24.);
    reflectedLight.directSpecular += lmHair*directLight.color*saturate(raw*.6+.4)*dotNL*(s*vec3(.05)+s2*material.diffuseColor*.35); } }
`;
function patch(m:MeshStandardMaterial,uniforms:Record<string,{value:unknown}>,part:Info['part']){
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 lmBelly, lmChest; uniform vec2 lmBreath; uniform float lmFloor;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=lmBelly*lmBreath.x+lmChest*lmBreath.y;')
   .replace('#include <skinning_vertex>','#include <skinning_vertex>\n{ vec3 up=vec3(modelMatrix[0].y,modelMatrix[1].y,modelMatrix[2].y); float under=lmFloor-(modelMatrix*vec4(transformed,1.)).y; if(under>0.) transformed+=up*under/dot(up,up); }');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#define LM_PART ${MARK[part]}\n#include <common>`)
   .replace('#include <lights_physical_pars_fragment>',PARS+lit()).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+COLOUR)
   .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.specularColor=mix(material.specularColor,vec3(.028),lmSkin);');
 };
 // Light goes this far round a cheek (the red of `w` in LIGHT); the land's one sun otherwise stops where a surface turns away.
 m.defines={...m.defines,SUN_PAST:'-.32'};m.customProgramCacheKey=()=>'lemuria-person-'+part;
}
let chunk='';
function lit(){if(!chunk){const src=ShaderChunk.lights_physical_pars_fragment;chunk=src.replace(DIFFUSE,LIGHT);if(chunk===src)console.warn('People: the light model changed; skin keeps three\'s own.')}return chunk}

/** Gives this body its own materials, so two people can wear the same clothes in different colours. */
export function dressPerson(scene:Object3D):Dress{
 const front=[0,0],breathing={value:new Vector2()},ground={value:-1e5},robe={value:0},own=new Map<MeshStandardMaterial,MeshStandardMaterial>(),sets:{info:Info;u:Record<string,{value:unknown}>}[]=[];
 scene.traverse(o=>{if(!(o instanceof Mesh))return;const src=o.material as MeshStandardMaterial,info=src.userData as Info;if(!info.part||!info.mean)return;
  if(o instanceof SkinnedMesh){breathShape(o);(o.geometry.userData.lmFront as number[]|undefined)?.forEach((d,i)=>{front[i]=Math.max(front[i],d)})}
  let m=own.get(src);
  if(!m){m=src.clone();const v=(a?:number[])=>({value:new Vector3(...(a??[.18,.18,.18]) as [number,number,number])}),c=()=>({value:new Color()});
   const u={lmBreath:breathing,lmFloor:ground,lmRobe:robe,lmOn:{value:new Vector4()},lmSkinTo:c(),lmHairTo:c(),lmTopTo:c(),lmLowTo:c(),lmSkinMean:v(info.mean.skin),lmSkinMean2:v(info.mean.skinBody),lmHairMean:v(info.part==='hair'?info.mean.cards:info.mean.hair),lmTopMean:v(info.mean.top),lmLowMean:v(info.mean.bottom)};
   m.envMapIntensity=info.part==='eyes'?1.4:.9;
   patch(m,u,info.part);if(info.part!=='eyes')rim(m,info.part==='hair'?.4:1);own.set(src,m);sets.push({info,u})}
  o.material=m});
 return{front,under:on=>{robe.value=on?1:0},materials:[...own.values()],breath:(belly,chest,floor=-1e5)=>{breathing.value.set(belly,chest);ground.value=floor},apply(look){for(const{u}of sets){(u.lmOn.value as Vector4).set(look.skin?1:0,look.hair?1:0,look.top?1:0,look.bottom?1:0);
  for(const[k,c]of[['lmSkinTo',look.skin],['lmHairTo',look.hair],['lmTopTo',look.top],['lmLowTo',look.bottom]] as const)if(c)(u[k].value as Color).set(c)}}};
}
