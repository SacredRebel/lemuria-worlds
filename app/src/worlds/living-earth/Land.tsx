// Draws the streamed ground, its drainage lines and illustrative planting. Data and rules live in terrain.ts and scatter.ts;
// plant shapes in flora.ts; season, wind and wetness arrive as uniforms from air.ts.
import {useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,type Camera,Color,DoubleSide,Euler,Group,InstancedBufferAttribute,InstancedBufferGeometry,InstancedMesh,type Material,Matrix4,Mesh,MeshBasicMaterial,MeshLambertMaterial,type OrthographicCamera,Quaternion,Vector3} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {Air} from './air';
import {crownMaterial,crownShade,crownTexture,floraSteps,leafTexture,plantMaterial,sprayTexture,type FloraKind} from './flora';
import {depthAt,toShore} from './water';
import {padWeight,wantedTiles,loadTile,type Ground} from './terrain';
import {groundSurface} from './render/ground';
import {useLibrary} from './render/library';
import {type Into,pick,planes,stock} from './render/groves';
import {hidden} from './render/occlusion';
import {off} from './render/parts';
import {brushIn,countryAt,flowerPatch,hash,patch,plantsIn,siteOf,type Channels,type Plant} from './scatter';
import {crowns} from './nature/crowns';
import {Floor} from './nature/LandFloor';
import {FLOOR_MOST,FLOOR_REACH} from './nature/floor';
import {createGovernor} from './nature/budget';
import {isTree,PLANTS,SPECIES_OF,TREE_KINDS,type TreeKind} from './nature/species';

type RGB=[number,number,number];
const lin=(hex:string):RGB=>new Color(hex).toArray() as RGB;
const BRUSH=lin('#4a5930'),LITTER=lin('#7a6445'),DUST=lin('#8d7c5c'),EARTH=lin('#a08258'),STONE=lin('#9b9482'),PATH=lin('#c3b28a'),SILT=lin('#6d5d41');
/** What the ground is made of: a fixed colour for brush, earth, rock and paths, then the share of grass, how damp the grass stays and which
 *  flowers grow there. The season colours the grass in the shader, so spring and summer never rebuild a tile. */
