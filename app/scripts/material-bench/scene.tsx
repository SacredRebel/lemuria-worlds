// The material test scene: nine materials under four lights, drawn by the game's own sky, shadows, library and finishing pass.
// scripts/material-bench.mjs bundles this file against any checkout's src/ and drives it, so two versions show the same picture.
import {Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {AnimationMixer,BoxGeometry,BufferAttribute,BufferGeometry,Color,CylinderGeometry,DoubleSide,Fog,Group,LatheGeometry,Mesh,MeshStandardMaterial,PerspectiveCamera,PlaneGeometry,SphereGeometry,TorusGeometry,Vector2,Vector3,type Object3D} from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {newAir} from '@src/worlds/living-earth/air';
import {Daylight,newSun} from '@src/worlds/living-earth/render/Daylight';
import Finish from '@src/worlds/living-earth/render/Finish';
import {PROFILES,type ProfileId} from '@src/worlds/living-earth/render/profiles';
import {finishBuilding,useLibrary} from '@src/worlds/living-earth/render/library';
import * as Fur from '@src/worlds/living-earth/render/fur';
import {Waters} from '@src/worlds/living-earth/Water';
import {PersonBody} from '@src/avatar-pack/person-body';
import {people,defaultLook} from '@src/avatar-pack/people';

export const MATERIALS=['limestone','timber','clay','bronze','linen','skin','fur','glass','water'] as const;
type Id=typeof MATERIALS[number];
/** Hour of a spring day, cloud, and whether a lamplit room stands round the sample. */
const LIGHTS={neutral:{hour:12,cloud:.95,room:false},sun:{hour:10.3,cloud:.05,room:false},interior:{hour:21.5,cloud:.2,room:true},evening:{hour:18.1,cloud:.15,room:false}} as const;
const VIEW:Record<Id,{eye:[number,number,number];look:[number,number,number];fov:number}>={
 limestone:{eye:[1.9,1.5,3.1],look:[0,.85,0],fov:42},timber:{eye:[1.7,1.4,2.7],look:[0,.85,0],fov:42},clay:{eye:[1.5,1.9,2.6],look:[0,.75,0],fov:40},bronze:{eye:[.7,1.15,1.9],look:[0,.62,0],fov:36},linen:{eye:[1.2,1.25,2.6],look:[0,.85,0],fov:40},
 skin:{eye:[.42,1.62,.86],look:[0,1.53,0],fov:30},fur:{eye:[1.55,1.0,1.35],look:[0,.55,.12],fov:34},glass:{eye:[1.5,1.35,2.4],look:[0,.95,0],fov:42},water:{eye:[0,1.6,9.5],look:[0,-.4,0],fov:46}};
const mat=(name:string,c:[number,number,number],roughness:number,metalness=0,more={})=>Object.assign(new MeshStandardMaterial({roughness,metalness,...more}),{name,color:new Color().setRGB(...c)});
const put=(g:BufferGeometry,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
const box=(w:number,h:number,d:number,x:number,y:number,z:number,ry=0)=>put(new BoxGeometry(w,h,d),x,y,z,0,ry);
/** Colours and finishes as the game's own models carry them. */
const M={limestone:()=>mat('limestone',[.62,.55,.43],.88),timber:()=>mat('timber',[.3,.17,.08],.75),light:()=>mat('timber_light',[.52,.36,.2],.75),cedar:()=>mat('oiled_cedar',[.3,.15,.065],.6),clay:()=>mat('clay_tile',[.555,.212,.11],.9),bronze:()=>mat('bronze',[.45,.28,.11],.35,.8),brushed:()=>mat('brushed_bronze',[.55,.35,.12],.48,.45),
 linen:()=>mat('linen',[.74,.68,.58],.95,0,{side:DoubleSide}),sage:()=>mat('sage_cloth',[.27,.32,.22],.95,0,{side:DoubleSide}),plaster:()=>mat('plaster',[.75,.7,.6],.92),glass:()=>mat('glass',[.1,.17,.2],.08,.1,{transparent:true,opacity:.45,side:DoubleSide})};
/** Barrel tiles as they are laid: a channel, a cover, each course lying on the one below. Real shapes, so the edge of the roof is one. */
function tiles(across:number,up:number){
 const one=(r:number,flip:boolean)=>{const n=12,L=.42,pos:number[]=[],ix:number[]=[],t=.014;for(let j=0;j<2;j++)for(let s=0;s<2;s++)for(let i=0;i<=n;i++){const a=Math.PI*i/n,q=(r+(j?.012:0))-(s?t:0);pos.push(-Math.cos(a)*q,(flip?-1:1)*Math.sin(a)*q+(j?.0:.018),j*L)}
  const at=(j:number,s:number,i:number)=>(j*2+s)*(n+1)+i,quad=(a:number,b:number,c:number,d:number)=>flip?ix.push(a,c,b,b,c,d):ix.push(a,b,c,b,d,c);
  for(let i=0;i<n;i++){quad(at(0,0,i),at(1,0,i),at(0,0,i+1),at(1,0,i+1));quad(at(1,1,i),at(0,1,i),at(1,1,i+1),at(0,1,i+1));quad(at(1,0,i),at(1,1,i),at(1,0,i+1),at(1,1,i+1));quad(at(0,1,i),at(0,0,i),at(0,1,i+1),at(0,0,i+1))}
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(pos),3));g.setIndex(ix);g.computeVertexNormals();const u=g.toNonIndexed();u.computeVertexNormals();return g.index?toCreased(g):u};
 const toCreased=(g:BufferGeometry)=>{g.deleteAttribute('uv');return g.toNonIndexed()},all:BufferGeometry[]=[];
 for(let j=0;j<up;j++)for(let i=0;i<across;i++){const x=(i-(across-1)/2)*.21,z=j*.33,wob=Math.sin(i*12.9+j*78.2)*.004;all.push(put(one(.085,true),x+wob,.085+wob,z),put(one(.088,false),x+.105-wob,.075+wob*.7,z+.02))}
 return mergeGeometries(all)!;
}
function cloth(){const g=new PlaneGeometry(1.6,1.5,160,120),p=g.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),k=.35+.65*(.75-y)/1.5;p.setZ(i,(Math.sin(x*15+Math.sin(y*2.1)*.5)*.055+Math.sin(x*31+y*1.3)*.012)*k)}g.computeVertexNormals();return g}
function sample(id:Id):Group{
 const o=new Group(),add=(g:BufferGeometry,m:MeshStandardMaterial)=>{const q=new Mesh(g,m);q.castShadow=m.name!=='glass';q.receiveShadow=true;o.add(q);return q};
 if(id==='limestone'){const m=M.limestone();add(box(2.2,1.5,.35,-.2,.75,-.45),m);add(box(.5,.9,.5,.75,.45,.35,.5),m);add(box(.62,.12,.62,.75,.96,.35,.5),m);add(box(1.5,.18,.5,-.45,.09,.15),m)}
 if(id==='timber'){for(let i=0;i<7;i++)add(box(.2,1.55,.04,-.9+i*.205,.78,-.35+(i%2)*.006),i%3===1?M.cedar():M.timber());add(box(.2,1.7,.2,.75,.85,0,.3),M.light());add(box(2.1,.18,.16,0,1.64,-.2),M.timber());add(box(1.1,.08,.4,-.35,.42,.15),M.cedar())}
 if(id==='clay'){const g=tiles(9,5).rotateX(.42).translate(0,1.05,-.75);add(g,M.clay());add(box(1.9,.12,1.7,0,.6,0),M.timber())}
 if(id==='bronze'){const bowl=[[0,0],[.16,0],[.17,.02],[.07,.06],[.06,.12],[.14,.2],[.23,.32],[.255,.45],[.24,.46],[.21,.33],[.1,.2],[0,.17]].map(([x,y])=>new Vector2(x,y));
  add(put(new LatheGeometry(bowl,72),-.28,.42,.05),M.bronze());add(put(new SphereGeometry(.17,64,40),.3,.59,.15),M.bronze());add(put(new TorusGeometry(.13,.022,20,60),.02,.55,.33,0,.5),M.bronze());add(put(new CylinderGeometry(.09,.09,.5,64),.36,.67,-.28),M.brushed());add(box(.42,.42,.02,-.12,1.04,-.34,.15),M.brushed());add(box(1.4,.42,1,0,.21,0),M.limestone())}
 if(id==='linen'){add(cloth().translate(-.1,.88,-.2),M.linen());add(put(new CylinderGeometry(.018,.018,1.9,16),-.1,1.63,-.2,0,0,Math.PI/2),M.timber());const c=add(new SphereGeometry(.26,64,40),M.sage());c.scale.set(1.15,.62,.95);c.position.set(.62,.17,.45);const d=add(new SphereGeometry(.26,64,40),M.linen());d.scale.set(1.2,.6,.9);d.position.set(.05,.16,.55)}
 if(id==='glass'){const f=M.timber();for(const x of[-.75,0,.75])add(box(.06,1.7,.08,x,.95,0),f);for(const y of[.12,1.8])add(box(1.56,.06,.08,0,y,0),f);add(box(.7,1.62,.012,-.375,.96,0),M.glass());add(box(.7,1.62,.012,.375,.96,0),M.glass());add(box(1.6,1.9,.1,0,.95,-1.3),M.plaster());add(box(.35,.7,.35,-.3,.35,-.7,.4),M.light());add(put(new SphereGeometry(.2,48,32),.4,.2,-.6),M.clay())}
 return o;
}
const SPACE=40,at=(id:Id)=>MATERIALS.indexOf(id)*SPACE;
function Built({id,lib,sun,on}:{id:Id;lib:ReturnType<typeof useLibrary>;sun:ReturnType<typeof newSun>;on:()=>void}){
 const o=useMemo(()=>sample(id),[id]);useEffect(()=>{if(!lib)return;const undo=finishBuilding(o,lib,null,sun);on();return undo},[o,lib,sun]);return<primitive object={o}/>;
}
function Person({on}:{on:()=>void}){const g=useRef<Group>(null);
 useEffect(()=>{let live=true,who:PersonBody|null=null;const P=people.find(p=>p.sex==='feminine')??people[0];void PersonBody.make({...defaultLook(P.id),height:1.7},true,['idle']).then(async b=>{if(!live)return b.dispose();who=b;b.setDetail('near');g.current!.add(b.group);b.mixer.setTime(.5);for(let i=0;i<200;i++){await new Promise(r=>setTimeout(r,100));if((b as unknown as{near:unknown}).near)break}b.setDetail('near');b.mixer.update(0);on()});return()=>{live=false;who?.dispose()}},[]);return<group ref={g} rotation={[0,.25,0]}/>}
