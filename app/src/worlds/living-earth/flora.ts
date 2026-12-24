// Trees, brush and flowers drawn from code. Trees come from tree.ts, limb by limb; brush is leaf cards over a dark core.
// Leaf shapes are painted into small textures at start-up. No asset files. Illustrative: coast live oak, sycamore,
// chamise-like brush and sage.
import {BufferAttribute,BufferGeometry,Color,DataTexture,DodecahedronGeometry,DoubleSide,IcosahedronGeometry,LinearFilter,LinearMipmapLinearFilter,MeshLambertMaterial,RGBAFormat,SRGBColorSpace,Vector3,MeshDepthMaterial,RGBADepthPacking} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {Air} from './air';
import {thinned} from './render/groves';
import {hash} from './scatter';
import {BARK,growTree,leafPixels,LEAVES,type Kind} from './tree';

type RGB=[number,number,number];
const lin=(hex:string):RGB=>new Color(hex).toArray() as RGB,mix=(a:RGB,b:RGB,t:number):RGB=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

const SIZE=128;
function paint(dabs:{x:number;y:number;a:number;l:number;w:number;t:number}[]){
 const d=new Uint8Array(SIZE*SIZE*4);for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=190;
 for(const q of dabs){const c=Math.cos(q.a),s=Math.sin(q.a),r=Math.ceil(q.l);
  for(let y=Math.max(0,Math.floor(q.y-r));y<=Math.min(SIZE-1,q.y+r);y++)for(let x=Math.max(0,Math.floor(q.x-r));x<=Math.min(SIZE-1,q.x+r);x++){
   const u=((x-q.x)*c+(y-q.y)*s)/q.l,v=(-(x-q.x)*s+(y-q.y)*c)/q.w;if(u*u+v*v>1)continue;const i=(y*SIZE+x)*4,t=Math.min(255,q.t*(1-.18*Math.abs(v))*255);d[i]=d[i+1]=d[i+2]=t;d[i+3]=255}}
 const m=new DataTexture(d,SIZE,SIZE,RGBAFormat);m.colorSpace=SRGBColorSpace;m.generateMipmaps=true;m.minFilter=LinearMipmapLinearFilter;m.magFilter=LinearFilter;m.anisotropy=4;m.needsUpdate=true;return m;
}
/** A spray of leaves, dense in the middle, for the cards of nearby plants. */
export function sprayTexture(){
 const dabs=Array.from({length:230},(_,i)=>{const a=hash(i,1,40)*6.283,r=Math.pow(hash(i,2,40),.62)*52*(.8+.2*Math.sin(a*5));return{x:64+Math.cos(a)*r,y:64+Math.sin(a)*r,a:a+(hash(i,3,40)-.5)*1.8,l:6+hash(i,4,40)*4,w:2.7+hash(i,5,40)*1.4,t:.62+.38*hash(i,6,40)}});
 for(let i=0;i<14;i++)dabs.unshift({x:58+hash(i,7,40)*12,y:58+hash(i,8,40)*12,a:i,l:10,w:8,t:.62});return paint(dabs);
}
/** The leaves of one kind of tree, sharp enough to stand under. */
export function leafTexture(kind:Kind){const m=new DataTexture(leafPixels(kind),LEAVES,LEAVES,RGBAFormat);m.colorSpace=SRGBColorSpace;m.generateMipmaps=true;m.minFilter=LinearMipmapLinearFilter;m.magFilter=LinearFilter;m.anisotropy=4;m.needsUpdate=true;return m}
/** A whole crown on its trunk, for trees too far away to be worth their leaves. Row 0 is the ground. */
export function crownTexture(){
 const dabs:Parameters<typeof paint>[0]=[];for(let i=0;i<20;i++)dabs.push({x:64+Math.sin(i*.5)*2,y:i*2.2,a:1.57,l:5,w:3.4,t:.34});
 const lobes=[[64,82,34,30],[35,66,27,22],[94,68,27,23],[48,90,26,22],[82,92,25,20]];
 for(let i=0;i<900;i++){const o=lobes[i%5],a=hash(i,1,41)*6.283,r=Math.sqrt(hash(i,2,41)),x=o[0]+Math.cos(a)*r*o[2],y=o[1]+Math.sin(a)*r*o[3];dabs.push({x,y,a:hash(i,3,41)*6.3,l:5.5,w:3.6,t:Math.max(.3,Math.min(1,.42+.5*(y-44)/70+.2*Math.sin(a)*r+.16*(hash(i,4,41)-.5)))})}
 return paint(dabs);
}