type Tint=[number,number,number,number,number,number,/** Shares of rock and of trodden gravel, for the material library. */number,number];
function tint(g:Ground,c:Channels,x:number,z:number,steep:number,detail:boolean):Tint{
 let r=0,q=0,b=0,grass=1,grit=0,damp=Math.min(1,Math.max(0,patch(x,z,120,1)*1.5-.35));
 const over=(k:RGB,t:number)=>{r+=(k[0]-r)*t;q+=(k[1]-q)*t;b+=(k[2]-b)*t;grass*=1-t};
 // Under the plants: shade and dry twigs below brush, leaf litter below oaks, pale dust between sagebrush.
 const k=countryAt(siteOf(g,c,x,z),x,z);over(BRUSH,Math.min(.9,k.chaparral*(detail?.85:1)+k.scrub*(detail?.4:.6)));over(DUST,k.scrub*.45+k.rock*.3);over(LITTER,(k.oak*.5+k.riparian*.4)*(.6+.4*patch(x,z,14,31)));
 over(EARTH,Math.min(.8,Math.max(0,patch(x,z,46,2)-.62)*1.6)*(1-.8*k.chaparral));over(STONE,Math.min(1,Math.max(0,steep-.72)*2.2));
 if(detail){damp=Math.min(1.6,damp+Math.max(0,1-c.near(x,z)/24)*1.1);let w=0;for(const p of g.pads)w=Math.max(w,padWeight(p,x,z));over(PATH,w*.38);grit=w*.62;
  // Beside the pond the ground is bare wet silt, then a green rim that never dries.
  const s=toShore(g,x,z,16);if(s<16){damp=Math.min(1.6,damp+(1-s/16)*1.2);over(SILT,depthAt(g,x,z)>0?1:Math.max(0,1-s/3.2)*.9)}}
 return[r,q,b,grass,damp,flowerPatch(x,z)*Math.max(0,1-steep*1.6),Math.min(1,Math.max(0,steep-.8)*1.8),grit];
}
const NOISE='float gh(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}\nfloat gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1.,0.)),f.x),mix(gh(i+vec2(0.,1.)),gh(i+vec2(1.,1.)),f.x),f.y);}\n';
/** Grass by season: gold when dry, green after rain, and always greener where water gathers. Shared by the ground and the tufts on it. */
const grassText=(lit:number)=>`uniform float uGreen,uBloom,uWet;
vec3 season(float damp){float g=clamp(uGreen*1.1+(damp-.45)*.42*(.35+uGreen),0.,1.);return mix(mix(vec3(.55,.40,.165),vec3(.40,.335,.115),smoothstep(0.,.35,g)),mix(vec3(.235,.275,.07),vec3(.135,.215,.05),smoothstep(.62,1.,g)),smoothstep(.12,.72,g));}
// Real grass is duller than paint: it reflects about a tenth of the light and is never pure green.
vec3 grassAt(float damp){vec3 c=season(damp);float l=dot(c,vec3(.25,.6,.15));return mix(vec3(l)*vec3(1.04,1.,.8),c,.78)*${lit.toFixed(2)};}
`;
const season=(air:Air)=>({uGreen:air.green,uBloom:air.bloom,uWet:air.wet});
/** Adds close-up grain to the ground, so it stays crisp underfoot without any texture file. */
function groundMaterial(air:Air){
 const m=new MeshLambertMaterial({vertexColors:true});
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,season(air));
  s.vertexShader='attribute vec3 cover;varying vec3 vWorld,vCover;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvCover=cover;vWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vWorld,vCover;\n'+NOISE+grassText(.9)+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float away=length(vWorld-cameraPosition),near=1.-smoothstep(40.,260.,away);vec2 gp=mod(vWorld.xz,1024.);
 float broad=gn(gp*.045),mid=gn(gp*.35),fine=mix(.5,gn(gp*2.3)*.6+gn(gp*11.)*.4,near);
 vec3 grass=grassAt(vCover.y+(broad-.5)*.7);
 // Far off, the tops of the grass catch the light and hide the soil between.
 grass*=mix(.9,1.12,smoothstep(15.,70.,away));
 float f=abs(vCover.z)*uBloom*smoothstep(.35,.75,gn(gp*.9)*.6+mid*.4+.1);grass=mix(grass,vCover.z>0.?vec3(.78,.27,.03):vec3(.2,.16,.42),clamp(f*.62,0.,.6));
 diffuseColor.rgb=(diffuseColor.rgb+grass*vCover.x)*(.7+.24*mid+.36*fine)*(1.-.26*uWet);}`);
 };
 return m;
}
function geometry(position:number[],colour:number[],index:number[],normal?:number[]){
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(position),3));g.setAttribute('color',new BufferAttribute(new Float32Array(colour),3));
 g.setIndex(index);if(normal)g.setAttribute('normal',new BufferAttribute(new Float32Array(normal),3));else g.computeVertexNormals();g.computeBoundingSphere();return g;
}
/** A grid patch with the split terrain.ts walks on, and a skirt that hides hairline joins between detail levels. */
function sheet(ox:number,oz:number,step:number,n:number,height:(x:number,z:number)=>number,colour:(x:number,z:number,steep:number)=>Tint,skip:(cx:number,cz:number)=>boolean,skirt:number){
 const pos:number[]=[],col:number[]=[],cov:number[]=[],hard:number[]=[],nor:number[]=[],idx:number[]=[],w=n+1,h=new Float32Array(w*w);
 for(let r=0;r<w;r++)for(let c=0;c<w;c++)h[r*w+c]=height(ox+c*step,oz+r*step);
 for(let r=0;r<w;r++)for(let c=0;c<w;c++){const x=ox+c*step,z=oz+r*step,at=(a:number,b:number)=>a<0||b<0||a>n||b>n?height(ox+a*step,oz+b*step):h[b*w+a];
  // The slope looks past the edge, so neighbouring sheets are lit alike and no seam shows.
  const sx=(at(c+1,r)-at(c-1,r))/(step*2),sz=(at(c,r+1)-at(c,r-1))/(step*2),l=Math.hypot(sx,1,sz);nor.push(-sx/l,1/l,-sz/l);pos.push(x-ox,h[r*w+c],z-oz);const t=colour(x,z,Math.hypot(sx,sz));col.push(t[0],t[1],t[2]);cov.push(t[3],t[4],t[5]);hard.push(t[6],t[7])}
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){if(skip(ox+(c+.5)*step,oz+(r+.5)*step))continue;const a=r*w+c;idx.push(a,a+w,a+1,a+1,a+w,a+w+1)}
 if(skirt){const edge=(a:number,b:number)=>{const k=pos.length/3;for(const v of[a,b]){pos.push(pos[v*3],pos[v*3+1]-skirt,pos[v*3+2]);nor.push(nor[v*3],nor[v*3+1],nor[v*3+2]);col.push(col[v*3],col[v*3+1],col[v*3+2]);cov.push(cov[v*3],cov[v*3+1],cov[v*3+2]);hard.push(hard[v*2],hard[v*2+1])}idx.push(a,b,k,b,k+1,k,a,k,b,b,k,k+1)};
  for(let i=0;i<n;i++){edge(i,i+1);edge(n*w+i,n*w+i+1);edge(i*w,(i+1)*w);edge(i*w+n,(i+1)*w+n)}}
 const g=geometry(pos,col,idx,nor);g.setAttribute('cover',new BufferAttribute(new Float32Array(cov),3));g.setAttribute('hard',new BufferAttribute(new Float32Array(hard),2));return g;
}

/** Ribbons along the recorded drainage lines inside one tile, laid on the ground. */
function ribbons(g:Ground,c:Channels,key:string){
 const o=g.tileOrigin(key),s=g.world.tile.cells*g.world.grid.cell,pos:number[]=[],col:number[]=[],idx:number[]=[],stone=lin('#8f8a78'),bed=lin('#6f6c58');
 for(const l of c.lines)for(let i=0;i+3<l.length;i+=2){
  const mx=(l[i]+l[i+2])/2,mz=(l[i+1]+l[i+3])/2;if(mx<o.x-s||mx>o.x+2*s||mz<o.z-s||mz>o.z+2*s)continue;
  const dx=l[i+2]-l[i],dz=l[i+3]-l[i+1],len=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(len/2.5)),nx=-dz/(len||1),nz=dx/(len||1);let open=false;
  for(let k=0;k<=n;k++){const x=l[i]+dx*k/n,z=l[i+1]+dz*k/n;if(x<o.x||x>o.x+s||z<o.z||z>o.z+s||g.pads.some(p=>padWeight(p,x,z)>0)||depthAt(g,x,z)>0){open=false;continue}
   const wide=1+hash(Math.round(x),Math.round(z),4)*.5,b=pos.length/3;for(const e of[-1,-.35,.35,1]){const px=x+nx*wide*e,pz=z+nz*wide*e;pos.push(px-o.x,g.natural(px,pz)+(Math.abs(e)<1?.07:.02),pz-o.z);col.push(...(Math.abs(e)<1?bed:stone))}
   if(open)for(let q=0;q<3;q++)idx.push(b-4+q,b+q,b-3+q,b-3+q,b+q,b+1+q);open=true}
 }
 return idx.length?geometry(pos,col,idx):null;
}

type Parts=ReturnType<typeof floraSteps>;
/** Shadow pictures by half width: the nearest one, the middle one, and the one that holds the whole valley. */
const NEAR_HALF=60,MID_HALF=500;
/** The trees and stones of the detailed tiles; brush has its own list (Brush). Each picture takes only the plants it can see, close ones with all their leaves
 * and far ones with fewer (render/groves.ts). In the shadow pictures trees are always drawn plainly: nobody can tell from a shadow. */
function Plants({tiles,hidden,parts,material,shadow,steps}:{tiles:readonly Tile[];hidden:MutableRefObject<ReadonlySet<string>>;parts:Parts;material:Record<FloraKind,MeshLambertMaterial>;shadow:boolean;steps:readonly number[]}){
 const own=useMemo(()=>{
  const root=new Group();root.name='plants';root.matrixAutoUpdate=false;
  const make=(shape:BufferGeometry,m:Material,n:number,colour:boolean)=>{const q=new InstancedMesh(shape,m,Math.max(1,n));if(colour)q.instanceColor=new InstancedBufferAttribute(new Float32Array(Math.max(1,n)*3),3);q.count=0;q.visible=false;q.frustumCulled=false;q.matrixAutoUpdate=false;root.add(q);return q};
  const into=(q:InstancedMesh):Into=>({at:q.instanceMatrix.array as Float32Array,tone:q.instanceColor?q.instanceColor.array as Float32Array:null,n:0});
  const cloth=Object.fromEntries(TREE_KINDS.map(k=>[k,new MeshBasicMaterial({map:material[k].map,alphaTest:.42,side:DoubleSide})])) as Record<TreeKind,MeshBasicMaterial>,round=new MeshBasicMaterial();
  const lots=PLANTS.flatMap(kind=>parts.levels[kind][0].map((_,which)=>{
   const from=stock(tiles,p=>p.kind===kind&&Math.floor(p.tone*997)%parts.levels[kind][0].length===which);if(!from.n)return null;const levels=parts.levels[kind].map(l=>make(l[which],material[kind],from.n,true));
   // Trees throw their shadows from plain copies; low brush only right beside the player.
   const tree=isTree(kind),casts=shadow&&kind!=='rock'&&!off('cast-plants'),shade=casts?make(isTree(kind)?parts.shade[kind][which]:levels.length>1?parts.levels[kind][1][which]:parts.levels[kind][0][which],isTree(kind)?cloth[kind]:material[kind],from.n,false):null,blob=casts&&tree?make(parts.blob,round,from.n,false):null;
   for(const q of levels)q.receiveShadow=true;
   return{from,tree,levels,out:levels.map(into),shade,shadeOut:shade&&[into(shade),{at:new Float32Array(from.n*16),tone:null,n:0}],blob,few:0,all:0};
  })).filter((l):l is NonNullable<typeof l>=>l!==null);
  for(const l of lots){if(!l.shade)continue;const s=l.shade;s.castShadow=true;
   // Only in shadow pictures, and in the nearest one only what stands near. The count is put back at once.
   s.onBeforeRender=()=>{s.count=0};s.onAfterRender=()=>{s.count=l.all};s.onBeforeShadow=((_r:unknown,_o:unknown,_c:unknown,eye:OrthographicCamera)=>{s.count=eye.right<NEAR_HALF?l.few:eye.right<MID_HALF&&l.tree?l.all:0}) as never;s.onAfterShadow=()=>{s.count=l.all};
   if(l.blob){const b=l.blob;b.castShadow=true;b.instanceMatrix=new InstancedBufferAttribute(l.from.at,16);b.count=l.from.n;b.visible=true;b.onBeforeRender=()=>{b.count=0};b.onAfterRender=()=>{b.count=l.from.n};b.onBeforeShadow=((_r:unknown,_o:unknown,_c:unknown,eye:OrthographicCamera)=>{b.count=eye.right<MID_HALF?0:l.from.n}) as never;b.onAfterShadow=()=>{b.count=l.from.n}}}
  root.traverse(o=>{o.raycast=()=>undefined});
  return{root,lots,cloth:[round,...Object.values(cloth)]};
 },[tiles,parts,material,shadow]);
 useEffect(()=>()=>{own.root.children.forEach(o=>(o as InstancedMesh).dispose());own.cloth.forEach(m=>m.dispose())},[own]);
 const scene=useThree(s=>s.scene);
 useEffect(()=>{
  const k=new Matrix4(),eye=new Vector3(),view=new Float32Array(24),was=new Float32Array(16),shown=new Uint8Array(tiles.length),last=new Vector3(1e9,0,0);let sign='';
  // Just before anything is drawn, so a fast turn never shows a gap. Runs for the screen and for the pond's mirror alike.
  const look=(_r:unknown,_s:unknown,camera:Camera)=>{
   camera.updateMatrixWorld();k.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);let bits='';tiles.forEach((t,i)=>{shown[i]=hidden.current.has(t.key)?0:1;bits+=shown[i]});
   let same=bits===sign;if(same)for(let i=0;i<16;i++)if(Math.abs(k.elements[i]-was[i])>1e-5){same=false;break}if(same)return;sign=bits;was.set(k.elements);eye.setFromMatrixPosition(camera.matrixWorld);planes(k.elements,view);
   for(const l of own.lots){pick(l.from,eye,view,shown,l.levels.length>2?steps:l.levels.length>1?[steps[0],1e4]:[1e4],l.out);l.levels.forEach((q,i)=>{const n=l.out[i].n;q.count=n;q.visible=n>0;if(n){q.instanceMatrix.clearUpdateRanges();q.instanceMatrix.addUpdateRange(0,n*16);q.instanceMatrix.needsUpdate=true;q.instanceColor!.clearUpdateRanges();q.instanceColor!.addUpdateRange(0,n*3);q.instanceColor!.needsUpdate=true}})}
   if(!shadow||last.distanceToSquared(eye)<16)return;last.copy(eye);
   // Near ones first, so the nearest shadow picture can stop there. The middle picture reaches 230 m ahead of the camera.
   for(const l of own.lots){if(!l.shade||!l.shadeOut)continue;pick(l.from,eye,null,null,l.tree?[64,235]:[64,64.01],l.shadeOut as Into[]);const[a,b]=l.shadeOut,all=a.n+(l.tree?b.n:0);if(l.tree)a.at.set(b.at.subarray(0,b.n*16),a.n*16);l.few=a.n;l.all=all;l.shade.count=all;l.shade.visible=all>0;l.shade.instanceMatrix.needsUpdate=true}
  };
  const before=scene.onBeforeRender;scene.onBeforeRender=look as never;return()=>{if(scene.onBeforeRender===(look as never))scene.onBeforeRender=before};
 },[own,scene,tiles,hidden,shadow,steps]);
 return<primitive object={own.root}/>;
}

/** Every tree that is too far for its leaves, out to `reach`, in one draw of camera-facing crowns. Tiles beyond the detailed land are planted from the overview, one a frame. */
function Woods({ground,channels,where,near,tiles,material,detail,shade}:{/** With real sunlight a far crown throws a shadow too. */shade:Material|null;ground:Ground;channels:Channels;where:()=>{x:number;z:number};near:MutableRefObject<ReadonlySet<string>>;tiles:MutableRefObject<ReadonlyMap<string,Tile>>;material:MeshLambertMaterial;detail:Detail}){
 const wood=useMemo(()=>{const w=crowns(material,detail.woods);if(shade){w.mesh.castShadow=!off('cast-woods');w.mesh.receiveShadow=true;w.mesh.customDepthMaterial=shade}return w},[material,detail,shade]);useEffect(()=>()=>wood.dispose(),[wood]);
 const known=useRef(new Map<string,Plant[]>()),last=useRef(''),clock=useRef(0);useEffect(()=>{const k=known.current;return()=>k.clear()},[ground,detail]);
 useFrame((_,dt)=>{
  const p=where(),keys=wantedTiles(ground.world,p.x,p.z,detail.reach),todo=keys.find(k=>!tiles.current.has(k)&&!known.current.has(k));
  // Far away one tree stands for its neighbours, so the count stays small and the line of the woods stays whole.
  if(todo)known.current.set(todo,plantsIn(ground,channels,todo,detail.density*.62).filter(q=>isTree(q.kind)));
  clock.current+=dt;if(clock.current<.4)return;clock.current=0;
  const sign=keys.length+'|'+[...near.current].join()+'|'+known.current.size+'|'+tiles.current.size+'|'+keys[0];if(sign===last.current)return;last.current=sign;
  if(known.current.size>260){const keep=new Set(keys);for(const k of known.current.keys())if(!keep.has(k))known.current.delete(k)}
  wood.begin();for(const k of keys){if(near.current.has(k))continue;const far=tiles.current.has(k)?1:1.22;for(const q of tiles.current.get(k)?.plants??known.current.get(k)??[])if(isTree(q.kind)&&!wood.add(q,far))break}
  wood.end();
 });
 return<primitive object={wood.mesh}/>;
}

/** How much of nature's budget is in use. Off while a film is shot, so every frame of it is the same picture. */
function useBudget(air:Air){
 const g=useMemo(()=>createGovernor(),[]),was=useRef(0),level=useRef(1);
 useFrame(()=>{const now=performance.now(),d=(now-was.current)/1000;was.current=now;level.current=(window as unknown as{__livingEarthFilm?:unknown}).__livingEarthFilm?1:g.frame(d);(window as unknown as{__earthNature?:unknown}).__earthNature=()=>({budget:level.current,hour:air.now.hour,rain:air.now.rain})});return level;
}
/** Brush: whole plants close by, outlines beyond, and fewer but larger outlines far off, so slopes stay covered at any distance for a fixed cost. */
function Brush({budget,ground,channels,where,material,parts,leaf,detail,real}:{real:boolean;budget:MutableRefObject<number>;ground:Ground;channels:Channels;where:()=>{x:number;z:number};material:MeshLambertMaterial;parts:Parts;leaf:Record<FloraKind,MeshLambertMaterial>;detail:Detail}){
 const far=useMemo(()=>{const f=crowns(material,detail.outlines);f.mesh.receiveShadow=real;return f},[material,detail,real]);useEffect(()=>()=>far.dispose(),[far]);
 const near=useMemo(()=>PLANTS.filter(k=>k!=='rock'&&!isTree(k)).flatMap(kind=>parts.levels[kind][0].map((shape,which)=>{const m=new InstancedMesh(shape,leaf[kind],detail.bushes);m.count=0;
  // Brush throws its shadow only into the nearest of the three pictures; in the others it is smaller than a point.
  if(real){let n=0;m.onBeforeShadow=((_r:unknown,_o:unknown,_c:unknown,eye:OrthographicCamera)=>{n=m.count;if(eye.right>=NEAR_HALF)m.count=0}) as never;m.onAfterShadow=()=>{m.count=n}}
  m.frustumCulled=false;m.castShadow=detail.shadows;m.receiveShadow=true;m.setColorAt(0,new Color());return{kind,which,m}})),[parts,leaf,detail,real]);useEffect(()=>()=>near.forEach(q=>q.m.dispose()),[near]);
 const known=useRef(new Map<string,Plant[]>()),at=useRef({x:1e9,z:1e9,n:-1,t:-1,b:1});useEffect(()=>{at.current.n=-1;const k=known.current;return()=>k.clear()},[ground,detail,near,far]);
 useFrame(()=>{
  const p=where(),keys=wantedTiles(ground.world,p.x,p.z,detail.brush),todo=keys.find(k=>!known.current.has(k));if(todo)known.current.set(todo,brushIn(ground,channels,todo,detail.density));
  const l=at.current;if(Math.hypot(p.x-l.x,p.z-l.z)<7&&l.n===known.current.size&&l.t===ground.loaded&&l.b===budget.current)return;
  // While the first tiles arrive, the slopes behind them can wait for the next one.
  if(todo&&l.n>0&&known.current.size%4&&keys.length-known.current.size>1)return;
  at.current={x:p.x,z:p.z,n:known.current.size,t:ground.loaded,b:budget.current};if(known.current.size>90){const keep=new Set(keys);for(const k of known.current.keys())if(!keep.has(k))known.current.delete(k)}
  for(const q of near)q.m.count=0;far.begin();const m=new Matrix4(),q4=new Quaternion(),e=new Euler(),v=new Vector3(),s=new Vector3(),c=new Color(),R=detail.bushReach*Math.sqrt(budget.current);
  for(const k of keys)for(const q of known.current.get(k)??[]){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d>detail.brush)continue;
   if(d<R){const mesh=near.find(b=>b.kind===q.kind&&b.which===(q.tone<.5?0:1))!.m,i=mesh.count;if(i<detail.bushes*budget.current){mesh.count=i+1;e.set(0,q.yaw,0);q4.setFromEuler(e);mesh.setMatrixAt(i,m.compose(v.set(q.x,ground.natural(q.x,q.z)-.04,q.z),q4,s.set(q.size,q.size*(.86+q.tone*.3),q.size)));const t=.8+q.tone*.38;mesh.setColorAt(i,c.setRGB(t*(.94+q.tone*.14),t,t*.95));continue}}
   const share=d<R*2.2?1:Math.max(.12*budget.current,(R*2.2/d)**1.35);if((q.tone*7919)%1>share)continue;if(!far.add(q,Math.min(2.6,share**-.5)))break}
  far.end();for(const q of near){q.m.visible=q.m.count>0;q.m.instanceMatrix.needsUpdate=true;q.m.instanceColor!.needsUpdate=true}
 });
 return<><primitive object={far.mesh}/>{near.map(q=><primitive key={q.kind+q.which} object={q.m}/>)}</>;
}

/** Metres from the middle of a tile's bounding sphere to its highest point. */
const topOf=(g:BufferGeometry)=>{if(g.userData.top===undefined){g.computeBoundingBox();g.userData.top=g.boundingBox!.max.y-g.boundingSphere!.center.y}return g.userData.top as number};
type Tile={key:string;ground:BufferGeometry;channel:BufferGeometry|null;plants:Plant[];origin:{x:number;z:number}};
/** `near`: detailed ground; `plants`: full plants; `reach` and `woods`: how far and how many distant crowns. */
export type Detail={near:number;plants:number;density:number;grass:number;/** Metres between tufts. */tuft?:number;flowers:number;reach:number;woods:number;/** Brush: whole plants of one kind and shape, out to `bushReach`; then outlines, out to `brush`. */bushes:number;bushReach:number;brush:number;outlines:number;shadows:boolean;/** Metres at which a tree first loses leaves, and loses most of them. */fine:readonly number[]};
export const RICH:Detail={near:620,plants:190,density:1,grass:8500,flowers:1500,reach:2300,woods:14000,bushes:420,bushReach:52,brush:900,outlines:20000,shadows:true,fine:[50,110,1e4]},ULTRA:Detail={near:620,plants:230,density:1,grass:26000,flowers:2600,tuft:.34,reach:3000,woods:18000,bushes:520,bushReach:70,brush:1100,outlines:26000,shadows:true,fine:[95,190,1e4]},LIGHT:Detail={near:230,plants:70,density:.55,grass:1700,flowers:320,reach:900,woods:2600,bushes:60,bushReach:24,brush:380,outlines:3600,shadows:false,fine:[42,1e4]};

/** The ground is the largest and dearest surface, so it is painted after the houses and trees that stand before it. */
const LAST=1;
/** `maps`: pixels a side of the material library; 0 keeps the plain painted ground of Low. */
export function LandView({ground,channels,where,detail,onTiles,onError,air,maps=0}:{maps?:number;ground:Ground;channels:Channels;where:()=>{x:number;z:number};detail:Detail;onTiles:(plants:ReadonlyMap<string,Plant[]>)=>void;onError:(failed:boolean)=>void;air:Air}){
 const budget=useBudget(air),lib=useLibrary(off('land')?0:maps),material=useMemo(()=>lib?groundSurface(air,lib,NOISE,grassText(.62)):groundMaterial(air),[air,lib]),strip=useMemo(()=>new MeshLambertMaterial({vertexColors:true,side:DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),[]);
 const spray=useMemo(()=>sprayTexture(),[]),needles=useMemo(()=>sprayTexture(true),[]),leaves=useMemo(()=>Object.fromEntries(TREE_KINDS.map(k=>[k,leafTexture(k)])) as Record<typeof TREE_KINDS[number],ReturnType<typeof leafTexture>>,[]),parts=useMemo(()=>floraSteps(detail.shadows),[detail]),leaf=useMemo(()=>Object.fromEntries(PLANTS.map(k=>[k,plantMaterial(air,isTree(k)?leaves[k]:SPECIES_OF[k].fine?needles:spray,k)])) as Record<FloraKind,MeshLambertMaterial>,[air,spray,needles,leaves]);
 useEffect(()=>()=>material.dispose(),[material]);useEffect(()=>()=>{spray.dispose();needles.dispose();Object.values(leaves).forEach(t=>t.dispose());strip.dispose();Object.values(leaf).forEach(m=>m.dispose())},[spray,needles,leaves,strip,leaf]);useEffect(()=>()=>[...Object.values(parts.levels).flat(2),...Object.values(parts.shade).flat(),parts.blob].forEach(g=>g.dispose()),[parts]);
 const crown=useMemo(crownTexture,[]),outline=useMemo(()=>crownMaterial(air,crown),[air,crown]),outlineShade=useMemo(()=>maps>0?crownShade(air,crown):null,[air,crown,maps]),size=detail.shadows?'rich' as const:'light' as const;useEffect(()=>()=>{outline.dispose();crown.dispose()},[outline,crown]);useEffect(()=>()=>outlineShade?.dispose(),[outlineShade]);
 const full=useRef<ReadonlySet<string>>(new Set());
 // Whole trees give way to their outlines sooner when frames run long.
 const [lod,setLod]=useState(1);useFrame(()=>{const v=Math.round(Math.sqrt(budget.current)*10)/10;if(v!==lod)setLod(v)});
 const[tiles,setTiles]=useState<Tile[]>([]),kept=useRef(new Map<string,Tile>()),busy=useRef(new Set<string>()),clock=useRef(1),fails=useRef(0),waitUntil=useRef(0),live=useRef(true),[spot,setSpot]=useState({x:0,z:0});
 const far=useMemo(()=>{const{world:w}=ground,s=w.tile.cells*w.grid.cell,out:{key:string;geometry:BufferGeometry;x:number;z:number}[]=[];
  for(let k=0;k<w.tile.rows;k++)for(let i=0;i<w.tile.cols;i++){const x=w.grid.x0+i*s,z=w.grid.z0+k*s;out.push({key:i+'-'+k,x,z,geometry:sheet(x,z,w.grid.cell*w.overview.step,w.tile.cells/w.overview.step,(a,b)=>ground.far(a,b),(a,b,st)=>tint(ground,channels,a,b,st*1.15,false),()=>false,14)})}return out},[ground,channels]);
 useEffect(()=>{live.current=true;const own=kept.current,going=busy.current;return()=>{live.current=false;for(const t of own.values()){t.ground.dispose();t.channel?.dispose()}own.clear();going.clear()}},[ground]);
 useEffect(()=>()=>far.forEach(t=>t.geometry.dispose()),[far]);
 const pads=useMemo(()=>{const w=ground.world,out:{x:number;z:number;key:string}[]=[],c=w.grid.cell;for(const p of ground.pads)for(let x=Math.floor((p.x-40-w.grid.x0)/c);x<=(p.x+40-w.grid.x0)/c;x++)for(let z=Math.floor((p.z-40-w.grid.z0)/c);z<=(p.z+40-w.grid.z0)/c;z++){const a=w.grid.x0+x*c,b=w.grid.z0+z*c;if(ground.fine(a+c/2,b+c/2)&&!out.some(q=>q.x===a&&q.z===b))out.push({x:a,z:b,key:ground.key(a+c/2,b+c/2)})}return out},[ground]);
 const build=(key:string):Tile=>{
  const o=ground.tileOrigin(key),n=ground.world.tile.cells,col=(x:number,z:number,s:number)=>tint(ground,channels,x,z,s,true);
  const base=sheet(o.x,o.z,5,n,(x,z)=>{const a=Math.min(x,o.x+n*5-.001),b=Math.min(z,o.z+n*5-.001);return ground.ready(a,b)?ground.natural(a,b):ground.far(a,b)},col,(x,z)=>ground.fine(x,z),5);
  const cells=pads.filter(p=>p.key===key);let whole=base;
  if(cells.length){const all=cells.map(p=>{const q=sheet(p.x,p.z,1,5,(x,z)=>ground.height(x,z),col,()=>false,0);q.translate(p.x-o.x,0,p.z-o.z);return q});whole=mergeGeometries([base,...all])!;whole.computeBoundingSphere();base.dispose();all.forEach(q=>q.dispose())}
  return{key,ground:whole,channel:ribbons(ground,channels,key),plants:plantsIn(ground,channels,key,detail.density),origin:o};
 };
 /** Trees of the tiles close enough to walk under. */
 const around=()=>{const p=where();return[...kept.current.values()].filter(t=>p.x>t.origin.x-20&&p.x<t.origin.x+340&&p.z>t.origin.z-20&&p.z<t.origin.z+340).flatMap(t=>t.plants)};
 useFrame((_,dt)=>{
  strip.color.setScalar(1-.45*air.wet.value);
  clock.current+=dt;if(clock.current<.3)return;clock.current=0;
  const p=where(),want=wantedTiles(ground.world,p.x,p.z,detail.near),keep=new Set(wantedTiles(ground.world,p.x,p.z,detail.near+160));let changed=false;
  for(const[key,t]of kept.current)if(!keep.has(key)){kept.current.delete(key);ground.drop(key);changed=true;window.setTimeout(()=>{t.ground.dispose();t.channel?.dispose()},400)}
  if(performance.now()>waitUntil.current)for(const key of want){if(kept.current.has(key)||busy.current.has(key)||busy.current.size>=4)continue;busy.current.add(key);
   loadTile(key).then(data=>{busy.current.delete(key);if(!live.current)return;ground.add(key,data);kept.current.set(key,build(key));fails.current=0;onError(false);publish()},()=>{busy.current.delete(key);if(!live.current)return;waitUntil.current=performance.now()+Math.min(15000,1000*2**fails.current++);if(fails.current>1)onError(true)})}
  if(changed)publish();
  if(Math.hypot(p.x-spot.x,p.z-spot.z)>40)setSpot({x:p.x,z:p.z});
 });
 // One tile a frame is asked whether a hill hides it. Near sunrise and sunset hidden trees may still cast shadows into view, so then all are drawn.
 const groups=useRef(new Map<string,Group>()),turn=useRef(0),behind=useRef<ReadonlySet<string>>(new Set());
 useFrame(({camera})=>{const all=[...groups.current],one=all[turn.current++%(all.length||1)];if(!one)return;const t=kept.current.get(one[0]);if(!t)return;const size=ground.world.tile.cells*ground.world.grid.cell;
  one[1].visible=(air.sun.y>-.05&&air.sun.y<.3)||!hidden(camera.position,{x:t.origin.x,z:t.origin.z,size,top:t.ground.boundingSphere!.center.y+Math.min(t.ground.boundingSphere!.radius,topOf(t.ground))},(x,z)=>ground.far(x,z));
  if(one[1].visible===behind.current.has(one[0])){const next=new Set(behind.current);if(one[1].visible)next.delete(one[0]);else next.add(one[0]);behind.current=next}});
 const publish=()=>{const all=[...kept.current.values()];setTiles(all);onTiles(new Map(all.map(t=>[t.key,t.plants])))};
 const shown=new Set(tiles.map(t=>t.key)),s=ground.world.tile.cells*ground.world.grid.cell;
 const away=(t:Tile)=>Math.hypot(Math.max(t.origin.x-spot.x,0,spot.x-t.origin.x-s),Math.max(t.origin.z-spot.z,0,spot.z-t.origin.z-s));
 full.current=new Set(tiles.filter(t=>away(t)<detail.plants*lod).map(t=>t.key));
 const within=[...full.current].join(),planted=useMemo(()=>tiles.filter(t=>full.current.has(t.key)),[tiles,within]);// eslint-disable-line react-hooks/exhaustive-deps -- `within` names what `full` holds
 return<group>
  {far.map(t=><mesh key={t.key} renderOrder={LAST} geometry={t.geometry} material={material} position={[t.x,0,t.z]} visible={!shown.has(t.key)} castShadow={maps>0&&!off('cast-land')} receiveShadow={maps>0}/>)}
  {tiles.map(t=><group key={t.key} ref={o=>{if(o)groups.current.set(t.key,o);else groups.current.delete(t.key)}}>
   <mesh renderOrder={LAST} geometry={t.ground} material={material} position={[t.origin.x,0,t.origin.z]} receiveShadow={detail.shadows} castShadow={maps>0&&!off('cast-land')}/>
   {t.channel&&<mesh renderOrder={LAST} geometry={t.channel} material={strip} position={[t.origin.x,0,t.origin.z]}/>}
  </group>)}
  {!off('plants')&&<Plants tiles={planted} hidden={behind} parts={parts} material={leaf} shadow={detail.shadows} steps={detail.fine}/>}
  {!off('woods')&&<Woods ground={ground} channels={channels} where={where} near={full} tiles={kept} material={outline} detail={detail} shade={outlineShade}/>}
  {!off('brush')&&<Brush budget={budget} ground={ground} channels={channels} where={where} material={outline} parts={parts} leaf={leaf} detail={detail} real={maps>0}/>}
  {!off('floor')&&<Floor ground={ground} channels={channels} where={where} plants={around} air={air} most={FLOOR_MOST[size]} reach={FLOOR_REACH[size]}/>}
  {!off('grass')&&<Grass ground={ground} channels={channels} where={where} cell={detail.tuft??.56} count={detail.grass} flowers={detail.flowers} air={air} real={maps>0}/>}
 </group>;
}

const BLADE=(()=>{const g=new BufferGeometry(),p:number[]=[],c:number[]=[];for(let i=0;i<9;i++){const a=i*2.4,o=.05+.02*i,x=Math.cos(a)*o,z=Math.sin(a)*o,w=.013,h=.15+.17*hash(i,3),lx=Math.cos(a)*.1,lz=Math.sin(a)*.1;p.push(x-w*Math.sin(a),0,z+w*Math.cos(a),x+w*Math.sin(a),0,z-w*Math.cos(a),x+lx,h,z+lz);c.push(.82,.82,.8,.82,.82,.8,1.5,1.45,1.3)}g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setAttribute('color',new BufferAttribute(new Float32Array(c),3));const n=new Float32Array(p.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new BufferAttribute(n,3));return g})();
/** Five small heads on stems. Alpha-free: a head is two crossed triangles pairs, which reads as petals at this size. */
const BLOSSOM=(()=>{const g=new BufferGeometry(),p:number[]=[],c:number[]=[];for(let i=0;i<5;i++){const a=i*2.4,o=.05+.06*i,x=Math.cos(a)*o,z=Math.sin(a)*o,h=.2+.12*hash(i,5),r=.034;p.push(x-.004,0,z,x+.004,0,z,x,h,z);c.push(-1,-1,-1,-1,-1,-1,-1,-1,-1);
 for(const t of[0,1.05,2.1]){const u=Math.cos(t)*r,v=Math.sin(t)*r;p.push(x-u,h+.012,z-v,x+u*.3,h-.012,z+v*.3-.01,x+u,h+.02,z+v);c.push(1,1,1,.7,.7,.7,1.15,1.15,1.15)}}
 g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setAttribute('color',new BufferAttribute(new Float32Array(c),3));const n=new Float32Array(p.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('normal',new BufferAttribute(n,3));return g})();
/** Tufts read their colour from the same season function as the ground; in each instance colour, red is tone and green is dampness. */
function tuftMaterial(air:Air,flowers:boolean,real:boolean){
 const m=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,season(air),{uTime:air.time,uWind:air.wind});
  s.vertexShader='uniform float uTime,uWind;varying vec3 vInst;\n'+grassText(real?.62:.9)+s.vertexShader.replace('#include <color_vertex>',flowers?'vColor=color.r<0.?grassAt(.8):instanceColor*color;':'vColor=grassAt(instanceColor.g)*instanceColor.r*color;').replace('#include <begin_vertex>',`#include <begin_vertex>
