import {understory} from './succession';
import {off} from '../render/parts';
import {toShore} from '../water';
// The regenerative plots, drawn from code: soil that darkens with water, mulch, crops at their true stage, weeds, and a few
// things people use. Everything in a patch follows its numbers in plots.ts. One instanced mesh for each kind of crop.
import {signPlace} from '../sign-place';
import {memo,useEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {BufferAttribute,BufferGeometry,Color,CylinderGeometry,IcosahedronGeometry,InstancedMesh,Matrix4,MeshLambertMaterial,Quaternion,Euler,Vector3} from 'three';
import type {Air} from '../air';
import {useFoliage} from '../render/foliage';
import {useLibrary} from '../render/library';
import {brushShape,orchardShape,plantMaterial,sprayTexture} from '../flora';
import type {Ground} from '../terrain';
import {CROPS,EACH,PLOT_NAMES,PLOTS,SPOTS,type FarmSite,type Patch} from './plots';
import {lookOf,sizeAt,stands,weedsOf} from './crops';
import {hash} from '../scatter';

const WOOD='#8a6744',DARK='#5b4430',STONE='#a59c88',UP=new Vector3(0,1,0);
const DRY=new Color('#80705a'),WET=new Color('#30261d'),ALIVE=new Color('#463626'),STRAW=new Color('#9c8c66');
const soilOf=(p:Patch)=>DRY.clone().lerp(ALIVE,p.life*.7).lerp(WET,p.water*.6).lerp(STRAW,p.mulch*.6);
/** What a drawing depends on, in steps coarse enough that a day's small changes rebuild nothing. */
const sign=(l:readonly Patch[])=>l.map(p=>(p.crop??'-')+Math.round(p.growth*20)+'.'+Math.round(p.weeds*7)+'.'+Math.round(p.mulch*4)+'.'+Math.round(p.water*5)+'.'+Math.round(p.life*4)).join();

function Crops({ground,sites,patches,air,shadow,maps}:{maps:number;ground:Ground;sites:readonly FarmSite[];patches:readonly Patch[];air:Air;shadow:boolean}){
 const lib=useLibrary(maps),cards=useFoliage(maps),real=Boolean(lib&&cards),spray=useMemo(()=>sprayTexture(),[]),leaf=useMemo(()=>lib&&cards?plantMaterial(air,cards.leather,'rush',lib):plantMaterial(air,spray,'rush'),[air,spray,lib,cards]),dot=useMemo(()=>new MeshLambertMaterial(),[]);
 useEffect(()=>()=>{spray.dispose();dot.dispose()},[spray,dot]);useEffect(()=>()=>leaf.dispose(),[leaf]);
 const shapes=useMemo(()=>new Map<string,BufferGeometry>(),[shadow,real]);// eslint-disable-line react-hooks/exhaustive-deps -- a new detail level needs new shapes
 useEffect(()=>()=>{shapes.forEach(g=>g.dispose());shapes.clear()},[shapes]);
 const ball=useMemo(()=>new IcosahedronGeometry(1,1),[]);useEffect(()=>()=>ball.dispose(),[ball]);
 const key=sign(patches)+sites.map(s=>s.id).join();
 const meshes=useMemo(()=>{
  const q=new Quaternion(),e=new Euler(),v=new Vector3(),s=new Vector3(),c=new Color(),put=new Map<string,{at:Matrix4[];tone:number[]}>(),dots:{m:Matrix4;c:Color}[]=[];
  const add=(id:string,x:number,z:number,yaw:number,size:number,tone:number,lift=0)=>{const y=ground.height(x,z)+lift-.03,at=new Matrix4().compose(v.set(x,y,z),q.setFromEuler(e.set(0,yaw,0)),s.set(size,size*(.92+tone*.16),size)),l=put.get(id)??{at:[],tone:[]};l.at.push(at);l.tone.push(tone);put.set(id,l);return y};
  for(const site of sites)for(let i=0;i<EACH;i++){const k=PLOTS.indexOf(site.id)*EACH+i,p=patches[k],o=SPOTS[site.id][i],lift=site.id==='field'?.16:site.id==='herbs'?.14:0;
   for(const w of weedsOf(site.id,k,p.weeds)){const x=site.x+o.x+w.x,z=site.z+o.z+w.z,y=add('weed',x,z,w.yaw,.75*w.size,w.tone,lift);
    // Mustard gone wild: the yellow haze of old fields.
    for(let d=0;d<5;d++){const h=(n:number)=>hash(k*97+d,Math.round(w.tone*999)+n,1400);dots.push({m:new Matrix4().compose(new Vector3(x+(h(1)-.5)*.42*w.size,y+(.55+.24*h(2))*w.size,z+(h(3)-.5)*.42*w.size),new Quaternion(),new Vector3(.026,.02,.026)),c:new Color('#e8c832')})}}
   if(!off('succession')){
    const cx=site.x+o.x,cz=site.z+o.z;
    for(const u of understory(site.id,k,p,(dx,dz)=>{
     const x=cx+dx,z=cz+dz;
     return ground.inside(x,z)&&ground.ways.edge(x,z)>1&&toShore(ground,x,z,4)>2.2;
    }))add(u.id,cx+u.x,cz+u.z,u.yaw,u.size,u.tone,.1);
   }
   if(!p.crop)continue;const look=lookOf(p.crop),size=sizeAt(p),ripe=p.growth>=.9;
   for(const[j,t]of stands(site.id,k,look.n).entries()){const x=site.x+o.x+t.x,z=site.z+o.z+t.z,h=look.tall*size*t.size,y=add(p.crop,x,z,t.yaw,h,t.tone,lift);
    if(!ripe||!look.dots)continue;const f=look.dots;
    for(let d=0;d<(shadow?f.n:Math.ceil(f.n/2));d++){const g=(n:number)=>hash(k*131+j*17+d,n,1500),a=g(1)*6.283,u=look.shape==='tree'?-.35+1.1*g(2):.15+.8*g(2),r=Math.sqrt(Math.max(0,1-u*u))*look.wide*h*.5*(look.shape==='tuft'?.5:.98),mid=look.shape==='tree'?.64:.5,half=look.shape==='tree'?.34:.5;
     dots.push({m:new Matrix4().compose(new Vector3(x+Math.cos(a)*r,y+h*(mid+half*u),z+Math.sin(a)*r),new Quaternion(),new Vector3(f.r,f.r*.92,f.r)),c:new Color(f.colour).multiplyScalar(.85+.3*g(3))})}}}
  const out:InstancedMesh[]=[];
  for(const[id,l]of put){let g=shapes.get(id);if(!g){const look=id==='weed'?{shape:'tuft' as const,wide:.8,leaf:['#5a6a2c','#a5a84a'] as const,dots:undefined}:lookOf(id),own=700+CROPS.findIndex(c0=>c0.id===id)*5;g=look.shape==='tree'?orchardShape(look,own,shadow,real):brushShape({form:look.shape,wide:look.wide,leaf:[...look.leaf]},own,shadow,id==='corn'?'broad':undefined,real);shapes.set(id,g)}
   const mesh=new InstancedMesh(g,leaf,l.at.length);l.at.forEach((a,i)=>{mesh.setMatrixAt(i,a);const t=.85+l.tone[i]*.3;mesh.setColorAt(i,c.setRGB(t*(.96+l.tone[i]*.08),t,t*.96))});mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.computeBoundingSphere();out.push(mesh)}
  if(dots.length){const mesh=new InstancedMesh(ball,dot,dots.length);dots.forEach((d,i)=>{mesh.setMatrixAt(i,d.m);mesh.setColorAt(i,d.c)});mesh.computeBoundingSphere();out.push(mesh)}
  return out;
 },[key,ground,leaf,dot,ball,shapes,shadow,real]);// eslint-disable-line react-hooks/exhaustive-deps -- `key` stands for the patches and the sites
 useEffect(()=>()=>meshes.forEach(o=>o.dispose()),[meshes]);
 return<>{meshes.map((o,i)=><primitive key={i} object={o}/>)}</>;
}
/** Soil and mulch: a raised strip, a ring under a tree, a round bed; on the restoration ground a patch that follows the slope. */
/** Dug earth: a grid whose edge runs unevenly into the ground and whose top is broken into clods. `round` beds are one metre in radius. */
function dug(round:boolean){
 const U=round?40:120,V=round?10:12,pos=new Float32Array((U+1)*(V+1)*3),index:number[]=[],lump=(a:number,b:number)=>hash(a,b,1600)-.5;
 for(let i=0;i<=U;i++)for(let j=0;j<=V;j++){const u=round?i%U:i,k=((U+1)*j+i)*3,wave=.05*Math.sin(u*.7)+.05*lump(u,99);
  if(round){const r=j/V*(1.08+wave),a=u/U*6.2832,top=1-Math.pow(j/V,4)*1.5;pos[k]=Math.cos(a)*r;pos[k+1]=j===V?-1.2:top+lump(j?u:0,j)*.55;pos[k+2]=Math.sin(a)*r}
  else{const v=j/V*2-1,end=Math.min(1,Math.min(i,U-i)/3),top=(1-Math.pow(Math.abs(v),3)*1.1)*end;pos[k]=(i/U-.5)*19.4+lump(j,i+500)*.1;pos[k+1]=j===0||j===V||end===0?-.9:top+lump(i,j)*.42;pos[k+2]=v*(.88+wave)}}
 for(let i=0;i<U;i++)for(let j=0;j<V;j++){const a=(U+1)*j+i,b=a+1,c=a+U+1,d=c+1;index.push(...(round?[a,b,c,b,d,c]:[a,c,b,b,c,d]))}
 const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(pos,3));g.setIndex(index);g.computeVertexNormals();return g;
}
/** Crumbs, damp spots and bits of straw, by place in the world, so two beds never match. */
function soilMaterial(colour:Color,straw:number){
 const m=new MeshLambertMaterial({color:colour});m.customProgramCacheKey=()=>'plot-soil';
 m.onBeforeCompile=s=>{s.uniforms.uStraw={value:straw};s.vertexShader='varying vec3 vSoil;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSoil=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader='varying vec3 vSoil;uniform float uStraw;float sh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+1.),f.x),f.y);}\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec2 sp=mod(vSoil.xz,512.);float near=1.-smoothstep(12.,45.,length(vViewPosition));diffuseColor.rgb*=.62+.42*sn(sp*2.3)+near*.5*(sn(sp*19.)-.5)+near*.4*(sn(sp*47.)-.5)+.17;vec2 sq=vec2(sp.x*9.+sp.y*31.,sp.y*9.-sp.x*31.);float bit=step(1.-.55*uStraw,sh(floor(sq*vec2(.24,1.5))));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.25,.14)*(.7+.6*sh(floor(sq*vec2(.24,1.5))+7.)),bit*near*.75*step(.05,uStraw));')};return m;
}
function Soil({p,...at}:{p:Patch;ridge?:boolean;position:[number,number,number];scale:[number,number,number];quaternion?:Quaternion}){
 const straw=Math.round(p.mulch*10)/10,hex=soilOf(p).getHex(),{ridge,...place}=at,m=useMemo(()=>soilMaterial(new Color(hex),straw),[hex,straw]);useEffect(()=>()=>m.dispose(),[m]);
 return<mesh geometry={ridge?RIDGE:ROUND} material={m} {...place} receiveShadow/>;
}
const RIDGE=dug(false),ROUND=dug(true),RIM=new CylinderGeometry(.16,.2,.2,7);
/** One buffer per herb garden, with the original fourteen stones per bed. */
function HerbRims({ground,site}:{ground:Ground;site:FarmSite}){
 const rims=useMemo(()=>{
  const stones=new InstancedMesh(RIM,new MeshLambertMaterial({color:STONE}),SPOTS.herbs.length*14);
  const matrix=new Matrix4();
  SPOTS.herbs.forEach((o,i)=>{
   const x=site.x+o.x,z=site.z+o.z,y=ground.height(x,z);
   for(let k=0;k<14;k++){
    matrix.makeRotationY(k*2.1).setPosition(x+Math.cos(k*.4488)*1.62,y+.08,z+Math.sin(k*.4488)*1.62);
    stones.setMatrixAt(i*14+k,matrix);
   }
  });
  stones.castShadow=stones.receiveShadow=true;
  stones.computeBoundingSphere();
  return stones;
 },[ground,site]);
 useEffect(()=>()=>{rims.dispose();rims.material.dispose()},[rims]);
 return <primitive object={rims}/>;
}
function Beds({ground,site,patches}:{ground:Ground;site:FarmSite;patches:readonly Patch[]}){
 return<>{site.id==='herbs'&&<HerbRims ground={ground} site={site}/>}{SPOTS[site.id].map((o,i)=>{const p=patches[PLOTS.indexOf(site.id)*EACH+i],x=site.x+o.x,z=site.z+o.z,y=ground.height(x,z);
  if(site.id==='field')return<Soil key={i} ridge p={p} position={[x,y,z]} scale={[1,.2,1]}/>;
  if(site.id==='herbs')return<Soil key={i} p={p} scale={[1.55,.16,1.55]} position={[x,y,z]}/>;
  const r=site.id==='orchard'?2.1:site.id==='forest'?1.9:2.5,n=ground.slope(x,z,2),q=new Quaternion().setFromUnitVectors(UP,new Vector3(-n.x,1,-n.z).normalize());
  // Old weedy ground is not dug over until somebody clears it.
  if(site.id==='restore'&&p.weeds>.5&&!p.crop)return null;
  return<Soil key={i} p={p} position={[x,y,z]} quaternion={site.id==='restore'?q:undefined} scale={[r,.08+.05*p.mulch,r]}/>})}</>;
}
const Post=({at,h=1.1}:{at:[number,number,number];h?:number})=><mesh position={[at[0],at[1]+h/2,at[2]]} castShadow><cylinderGeometry args={[.05,.06,h,7]}/><meshLambertMaterial color={DARK}/></mesh>;
/** What people use there: the rain tank and crates, compost bays, a log seat, a stone basin, marker stakes. */
function Props({ground,site}:{ground:Ground;site:FarmSite}){
 const at=(x:number,z:number):[number,number,number]=>[site.x+x,ground.height(site.x+x,site.z+z),site.z+z];
 if(site.id==='orchard'){const t=at(-14.6,10.5);return<><mesh position={[t[0],t[1]+1.15,t[2]]} castShadow receiveShadow><cylinderGeometry args={[1.2,1.2,2.3,24]}/><meshLambertMaterial color="#66706a"/></mesh><mesh position={[t[0],t[1]+2.42,t[2]]} castShadow><coneGeometry args={[1.35,.34,24]}/><meshLambertMaterial color="#5c625e"/></mesh>{[0,1,2].map(i=>{const q=at(-12.2+i*.85,11.4+(i%2)*.3);return<mesh key={i} position={[q[0],q[1]+.19,q[2]]} rotation={[0,i*.5,0]} castShadow><boxGeometry args={[.62,.36,.42]}/><meshLambertMaterial color={WOOD}/></mesh>})}</>}
 if(site.id==='field')return<>{[-3,-1.4,.2].map((x,i)=>{const q=at(11.6,x);return<group key={i} position={q}><mesh position={[0,.4,-.7]} castShadow><boxGeometry args={[1.5,.8,.07]}/><meshLambertMaterial color={WOOD}/></mesh><mesh position={[.72,.4,0]} castShadow><boxGeometry args={[.07,.8,1.4]}/><meshLambertMaterial color={WOOD}/></mesh><mesh position={[0,.22,0]} scale={[.68,.2+.14*i,.6]} castShadow><icosahedronGeometry args={[1,1]}/><meshLambertMaterial color={i===2?'#6d5a33':'#4d3a27'} flatShading/></mesh></group>})}</>;
 if(site.id==='forest'){const q=at(0,0);return<><mesh position={[q[0],q[1]+.24,q[2]]} rotation={[0,.6,Math.PI/2]} castShadow receiveShadow><cylinderGeometry args={[.24,.28,2.4,10]}/><meshLambertMaterial color="#6f5b44"/></mesh><mesh position={[q[0]+.9,q[1]+.12,q[2]+1.3]} scale={[1,.5,1]} castShadow><dodecahedronGeometry args={[.4,0]}/><meshLambertMaterial color={STONE}/></mesh></>}
 if(site.id==='herbs'){const q=at(0,0);return<group position={q}><mesh position={[0,.35,0]} castShadow receiveShadow><cylinderGeometry args={[.3,.42,.7,12]}/><meshLambertMaterial color={STONE}/></mesh><mesh position={[0,.76,0]} castShadow><cylinderGeometry args={[.85,.5,.16,24]}/><meshLambertMaterial color="#b7ae9a"/></mesh><mesh position={[0,.845,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.74,24]}/><meshStandardMaterial color="#41767c" roughness={.12} metalness={0}/></mesh></group>}
 return<>{Array.from({length:10},(_,i)=>{const a=i*.6283,q=at(Math.cos(a)*13.2,Math.sin(a)*13.2);return<group key={i}><Post at={q}/><mesh position={[q[0]+.13,q[1]+.98,q[2]]}><boxGeometry args={[.24,.15,.01]}/><meshLambertMaterial color="#e08a3a"/></mesh></group>})}</>;
}
function Sign({ground,site}:{ground:Ground;site:FarmSite}){const x=site.x,z=site.z+site.r-.6,y=ground.height(x,z);return<group position={[x,y,z]}><mesh position={[0,.6,0]} castShadow><cylinderGeometry args={[.05,.06,1.2,8]}/><meshLambertMaterial color={DARK}/></mesh><mesh position={[0,1.2,.03]} castShadow><boxGeometry args={[1.2,.42,.05]}/><meshLambertMaterial color={WOOD}/></mesh></group>}