function Animal({on}:{on:()=>void}){const g=useRef<Group>(null);
 useEffect(()=>{let live=true;const free:(()=>void)[]=[];void new GLTFLoader().loadAsync('/assets/life/goat.glb').then(f=>{if(!live)return;const o=clone(f.scene);o.traverse((q:Object3D)=>{if(q instanceof Mesh){q.castShadow=true;q.receiveShadow='wearCoat'in Fur;q.frustumCulled=false}});const wear=(Fur as{wearCoat?:(o:Object3D,k:'goat')=>()=>void}).wearCoat;if(wear)free.push(wear(o,'goat'));const mx=new AnimationMixer(o),c=f.animations.find(a=>a.name==='Idle');if(c)mx.clipAction(c).play();mx.setTime(.4);g.current!.add(o);on()});return()=>{live=false;free.forEach(f=>f())}},[]);return<group ref={g} rotation={[0,.55,0]}/>}
/** A round pond, six metres across and a metre and a half deep, drawn by the game's own water. */
function Pond({air,sun,mirror,x}:{air:ReturnType<typeof newAir>;sun:ReturnType<typeof newSun>;mirror:number;x:number}){
 const ground=useMemo(()=>{const ring:number[]=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2,r=6+Math.sin(a*3)*.5;ring.push(x+Math.cos(a)*r,Math.sin(a)*r)}const natural=(px:number,z:number)=>.12-1.6*Math.max(0,1-(Math.hypot(px-x,z)/6.3)**2);
  return{world:{id:'bench',waters:[{id:'bench',name:'Bench pond',level:0,ring}],grid:{cell:.5,x0:x-20,z0:-20},groves:[],trees:[],buildings:[]},ready:()=>true,natural,height:natural,slope:()=>({x:0,z:0})}},[x]);
 const bed=useMemo(()=>{const g=new PlaneGeometry(30,30,120,120).rotateX(-Math.PI/2).translate(x,0,0),p=g.getAttribute('position');for(let i=0;i<p.count;i++)p.setY(i,ground.natural(p.getX(i),p.getZ(i)));g.computeVertexNormals();return g},[ground]);
 return<><mesh geometry={bed} receiveShadow><meshStandardMaterial color="#5c5138" roughness={.95}/></mesh><Waters ground={ground as never} air={air} watcher={()=>({x,y:0,z:14,speed:0})} rich sky={sun} mirror={mirror}/></>}

