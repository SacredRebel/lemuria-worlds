// The material library at run time: two KTX2 texture arrays (scripts/assets/build-surfaces.mjs) shared by the land and every
// building, and the shader text that lays them on. Each surface multiplies the colour a model already has, so a building
// keeps its own palette; the library brings what a flat colour cannot: grain, relief, roughness and small shade.
import {useEffect,useState} from 'react';
import {useThree} from '@react-three/fiber';
import {BufferAttribute,CompressedArrayTexture,Matrix3,Matrix4,MeshLambertMaterial,MeshStandardMaterial,RepeatWrapping,ShaderChunk,Vector3,Vector4,type BufferGeometry,type IUniform,type Material,type Mesh,type Texture,type WebGLRenderer} from 'three';
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js';
import type {Sun} from './Daylight';
import {DEPTH_GLSL,deepOf,SINK_FLAT} from './depth';
import {withSeams} from './meso';
import {ALSO,MICRO,MICRO_GLSL,microOf,MIRROR_GLSL,SHEEN_GLSL} from './micro';
import {respond,respondLights,responseOf,responseUniforms,RESPONSE,RESPONSE_GLSL} from './response';
import {BEVEL,glassLook,layRims,WEAR_GLSL,WEAR_VERTEX,wearOf} from './wear';

export type Library={colour:Texture;relief:Texture;size:number};
/** Same order and widths as SURFACES in scripts/assets/surface-maps.mjs; tests/render-engine.test.ts holds them together. */
export const LAYERS=['grass','soil','rock','gravel','plaster','masonry','timber','cloth','metal','litter','bark-oak','bark-pale','ashlar','boards'] as const;
export const METRES:Record<typeof LAYERS[number],number>={grass:1.6,soil:1.8,rock:3,gravel:1.1,plaster:1.5,masonry:2,timber:1.83,cloth:.27,metal:2,litter:1.5,'bark-oak':1,'bark-pale':1.2,ashlar:3,boards:2};
const kept=new Map<string,Promise<Library>>(),users=new Map<WebGLRenderer,number>();
/** Two halves of an array as one: every mip level holds its layers one after another. */
export function joined([a,b]:CompressedArrayTexture[]):Texture{
 const mips=a.mipmaps!.map((m,i)=>{const x=m.data as unknown as Uint8Array,y=b.mipmaps![i].data as unknown as Uint8Array,data=new Uint8Array(x.byteLength+y.byteLength);data.set(new Uint8Array(x.buffer,x.byteOffset,x.byteLength));data.set(new Uint8Array(y.buffer,y.byteOffset,y.byteLength),x.byteLength);return{...m,data}});
 const t=new CompressedArrayTexture(mips as never,a.image.width,a.image.height,(a.image as{depth:number}).depth+(b.image as{depth:number}).depth,a.format as never,a.type);
 t.colorSpace=a.colorSpace;t.minFilter=a.minFilter;t.magFilter=a.magFilter;t.generateMipmaps=false;a.dispose();b.dispose();return t;
}
async function load(gl:WebGLRenderer,size:number):Promise<Library>{
 const l=new KTX2Loader().setTranscoderPath('/surfaces/basis/').detectSupport(gl);
 try{const[colour,relief]=await Promise.all(['colour','relief'].map(async k=>joined(await Promise.all(['a','b'].map(p=>l.loadAsync(`/surfaces/${k}-${size}-${p}.ktx2`)as unknown as Promise<CompressedArrayTexture>)))));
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
 // Shared by the land and every building: freed only when the last of them has gone, and a moment later, as one often follows.
 useEffect(()=>{users.set(gl,(users.get(gl)??0)+1);return()=>{const n=(users.get(gl)??1)-1;users.set(gl,n);if(!n)setTimeout(()=>{if(users.get(gl))return;users.delete(gl);for(const[k,p]of kept){kept.delete(k);void p.then(l=>{l.colour.dispose();l.relief.dispose()},()=>undefined)}},2000)}},[gl]);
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
/** The light chunks written out in full, for patches that come after. `matte` does the same, with its savings. */
const spelled=(f:string)=>f.replace('#include <lights_fragment_maps>',ShaderChunk.lights_fragment_maps).replace('#include <lights_physical_pars_fragment>',ShaderChunk.lights_physical_pars_fragment);
/** Bends `normal` by a surface that lies along `uv`, in a fragment shader; `s` names the Surf, `u` the coordinates.
 * `k` is a length to the fourth power: a pixel 0.3 mm wide gives 1e-14, so the guard has to be far below that or relief ends at arm's length. */
export const bendBy=(s:string,u:string)=>`{vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition);vec2 t1=dFdx(${u}),t2=dFdy(${u});vec3 a=cross(p2,normal),b=cross(normal,p1),T=a*t1.x+b*t2.x,B=a*t1.y+b*t2.y;float k=max(dot(T,T),dot(B,B));if(k>1e-24){k=inversesqrt(k);normal=normalize(T*k*${s}.bend.x+B*k*${s}.bend.y+normal*${s}.bend.z);}}`;
/** Loose stones and boulders in the scanned rock. `size` is metres a tile. */
export function stoneSurface(lib:Library|null,size:number):MeshLambertMaterial{
 const m=new MeshLambertMaterial({vertexColors:true});if(!lib)return m;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uColour:{value:lib.colour},uRelief:{value:lib.relief}});
  s.vertexShader='varying vec3 vStone,vStoneN;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{mat4 im=modelMatrix;\n#ifdef USE_INSTANCING\nim=modelMatrix*instanceMatrix;\n#endif\nvStone=mod((im*vec4(transformed,1.)).xyz-floor((im*vec4(0.,0.,0.,1.)).xyz/64.)*64.,128.);vStoneN=mat3(im)*objectNormal;}');
  s.fragmentShader='varying vec3 vStone,vStoneN;\n'+LIBRARY_GLSL+'Surf ss;vec2 su;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 n=abs(vStoneN),q=vStone/${size.toFixed(2)};su=n.y>n.x&&n.y>n.z?q.xz:n.x>n.z?q.zy:q.xy;vec2 dx=dFdx(q.xz)+dFdx(q.zy)*.5,dy=dFdy(q.xz)+dFdy(q.zy)*.5;ss=surf(su,${LAYERS.indexOf('rock')}.,dx,dy,1.);diffuseColor.rgb*=ss.tint*ss.open*.8;}`)
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+bendBy('ss','su'))};
 m.customProgramCacheKey=()=>'earth-stone-'+size;return m;
}

