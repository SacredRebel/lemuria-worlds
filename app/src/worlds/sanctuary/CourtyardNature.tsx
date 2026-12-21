// The courtyard's light, sky, land, paving, planting and water. Everything here is made by this code:
// no model or picture file is loaded, and nothing here changes where people can walk.
import {useEffect,useLayoutEffect,useMemo,useRef,type MutableRefObject,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {worldAtmosphere} from '../seven-worlds/WorldAtmosphere';
import {bushes,dice,farTrees,grassTufts,landHeight,pond,slices,stones,toPaving,trees,type Placed,type TreeKind} from './courtyard-land';
import {sanctuaryBasin} from './sanctuary-movement';
import type {Point} from './sanctuary';
import {TEMPLE} from './courtyard-motion';

export type Detail='full'|'phone'|'saver';
const golden=worldAtmosphere('lemurian-sanctuary','golden');
const sunDirection=new THREE.Vector3(...golden.position).normalize();
const SKY={horizon:'#fbdcb8',zenith:'#4f8bd0',sun:'#ffd9a4'};
export type Clock={value:number};

function canvasTexture(size:number,paint:(c:CanvasRenderingContext2D,size:number)=>void,srgb=true){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const c=canvas.getContext('2d');if(c)paint(c,size);
 const t=new THREE.CanvasTexture(canvas);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=4;return t;
}
/** Tileable cloudy noise, 0..1, from a few wrapped octaves. */
export function noiseField(size:number,cells:number,octaves:number,seed:number){
 const out=new Float32Array(size*size);let total=0;
 for(let o=0,amp=1;o<octaves;o++,amp*=.5){
  const n=cells<<o,r=dice(seed+o),grid=Float32Array.from({length:n*n},r);total+=amp;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const gx=x/size*n,gy=y/size*n,ix=Math.floor(gx),iy=Math.floor(gy),fx=gx-ix,fy=gy-iy,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);
   const a=grid[iy*n+ix],b=grid[iy*n+(ix+1)%n],c=grid[(iy+1)%n*n+ix],d=grid[(iy+1)%n*n+(ix+1)%n];
   out[y*size+x]+=amp*(a+(b-a)*sx+(c-a)*sy+(a-b-c+d)*sx*sy);
  }
 }
 return out.map(v=>v/total);
}
export const greyTexture=(size:number,field:Float32Array,low=0,high=1)=>canvasTexture(size,c=>{const image=c.createImageData(size,size);field.forEach((v,i)=>{const g=Math.round(255*(low+(high-low)*v));image.data.set([g,g,g,255],i*4)});c.putImageData(image,0,0)},false);
/** Where the paving is, as a soft mask over the 20 m square around the centre. */
const pavingMask=()=>canvasTexture(256,(c,size)=>{const image=c.createImageData(size,size);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const d=toPaving((x+.5)/size*20-10,(y+.5)/size*20-10),g=Math.round(255*Math.max(0,Math.min(1,.5-d/.5)));image.data.set([g,g,g,255],(y*size+x)*4)}c.putImageData(image,0,0)},false);
const leafTexture=()=>canvasTexture(128,(c,size)=>{
 const r=dice(5);c.fillStyle='#000';c.fillRect(0,0,size,size);
 for(let i=0;i<46;i++){const a=r()*6.283,d=Math.sqrt(r())*size*.36,g=255;c.save();c.translate(size/2+Math.cos(a)*d,size/2+Math.sin(a)*d);c.rotate(r()*6.283);c.fillStyle=`rgb(${g},${g},${g})`;c.beginPath();c.ellipse(0,0,size*.085,size*.036,0,0,6.283);c.fill();c.restore()}
},false);

