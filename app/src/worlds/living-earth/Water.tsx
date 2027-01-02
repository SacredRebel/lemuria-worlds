import {off} from './render/parts';
// Draws the recorded pond: its surface, the fish under it and the reeds at its edge. Rules are in water.ts and fish.ts,
// shapes and shader text in water-look.ts. Nothing here runs while the player is far from the water.
import {useEffect,useMemo,useRef,type MutableRefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,Color,DoubleSide,DynamicDrawUsage,Euler,Fog,Group,InstancedBufferAttribute,InstancedMesh,Matrix4,Mesh,MeshLambertMaterial,Quaternion,ShaderMaterial,Vector3,type IUniform} from 'three';
import type {Air} from './air';
import {FISH,FISH_REACH,LIGHT_FISH,RICH_FISH,Shoal,type FishId} from './fish';
import type {Ground} from './terrain';
import {boxOf,depthAt,Rings,shore,toShore,wading,type Water} from './water';
import {FISH_FRAG,FISH_VERT,fishShape,reedShape,reedsOf,waterFrag,WATER_VERT,SWELL_VERT} from './water-look';
import type {Sun} from './render/Daylight';
import {Mirror,newGlass} from './render/Mirror';

declare global{interface Window{__earthWater?:{id:string;depth:number;wading:string;fish:number;seen:FishId[];nearest:{x:number;y:number;z:number}|null;rings:number;drawn:boolean}}}
/** Fish are drawn a little larger than life, like the other small animals, or they would be specks. */
const LARGER=1.55;
const attribute=(v:number[],k:number)=>new BufferAttribute(new Float32Array(v),k);

/** The surface, cut into the same squares and the same triangles as the ground, so its depth is exact everywhere. */
function surface(g:Ground,w:Water){
 const{cell,x0,z0}=g.world.grid,b=boxOf(w),i0=Math.floor((b[0]-x0)/cell),k0=Math.floor((b[1]-z0)/cell),n=Math.ceil((b[2]-x0)/cell)-i0+1,m=Math.ceil((b[3]-z0)/cell)-k0+1,pos:number[]=[],deep:number[]=[],idx:number[]=[];
 for(let k=0;k<m;k++)for(let i=0;i<n;i++){const x=x0+(i0+i)*cell,z=z0+(k0+k)*cell;pos.push(x,w.level,z);deep.push(w.level-g.natural(x,z))}
 for(let k=0;k<m-1;k++)for(let i=0;i<n-1;i++){const q=k*n+i,c=[q,q+1,q+n,q+n+1];if(!c.some(v=>deep[v]>0)||shore(w.ring,x0+(i0+i+.5)*cell,z0+(k0+k+.5)*cell)<-7)continue;idx.push(q,q+n,q+1,q+1,q+n,q+n+1)}
 const o=new BufferGeometry();o.setAttribute('position',attribute(pos,3));o.setAttribute('deep',attribute(deep,1));o.setIndex(idx);o.computeBoundingSphere();return o;
}

