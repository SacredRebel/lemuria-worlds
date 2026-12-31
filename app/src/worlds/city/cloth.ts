// Dark clothes are never quite black: their fibres stand up and catch the light that lies all round, the sky from above and the sunlit
// floor from below. That is a few hundredths, too little to see on a white robe and everything one sees of a black jacket in its own
// shade. So the shade side of dark cloth gets it here, more where a fold turns up to the sky and less where it turns away, and the
// folds can be read. Only for people in the city, whatever they wear and whoever made it; pale cloth keeps its look.
//  It is an addition to three's own standard material and goes over any patch the material has. No picture, no light, no extra pass.
// `?cloth=off` in the address leaves it out, to compare.
import {Mesh,MeshStandardMaterial,type Material,type Object3D} from 'three';
/** How much of the light round about the fibres give back. 0 where the city is not on the screen. */
export const FIBRE={value:0},FULL=.072;
const ON=!(typeof location!=='undefined'&&new URLSearchParams(location.search).get('cloth')==='off');
const HERE='#include <lights_fragment_end>',FOLDS=HERE+/* glsl */`
#if NUM_HEMI_LIGHTS > 0
{ float dark_ = 1.0 - smoothstep( .02, .20, dot( diffuseColor.rgb, vec3( .30, .55, .15 ) ) );
  #ifdef LM_PART
   dark_ *= max( .12, lmCloth );
  #endif
  if ( dark_ * cityFibre > 0.0 ) { vec3 up_ = hemisphereLights[ 0 ].direction; float turn_ = dot( normal, up_ ), fold_ = turn_ - dot( nonPerturbedNormal, up_ ), open_ = .5 + .5 * turn_;
   vec3 round_ = hemisphereLights[ 0 ].skyColor * open_ * open_ * 1.5 + hemisphereLights[ 0 ].groundColor * ( 1.0 - open_ ) * .8;
   float edge_ = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) );
   reflectedLight.indirectDiffuse += round_ * RECIPROCAL_PI * cityFibre * dark_ * clamp( 1.0 + 3.5 * fold_, .15, 2.4 ) * ( .7 + .9 * edge_ * edge_ ); } }
#endif`;
const worn=new WeakMap<Material,unknown>();
export function cloth(m:Material){
 if(!ON||worn.get(m)===m.onBeforeCompile||!(m instanceof MeshStandardMaterial)||m.transparent||m.alphaTest>0||m.metalness>.5)return;
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.onBeforeCompile=(s,r)=>{before.call(m,s,r);if(s.uniforms.cityFibre)return;s.uniforms.cityFibre=FIBRE;s.fragmentShader='uniform float cityFibre;\n'+s.fragmentShader.replace(HERE,FOLDS)};
 m.customProgramCacheKey=()=>key+'|cloth';worn.set(m,m.onBeforeCompile);m.needsUpdate=true;
}
/** Everything a person wears. May be asked again and again; what is done is done once. */
export const clothAll=(o:Object3D)=>{if(ON)o.traverse(n=>{if(n instanceof Mesh)for(const m of[n.material].flat() as Material[])cloth(m)})};
