// The material library at run time: two KTX2 texture arrays (scripts/assets/build-surfaces.mjs) shared by the land and every
// building, and the shader text that lays them on. Each surface multiplies the colour a model already has, so a building
// keeps its own palette; the library brings what a flat colour cannot: grain, relief, roughness and small shade.
import {useEffect,useState} from 'react';
import {useThree} from '@react-three/fiber';
import {BufferAttribute,DoubleSide,FrontSide,Matrix4,Mesh as Solid,MeshBasicMaterial,MeshStandardMaterial,RepeatWrapping,ShaderChunk,Vector3,type BufferGeometry,type IUniform,type Material,type Mesh,type Texture,type WebGLRenderer} from 'three';
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js';
import type {Sun} from './Daylight';

export type Library={colour:Texture;relief:Texture;size:number};
/** Same order and widths as SURFACES in scripts/assets/surface-maps.mjs; tests/render-engine.test.ts holds them together. */
export const LAYERS=['grass','soil','rock','gravel','plaster','masonry','timber','cloth','metal'] as const;
export const METRES:Record<typeof LAYERS[number],number>={grass:1.6,soil:1.8,rock:3,gravel:1.1,plaster:2,masonry:2.4,timber:1.2,cloth:.35,metal:1.8};
const kept=new Map<string,Promise<Library>>();
async function load(gl:WebGLRenderer,size:number):Promise<Library>{
 const l=new KTX2Loader().setTranscoderPath('/surfaces/basis/').detectSupport(gl);
 try{const[colour,relief]=await Promise.all(['colour','relief'].map(k=>l.loadAsync(`/surfaces/${k}-${size}.ktx2`)));
  for(const t of[colour,relief]){t.wrapS=t.wrapT=RepeatWrapping;t.anisotropy=Math.min(size>512?8:4,gl.capabilities.getMaxAnisotropy());t.needsUpdate=true}
  return{colour,relief,size}}finally{l.dispose()}
}
/** The library, or null while it loads or if it cannot: surfaces are then drawn in their plain colours. */
export function useLibrary(size:number):Library|null{
 const gl=useThree(s=>s.gl),[lib,set]=useState<Library|null>(null);
 useEffect(()=>{if(!size){set(null);return}let live=true;const key=String(size);
  // The largest size is only made on request (build-surfaces.mjs --hero), so its absence is ordinary.
  if(!kept.has(key))kept.set(key,load(gl,size).catch(e=>size>1024?load(gl,1024):Promise.reject(e)));
  kept.get(key)!.then(l=>{if(live)set(l)},()=>{kept.delete(key)});return()=>{live=false}},[gl,size]);
 useEffect(()=>()=>{for(const[k,p]of kept){kept.delete(k);void p.then(l=>{l.colour.dispose();l.relief.dispose()},()=>undefined)}},[gl]);
 return lib;
}
/** Read one layer. Colours come back around 1, so they can multiply; roughness around 0. */
export const LIBRARY_GLSL=`uniform mediump sampler2DArray uColour,uRelief;
struct Surf{vec3 tint;float high;vec3 bend;float rough;float open;};
Surf surf(vec2 uv,float layer,vec2 dx,vec2 dy){vec4 a=textureGrad(uColour,vec3(uv,layer),dx,dy),b=textureGrad(uRelief,vec3(uv,layer),dx,dy);vec2 n=b.xy*2.-1.;return Surf(a.rgb*4.67,a.a,vec3(n,sqrt(max(0.,1.-dot(n,n)))),(b.z-.5),b.w);}
// The same with its relief fading out: past the distance where a pixel holds many stones, only the colour is read.
Surf surf(vec2 uv,float layer,vec2 dx,vec2 dy,float relief){if(relief>=1.)return surf(uv,layer,dx,dy);vec4 a=textureGrad(uColour,vec3(uv,layer),dx,dy);Surf s=Surf(a.rgb*4.67,a.a,vec3(0.,0.,1.),0.,.86);
 if(relief>0.){vec4 b=textureGrad(uRelief,vec3(uv,layer),dx,dy);vec2 n=(b.xy*2.-1.)*relief;s.bend=vec3(n,sqrt(max(0.,1.-dot(n,n))));s.rough=(b.z-.5)*relief;s.open=mix(.86,b.w,relief);}return s;}
`;