/** What each named building material is made of, and how strongly the library shows. */
export const MADE:Record<string,[layer:typeof LAYERS[number],scale:number,colour:number,/** Brings a colour picked for a brighter light down to what the real thing reflects. */dim?:number,/** How deep its joints and grain look; 1 is as made. */depth?:number]>={
 // Untextured meshes only. Preserve the architect's base colour and mapped PBR channels.
 sandstone:['rock',.65,.95,1,.68],granite:['rock',.38,.78,1,.45],marble:['rock',.9,.46,1,.12],
 bamboo:['timber',.45,.7,1,.32],hempcrete:['plaster',.72,1,1,1.3],adobe:['soil',.65,.8,1,.65],
 moss:['grass',.55,.7,1,.65],textile:['cloth',.24,.95,1,1.4],crystal:['plaster',.75,.12,1,.05],
 lemurian_crystal:['plaster',.85,.2,1,.08],
 /* one coat of lime plaster is even in tone to about 6 %: the scan's own stains belong to a ruin */plaster:['plaster',1,.34,1,.42],rammed_earth:['plaster',1.4,1.1],travertine:['ashlar',.6,1.1,1,1],paper:['plaster',.5,.6],/* sawn blocks: the scan's joints are fine, so they are drawn a little deeper */limestone:['ashlar',.8,1.5,1,2.2],fieldstone:['masonry',1,1],
 timber:['timber',1,1],timber_light:['timber',1,1],cedar:['timber',1,1],oak_floor:['boards',1,.6,1.1,.6],oak_leaf:['grass',.6,.9],/* flags cut one by one: the joints are in the model */flagstone:['plaster',.6,1.3,1,1.2],charcoal:['timber',.7,.6],
 /* the weave has 44 threads a tile: 1.2 mm linen, 2.5 mm wool */linen:['cloth',.2,.9,1,1.8],white_linen:['cloth',.2,.9,1,1.8],clay_cloth:['cloth',.2,.9,1,1.8],sage_cloth:['cloth',.2,.9,1,1.8],sand_wool:['cloth',.4,1,1,1.6],wool:['cloth',.4,1,1,1.6],wool2:['cloth',.4,1,1,1.6],cord:['cloth',.4,1,1,1.6],roof_metal:['metal',1,1],roof_sod:['grass',1,1],soil:['soil',1,1],gravel:['gravel',1,1],
 // Cast metal and glaze: no pattern of their own, only the unevenness of a made thing.
 bronze:['plaster',.7,.8,1,.25],copper:['plaster',.7,.8,1,.25],brass:['plaster',.7,.6,1,.2],gold:['plaster',.7,.4,1,.15],brushed_bronze:['plaster',.7,.3,1,.15],bronze_dark:['plaster',.7,.8,1,.25],slate:['rock',.5,.7,1,.4],bark:['bark-oak',1,1],tile_teal:['plaster',.4,.35,1,.2],
 // Fired clay, glaze, straw and paper of the village's own things (craft/).
 terracotta:['plaster',.5,1,1,.7],clay_tile:['plaster',.5,1.4,1,1],fired_clay:['plaster',.5,.9,1,.6],undyed_linen:['cloth',.2,.9,1,1.8],clay:['plaster',.35,.8,1,.4],ceramic:['plaster',.4,.3,1,.15],cream:['plaster',.4,.3,1,.15],straw:['cloth',2.2,1,.9],
 // The seven concept worlds.
 grass:['grass',1,1,.5],path:['gravel',1,1,.62],sand:['gravel',.8,.8,.7],leaf:['grass',.6,.9,.6],sage:['grass',.6,.9,.6],bloom:['grass',.4,.6,.7],ivory:['plaster',1,1,.85],stone:['masonry',1,.9,.7],wood:['timber',1,1],
 compacted_limestone:['gravel',.8,.8,.75],honed_sandstone:['plaster',.8,1,.8],lime_plaster:['plaster',1,1,.85],oiled_cedar:['timber',1,1],weathered_cedar:['boards',1,.8],mulched_growing_bed:['soil',1,1],sage_foliage:['grass',.6,.9,.6],sunlit_foliage:['grass',.6,.9,.6],
};
/** The name the tables know a model's material by. A boulder is one stone: it gets no masonry joints. */
export const calledIn=(name:string)=>{const n=name.toLowerCase().replace(/^massing_/,'').replace(/ /g,'_'),known=ALSO[n];return MADE[n]||!known||!MADE[known]||n.includes('boulder')?n:known};
/** What one square metre of shade, drawn at full white, sends into a room, in the units of the day. Linear RGB: the shades' 2700 K, half
 * balanced out as a camera or an eye does; the strength is set so that
 * a lamp-lit wall 2 m from a pendant is as bright as one 4 m from a window at ten in the morning: a daylight factor of about 1.5 %. */
