// How each building material answers light, on top of the grain and relief of library.ts: how much it mirrors when faced
// (from its index of refraction), whether it is bare metal, metal under tarnish or not metal at all, the pale edge of fibres on
// cloth, and the drawn-out glint of brushed metal. One table of numbers, read as uniforms, so every material still shares one shader.
//
// Sources. IORs: calcite 1.60 (mean of its two rays), quartz 1.544, cellulose 1.53, keratin 1.55, soda-lime glass 1.52.
// Metals, linear reflectance when faced: copper and brass from physicallybased.info (CC0 1.0); gold from Epic's "Physically
// Based Materials". Bronze has no measured entry in either, so BRONZE is an ESTIMATE: three parts that copper to one part that brass.
// Epic and OpenPBR agree that a point is metal or it is not. Paint, rust and thick patina are not; in between is only a blend
// across the width of their edge.
import {Vector4} from 'three';

/** Reflectance of a clear boundary, seen straight on. */
export const f0Of=(ior:number)=>((ior-1)/(ior+1))**2;
type RGB=readonly[number,number,number];
export const COPPER:RGB=[.932,.623,.522],BRASS:RGB=[.91,.778,.423],GOLD:RGB=[1,.766,.336];
/** Estimate, not a measurement: see above. */
export const BRONZE:RGB=[.9265,.6618,.4973];

export type Response={ior:number;
 /** Fibres standing off the surface: how much, and how loosely (0..1). */fuzz?:readonly[amount:number,loose:number];
 /** Bare metal: its reflectance polished, the share of the surface that is still metal, and how much of that is polished rather
  * than tarnished. Tarnished metal keeps the colour the model gives it. Left out: not metal, whatever the model says. */
 metal?:readonly[polished:RGB,bare:number,bright:number];
 /** Drawn along its length: how far the glint is pulled out across the grain, 0..1. */drawn?:number};
const STONE:Response={ior:1.6},SAND:Response={ior:1.544},WOOD:Response={ior:1.53},LINEN:Response={ior:1.53,fuzz:[.5,.55]},WOOL:Response={ior:1.55,fuzz:[.8,.7]},PLAIN:Response={ior:1.5};
export const RESPONSE:Record<string,Response>={
 sandstone:SAND,granite:{ior:1.54},marble:STONE,bamboo:WOOD,hempcrete:PLAIN,adobe:SAND,rammed_earth:SAND,
 moss:{ior:1.45,fuzz:[.35,.8]},textile:LINEN,crystal:{ior:1.544},lemurian_crystal:{ior:1.61},
 limestone:STONE,flagstone:STONE,travertine:STONE,compacted_limestone:STONE,plaster:STONE,lime_plaster:STONE,ivory:STONE,fieldstone:SAND,stone:SAND,honed_sandstone:SAND,gravel:SAND,sand:SAND,
 timber:WOOD,timber_light:WOOD,cedar:WOOD,oiled_cedar:WOOD,weathered_cedar:WOOD,wood:WOOD,paper:WOOD,oak_floor:{ior:1.53,drawn:.35},
 linen:LINEN,white_linen:LINEN,undyed_linen:LINEN,clay_cloth:LINEN,sage_cloth:LINEN,sand_wool:WOOL,
 // Statues, rails and lamps: tarnished metal, patches gone to patina, polished where hands and rain rub it.
 bronze:{ior:1.5,metal:[BRONZE,.92,.12]},copper:{ior:1.5,metal:[COPPER,.88,.15]},brushed_bronze:{ior:1.5,metal:[BRONZE,1,.25],drawn:.7},brass:{ior:1.5,metal:[BRASS,.95,.4]},gold:{ior:1.5,metal:[GOLD,1,.7]},
 // Coated steel: what is seen is the coating.
 roof_metal:PLAIN,
 clay_tile:{ior:1.5},fired_clay:{ior:1.5},terracotta:{ior:1.5},tile_teal:{ior:1.52},
};
export const responseOf=(name:string)=>RESPONSE[name]??PLAIN;
/** Where the patches of the shader's noise begin, so that about `share` of a surface stays metal; past 1 there are none. */
export const patchAt=(share:number)=>share>=1?2:.5+(share-.5)*.42;
/** `uBody`: reflectance when faced, fuzz, its looseness, pull of the glint. `uMetal`: polished colour, and where patina begins (0: not metal). `uBright`: polished share. */
export function responseUniforms(r:Response,/** What the physical detail standard says it mirrors when faced, where it says so. */faced=f0Of(r.ior)){const m=r.metal;return{uBody:{value:new Vector4(faced,r.fuzz?.[0]??0,r.fuzz?.[1]??.5,r.drawn??0)},uMetal:{value:new Vector4(...(m?.[0]??[0,0,0]) as RGB,m?patchAt(m[1]):0)},uBright:{value:m?.[2]??0}}}