/** On something as rough as soil or plaster a reflection is only the soft light all around, which the light probe has already given. So the
 * picture of the sky, costly to look up for every pixel, is only read where a surface is smooth or wet enough to show it. */
export function matte(fragment:string):string{
 const all=ShaderChunk.lights_fragment_maps,read='radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );';
 if(!all.includes(read))throw Error('three.js changed how it reads the environment');
 // The sun's own glint, likewise: on soil or plaster it is a hundredth of the light, and as long to work out as all the rest of the sun.
 const physical=ShaderChunk.lights_physical_pars_fragment,glint='reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );';
 if(!physical.includes(glint))throw Error('three.js changed how it works out a glint');
 return fragment.replace('#include <lights_fragment_maps>',all.replace(read,`if ( material.roughness < .62 ) { ${read} } else { radiance += irradiance * RECIPROCAL_PI; }`))
  .replace('#include <lights_physical_pars_fragment>',physical.replace(glint,`if ( material.roughness < .62 ) ${glint}`));
}

/** What each named building material is made of, and how strongly the library shows. */
const MADE:Record<string,[layer:typeof LAYERS[number],scale:number,colour:number,/** Brings a colour picked for a brighter light down to what the real thing reflects. */dim?:number,/** How deep its joints and grain look; 1 is as made. */depth?:number]>={
 plaster:['plaster',1,1],rammed_earth:['plaster',1.6,1],travertine:['plaster',.8,1],paper:['plaster',.5,.6],/* sawn blocks, fine pale joints */limestone:['masonry',1.25,.4,1,.3],fieldstone:['masonry',.8,1],
 timber:['timber',1,1],timber_light:['timber',1,1],cedar:['timber',1,1],oak_floor:['timber',1,1],charcoal:['timber',.7,.6],
 linen:['cloth',1,.8],white_linen:['cloth',1,.7],clay_cloth:['cloth',1,.8],sage_cloth:['cloth',1,.8],sand_wool:['cloth',1.8,.9],roof_metal:['metal',1,1],roof_sod:['grass',1,1],soil:['soil',1,1],gravel:['gravel',1,1],
 // The seven concept worlds.
 grass:['grass',1,1,.5],path:['gravel',1,1,.62],sand:['gravel',.8,.8,.7],leaf:['grass',.6,.9,.6],sage:['grass',.6,.9,.6],bloom:['grass',.4,.6,.7],ivory:['plaster',1,1,.85],stone:['masonry',.8,.9,.7],wood:['timber',1,1],
 compacted_limestone:['gravel',.8,.8,.75],honed_sandstone:['plaster',.8,1,.8],lime_plaster:['plaster',1,1,.85],oiled_cedar:['timber',1,1],weathered_cedar:['timber',1,1],mulched_growing_bed:['soil',1,1],sage_foliage:['grass',.6,.9,.6],sunlit_foliage:['grass',.6,.9,.6],
};
/** Stored light of one building (scripts/assets/build-room-light.mjs), or null outdoors. */
export type Rooms={sky:Texture;bounce:Texture;min:Vector3;size:Vector3};
const A=new Vector3(),B=new Vector3(),C=new Vector3(),E1=new Vector3(),E2=new Vector3(),E3=new Vector3(),N=new Vector3();
/** Lays every triangle flat in metres. For wood and sheet, v runs along the piece: the longer of the two sides that meet square. */
export function layFlat(geometry:BufferGeometry,toModel:Matrix4,along:'long'|'down'|null):BufferGeometry{
 const g=geometry.index?geometry.toNonIndexed():geometry.clone(),p=g.getAttribute('position'),uv=new Float32Array(p.count*2),at=new Float32Array(p.count*3);
 for(let i=0;i+2<p.count;i+=3){
  A.fromBufferAttribute(p,i).applyMatrix4(toModel);B.fromBufferAttribute(p,i+1).applyMatrix4(toModel);C.fromBufferAttribute(p,i+2).applyMatrix4(toModel);[A,B,C].forEach((v,k)=>v.toArray(at,(i+k)*3));
  E1.subVectors(B,A);E2.subVectors(C,B);E3.subVectors(A,C);N.crossVectors(E1,E3).normalize();
  const sides=[E1,E2,E3].map(e=>({e:e.clone(),l:e.length()})).sort((a,b)=>b.l-a.l);let v:Vector3;
  if(along==='long')v=sides[1].e.normalize();else{const up=Math.abs(N.y)>.985?(along==='down'?sides[1].e.clone():new Vector3(0,0,1)):new Vector3(0,1,0);v=up.addScaledVector(N,-up.dot(N)).normalize()}
  // One sense for each direction, so the two halves of a board agree.
  if(v.x+v.y*3.1+v.z*1.7<0)v.negate();const u=new Vector3().crossVectors(v,N).normalize();if(u.x*1.3+u.y+u.z*.7<0)u.negate();
  [A,B,C].forEach((q,k)=>{uv[(i+k)*2]=q.dot(u);uv[(i+k)*2+1]=q.dot(v)});
 }
 g.setAttribute('flatUv',new BufferAttribute(uv,2));g.setAttribute('spot',new BufferAttribute(at,3));return g;
}
/** Depth alone, a hair further back than the wall itself. Drawn before everything else, it lets the card skip the rooms behind a wall. */
const FIRST=[FrontSide,DoubleSide].map(side=>new MeshBasicMaterial({name:'first',side,colorWrite:false,fog:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2}));
/** A building's materials with the library and its stored light laid in. Returns what to free. */
export function finishBuilding(model:Mesh['parent'],lib:Library|null,rooms:Rooms|null,sun:Sun,/** What parts without a name are made of. */plain?:keyof typeof MADE,/** A house someone may stand in: its walls are laid down first, so that no pixel is painted twice. */first=false):()=>void{
 const free:(()=>void)[]=[],made=new Map<Material,Material>(),laid:[Mesh,Solid][]=[];if(!model)return()=>undefined;model.updateMatrixWorld(true);const root=new Matrix4().copy(model.matrixWorld).invert(),rel=new Matrix4();
 model.traverse(o=>{const m=o as Mesh;if(!m.isMesh||Array.isArray(m.material)||!(m.material instanceof MeshStandardMaterial)||m.material.transparent)return;
  const src=m.material,use=lib?MADE[src.name.toLowerCase().replace(/^massing_/,'').replace(/ /g,'_')||(src.metalness<.3&&plain)||'']:undefined;if(!use&&!rooms)return;
  const was=m.geometry,g=layFlat(was,rel.multiplyMatrices(root,m.matrixWorld),use?.[0]==='timber'?'long':use?.[0]==='metal'?'down':null);m.geometry=g;free.push(()=>{m.geometry=was;g.dispose()});
  if(first&&!src.alphaTest){const d=new Solid(g,FIRST[src.side===DoubleSide?1:0]);d.name='first';d.renderOrder=-3;d.raycast=()=>undefined;d.matrixAutoUpdate=false;laid.push([m,d])}
  let to=made.get(src);
  if(!to){const c=src.clone();to=c;made.set(src,c);free.push(()=>c.dispose());
   const uniforms:Record<string,IUniform>={...(use&&lib?{uColour:{value:lib.colour},uRelief:{value:lib.relief}}:{}),...(rooms?{uRoomSky:{value:rooms.sky},uRoomBounce:{value:rooms.bounce},uRoomMin:{value:rooms.min},uRoomSize:{value:rooms.size},uBounce:sun.bounce}:{})};
   c.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);
    s.vertexShader='attribute vec2 flatUv;attribute vec3 spot;varying vec2 vFlat;varying vec3 vSpot,vSpotN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFlat=flatUv;vSpot=spot;vSpotN=normal;');
    let f='varying vec2 vFlat;varying vec3 vSpot,vSpotN;\n'+(use?LIBRARY_GLSL+'Surf bs;\n':'')+(rooms?'uniform mediump sampler3D uRoomSky,uRoomBounce;uniform vec3 uRoomMin,uRoomSize,uBounce;vec4 roomSky;vec3 roomBounce;\n':'')+s.fragmentShader;
    // Joints and grain are followed as far as they are wider than a pixel; past that a wall is read once, not twice.
    if(use){const[layer,scale,colour,dim=1,depth=1]=use,reach=(lib?.size??0)>512?170:60;
     f=f.replace('#include <color_fragment>',`#include <color_fragment>
 {vec2 q=vFlat/${(METRES[layer]*scale).toFixed(4)};bs=surf(q,${LAYERS.indexOf(layer)}.,dFdx(q),dFdy(q),1.-smoothstep(${(reach*.55).toFixed(1)},${reach.toFixed(1)},length(vViewPosition)));${depth<1?`bs.bend.xy*=${depth.toFixed(2)};bs.open=mix(1.,bs.open,${depth.toFixed(2)});`:''}diffuseColor.rgb*=mix(vec3(1.),bs.tint,${colour.toFixed(2)})*${dim.toFixed(2)};}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+bs.rough*.9,.06,1.);')
      // The frame of the surface comes from how it was laid flat, so relief works on walls, slopes and beams alike.
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(bs.bend.z<.99999){vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition);vec2 t1=dFdx(vFlat),t2=dFdy(vFlat);vec3 a=cross(p2,normal),b=cross(normal,p1),T=a*t1.x+b*t2.x,B=a*t1.y+b*t2.y;float k=max(dot(T,T),dot(B,B));if(k>1e-12){k=inversesqrt(k);normal=normalize(T*k*bs.bend.x+B*k*bs.bend.y+normal*bs.bend.z);}}`)
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=bs.open;reflectedLight.indirectSpecular*=bs.open;reflectedLight.directDiffuse*=mix(1.,bs.open,.45);')}
    if(rooms)f=f.replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
 {vec3 rn=normalize(vSpotN),rp=(vSpot+rn*.42-uRoomMin)/uRoomSize;vec3 side=smoothstep(vec3(-.02),vec3(.03),rp)*smoothstep(vec3(1.02),vec3(.97),rp);float in3=side.x*side.y*side.z;roomSky=texture(uRoomSky,rp);roomBounce=texture(uRoomBounce,rp).rgb;
 vec3 lean=(roomSky.yzw*2.-1.);float seen=clamp((roomSky.x+dot(lean,rn))/(.55+.5*rn.y),0.,1.);vec3 inside=irradiance*seen+roomBounce*uBounce;irradiance=mix(irradiance,inside,in3);
 vec3 wr=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);float open=clamp(roomSky.x*1.7,0.,1.);radiance=mix(radiance,radiance*open*open+roomBounce*uBounce*.3183,in3);}`);
    s.fragmentShader=(lib?.size??0)>512?f:matte(f)};
   c.customProgramCacheKey=()=>'earth-building-'+(use?use.join():'-')+(rooms?'-rooms':'')+((lib?.size??0)>512?'-fine':'')}
  m.material=to;free.push(()=>{m.material=src});
 });
 for(const[m,d]of laid)m.add(d);free.push(()=>laid.forEach(([m,d])=>m.remove(d)));
 return()=>free.reverse().forEach(f=>f());
}