/** Plots appear when their ground has arrived and the eye is within 420 m; names from a few steps away. */
export const Farm=memo(function Farm({ground,patches,air,where,shadow,label,maps=0}:{maps?:number;ground:Ground;patches:readonly Patch[];air:Air;where:()=>{x:number;z:number};shadow:boolean;/** Names over the plots; off while filming. */label:boolean}){
 const[seen,setSeen]=useState(''),clock=useRef(1);
 useFrame((_,dt)=>{clock.current+=dt;if(clock.current<.35)return;clock.current=0;const p=where(),now=(ground.world.farm??[]).map(s=>{const d=Math.hypot(s.x-p.x,s.z-p.z);return d<420&&ground.ready(s.x,s.z)?d<s.r+14?'n':'y':'-'}).join('');if(now!==seen)setSeen(now)});
 const near=(ground.world.farm??[]).filter((_,i)=>seen[i]==='n').map(s=>s.id),shown=seen.replace(/n/g,'y'),sites=useMemo(()=>(ground.world.farm??[]).filter((_,i)=>shown[i]==='y'),[ground,shown]);if(!sites.length)return null;
 return<><Crops ground={ground} sites={sites} patches={patches} air={air} shadow={shadow} maps={maps}/>
  {sites.map(s=><group key={s.id}><Beds ground={ground} site={s} patches={patches}/><Props ground={ground} site={s}/><Sign ground={ground} site={s}/>
   {label&&near.includes(s.id)&&<Html position={[s.x,ground.height(s.x,s.z+s.r-.6)+2,s.z+s.r-.6]} center zIndexRange={[4,0]} calculatePosition={signPlace}><div className="earth-sign"><strong>{PLOT_NAMES[s.id]}</strong><span>Concept in this game · simulation</span></div></Html>}</group>)}</>;
},(a,b)=>a.where===b.where&&a.ground===b.ground&&a.air===b.air&&a.shadow===b.shadow&&a.maps===b.maps&&a.label===b.label&&sign(a.patches)===sign(b.patches));