const GLINT='reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );';
const SKY='radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );';
/** What the sun does on brushed metal and on fibres. `bT` lies across the grain, `bB` along it. */
const PARS=/* glsl */`
// Estevez and Kulla 2017 for how fibres stand, Neubelt and Pettineo 2013 for how they hide one another.
float fuzzLobe(vec3 l,vec3 v,vec3 n,float loose){float i=1./max(loose*loose,.07),nh=saturate(dot(n,normalize(l+v))),nl=saturate(dot(n,l)),nv=saturate(dot(n,v));return(2.+i)*pow(max(1.-nh*nh,.0078125),i*.5)*.15915494*saturate(1./(4.*(nl+nv-nl*nv)+1e-4));}
// GGX with one width across the grain and another along it (Burley 2012; Heitz 2014 for the shadowing).
vec3 drawnGlint(vec3 l,vec3 v,vec3 n,PhysicalMaterial m,float pull){float a=pow2(m.roughness),at=mix(a,1.,pull*pull),nl=saturate(dot(n,l)),nv=saturate(dot(n,v));vec3 h=normalize(l+v),d=vec3(a*dot(bT,h),at*dot(bB,h),at*a*saturate(dot(n,h)));float w=at*a/max(dot(d,d),1e-7),D=RECIPROCAL_PI*at*a*w*w;
 float gv=nl*length(vec3(at*dot(bT,v),a*dot(bB,v),nv)),gl=nv*length(vec3(at*dot(bT,l),a*dot(bB,l),nl));return F_Schlick(m.specularColor,m.specularF90,saturate(dot(v,h)))*D*saturate(.5/max(gv+gl,1e-5));}
`;
/** Goes at the very top of the fragment text. */
export const RESPONSE_GLSL='uniform vec4 uBody,uMetal;uniform float uBright;vec3 bT=vec3(1.,0.,0.),bB=vec3(0.,1.,0.),fuzzSun=vec3(0.);\n';
const swap=(text:string,from:string,to:string)=>{if(!text.includes(from))throw Error('The light text changed: '+from.slice(0,50));return text.replace(from,to)};
/** Lays the response into a standard material's fragment text.
 * `worn` has the rubs and dirt of wear.ts to go by. */
export function respond(f:string,worn:boolean):string{
 // Metal, or not. A patch of patina has an edge a few millimetres wide; from afar that is less than a pixel and the two average.
 f=swap(f,'#include <metalnessmap_fragment>',`float metalnessFactor=0.;
 if(uMetal.w>0.){float bare=1.,bright=uBright;${worn?'vec3 q=vSpot+64.;float px=length(fwidth(q)),n=wn(q*5.)*.4+mix(.5,wn(q*47.),1.-smoothstep(.004,.012,px))*.35+mix(.5,wn(q*160.),1.-smoothstep(.0012,.0035,px))*.25,w=.07+fwidth(n);bare=smoothstep(-w,w,uMetal.w-n-wDirt*.45+wRub);bright=clamp(uBright*(.4+1.2*n)+wRub,0.,1.);':''}
  diffuseColor.rgb=mix(diffuseColor.rgb*.28,mix(diffuseColor.rgb,uMetal.rgb,bright),bare);metalnessFactor=bare;roughnessFactor=clamp(roughnessFactor+(1.-bare)*.32-bright*bare*.12,.06,1.);}`);
 return swap(f,'#include <lights_physical_fragment>',`#include <lights_physical_fragment>
 material.specularColor=mix(vec3(uBody.x),diffuseColor.rgb,metalnessFactor);
 // Relief finer than a pixel is roughness (Kaplanyan 2016, Tokuyoshi 2019): without this, joints and grain sparkle as one walks.
 {vec3 du=dFdx(normal),dv=dFdy(normal);float r=material.roughness*material.roughness;material.roughness=sqrt(sqrt(min(1.,r*r+min(.5*(dot(du,du)+dot(dv,dv)),.18))));}`)
  // Fibres take from what lies under them what they send back themselves.
  .replace('#include <aomap_fragment>',`if(uBody.y>0.){vec3 pale=mix(vec3(1.),sqrt(max(diffuseColor.rgb,0.)),.6)*uBody.y;float give=IBLSheenBRDF(geometryNormal,geometryViewDir,uBody.z),keep=1.-max3(pale)*give;
  reflectedLight.directDiffuse=reflectedLight.directDiffuse*keep+fuzzSun*pale;reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*keep+irradiance*RECIPROCAL_PI*pale*give;}
 #include <aomap_fragment>`);
}
/** The two light chunks, written out, with the drawn glint, the fuzz and the bent mirror in them. Runs on text `matte` has already
 * been through or on three's own. */
export function respondLights(f:string):string{
 f=swap(f,'void RE_Direct_Physical(',PARS+'void RE_Direct_Physical(').replace('if ( material.roughness < .62 ) '+GLINT,/* on metal the glint is the light, however rough */'if ( material.roughness < .62 || material.specularColor.g > .2 ) '+GLINT);
 f=swap(f,GLINT,`{ if ( uBody.w > 0. ) reflectedLight.directSpecular += irradiance * drawnGlint( directLight.direction, geometryViewDir, geometryNormal, material, uBody.w ); else ${GLINT} }
	if ( uBody.y > 0. ) fuzzSun += irradiance * fuzzLobe( directLight.direction, geometryViewDir, geometryNormal, uBody.z );`);
 return swap(f,SKY,`{ vec3 across = geometryNormal; if ( uBody.w > 0. ) { vec3 b = cross( bB, geometryViewDir ); b = normalize( cross( b, bB ) ); float k = 1. - uBody.w * ( 1. - material.roughness ); k *= k; across = normalize( mix( b, geometryNormal, k * k ) ); } radiance += getIBLRadiance( geometryViewDir, across, material.roughness ); }`);
}