export const LAMPLIGHT='vec3(4.45,3.5,2.55)';
/** Stored light of one building (scripts/assets/build-room-light.mjs), or null outdoors. */
export type Rooms={sky:Texture;bounce:Texture;min:Vector3;size:Vector3};
/** Lays every triangle flat in metres. For wood and sheet, v runs along the piece: the longer of the two sides that meet square.
 * Plain numbers throughout: a detailed house has 170,000 triangles and arrives while somebody is walking. */
export function layFlat(geometry:BufferGeometry,toModel:Matrix4,along:'long'|'down'|null):BufferGeometry{
 const g=geometry.index?geometry.toNonIndexed():geometry.clone(),p=g.getAttribute('position'),n=p.count,uv=new Float32Array(n*2),at=new Float32Array(n*3),e=toModel.elements;
 for(let i=0;i<n;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);at[i*3]=e[0]*x+e[4]*y+e[8]*z+e[12];at[i*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];at[i*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}
 const E=new Float64Array(9),L=[0,0,0];
 for(let i=0;i+2<n;i+=3){const o=i*3;
  for(let k=0;k<3;k++){const a=o+k*3,b=o+(k+1)%3*3;for(let c=0;c<3;c++)E[k*3+c]=at[b+c]-at[a+c];L[k]=Math.hypot(E[k*3],E[k*3+1],E[k*3+2])}
  // Normal, then the second longest side.
  let nx=E[2]*E[7]-E[1]*E[8],ny=E[0]*E[8]-E[2]*E[6],nz=E[1]*E[6]-E[0]*E[7];const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
  const hi=L[0]>=L[1]&&L[0]>=L[2]?0:L[1]>=L[2]?1:2,p1=hi===0?1:0,p2=hi===2?1:2,mid=(L[p1]>=L[p2]?p1:p2)*3,flat=Math.abs(ny)>.985;let vx=0,vy=0,vz=0;
  if(along==='long'||(flat&&along==='down')){vx=E[mid];vy=E[mid+1];vz=E[mid+2]}else if(flat)vz=1;else vy=1;
  if(along!=='long'){const d=vx*nx+vy*ny+vz*nz;vx-=nx*d;vy-=ny*d;vz-=nz*d}const vl=Math.hypot(vx,vy,vz)||1;vx/=vl;vy/=vl;vz/=vl;
  // One sense for each direction, so the two halves of a board agree.
  if(vx+vy*3.1+vz*1.7<0){vx=-vx;vy=-vy;vz=-vz}
  let ux=vy*nz-vz*ny,uy=vz*nx-vx*nz,uz=vx*ny-vy*nx;if(ux*1.3+uy+uz*.7<0){ux=-ux;uy=-uy;uz=-uz}
  for(let k=0;k<3;k++){const a=o+k*3;uv[(i+k)*2]=at[a]*ux+at[a+1]*uy+at[a+2]*uz;uv[(i+k)*2+1]=at[a]*vx+at[a+1]*vy+at[a+2]*vz}
 }
 g.setAttribute('flatUv',new BufferAttribute(uv,2));g.setAttribute('spot',new BufferAttribute(at,3));return g;
}
/** A building's materials with the library and its stored light laid in. Returns what to free. */
export const dryRoughness:Readonly<Record<string,number>>={
 sandstone:.81,granite:.48,marble:.27,bamboo:.44,hempcrete:.92,adobe:.88,
 moss:.95,textile:.84,crystal:.12,lemurian_crystal:.18,
};
export function finishBuilding(model:Mesh['parent'],lib:Library|null,rooms:Rooms|null,sun:Sun,/** What parts without a name are made of. */plain?:keyof typeof MADE):()=>void{
 const free:(()=>void)[]=[],made=new Map<Material,Material>();if(!model)return()=>undefined;model.updateMatrixWorld(true);const root=new Matrix4().copy(model.matrixWorld).invert(),rel=new Matrix4(),/* From the world's axes to the building's: the stored light and the weather are told in those, whichever way a part or the house itself is turned. */home=new Matrix3().setFromMatrix4(root);
 model.traverse(o=>{const m=o as Mesh;if(!m.isMesh||Array.isArray(m.material)||!(m.material instanceof MeshStandardMaterial))return;
  if(m.material.name==='glass'){const pane=m.material;let g=made.get(pane);if(!g){g=glassLook(pane.clone());const own=g;made.set(pane,own);free.push(()=>own.dispose())}m.material=g;free.push(()=>{m.material=pane});return}
  /* Water in a room is lit by the room: under the open sky's light a bath shone blue. */if(m.material.transparent&&!(rooms&&m.material.name==='water'))return;
  const src=m.material,name=calledIn(src.name)||(src.metalness<.3&&plain)||'',/* A model that wears its own pictures keeps them. */use=lib&&!src.map?MADE[name]:undefined,wear=use?wearOf(name):null,/* Fine grain also goes on a model with its own pictures: they end at a millimetre or two. */fine=Boolean(lib&&(use||src.map&&MICRO[name]));
  // Metal that comes with its own pictures keeps them, but is all metal or none: half is no real thing.
  const whole=lib&&!src.metalnessMap&&src.metalness>.05&&RESPONSE[name]?Number(Boolean(RESPONSE[name].metal)):null;
  if(!use&&!rooms&&!fine){if(whole===null||whole===src.metalness)return;let c=made.get(src);if(!c){const own=src.clone();own.metalness=whole;c=own;made.set(src,own);free.push(()=>own.dispose())}m.material=c;free.push(()=>{m.material=src});return}
  const was=m.geometry;let g=layFlat(was,rel.multiplyMatrices(root,m.matrixWorld),(use??MADE[name])?.[0]==='timber'||(use??MADE[name])?.[0]==='boards'||responseOf(name).drawn?'long':(use??MADE[name])?.[0]==='metal'?'down':null);/* Sheets 50 cm wide, a folded seam at every join; the picture has the shallow ribs between. */if(use&&name==='roof_metal'&&lib!.size>256){const flat=g;g=withSeams(flat,METRES.metal*use[1]/4);if(g!==flat)flat.dispose()}if(wear)layRims(g);m.geometry=g;free.push(()=>{m.geometry=was;g.dispose()});
  let to=made.get(src);
  if(!to){const c=src.clone();
   if(use&&!src.roughnessMap&&Object.prototype.hasOwnProperty.call(dryRoughness,name))c.roughness=dryRoughness[name];
   if(whole!==null)c.metalness=whole;to=c;made.set(src,c);free.push(()=>c.dispose());
   const uniforms:Record<string,IUniform>={uHome:{value:home},...(use&&lib?{uColour:{value:lib.colour},uRelief:{value:lib.relief},/* layer, metres, colour, dim */uMade:{value:new Vector4(LAYERS.indexOf(use[0]),METRES[use[0]]*use[1],use[2],use[3]??1)},uDepth:{value:use[4]??1},uDeep:{value:deepOf(name)},...responseUniforms(responseOf(name),MICRO[name]?.f0)}:{}),...(wear?{uWear:{value:wear}}:{}),...(fine?{uMicro:{value:microOf(name)[0]},uBuild:{value:microOf(name)[1]}}:{}),...(rooms?{uRoomSky:{value:rooms.sky},uRoomBounce:{value:rooms.bounce},uRoomMin:{value:rooms.min},uRoomSize:{value:rooms.size},uBounce:sun.bounce}:{})};
   c.onBeforeCompile=s=>{Object.assign(s.uniforms,uniforms);
    s.vertexShader=(wear?WEAR_VERTEX:'')+'attribute vec2 flatUv;attribute vec3 spot;uniform mat3 uHome;varying vec2 vFlat;varying vec3 vSpot,vSpotN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFlat=flatUv;vSpot=spot;vSpotN=uHome*(mat3(modelMatrix)*normal);'+(wear?'vRim=rim;':''));
    let f='uniform mat3 uHome;varying vec2 vFlat;varying vec3 vSpot,vSpotN;\n'+(use?LIBRARY_GLSL+DEPTH_GLSL+'Surf bs;uniform vec4 uMade;uniform float uDepth;\n'+RESPONSE_GLSL:'')+(rooms?'uniform mediump sampler3D uRoomSky,uRoomBounce;uniform vec3 uRoomMin,uRoomSize,uBounce;vec4 roomSky;vec3 roomBounce,roomLamp;\n':'')+(wear?WEAR_GLSL:'')+(fine?MICRO_GLSL:'')+s.fragmentShader;
    // Joints and grain are followed as far as they are wider than a pixel; past that a wall is read once, not twice.
    if(use){const reach=(lib?.size??0)>512?170:60;
     // Values, not constants: every material of every building shares one shader, so none is compiled while walking.
     f=f.replace('#include <color_fragment>',`#include <color_fragment>
 {vec2 q=vFlat/uMade.y,gx=dFdx(q),gy=dFdy(q);${SINK_FLAT}bs=surf(q,uMade.x,gx,gy,1.-smoothstep(${(reach*.55).toFixed(1)},${reach.toFixed(1)},length(vViewPosition)));bs.bend.xy*=uDepth;bs.open=clamp(mix(1.,bs.open,uDepth),.25,1.);${fine?'/* Small files keep colour in blocks of a hand wide, yellow against grey on pale stone. Its light and dark are good, its hue is not: the hue comes from the material. */if(uMicro.x>.5&&uMicro.x<1.5)bs.tint=mix(vec3(dot(bs.tint,vec3(.2126,.7152,.0722))),bs.tint,.3);':''}diffuseColor.rgb*=mix(vec3(1.),bs.tint,uMade.z)*uMade.w;micro(diffuseColor.rgb);${wear?rooms?'vec3 wp=(vSpot+normalize(vSpotN)*.45-uRoomMin)/uRoomSize;weather(diffuseColor.rgb,all(greaterThan(wp,vec3(0.)))&&all(lessThan(wp,vec3(1.)))?texture(uRoomSky,wp).x:1.);':'weather(diffuseColor.rgb,1.);':''}}`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+bs.rough*.9+mf.rough'+(wear?'+wRough':'')+',.06,1.);')
      // The frame of the surface comes from how it was laid flat, so relief works on walls, slopes and beams alike.
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 if(bs.bend.z<.99999||uBody.w>0.){vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition);vec2 t1=dFdx(vFlat),t2=dFdy(vFlat);vec3 a=cross(p2,normal),b=cross(normal,p1),T=a*t1.x+b*t2.x,B=a*t1.y+b*t2.y;float k=max(dot(T,T),dot(B,B));if(k>1e-24){k=inversesqrt(k);normal=normalize(T*k*bs.bend.x+B*k*bs.bend.y+normal*bs.bend.z);bT=normalize(T-normal*dot(T,normal));bB=cross(normal,bT);}}
${bendBy('mf','vFlat')}${wear?BEVEL:''}`)
      .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=bs.open;reflectedLight.indirectSpecular*=bs.open;reflectedLight.directDiffuse*=mix(1.,bs.open,.45)*sunk;reflectedLight.directSpecular*=bs.open*sunk;');f=respond(f,Boolean(wear))}
    else if(fine)f=f.replace('#include <map_fragment>','#include <map_fragment>\nmicro(diffuseColor.rgb);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+mf.rough,.06,1.);')
     .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+bendBy('mf','vFlat')).replace('#include <aomap_fragment>','#include <aomap_fragment>\n'+SHEEN_GLSL);
    /* What it mirrors and how its fibres shine is said once: by response.ts for what the library covers, by micro.ts for the rest. */if(fine&&!use)f=f.replace('#include <lights_physical_fragment>',MIRROR_GLSL);
    if(rooms)f=f.replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
 {vec3 rn=normalize(vSpotN),rp=(vSpot+rn*.42-uRoomMin)/uRoomSize;vec3 side=smoothstep(vec3(-.02),vec3(.03),rp)*smoothstep(vec3(1.02),vec3(.97),rp);float in3=side.x*side.y*side.z;roomSky=texture(uRoomSky,rp);/* No corner of a room with a window is black: light that has bounced more often than was stored. */{vec4 rb=texture(uRoomBounce,rp);roomBounce=max(rb.rgb,vec3(.022,.02,.017));/* Paper shades at 2700 K, stored as a square root. */roomLamp=rb.a*rb.a*${LAMPLIGHT};}
 /* The stored light says how much there is at a place. Which way a surface faces there, weave and folds included, is what gives soft things their shape: most light comes from the side of the openings, and lamps stand or hang over what they light. */
 vec3 lean=(roomSky.yzw*2.-1.),wn=normalize(uHome*inverseTransformDirection(geometryNormal,viewMatrix)),from=lean/max(roomSky.x,.06);from/=max(1.,length(from));float seen=clamp((roomSky.x+dot(lean,wn))/(.55+.5*rn.y),0.,1.);roomBounce*=1.+dot(wn,from*.5+vec3(0.,.1,0.));roomLamp*=1.+dot(wn,from*.15+vec3(0.,.35,0.));vec3 inside=irradiance*seen+roomBounce*uBounce+roomLamp;irradiance=mix(irradiance,inside,in3);
 vec3 wr=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix);float open=clamp(roomSky.x*1.7,0.,1.);radiance=mix(radiance,radiance*open*open+(roomBounce*uBounce+roomLamp)*.3183,in3);}`);
    f=(lib?.size??0)>512?spelled(f):matte(f);s.fragmentShader=use?respondLights(f):f};
   c.customProgramCacheKey=()=>'earth-building-2-'+(use?wear?'worn':'made':fine?'own':'-')+(rooms?'-rooms':'')+((lib?.size??0)>512?'-fine':'')}
  m.material=to;free.push(()=>{m.material=src});
 });
 return()=>free.reverse().forEach(f=>f());
}