function Pond({ground,water,air,watcher,rich,rings,onFish,sky=null,mirror=0}:{sky?:Sun|null;mirror?:number;ground:Ground;water:Water;air:Air;watcher:()=>{x:number;y:number;z:number;speed:number};rich:boolean;rings:MutableRefObject<Rings>;onFish?:(id:FishId)=>void}){
 const glass=useMemo(newGlass,[]),now=useRef(0),shared=useMemo<Record<string,IUniform>>(()=>({top:{value:air.sky.top},low:{value:air.sky.low},glow:{value:air.sky.glow},lit:{value:air.sky.lit},sun:{value:air.sun},uTime:air.time,uNow:{value:0},uWind:air.wind,uRain:air.rain,uCloud:air.cloud,uDay:air.day,uLevel:{value:water.level},uRings:{value:rings.current.data},fogTint:{value:new Color()},fogNear:{value:700},fogFar:{value:7000},...(sky?{uSky:sky.sky}:{}),uGlass:glass.picture,uGlassAt:glass.at,uGlassOn:glass.on}),[air,water,rings,sky,glass]);
 const swell=rich&&!off('swell');
 const top=useMemo(()=>{const m=new Mesh(new BufferGeometry(),new ShaderMaterial({uniforms:shared,vertexShader:swell?SWELL_VERT:WATER_VERT,fragmentShader:waterFrag(Boolean(sky),mirror>0,swell),transparent:true,depthWrite:false,fog:false}));m.renderOrder=2;m.visible=false;m.userData.notMirrored=true;return m},[shared,sky,mirror,swell]);
 const budget=rich?RICH_FISH:LIGHT_FISH,most=FISH.reduce((a,f)=>a+budget[f.id],0);
 const fish=useMemo(()=>{const s=fishShape(),g=new BufferGeometry();g.setAttribute('position',attribute(s.position,3));g.setAttribute('normal',attribute(s.normal,3));const act=new InstancedBufferAttribute(new Float32Array(most*3),3),tone=new InstancedBufferAttribute(new Float32Array(most),1);act.setUsage(DynamicDrawUsage);g.setAttribute('act',act);g.setAttribute('tone',tone);
  const m=new InstancedMesh(g,new ShaderMaterial({uniforms:shared,vertexShader:FISH_VERT,fragmentShader:FISH_FRAG,transparent:true,depthWrite:true,side:DoubleSide,fog:false}),most);m.instanceMatrix.setUsage(DynamicDrawUsage);m.renderOrder=3;m.userData.notMirrored=true;m.count=0;m.visible=false;m.frustumCulled=false;return{m,act,tone}},[shared,most]);
 const reed=useMemo(()=>{const m=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uTime:air.time,uWind:air.wind,uGreen:air.green});
   s.vertexShader='uniform float uTime,uWind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n{vec2 seat=instanceMatrix[3].xz;float b=position.y*position.y*uWind*.1;transformed.x+=b*(.6+sin(uTime*1.7+seat.x*.5+seat.y*.3));transformed.z+=b*.7*sin(uTime*1.4+seat.y*.6);}\n#endif');
   s.fragmentShader='uniform float uGreen;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.35,1.05,.8),vec3(.95,1.08,.9),uGreen);').replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};m.customProgramCacheKey=()=>'earth-reed';return m},[air]);
 const reeds=useRef<InstancedMesh|null>(null),holder=useRef<Group>(null),shoal=useRef<Shoal|null>(null),built=useRef(false),clock=useRef(9),foot=useRef({x:0,z:0,far:0}),seen=useRef<FishId[]>([]),tell=useRef(onFish);tell.current=onFish;
 useEffect(()=>()=>{top.geometry.dispose();(top.material as ShaderMaterial).dispose()},[top]);
 useEffect(()=>()=>{fish.m.geometry.dispose();(fish.m.material as ShaderMaterial).dispose();fish.m.dispose()},[fish]);
 useEffect(()=>()=>{reed.dispose();if(reeds.current){reeds.current.removeFromParent();reeds.current.geometry.dispose();reeds.current.dispose();reeds.current=null}built.current=false;shoal.current=null;delete window.__earthWater},[reed,ground,water,budget]);
 const tmp=useMemo(()=>({m:new Matrix4(),q:new Quaternion(),e:new Euler(0,0,0,'YXZ'),v:new Vector3(),s:new Vector3(),c:new Color()}),[]);
 useFrame(({scene,camera},raw)=>{
  const dt=Math.min(raw,.1);now.current+=dt;shared.uNow.value=now.current;const who=watcher(),t=tmp;
  if(scene.fog instanceof Fog){shared.fogTint.value.copy(scene.fog.color);shared.fogNear.value=scene.fog.near;shared.fogFar.value=scene.fog.far}
  // Built once, when the ground under all of it has arrived.
  if(!built.current){const b=boxOf(water);if(!([[0,1],[2,1],[0,3],[2,3]] as const).every(([i,k])=>ground.ready(b[i],b[k])))return;built.current=true;
   top.geometry.dispose();top.geometry=surface(ground,water);top.visible=true;shoal.current=new Shoal(ground,water,budget);
   shoal.current.fish.forEach((f,i)=>fish.tone.setX(i,f.tone));fish.tone.needsUpdate=true;
   const list=reedsOf(ground,water,rich?1:.45),s=reedShape(rich?15:9),g=new BufferGeometry();g.setAttribute('position',attribute(s.position,3));g.setAttribute('normal',attribute(s.normal,3));g.setAttribute('color',attribute(s.color,3));
   const r=new InstancedMesh(g,reed,Math.max(1,list.length));list.forEach((q,i)=>{t.q.setFromEuler(t.e.set(0,q.yaw,0));r.setMatrixAt(i,t.m.compose(t.v.set(q.x,q.y,q.z),t.q,t.s.set(q.size,q.size,q.size)));const k=.82+q.tone*.36;r.setColorAt(i,t.c.setRGB(k,k,k*.95))});r.count=list.length;r.receiveShadow=rich;r.computeBoundingSphere();reeds.current=r;holder.current?.add(r)}
  const depth=depthAt(ground,who.x,who.z),far=toShore(ground,who.x,who.z,FISH_REACH);
  // Whoever moves in the water leaves rings: small ones wading, wide ones swimming.
  if(depth>.04&&Math.abs(who.y-water.level)<2.2){const f=foot.current,gone=Math.hypot(who.x-f.x,who.z-f.z);if(gone>5){f.x=who.x;f.z=who.z}else if(gone>(depth>1?.8:.62)){f.x=who.x;f.z=who.z;rings.current.add(who.x,who.z,now.current,Math.min(1,.35+who.speed*.16))}}
  const s=shoal.current,close=Boolean(s)&&far<FISH_REACH;fish.m.visible=close;
  if(s&&close){
   s.step(air.reduced?dt*.6:dt,{x:who.x,z:who.z,depth:Math.max(0,Math.min(depth,water.level-who.y+.05)),speed:who.speed},air.now);
   for(const r of s.takeRises())rings.current.add(r.x,r.z,now.current,.5);
   s.fish.forEach((f,i)=>{const k=f.length*LARGER;t.q.setFromEuler(t.e.set(-f.pitch,f.yaw,0));fish.m.setMatrixAt(i,t.m.compose(t.v.set(f.x,f.y,f.z),t.q,t.s.set(k,k,k)));fish.act.setXYZ(i,f.beat%6.28318,f.effort,0)});
   fish.m.count=s.fish.length;fish.m.instanceMatrix.needsUpdate=true;fish.act.needsUpdate=true;
  }
  clock.current+=raw;if(clock.current<.25)return;clock.current=0;
  let near:{x:number;y:number;z:number}|null=null,best=Infinity;
  if(s&&close)for(const f of s.fish){const d=Math.hypot(f.x-camera.position.x,f.y-camera.position.y,f.z-camera.position.z);if(d<best){best=d;near={x:f.x,y:f.y,z:f.z}}const kind=FISH.find(q=>q.id===f.species)!;
   // Seen properly: close, and looked down at, since low light only shows the sky.
   if(d<kind.see*.6&&camera.position.y-f.y>d*.22&&!seen.current.includes(f.species)&&air.day.value>.3){t.v.set(f.x,f.y,f.z).project(camera);if(Math.abs(t.v.x)<.8&&Math.abs(t.v.y)<.8&&t.v.z<1){seen.current.push(f.species);tell.current?.(f.species)}}}
  window.__earthWater={id:water.id,depth:Math.round(depth*100)/100,wading:wading(depth),fish:close?s!.fish.length:0,seen:seen.current,nearest:near,rings:rings.current.data.filter((v,i)=>i%4===2&&now.current-v<5).length,drawn:top.visible};
 });
 const box=boxOf(water);
 return<>{mirror>0&&<Mirror glass={glass} level={water.level} x={(box[0]+box[2])/2} z={(box[1]+box[3])/2} reach={Math.hypot(box[2]-box[0],box[3]-box[1])/2} scale={mirror}/>}<primitive object={top}/><primitive object={fish.m}/><group ref={holder}/></>;
}
export function Waters(p:{ground:Ground;air:Air;watcher:()=>{x:number;y:number;z:number;speed:number};rich:boolean;onFish?:(id:FishId)=>void;/** The physical sky of High and Ultra, and how large a picture of the land the water mirrors (0: only sky and hills). */sky?:Sun|null;mirror?:number}){
 const rings=useRef(new Rings());
 return<>{(p.ground.world.waters??[]).map(w=><Pond key={w.id} {...p} water={w} rings={rings}/>)}</>;
}
