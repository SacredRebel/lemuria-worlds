// Rim light: the bright edge that a sun behind somebody, and the sky all round, draw along hair, shoulders and a horse's back, so
// that they stand out from what is behind them. Only for the player, for people and for the horse they ride; land and houses never.
//  It is made of the light that is really there: the scene's own sun with its shadow, lamps, and the soft light of the sky. So it is
//  warm in the evening, cool in shade and gone in the dark, and no world has to set anything.
//  A figure that brings standard materials gets it with one call: rimAll(object). Call rim(material) after any patch of your own.
// `?rim=off` in the address leaves it out (nothing is patched then), to compare; `?film=1&off=rim` does it for the measuring scripts.
import {Mesh,MeshStandardMaterial,ShaderChunk,type Material,type Object3D} from 'three';
import {filmingAllowed} from '../worlds/living-earth/render/allowed';
import {off} from '../worlds/living-earth/render/parts';

/** How strong: from the sun and lamps, and from the sky. Both 0: no edge, whatever the address says. */
export const RIM={sun:.85,sky:.65};
const NOW={sun:{value:RIM.sun},sky:{value:RIM.sky}};
// A script on this computer may turn it down and up in one and the same moment, for pictures that differ in nothing else.
if(typeof window!=='undefined'&&filmingAllowed(window.location))(window as unknown as {__rim?:unknown}).__rim=NOW;
let on:boolean|undefined;
export const rimOn=()=>on??=(RIM.sun>0||RIM.sky>0)&&!off('rim')&&!(typeof location!=='undefined'&&new URLSearchParams(location.search).get('rim')==='off');

const PARS=/* glsl */`#include <common>
uniform float rimSun, rimSky, rimMuch; float rimEdge = 0., rimHigh = 1.;
`;
// From the shape itself and not from its fine relief, or every fold of the cloth would glitter.
const EDGE=/* glsl */`#include <normal_fragment_maps>
{ float k_ = 1. - saturate( dot( nonPerturbedNormal, normalize( vViewPosition ) ) ); rimEdge = smoothstep( .34, .98, k_ ) * rimMuch; rimHigh = mix( .04, 1., smoothstep( -.25, .55, dot( nonPerturbedNormal, viewMatrix[ 1 ].xyz ) ) ); rimEdge *= mix( .35, 1., rimHigh ); }
`;
const DIRECT='vec3 irradiance = dotNL * directLight.color;',SOFT='reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );';
// Only the edge itself pays for it. Most when the light stands behind the figure, little when it stands behind the eye. The edge keeps some of the cloth's own colour.
const SUN=DIRECT+/* glsl */`
if ( rimEdge > 0. ) { float back_ = saturate( .5 - .5 * dot( geometryViewDir, directLight.direction ) );
  reflectedLight.directSpecular += directLight.color * rimSun * rimEdge * smoothstep( -.05, .55, dot( geometryNormal, directLight.direction ) ) * ( .12 + .88 * back_ * back_ ) * ( .22 + .7 * material.diffuseColor ); }`;
// The sky is brightest round the sun, so the soft edge is a little stronger when one looks that way. It comes from above: what is turned
// to the ground (under a belly, under a sleeve) gets next to nothing, or it would read as a white outline.
const SKY=SOFT+/* glsl */`
if ( rimEdge > 0. ) { vec3 round_ = irradiance * rimSky;
  #if NUM_DIR_LIGHTS > 0
  float turn_ = .5 - .5 * dot( geometryViewDir, directionalLights[ 0 ].direction ); round_ += directionalLights[ 0 ].color * rimSun * .42 * ( .15 + .85 * turn_ * turn_ );
  #endif
  reflectedLight.indirectDiffuse += round_ * RECIPROCAL_PI * rimEdge * rimHigh * ( .22 + .7 * material.diffuseColor ); }`;
let warned=false;
/** The fragment shader with the edge in it; the same text when three.js changed and the places are not found. */
export function withRim(frag:string){
 if(frag.includes('rimEdge'))return frag;
 const own=frag.replace('#include <lights_physical_pars_fragment>',ShaderChunk.lights_physical_pars_fragment);
 if([own.includes('#include <common>'),own.includes('#include <normal_fragment_maps>'),own.includes(DIRECT),own.includes(SOFT)].includes(false)){if(!warned){warned=true;console.warn('Rim light: the light model changed; people keep their plain edge.')}return frag}
 return own.replace('#include <common>',PARS).replace('#include <normal_fragment_maps>',EDGE).replace(DIRECT,SUN).replace(SOFT,SKY);
}
const worn=new WeakMap<Material,unknown>();
/** Adds the edge to a standard material, over any patch it already has. `much`: less for loose cards of hair, whose edges are many. */
export function rim<M extends Material>(m:M,much=1):M{
 if(!rimOn()||!(m instanceof MeshStandardMaterial)||worn.get(m)===m.onBeforeCompile)return m;
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.onBeforeCompile=(s,r)=>{before.call(m,s,r);Object.assign(s.uniforms,{rimSun:NOW.sun,rimSky:NOW.sky,rimMuch:{value:much}});s.fragmentShader=withRim(s.fragmentShader)};
 m.customProgramCacheKey=()=>key+'|rim';worn.set(m,m.onBeforeCompile);m.needsUpdate=true;return m;
}
/** Every standard material of a figure. */
export function rimAll(o:Object3D){if(rimOn())o.traverse(n=>{if(n instanceof Mesh)for(const m of[n.material].flat() as Material[])rim(m,m.transparent||m.alphaTest>0?.4:1)});return o}