/** Every part carries position, normal, uv, colour and `leaf` (1 on leaf cards), so parts merge into one draw. */
function part(g:BufferGeometry,low:string,high:string,leaf=0){
 const q=g.index?g.toNonIndexed():g,p=q.getAttribute('position'),n=p.count,c=new Float32Array(n*3),a=lin(low),b=lin(high);q.computeBoundingBox();const y0=q.boundingBox!.min.y,y1=q.boundingBox!.max.y;
 for(let i=0;i<n;i++)c.set(mix(a,b,(p.getY(i)-y0)/(y1-y0||1)),i*3);
 q.setAttribute('color',new BufferAttribute(c,3));q.setAttribute('leaf',new BufferAttribute(new Float32Array(n).fill(leaf),1));q.setAttribute('uv',new BufferAttribute(new Float32Array(n*2).fill(.5),2));return q;
}
/** Leaf cards over a set of lobes (x, y, z, radius, flatness). Light treats the whole crown as one soft shape. */
function cards(lobes:number[][],count:number,size:number,low:string,high:string,seed:number){
 const pos:number[]=[],nor:number[]=[],uv:number[]=[],col:number[]=[],leaf:number[]=[],a=lin(low),b=lin(high),n=new Vector3(),t=new Vector3(),s=new Vector3(),c=new Vector3();
 const y0=Math.min(...lobes.map(o=>o[1]-o[3]*o[4])),y1=Math.max(...lobes.map(o=>o[1]+o[3]*o[4])),cy=y0+(y1-y0)*.3;
 for(let i=0;i<count;i++){
  const o=lobes[i%lobes.length],z=Math.max(-.55,1-2*hash(i,1,seed)),p=hash(i,2,seed)*6.283,r=Math.sqrt(1-z*z);n.set(r*Math.cos(p),z,r*Math.sin(p));
  c.set(o[0]+n.x*o[3]*.86,o[1]+n.y*o[3]*o[4]*.86,o[2]+n.z*o[3]*.86);
  t.set(hash(i,3,seed)-.5,hash(i,4,seed)-.5,hash(i,5,seed)-.5).cross(n).normalize();s.copy(n).cross(t).addScaledVector(n,(hash(i,6,seed)-.5)*.9).normalize();
  const w=size*(.8+.45*hash(i,7,seed)),k=mix(a,b,Math.min(1,Math.max(0,(c.y-y0)/(y1-y0)*.85+(hash(i,8,seed)-.5)*.45))),q=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
  for(const[u,v]of q){const x=c.x+(t.x*u+s.x*v)*w,y=c.y+(t.y*u+s.y*v)*w,d=c.z+(t.z*u+s.z*v)*w;pos.push(x,y,d);const l=Math.hypot(x,y-cy,d)||1;nor.push(x/l,(y-cy)/l+.15,d/l);uv.push(u*.5+.5,v*.5+.5);col.push(...k);leaf.push(1)}
 }
 const g=new BufferGeometry();for(const[name,v,k]of[['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3],['leaf',leaf,1]] as const)g.setAttribute(name,new BufferAttribute(new Float32Array(v),k));return g;
}
/** The shaded inside of a crown, so gaps between leaves look into leaves and not at sky. */
const core=(o:number[],low:string,high:string,k=.74,fine=1)=>{const g=new IcosahedronGeometry(o[3]*k,fine);g.scale(1,o[4],1);g.translate(o[0],o[1],o[2]);return part(g,low,high)};
export type FloraKind='oak'|'sycamore'|'shrub'|'sage'|'rock';
/** The same plants for further off: a third of the shapes to draw, the same outline. Trees keep their own limbs, so nothing changes shape on the way. */
export type Steps={/** Nearest first; each is a list of individuals, in the same order. */oak:BufferGeometry[][];sycamore:BufferGeometry[][];shrub:BufferGeometry[][];sage:BufferGeometry[][];rock:BufferGeometry[][];/** What stands in for a tree in the shadow pictures: middle distance, and the whole valley. */shade:{oak:BufferGeometry[];sycamore:BufferGeometry[]};blob:BufferGeometry};
/** How many different individuals of each tree there are; every place always gets the same one. */
export const TREES=4;
const JOIN=(l:BufferGeometry[])=>{const g=mergeGeometries(l.map(q=>{for(const k of Object.keys(q.attributes))if(!['position','normal','uv','color','leaf'].includes(k))q.deleteAttribute(k);return q}))!;g.computeBoundingSphere();return g};
const B=[[0,.36,0,.36,.8],[.33,.27,.14,.27,.8],[-.29,.26,-.17,.27,.8]],G=[[0,.24,0,.34,.62],[.28,.18,.12,.24,.6],[-.24,.18,.12,.24,.6]];
const grown=(kind:Kind,many:number,rich:boolean)=>Array.from({length:many},(_,i)=>{const t=growTree(kind,i+1,rich),g=new BufferGeometry();for(const[name,v,k]of[['position',t.position,3],['normal',t.normal,3],['uv',t.uv,2],['color',t.color,3],['leaf',t.leaf,1]] as const)g.setAttribute(name,new BufferAttribute(new Float32Array(v),k));g.computeBoundingSphere();return g});
export function flora(rich:boolean):Record<FloraKind,BufferGeometry[]>{
 const n=(v:number)=>Math.round(v*(rich?1:.6)),big=rich?1:1.28;
 const shrub=JOIN([...B.map(o=>core(o,'#232d1b','#46552f',.8)),cards(B,n(54),.17*big,'#46552d','#8d9a58',3)]);
 const sage=JOIN([...G.map(o=>core(o,'#3d4636','#74806a',.82)),cards(G,n(40),.14*big,'#6b7660','#b3bda0',4)]);
 const stone=new DodecahedronGeometry(.8,1);{const p=stone.getAttribute('position');for(let i=0;i<p.count;i++){const k=.84+.3*hash(Math.round(p.getX(i)*30),Math.round(p.getY(i)*30)*7+Math.round(p.getZ(i)*30),9);p.setXYZ(i,p.getX(i)*k*1.2,p.getY(i)*k*.72,p.getZ(i)*k)}stone.computeVertexNormals()}
 return{oak:grown('oak',rich?TREES:2,rich),sycamore:grown('sycamore',rich?TREES:2,rich),shrub:[shrub],sage:[sage],rock:[JOIN([part(stone,'#716b5e','#b3ab98')])]};
}
export function floraSteps(rich:boolean):Steps{
 const near=flora(rich),many=rich?TREES:2,tree=(k:Kind)=>{const plain=rich?grown(k,many,false):near[k],far=plain.map(g=>thinned(g,3,1.62,.022));return rich?[near[k],plain,far]:[near[k],far]},oak=tree('oak'),sycamore=tree('sycamore');
 const shrub=JOIN([...B.map(o=>core(o,'#232d1b','#46552f',.86,0)),cards(B,20,.25,'#46552d','#8d9a58',3)]),sage=JOIN([...G.map(o=>core(o,'#3d4636','#74806a',.88,0)),cards(G,16,.2,'#6b7660','#b3bda0',4)]);
 const blob=new IcosahedronGeometry(.55,0);blob.scale(1,.72,1);blob.translate(0,.68,0);
 return{oak,sycamore,shrub:[near.shrub,[shrub]],sage:[near.sage,[sage]],rock:[near.rock],shade:{oak:oak[oak.length-1].map(g=>thinned(g,1,1,.03)),sycamore:sycamore[sycamore.length-1].map(g=>thinned(g,1,1,.03))},blob};
}

const SWAY=`#ifdef USE_INSTANCING
 vec2 seat=instanceMatrix[3].xz;float gust=.55+.45*sin(uTime*.31+seat.x*.021+seat.y*.017);
 float bend=max(0.,position.y-.2)*uWind*gust;transformed.x+=bend*(.045*sin(uTime*1.25+seat.x*.23)+.03);transformed.z+=bend*.03*sin(uTime*1.05+seat.y*.19);
 transformed+=leaf*uWind*.014*vec3(sin(uTime*4.1+position.y*31.+seat.x),sin(uTime*3.7+position.x*37.),sin(uTime*4.6+position.z*33.));
#endif`;
/** Where shadows are drawn, a crown would shade itself black: leaves pass daylight on to each other, and the sky reaches
 * in from above. Only with shadows on; without them nothing is dark to begin with. */
const scatter=(k:string)=>`#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
 // Under the physical sky shade is already lit; only what leaves pass on to each other is missing.
 totalEmissiveRadiance+=diffuseColor.rgb*uLit*vec3(.5,.56,.3)*vLeaf*.42*clamp(uSun.y*3.+.25,0.,1.)*(1.-uCloud*.45)*(1.-uRain*.7);
#elif defined( USE_SHADOWMAP )
 {float up=.62+.38*(inverseTransformDirection(normal,viewMatrix).y);totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(.34,.36,.4),uLit*vec3(.62,.68,.42)+vec3(.05,.08,.1),vLeaf)*${k}*up*uDay*(1.-uCloud*.3)*(1.-uRain*.55);}
#endif
`;
/** One material per plant kind. `kind` decides what the season does to it: sycamores turn and drop, brush dries a little, oaks stay. */
export function plantMaterial(air:Air,map:DataTexture,kind:FloraKind){
 if(kind==='rock')return new MeshLambertMaterial({vertexColors:true});
 const m=new MeshLambertMaterial({vertexColors:true,map,alphaTest:.42,side:DoubleSide}),tree=kind==='oak'||kind==='sycamore',size=tree?LEAVES:SIZE;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:air.time,uWind:air.wind,uLeaf:air.leaf,uTint:air.leafTint,uGreen:air.green,uWet:air.wet,uSun:{value:air.sun},uLit:{value:air.sky.lit},uDay:air.day,uCloud:air.cloud,uRain:air.rain});
  s.vertexShader='attribute float leaf;uniform float uTime,uWind;varying float vLeaf;varying vec2 vSeat;varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLeaf=leaf;vAt=position;vSeat=vec2(0.);\n#ifdef USE_INSTANCING\nvSeat=instanceMatrix[3].xz;\n#endif\n'+SWAY);
  s.fragmentShader='uniform float uLeaf,uGreen,uWet,uDay,uCloud,uRain;uniform vec3 uTint,uSun,uLit;varying float vLeaf;varying vec2 vSeat;varying vec3 vAt;\n'+(tree?BARK:'')+s.fragmentShader
   // Small mips lose leaf area, so alpha is lifted with distance; trunks and cores stay solid.
   .replace('#include <map_fragment>',`#include <map_fragment>
 {vec2 px=vMapUv*${size}.;float lod=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));diffuseColor.a=mix(1.,diffuseColor.a*(1.+lod*.32),step(.5,vLeaf));}
`+(kind==='sycamore'?'if(vLeaf>.5){float drop=fract(sin(dot(floor(vMapUv*7.)+floor(vSeat),vec2(12.9898,78.233)))*43758.5453);if(drop>uLeaf)discard;}\n':''))
   .replace('#include <color_fragment>','#include <color_fragment>\n'+(kind==='sycamore'?'diffuseColor.rgb*=mix(vec3(1.),uTint,vLeaf);':kind==='oak'?'':'diffuseColor.rgb*=mix(vec3(1.16,1.02,.8),vec3(.94,1.05,.88),uGreen);')+'\ndiffuseColor.rgb*=1.-.14*uWet;'+(tree?`
 // Wood gets its bark; the heart of a crown stays in its own shade.
 float open=vLeaf>.5?clamp(length(vAt.xz)*.8+vAt.y*.35+.12,.42,1.):clamp(1.25-vAt.y*1.1,.45,1.);
 if(vLeaf<.5)diffuseColor.rgb=bark(vColor.rgb,vAt,${kind==='sycamore'?'1.':'0.'})*(1.-.25*uWet);else{
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
 diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.25,.6,.15)))*vec3(1.05,1.,.75),diffuseColor.rgb,.74)*1.3;
 #else
 diffuseColor.rgb*=1.75;
 #endif
 }diffuseColor.rgb*=open;`:''))
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
   // Sunlight comes through leaves when they stand between the eye and the sun.
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+scatter(tree?'2.3':'1.')+(tree?'{vec3 s=normalize((viewMatrix*vec4(uSun,0.)).xyz);float through=max(dot(-normalize(vViewPosition),s),0.);totalEmissiveRadiance+=vLeaf*diffuseColor.rgb*vec3(1.2,1.3,.5)*uLit*through*through*.55*uDay*smoothstep(-.02,.08,uSun.y)*(1.-uCloud*.4)*(1.-uRain);}':''));};
 m.customProgramCacheKey=()=>'earth-plant-'+kind;return m;
}