/** A crown of leaf cards round a few lobes. Normals point out of the crown, so light rolls over it softly. */
function crownGeometry(cards:number,lobes:[number,number,number,number][],size:number,seed:number){
 const r=dice(seed),position:number[]=[],normal:number[]=[],uv:number[]=[],shade:number[]=[],index:number[]=[];
 const q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),n=new THREE.Vector3();
 const top=Math.max(...lobes.map(l=>l[1]+l[3])),bottom=Math.min(...lobes.map(l=>l[1]-l[3]));
 for(let i=0;i<cards;i++){
  const [lx,ly,lz,lr]=lobes[i%lobes.length],up=r()*1.75-.75,a=r()*6.283,flat=Math.sqrt(Math.max(0,1-up*up)),out=lr*(.72+r()*.3);
  n.set(Math.cos(a)*flat,up,Math.sin(a)*flat);const cx=lx+n.x*out,cy=ly+n.y*out*.82,cz=lz+n.z*out;
  q.setFromEuler(e.set(r()*6.283,r()*6.283,r()*6.283));const s=size*(.75+r()*.5),dark=(.62+.5*Math.min(1,Math.max(0,(cy-bottom)/(top-bottom))))*(.86+r()*.28);
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]]){v.set(x*s,y*s,0).applyQuaternion(q);position.push(cx+v.x,cy+v.y,cz+v.z);normal.push(n.x,n.y,n.z);uv.push((x+1)/2,(y+1)/2);shade.push(dark,dark,dark)}
  const k=i*4;index.push(k,k+1,k+2,k,k+2,k+3);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(shade,3));g.setIndex(index);return g;
}
type Lobe=[number,number,number,number];
/** Leaf masses of each kind of tree: x, y, z, radius. */
const LOBES:Record<TreeKind,Lobe[]>={
 0:[[0,3.2,0,.95],[1.05,2.75,.25,.7],[-.95,2.95,-.35,.76],[.2,2.6,-.95,.64],[-.3,2.65,.95,.66]],
 1:[[.55,2.15,.2,.76],[-.85,1.95,.1,.68],[1.35,2.4,-.25,.56],[-.1,2.5,-.5,.62],[-.15,1.95,.9,.52]],
 2:[[0,.75,0,.4],[0,1.45,0,.5],[0,2.2,0,.46],[0,2.95,0,.34],[0,3.55,0,.23],[0,4,0,.12]],
};
/** A trunk that bends a little, forking to every leaf mass. */
function trunkGeometry(kind:TreeKind){
 const fork=kind===1?.95:1.75,top=kind===2?3:fork,thick=kind===1?.23:.2,parts:THREE.BufferGeometry[]=[];
 const bend=(y:number)=>new THREE.Vector3(Math.sin(y*1.3)*(kind===2?.02:.1),y,Math.sin(y*.9)*(kind===2?.01:.07));
 const limb=(points:THREE.Vector3[],from:number,to:number,sides:number)=>{
  const n=points.length,g=new THREE.CylinderGeometry(1,1,1,sides,n-1,true),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const row=Math.floor(i/(sides+1)),at=points[n-1-row],r=from+(to-from)*(1-row/(n-1));p.setXYZ(i,at.x+p.getX(i)*r,at.y,at.z+p.getZ(i)*r)}
  g.computeVertexNormals();parts.push(g);
 };
 limb([bend(-.1),bend(.12),bend(top*.45),bend(top)],thick*1.5,thick*(kind===2?.25:.62),7);
 if(kind!==2)for(const [x,y,z] of LOBES[kind]){const a=bend(top*.86),b=new THREE.Vector3(x,y,z);limb([a,a.clone().lerp(b,.5).add(new THREE.Vector3(x*.14,-.06,z*.14)),b],thick*.42,.03,5)}
 const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());return g;
}
/** Three rows of hills. The haze is painted in: the further the row, the paler and bluer, and pale at the foot. */
function hillsGeometry(){
 const n=96,position:number[]=[],color:number[]=[],index:number[]=[],foot=new THREE.Color('#e9cdb0'),c=new THREE.Color();
 for(const [radius,height,phase,tint] of [[112,27,.7,'#b9bdcb'],[92,20,2.1,'#93a5a6'],[74,12,4.4,'#7c9673']] as const){
  const start=position.length/3;
  for(let i=0;i<=n;i++){
   const a=i/n*Math.PI*2,wave=.55+.23*Math.sin(a*5+phase)+.15*Math.sin(a*9+phase*2)+.07*Math.cos(a*17+phase),lit=1+.1*(Math.cos(a)*sunDirection.x+Math.sin(a)*sunDirection.z);
   for(const [h,mix] of [[-2,1],[.45,.62],[1,.06]]){position.push(Math.cos(a)*radius,h<0?h:height*wave*h,Math.sin(a)*radius);c.set(tint).lerp(foot,mix).multiplyScalar(lit);color.push(c.r,c.g,c.b)}
   if(i<n)for(const r of [0,1]){const j=start+i*3+r,k=j+3;index.push(j,k,j+1,k,k+1,j+1)}
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setIndex(index);return g;
}
/** One tuft: thin blades that lean out. Colour runs from a dark root to a light tip. */
function tuftGeometry(blades:number,seed:number,flower=false){
 const r=dice(seed),position:number[]=[],color:number[]=[],index:number[]=[];
 for(let b=0;b<blades;b++){
  const a=b/blades*6.283+r(),lean=.06+r()*.13,h=.2+r()*.17,w=.012+r()*.009,x=Math.cos(a)*.05*r(),z=Math.sin(a)*.05*r(),dx=Math.cos(a),dz=Math.sin(a),k=position.length/3;
  for(const [t,width] of [[0,1],[.55,.8],[1,0]] as const){const ox=x+dx*lean*t*t,oz=z+dz*lean*t*t,y=h*t;for(const s of width?[-1,1]:[0]){position.push(ox-dz*w*width*s,y,oz+dx*w*width*s);const l=.5+.62*t;color.push(l,l,l)}}
  index.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4);
 }
 if(flower)for(let i=0;i<3;i++){const k=position.length/3,a=i*2.1,cx=Math.cos(a)*.07,cz=Math.sin(a)*.07,cy=.34+i*.05;position.push(cx,cy,cz);color.push(2.2,1.6,.5);for(let p=0;p<10;p++){const pa=p/10*6.283,pr=p%2?.018:.045;position.push(cx+Math.cos(pa)*pr,cy+.012,cz+Math.sin(pa)*pr);color.push(3.1,2.5,2.7);index.push(k,k+1+(p+1)%10,k+1+p)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(position.map((_,i)=>i%3===1?1:0),3));g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setIndex(index);return g;
}
/** Slab with a small bevel, unit size. */
function slabGeometry(){
 const a=.5,b=.465,p=[-a,0,-a,a,0,-a,a,0,a,-a,0,a,-a,.7,-a,a,.7,-a,a,.7,a,-a,.7,a,-b,1,-b,b,1,-b,b,1,b,-b,1,b],f=[8,11,10,8,10,9];
 for(const s of [0,4])for(let i=0;i<4;i++){const j=(i+1)%4;f.push(s+i,s+4+i,s+4+j,s+i,s+4+j,s+j)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(24).fill(0),2));g.setIndex(f);const flat=g.toNonIndexed();flat.computeVertexNormals();g.dispose();return flat;
}

/** Thin leaves and blades take light the same way from both sides. */
const evenSides=(shader:{fragmentShader:string})=>{shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0','1.0'))};
/** Sways with height; `push` bends blades away from the player. */
function addSway(material:THREE.Material,clock:Clock,amount:number,player?:{value:THREE.Vector3}){
 material.onBeforeCompile=shader=>{
  evenSides(shader);shader.uniforms.courtTime=clock;if(player)shader.uniforms.courtPlayer=player;
  shader.vertexShader='uniform float courtTime;'+(player?'uniform vec3 courtPlayer;':'')+'\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 root=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float lift=max(0.,position.y);
   float gust=sin(courtTime*1.25+root.x*.42+root.z*.3)+.45*sin(courtTime*2.7+root.x*1.3-root.z*.9);
   vec2 bend=vec2(1.,.55)*gust*${amount.toFixed(3)}*lift;
   ${player?'vec2 away=root.xz-courtPlayer.xz; float near=1.-smoothstep(.12,.62,length(away)); bend+=normalize(away+.0001)*near*lift*.75; transformed.y*=1.-near*.5;':''}
   mat2 turn=mat2(instanceMatrix[0].x,instanceMatrix[0].z,instanceMatrix[2].x,instanceMatrix[2].z); transformed.xz+=transpose(turn)*bend/max(.0001,dot(turn[0],turn[0]));`);
 };
 material.customProgramCacheKey=()=>'courtyard-sway-'+amount+(player?'-push':'');
 return material;
}
/** Uses the ground plan as texture coordinates, so neighbouring slabs do not repeat the same picture. */
function withGroundPlan(material:THREE.MeshStandardMaterial,scale:number){
 material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
  vec2 plan=(modelMatrix*instanceMatrix*vec4(position,1.)).xz*${scale.toFixed(2)}+instanceMatrix[3].xz*3.7; vMapUv=plan; vBumpMapUv=plan;`)};
 material.customProgramCacheKey=()=>'courtyard-plan-'+scale;return material;
}

export function Instances({items,geometry,material,colors,scale,cast=false,receive=false}:{items:readonly Placed[];geometry:THREE.BufferGeometry;material:THREE.Material;colors:readonly string[];scale?:(p:Placed,to:THREE.Vector3)=>void;cast?:boolean;receive?:boolean}){
 const ref=useRef<THREE.InstancedMesh>(null);
 useLayoutEffect(()=>{
  const mesh=ref.current;if(!mesh)return;const o=new THREE.Object3D(),c=new THREE.Color(),d=new THREE.Color();
  items.forEach((p,i)=>{
   o.position.set(p.x,p.y,p.z);o.rotation.set(p.lean??0,p.turn,0);o.scale.setScalar(p.s);scale?.(p,o.scale);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
   const t=p.tone*(colors.length-1),k=Math.min(colors.length-2,Math.floor(t));mesh.setColorAt(i,colors.length>1?c.set(colors[k]).lerp(d.set(colors[k+1]),t-k):c.set(colors[0]));
  });
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
 },[items,colors,scale]);
 return <instancedMesh ref={ref} args={[geometry,material,items.length]} castShadow={cast} receiveShadow={receive}/>;
}

const waterVertex='varying vec3 vWorld; varying vec2 vPlan;\n#include <fog_pars_vertex>\nvoid main(){ vPlan=position.xy; vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; vec4 mvPosition=viewMatrix*w; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}';
const waterFragment=`uniform float time; uniform sampler2D waves; uniform vec3 deep; uniform vec3 shallow; uniform vec3 horizon; uniform vec3 zenith; uniform vec3 sunColor; uniform vec3 sunDir; uniform float reach; uniform float drop; varying vec3 vWorld; varying vec2 vPlan;
#include <fog_pars_fragment>
void main(){
 vec2 p=vWorld.xz; float e=.02;
 #define H(q) (texture2D(waves,(q)*.23+vec2(time*.017,time*.011)).r+texture2D(waves,(q)*.41-vec2(time*.021,-time*.013)).r)
 float calm=.34/(1.+length(cameraPosition-vWorld)*.16); float h=H(p); vec3 n=normalize(vec3((h-H(p+vec2(e,0.)))*calm,e*4.,(h-H(p+vec2(0.,e)))*calm));
 float away=length(vPlan), wave=sin(away*34.-time*6.)*exp(-away*1.7)*step(.01,drop); n=normalize(n+vec3(vPlan.x,0.,-vPlan.y)/max(.02,away)*wave*.5);
 vec3 v=normalize(cameraPosition-vWorld); float f=.04+.96*pow(1.-max(0.,dot(n,v)),4.);
 vec3 r=reflect(-v,n); vec3 sky=mix(horizon,zenith,smoothstep(0.,.32,max(0.,r.y)));
 float edge=smoothstep(.55,1.,length(vPlan)/reach);
 vec3 c=mix(deep,shallow,clamp(edge+.25*(h-.9),0.,1.)); c=mix(c,sky,clamp(f,0.,.62));
 c+=vec3(.55,.62,.58)*(max(0.,wave)*.55+step(.01,drop)*(1.-smoothstep(.02,.12*drop+.02,abs(away-.36*drop)))*(.35+.4*texture2D(waves,vPlan*2.+vec2(time*.3,-time*.23)).r));
 c+=sunColor*(pow(max(0.,dot(r,sunDir)),180.)*2.2+pow(max(0.,dot(r,sunDir)),18.)*.16);
 gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
}`;
const fallVertex='varying vec2 vFall; varying vec3 vN;\nvoid main(){ vFall=uv; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const fallFragment=`uniform float time; uniform sampler2D waves; varying vec2 vFall; varying vec3 vN;
void main(){ float s=texture2D(waves,vec2(vFall.x*3.,vFall.y*.35+time*.55)).r*.6+texture2D(waves,vec2(vFall.x*7.,vFall.y*.5+time*.9)).r*.4;
 float a=smoothstep(.36,.68,s)*.75+.12; a*=.55+.45*(1.-abs(vN.z)); a=mix(a,min(1.,a+.35),smoothstep(.25,0.,vFall.y));
 gl_FragColor=vec4(mix(vec3(.46,.72,.72),vec3(1.,.98,.93),smoothstep(.45,.75,s)),a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/** The small upper bowl of a fountain, on its stem. Water runs over its lip into the pool below. */
function bowlGeometry(){return new THREE.LatheGeometry([[.0,-.02],[.1,-.02],[.07,.08],[.06,.26],[.12,.34],[.3,.42],[.32,.46],[.28,.46],[.2,.41],[0,.39]].map(([x,y])=>new THREE.Vector2(x,y)),24)}
const skyFragment=`uniform float time; uniform sampler2D field; uniform vec3 horizon; uniform vec3 zenith; uniform vec3 sunColor; uniform vec3 sunDir; varying vec3 vDir;
void main(){ vec3 d=normalize(vDir); float up=max(0.,d.y), s=max(0.,dot(d,sunDir));
 vec3 c=mix(horizon,mix(vec3(.55,.68,.82),zenith,smoothstep(.12,.7,up)),smoothstep(.0,.3,up));
 c+=sunColor*(.34*pow(s,9.)+.5*pow(s,120.)+3.*smoothstep(.9988,.9995,s));
 vec2 q=d.xz/(up+.2); float n=texture2D(field,q*.12+vec2(time*.0008,0.)).r*.64+texture2D(field,q*.39-vec2(time*.0011,0.)).r*.36;
 float a=smoothstep(.47,.66,n)*smoothstep(.02,.16,up); vec3 cloud=mix(vec3(1.,.95,.88),vec3(.80,.70,.72),smoothstep(.54,.8,n)*.7)+sunColor*pow(s,5.)*.3;
 gl_FragColor=vec4(mix(c,cloud,a*.88),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

/** The low sun. Its shadow square travels with the player in whole shadow pixels, so edges do not crawl. */
function Sun({at,detail}:{at:MutableRefObject<{x:number;z:number}>;detail:Detail}){
 const light=useRef<THREE.DirectionalLight>(null),size=detail==='full'?2048:1024,half=detail==='full'?13:10;
 const frame=useRef(0);
 useFrame(()=>{
  const l=light.current;if(!l)return;
  // Every second frame is enough for soft shadows, and halves what they cost.
  if(detail==='full'){if(frame.current++%2)return;l.shadow.needsUpdate=true}
  const step=half*2/size*8,x=Math.round(at.current.x/step)*step,z=Math.round(at.current.z/step)*step;
  l.target.position.set(x,0,z);l.position.copy(sunDirection).multiplyScalar(34).add(l.target.position);l.target.updateMatrixWorld();
 });
 // The saver level fades shadows out and stops drawing them. Turning castShadow off instead would rebuild every shader and freeze the picture for seconds.
 return <directionalLight key={detail} ref={light} color={SKY.sun} intensity={3.5} castShadow shadow-autoUpdate={detail==='phone'} shadow-intensity={detail==='saver'?0:1} shadow-mapSize-width={size} shadow-mapSize-height={size} shadow-bias={-.0012} shadow-normalBias={.07} shadow-radius={3} shadow-camera-left={-half} shadow-camera-right={half} shadow-camera-top={half} shadow-camera-bottom={-half} shadow-camera-near={2} shadow-camera-far={70}/>;
}
/** Makes everything solid inside cast and catch shadows, including parts that arrive later. */
export function Shadowed({children}:{children:ReactNode}){
 const group=useRef<THREE.Group>(null),count=useRef(0);
 useFrame(()=>{if(count.current++%30||!group.current)return;group.current.traverse(o=>{if(!(o instanceof THREE.Mesh)||o instanceof THREE.InstancedMesh)return;const m=Array.isArray(o.material)?o.material[0]:o.material;if(m instanceof THREE.MeshBasicMaterial)return;o.castShadow=o.receiveShadow=true})});
 return <group ref={group}>{children}</group>;
}
/** Asks for a lighter level when frames stay slow (under about 20 a second), so weak devices settle by themselves. */
export function Pace({level,onSlow}:{level:Detail;onSlow:()=>void}){
 const s=useRef({warm:0,frames:0,time:0});useEffect(()=>{s.current={warm:0,frames:0,time:0}},[level]);
 useFrame((_,delta)=>{
  const c=s.current;if(level==='saver'||delta>1)return;if(c.warm<2){c.warm+=delta;return}
  c.frames++;c.time+=delta;if(c.time<2.5)return;
  if(c.time/c.frames>.05)onSlow();c.frames=c.time=0;
 });
 return null;
}
const blob=()=>canvasTexture(64,(c,s)=>{const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);g.addColorStop(0,'rgba(20,24,20,.6)');g.addColorStop(1,'rgba(20,24,20,0)');c.fillStyle=g;c.fillRect(0,0,s,s)});
/** Soft dark patch right under a body: contact even where the sun's shadow falls away or is switched off. */
export function Contact({at}:{at:MutableRefObject<{x:number;y:number;z:number}>}){
 const ref=useRef<THREE.Mesh>(null),map=useMemo(blob,[]);useEffect(()=>()=>map.dispose(),[map]);
 useFrame(()=>{const p=at.current;ref.current?.position.set(p.x,p.y+.012,p.z)});
 return <mesh ref={ref} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[.95,.95]}/><meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false}/></mesh>;
}

const GREENS=['#5b8a3c','#7da544','#aab951'],OLIVE=['#7d9458','#9dac68','#b7b878'],CYPRESS=['#3f6b3c','#567f42'],BARK=['#ffffff','#d8c6b4'],FAR=['#5f8850','#83a05a','#a5a861'],GRASS=['#6d9a3e','#95b54a','#c4bf62'],STONE=['#b9a285','#d3bd9b','#c3a987','#e0cfb1'];
const slabScale=(p:Placed,to:THREE.Vector3)=>{const s=p as typeof stones[number];to.set(s.w,.022,s.d)};

export function CourtyardNature({detail,calm,player}:{detail:Detail;calm:boolean;player:MutableRefObject<{x:number;y:number;z:number}>}){
 const clock=useMemo<Clock>(()=>({value:0}),[]),body=useMemo(()=>({value:new THREE.Vector3()}),[]);
 const made=useMemo(()=>{
  const cloud=greyTexture(256,noiseField(256,4,5,21)),fine=greyTexture(256,noiseField(256,16,4,4)),leaf=leafTexture(),mask=pavingMask();
  mask.wrapS=mask.wrapT=THREE.ClampToEdgeWrapping;mask.flipY=false;
  const land=new THREE.PlaneGeometry(2,2,76,76);const p=land.attributes.position,warp=(u:number)=>Math.sign(u)*(9*Math.abs(u)+51*Math.abs(u)**3);
  for(let i=0;i<p.count;i++){const x=warp(p.getX(i)),z=-warp(p.getY(i));p.setXYZ(i,x,landHeight(x,z),z)}land.computeVertexNormals();
  const ground=new THREE.MeshStandardMaterial({roughness:1});
  ground.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{cloudy:{value:cloud},fine:{value:fine},paved:{value:mask}});
   shader.vertexShader='varying vec3 landAt;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlandAt=position;');
   shader.fragmentShader='varying vec3 landAt; uniform sampler2D cloudy; uniform sampler2D fine; uniform sampler2D paved;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float broad=texture2D(cloudy,landAt.xz*.045).r, close=texture2D(fine,landAt.xz*.55).r;
    vec3 grassy=mix(vec3(.105,.17,.045),vec3(.27,.31,.085),smoothstep(.3,.72,broad))*(.62+.76*close);
    vec3 earth=mix(vec3(.25,.17,.1),vec3(.42,.31,.19),close);
    float way=texture2D(paved,landAt.xz/20.+.5).r; way=smoothstep(.36,.64,way+(close-.5)*.34);
    float shore=1.-smoothstep(-.14,.03,landAt.y);
    diffuseColor.rgb=mix(grassy,earth,max(way,shore*step(8.,-landAt.z)));`);
  };
  const leaves=(amount:number)=>addSway(new THREE.MeshStandardMaterial({alphaMap:leaf,alphaTest:.45,side:THREE.DoubleSide,vertexColors:true,roughness:.9}),clock,amount) as THREE.MeshStandardMaterial;
  return {cloud,fine,leaf,mask,land,ground,hills:hillsGeometry(),bowl:bowlGeometry(),fall:new THREE.CylinderGeometry(.325,.37,1,24,1,true).translate(0,.5,0),
   crown0:crownGeometry(160,LOBES[0],.37,8),crown1:crownGeometry(150,LOBES[1],.34,18),crown2:crownGeometry(150,LOBES[2],.31,28),trunk0:trunkGeometry(0),trunk1:trunkGeometry(1),trunk2:trunkGeometry(2),
   farCrown:crownGeometry(46,[[0,2.7,0,.95],[.55,1.9,.1,.85],[-.6,1.7,-.1,.85],[0,1.35,.5,.8]],.5,9),bush:crownGeometry(44,[[0,.45,0,.55],[.4,.35,.1,.42],[-.35,.35,-.15,.45]],.24,12),farTrunk:new THREE.CylinderGeometry(.07,.17,2.2,5,1,true).translate(0,.95,0),
   flower:tuftGeometry(3,33,true),slab:slabGeometry(),
   crownMaterial:leaves(.012),bushMaterial:leaves(.03),
   farMaterial:leaves(.004),
   bark:new THREE.MeshStandardMaterial({color:'#8a6a4c',roughness:1,bumpMap:fine,bumpScale:2}),
   grass:addSway(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.85}),clock,.16,body),
   stone:withGroundPlan(new THREE.MeshStandardMaterial({map:greyTexture(256,noiseField(256,8,5,14),.66,1.12),bumpMap:fine,bumpScale:1.6,roughness:.88}),.8),
   hillMaterial:new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,fog:false}),
   fallMaterial:new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:fallVertex,fragmentShader:fallFragment,uniforms:{time:clock,waves:{value:cloud}}}),
   bowlMaterial:new THREE.MeshStandardMaterial({color:'#cdb48f',roughness:.85,bumpMap:fine,bumpScale:1.2}),
   water:(deep:string,shallow:string,reach:number,drop=0)=>new THREE.ShaderMaterial({fog:true,vertexShader:waterVertex,fragmentShader:waterFragment,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),time:clock,waves:{value:cloud},deep:{value:new THREE.Color(deep)},shallow:{value:new THREE.Color(shallow)},horizon:{value:new THREE.Color(SKY.horizon)},zenith:{value:new THREE.Color(SKY.zenith)},sunColor:{value:new THREE.Color(SKY.sun)},sunDir:{value:sunDirection},reach:{value:reach},drop:{value:drop}}}),
   sky:new THREE.ShaderMaterial({depthWrite:false,fog:false,side:THREE.BackSide,vertexShader:'varying vec3 vDir; void main(){vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:skyFragment,uniforms:{time:clock,field:{value:cloud},horizon:{value:new THREE.Color(SKY.horizon)},zenith:{value:new THREE.Color(SKY.zenith)},sunColor:{value:new THREE.Color(SKY.sun)},sunDir:{value:sunDirection}}}),
  };
 },[clock,body]);
 const tuft=useMemo(()=>({near:tuftGeometry(5,31),far:tuftGeometry(3,37)}),[]);useEffect(()=>()=>{tuft.near.dispose();tuft.far.dispose()},[tuft]);
 const waters=useMemo(()=>({basin:made.water('#17564f','#3f9a8b',.9,.5),altar:made.water('#17564f','#3f9a8b',.64,1),pond:made.water('#1c4a4c','#5a8f78',1)}),[made]);
 useEffect(()=>()=>{for(const v of [...Object.values(made),...Object.values(waters)])if(typeof v==='object')v.dispose()},[made,waters]);
 const {near,far,flowers}=useMemo(()=>{
  const all=grassTufts(detail==='full'?6200:detail==='phone'?2400:900),tufts=all.filter((_,i)=>i%19),inside=(p:Placed)=>Math.hypot(p.x,p.z)<8.2,on=detail==='full';
  return {near:slices(tufts.filter(inside),on?4:3),far:slices(tufts.filter(p=>!inside(p)),on?7:5),flowers:all.filter((_,i)=>i%27===0)};
 },[detail]);
 const woods=useMemo(()=>({near:([0,1,2] as const).map(kind=>trees.filter(t=>t.kind===kind)),far:slices(farTrees,5)}),[]);
 useFrame((_,delta)=>{if(!calm)clock.value+=Math.min(delta,.1);const p=player.current;body.value.set(p.x,p.y,p.z)});
 return <>
  <color attach="background" args={[SKY.horizon]}/><fog attach="fog" args={['#efd3b4',16,105]}/>
  <hemisphereLight args={['#c3d3ee','#8d8455',1.9]}/><Sun at={player} detail={detail}/>
  <mesh material={made.sky} renderOrder={-100}><sphereGeometry args={[145,32,16]}/></mesh>
  <mesh geometry={made.hills} material={made.hillMaterial} renderOrder={-99}/>
  <mesh geometry={made.land} material={made.ground} receiveShadow/>
  <Instances items={stones} geometry={made.slab} material={made.stone} colors={STONE} scale={slabScale} receive/>
  {woods.near.map((items,i)=><group key={i}>
   <Instances items={items} geometry={[made.trunk0,made.trunk1,made.trunk2][i]} material={made.bark} colors={BARK} cast receive/>
   <Instances items={items} geometry={[made.crown0,made.crown1,made.crown2][i]} material={made.crownMaterial} colors={[GREENS,OLIVE,CYPRESS][i]} cast/>
  </group>)}
  <Instances items={bushes} geometry={made.bush} material={made.bushMaterial} colors={GREENS} cast={detail==='full'}/>
  {detail!=='saver'&&woods.far.map((items,i)=><group key={i}>
   <Instances items={items} geometry={made.farCrown} material={made.farMaterial} colors={FAR}/>
   <Instances items={items} geometry={made.farTrunk} material={made.bark} colors={BARK}/>
  </group>)}
  {near.map((items,i)=><Instances key={'n'+i+':'+items.length} items={items} geometry={tuft.near} material={made.grass} colors={GRASS} receive/>)}
  {far.map((items,i)=><Instances key={'w'+i+':'+items.length} items={items} geometry={tuft.far} material={made.grass} colors={GRASS} receive/>)}
  <Instances key={'f'+flowers.length} items={flowers} geometry={made.flower} material={made.grass} colors={['#7f8f4a','#b98a8a','#a992b8','#c9b36a']}/>
  <mesh position={[sanctuaryBasin.x,.292,sanctuaryBasin.z]} rotation={[-Math.PI/2,0,0]} material={waters.basin}><circleGeometry args={[.9,40]}/></mesh>
  {[{x:sanctuaryBasin.x,y:.292,z:sanctuaryBasin.z,s:.5,pool:false},{x:TEMPLE.x,y:.752,z:TEMPLE.z,s:1,pool:true}].map(f=><group key={f.z} position={[f.x,f.y,f.z]} scale={f.s}>
   {f.pool&&<mesh rotation={[-Math.PI/2,0,0]} material={waters.altar}><circleGeometry args={[.64,40]}/></mesh>}
   <mesh geometry={made.bowl} material={made.bowlMaterial} castShadow receiveShadow/>
   <mesh position={[0,.435,0]} rotation={[-Math.PI/2,0,0]} material={waters.basin}><circleGeometry args={[.27,24]}/></mesh>
   <mesh geometry={made.fall} material={made.fallMaterial} scale={[1,.46,1]} renderOrder={2}/>
  </group>)}
  <mesh position={[pond.x,pond.level,pond.z]} rotation={[-Math.PI/2,0,0]} scale={[pond.rx*1.25,pond.rz*1.25,1]} material={waters.pond}><circleGeometry args={[1,40]}/></mesh>
 </>;
}