type Want={material:Id;light:keyof typeof LIGHTS};
function Scene({profile}:{profile:ProfileId}){
 const P=PROFILES[profile],{gl,camera,advance,scene}=useThree(),air=useMemo(()=>newAir({hour:12,season:'spring',rain:0,wind:.15,cloud:.2,life:1},true),[]),sun=useMemo(newSun,[]),lib=useLibrary(P.maps),[ready,setReady]=useState<Record<string,boolean>>({}),want=useRef<Want>({material:'limestone',light:'sun'}),rows=useRef<Record<string,Group|null>>({}),room=useRef<Group>(null),floor=useRef<Mesh>(null),drift=useRef(0);
 const done=(id:string)=>()=>setReady(r=>r[id]?r:{...r,[id]:true});
 useEffect(()=>{scene.fog=new Fog(0xffffff,1e6,2e6)},[scene]);
 useFrame(()=>{const{material:m,light:l}=want.current,L=LIGHTS[l],v=VIEW[m],x=at(m),c=camera as PerspectiveCamera;for(const k of MATERIALS)if(rows.current[k])rows.current[k]!.visible=k===m;
  const day=newDay(L.hour);air.sun.copy(day.sun);air.moon.copy(day.moon);air.day.value=day.day.value;air.cloud.value=L.cloud;air.now.hour=L.hour;air.now.cloud=L.cloud;room.current!.visible=L.room&&m!=='water';room.current!.position.x=x;floor.current!.visible=m!=='water';floor.current!.position.x=x;
  const d=drift.current;c.position.set(x+v.eye[0]+d,v.eye[1],v.eye[2]);c.fov=v.fov;c.updateProjectionMatrix();c.lookAt(x+v.look[0]+d,v.look[1],v.look[2]);c.updateMatrixWorld()},-2);
 const newDay=(hour:number)=>{const a=newAir({hour,season:'spring',rain:0,wind:0,cloud:0,life:1},true);return a};
 useEffect(()=>{const w=window as unknown as{__bench:unknown},ctx=gl.getContext() as WebGL2RenderingContext,px=new Uint8Array(4);let t=1000;const flush=()=>{ctx.bindFramebuffer(ctx.FRAMEBUFFER,null);ctx.readPixels(0,0,1,1,ctx.RGBA,ctx.UNSIGNED_BYTE,px)};
  const step=(dt:number)=>{t+=dt;advance(t,true);flush()};
  w.__bench={ready:()=>['limestone','timber','clay','bronze','linen','glass'].every(k=>ready[k]||!P.maps)&&ready.skin&&ready.fur,
   set:(m:Id,l:keyof typeof LIGHTS)=>{want.current={material:m,light:l};drift.current=0},step,
   shot:()=>{step(.001);return gl.domElement.toDataURL('image/png')},time:(n:number)=>{const ms:number[]=[];for(let i=0;i<n;i++){const a=performance.now();step(1/60);ms.push(performance.now()-a)}ms.sort((a,b)=>a-b);return ms[n>>1]},
   // A walker's sway, a third of a pixel a frame: how much each pixel jumps to and fro beyond what a steady slide would do.
   sway:()=>{const W=gl.domElement.width,H=gl.domElement.height,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true})!,f:Uint8ClampedArray[]=[],v=VIEW[want.current.material],far=Math.hypot(v.eye[0]-v.look[0],v.eye[1]-v.look[1],v.eye[2]-v.look[2]),px=2*far*Math.tan(v.fov*Math.PI/360)/H;for(let i=0;i<6;i++){drift.current=i*px*.33;step(1/60);g.drawImage(gl.domElement,0,0);f.push(g.getImageData(0,0,W,H).data)}drift.current=0;let s=0,n=0;for(let i=1;i<5;i++)for(let k=1;k<f[0].length;k+=4){s+=Math.abs(f[i-1][k]-2*f[i][k]+f[i+1][k]);n++}return s/n},
   info:()=>({textures:gl.info.memory.textures,geometries:gl.info.memory.geometries,programs:gl.info.programs?.length,calls:gl.info.render.calls,triangles:gl.info.render.triangles,heapMB:Math.round(((performance as unknown as{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??0)/1e6)})}},[gl,advance,ready,P]);
 const wall=useMemo(()=>M.plaster(),[]);
 return<>{P.physical?<Daylight air={air} where={()=>({x:at(want.current.material),y:0,z:0})} profile={P} sun={sun}/>:<><hemisphereLight args={['#cfe2ee','#6b5b3f',1.6]}/><directionalLight position={[4,7,5]} intensity={2.6}/></>}
  {MATERIALS.map(id=><group key={id} ref={o=>{rows.current[id]=o}} position={id==='water'?[0,0,0]:[at(id),0,0]}>{id==='skin'?<Suspense><Person on={done(id)}/></Suspense>:id==='fur'?<Animal on={done(id)}/>:id==='water'?(P.physical&&<Pond air={air} sun={sun} mirror={P.mirror} x={at('water')}/>):<Built id={id} lib={lib} sun={sun} on={done(id)}/>}</group>)}
  <mesh ref={floor} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[60,60]}/><meshStandardMaterial color={new Color().setRGB(.18,.18,.18)} roughness={.95}/></mesh>
  <group ref={room}>{([[4.6,.1,5.4,0,2.75,1.2],[.1,2.8,5.4,-2.2,1.35,1.2],[.1,2.8,5.4,2.2,1.35,1.2],[4.6,2.8,.1,0,1.35,-1.5],[4.6,2.8,.1,0,1.35,3.95]] as const).map(([w,h,d,x,y,z],i)=><mesh key={i} position={[x,y,z]} material={wall} receiveShadow castShadow><boxGeometry args={[w,h,d]}/></mesh>)}
   <pointLight position={[1.2,2.1,1.5]} color="#ffd29e" intensity={5} distance={14} decay={2}/><pointLight position={[-1.5,1.7,.7]} color="#ffd29e" intensity={2.6} distance={14} decay={2}/></group>
  {P.physical&&<Finish sun={sun} profile={P}/>}</>;
}
const q=new URLSearchParams(location.search);
createRoot(document.getElementById('bench')!).render(<Canvas frameloop="never" dpr={1} gl={{antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'}} shadows camera={{near:.05,far:4000}}><Scene profile={(q.get('profile')??'ultra') as ProfileId}/></Canvas>);