vec2 seat=instanceMatrix[3].xz;float gust=.5+.5*sin(uTime*.7+seat.x*.09+seat.y*.06);
`+(flowers?'float t=fract(seat.x*7.31+seat.y*3.17);transformed*=smoothstep(t*.9,t*.9+.12,uBloom);\n':'')+`float bend=position.y*uWind*(.35+gust);transformed.x+=bend*(.35+.35*sin(uTime*2.6+seat.x*1.7));transformed.z+=bend*.22*sin(uTime*2.1+seat.y*1.9);`);
  s.fragmentShader='uniform float uWet;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=1.-.2*uWet;').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
 m.customProgramCacheKey=()=>'earth-tuft-'+flowers+real;return m;
}
const POPPY=[new Color('#ff8a1c'),new Color('#ffa52e'),new Color('#f7d23c')],LUPINE=[new Color('#6a5ec8'),new Color('#8a78d8'),new Color('#d98fbc')];
/** Where grass is worth growing: around the player, or before the lens when that is elsewhere (a film shot, the flyover). */
const ahead=(where:()=>{x:number;z:number},c:Camera)=>{const p=where();if(Math.hypot(p.x-c.position.x,p.z-c.position.z)<9)return p;const d=c.getWorldDirection(new Vector3());d.y=0;d.normalize();return{x:c.position.x+d.x*14,z:c.position.z+d.z*14}};
/** Grass and wildflowers close to the player, always the same ones in the same places. */
function Grass({ground,channels,where,cell,count,flowers,air,real}:{cell:number;ground:Ground;channels:Channels;where:()=>{x:number;z:number};count:number;flowers:number;air:Air;real:boolean}){
 const[blades,heads]=useMemo(()=>([[BLADE,count,false],[BLOSSOM,flowers,true]] as const).map(([g,n,f])=>{const m=new InstancedMesh(g,tuftMaterial(air,f,real),n);m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.setColorAt(0,new Color());return m}),[air,count,flowers,real]);
 const at=useRef({x:1e9,z:1e9,n:0});useEffect(()=>{at.current.n=-1;return()=>{for(const m of[blades,heads]){m.dispose();(m.material as MeshLambertMaterial).dispose()}}},[blades,heads]);
 useFrame(({camera})=>{
  heads.visible=air.bloom.value>.01;
  const p=ahead(where,camera);if((Math.hypot(p.x-at.current.x,p.z-at.current.z)<4&&at.current.n===ground.loaded)||!ground.ready(p.x,p.z))return;at.current={x:p.x,z:p.z,n:ground.loaded};
  const m=new Matrix4(),q=new Quaternion(),e=new Euler(),v=new Vector3(),s=new Vector3(),c=new Color(),open=(x:number,z:number)=>!ground.pads.some(o=>padWeight(o,x,z)>.35)&&channels.near(x,z)>=1.6&&toShore(ground,x,z,2)>=1.4;
  const fill=(mesh:InstancedMesh,cell:number,most:number,want:(i:number,j:number,x:number,z:number)=>number,paint:(i:number,j:number,x:number,z:number)=>void)=>{
   const r=Math.sqrt(most*cell*cell/Math.PI)*1.12,a=Math.round(p.x/cell),b=Math.round(p.z/cell),k=Math.ceil(r/cell);let n=0;
   for(let i=a-k;i<=a+k;i++)for(let j=b-k;j<=b+k;j++){if(n>=most)break;const x=(i+hash(i,j,1))*cell,z=(j+hash(i,j,2))*cell,d=Math.hypot(x-p.x,z-p.z);if(d>r)continue;const size=want(i,j,x,z);if(!size||!open(x,z))continue;
    // Tufts shrink into the ground toward the rim, so there is no edge to see.
    const k2=size*Math.min(1,(r-d)/(r*.45)+.08);e.set(0,hash(i,j,5)*6.28,0);q.setFromEuler(e);m.compose(v.set(x,ground.height(x,z)-.02,z),q,s.set(k2*1.15,k2,k2*1.15));mesh.setMatrixAt(n,m);paint(i,j,x,z);mesh.setColorAt(n,c);n++}
   mesh.count=n;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true};
  fill(blades,cell,count,(i,j,x,z)=>hash(i,j,3)>.42+patch(x,z,18,8)*.6?0:.75+hash(i,j,4)*.95,(i,j,x,z)=>c.setRGB(.84+hash(i,j,6)*.32,Math.min(1,Math.max(0,patch(x,z,120,1)*1.5-.35)),0));
  fill(heads,.5,flowers,(i,j,x,z)=>hash(i,j,13)>Math.abs(flowerPatch(x,z))*.85+.012?0:.8+hash(i,j,14)*.6,(i,j,x,z)=>{const f=flowerPatch(x,z),l=f===0?(hash(i,j,16)>.5?POPPY:LUPINE):f>0?POPPY:LUPINE;c.copy(l[hash(i,j,15)<.72?0:hash(i,j,17)<.6?1:2])});
 });
 return<><primitive object={blades}/><primitive object={heads}/></>;
}