/** The shadow of a far crown: the same card, turned to face the sun. */
export function crownShade(air:Air,map:DataTexture){
 const m=new MeshDepthMaterial({depthPacking:RGBADepthPacking,map,alphaTest:.4,side:DoubleSide});
 m.onBeforeCompile=s=>{s.uniforms.uSun={value:air.sun};s.vertexShader='attribute vec3 seat;attribute vec4 tree;uniform vec3 uSun;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 sun3=normalize(uSun+vec3(1e-4,0.,0.)),side3=normalize(vec3(sun3.z,0.,-sun3.x)),up3=cross(sun3,side3);vec3 transformed=seat+vec3(0.,tree.y*.5,0.)+side3*position.x*tree.x*.92+up3*(position.y-.5)*tree.y;')};
 m.customProgramCacheKey=()=>'earth-crown-shade';return m;
}
/** Camera-facing crowns: two triangles a tree. `tree` holds width, height, tone and whether it is a sycamore. */
export function crownMaterial(air:Air,map:DataTexture){
 const m=new MeshLambertMaterial({map,alphaTest:.4,side:DoubleSide});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uLeaf:air.leaf,uTint:air.leafTint});
  s.vertexShader='attribute vec3 seat;attribute vec4 tree;varying vec4 vTree;\n'+s.vertexShader
   .replace('#include <beginnormal_vertex>','vTree=tree;vec3 out3=normalize(vec3(cameraPosition.x-seat.x,0.,cameraPosition.z-seat.z)+1e-4);vec3 side3=vec3(out3.z,0.,-out3.x);vec3 objectNormal=normalize(out3*.45+side3*position.x*1.1+vec3(0.,.25+position.y*.7,0.));')
   .replace('#include <begin_vertex>','vec3 transformed=seat+side3*position.x*tree.x+vec3(0.,position.y*tree.y,0.);');
  s.fragmentShader='uniform float uLeaf;uniform vec3 uTint;varying vec4 vTree;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
 {vec2 px=vMapUv*${SIZE}.;float lod=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));float a=diffuseColor.a*(1.+lod*.22);
 vec3 oak=vec3(.115,.16,.055),syc=vec3(.2,.28,.085)*mix(vec3(1.),uTint,1.);diffuseColor.rgb*=mix(oak,syc,vTree.w)*vTree.z;
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
 diffuseColor.rgb*=.8;
 #else
 diffuseColor.rgb*=1.75;
 #endif

 if(vTree.w>.5)a*=mix(.62,1.,uLeaf);diffuseColor.a=a;}`)
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
 m.customProgramCacheKey=()=>'earth-crown';return m;
}
