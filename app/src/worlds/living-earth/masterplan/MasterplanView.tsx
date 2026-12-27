import {templeSolids} from './resonance';
// Draws the masterplan's new places and the furniture of its streets, and opens its gates to the virtual explorers. What stands
// where comes from world.json (plan.ts), the shapes from models.ts; plants go through the land's own planting, so they share its
// seasons, wind and levels of detail.
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {useNavigate} from 'react-router-dom';
import {AdditiveBlending,DoubleSide,Group,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,MeshLambertMaterial,MeshStandardMaterial,PlaneGeometry,CircleGeometry,ShaderMaterial,SphereGeometry,Vector3,type BufferGeometry,type Material} from 'three';
import {useFinish,type Finish} from '../Buildings';
import {hash} from '../hash';
import type {Solid} from '../movement';
import {lawnOf,settle} from '../nature/replant';
import type {Plant} from '../scatter';
import {toWorld,type Ground} from '../terrain';
import {buildPlace,FURNITURE,FURNITURE_SOLID,type Built} from './models';
import {gateAt,gatesOf,type FurnitureKind,type Place} from './plan';

type P={x:number;z:number};
/** Metres at which fine places, whole places, furniture and words are drawn. */
const REACH={high:{fine:130,all:900,small:190},low:{fine:0,all:420,small:90},words:17} as const;

/** Walls, seats, posts and trees of the masterplan that stop a walker, kept by square so that thousands cost nothing to ask. */
export function planSolids(g:Ground):(x:number,z:number)=>Solid[]{
 const cells=new Map<string,Solid[]>(),put=(s:Solid)=>{const k=Math.floor(s.x/6)+','+Math.floor(s.z/6),l=cells.get(k);if(l)l.push(s);else cells.set(k,[s])},m=g.world.masterplan;
 for(const site of g.world.resonance??[])templeSolids(site,put);
 for(const p of m?.places??[])for(const s of buildPlace(p,false).solids)put({...toWorld(s,p),r:s.r});
 for(const[kind,x,z,yaw]of m?.furniture??[])for(const[a,b,r]of FURNITURE_SOLID[kind])put({...toWorld({x:a,z:b},{x,z,yaw}),r});
 return(x,z)=>{const out:Solid[]=[];for(let i=Math.floor((x-3)/6);i<=Math.floor((x+3)/6);i++)for(let k=Math.floor((z-3)/6);k<=Math.floor((z+3)/6);k++)for(const s of cells.get(i+','+k)??[])if(Math.abs(s.x-x)<3&&Math.abs(s.z-z)<3)out.push(s);return out};
}

/** The walk-up gates: what Use says there, and the way into the explorer. Coming back returns to the saved spot. */
export function useExplorers(o:{ground:Ground;at:P;walking:boolean;save:()=>void}){
 const go=useNavigate(),m=o.ground.world.masterplan,gates=useMemo(()=>gatesOf(m),[m]),save=useRef(o.save);save.current=o.save;
 const enter=useCallback((id:string)=>{const e=m?.explorers.find(q=>q.id===id);if(!e)return;save.current();go(e.path)},[go,m]);
 const here=o.walking?gateAt(gates,o.at):null,e=here&&m?.explorers.find(q=>q.id===here.explorer);
 return{enter,target:e?{kind:'explore' as const,id:e.id,label:'Open the '+e.name,detail:e.about}:null};
}

const plain=(g:Group)=>{g.traverse(o=>{if(o instanceof Mesh){const m=o.material as MeshStandardMaterial,low=new MeshLambertMaterial({color:m.color,vertexColors:true});low.name=m.name;low.customProgramCacheKey=()=>'earth-plan-plain';o.material=low;m.dispose();o.castShadow=false}});return g};
const drop=(g:Group)=>g.traverse(o=>{if(o instanceof Mesh){(o.geometry as BufferGeometry).dispose();(o.material as Material).dispose()}});
function Kitted({id,built,finish}:{id:string;built:Built;finish:Finish|null}){const o=useMemo(()=>{const g=built.kit.group();return finish?g:plain(g)},[built,finish]);useEffect(()=>()=>drop(o),[o]);useFinish(o,'plan:'+id,finish,false);return<primitive object={o} dispose={null}/>}

const VERT='varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const LIGHT=`uniform float uTime,uNear;uniform vec3 uA,uB;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){float r=length(vU),a=atan(vU.y,vU.x);if(r>1.)discard;float arm=pow(.5+.5*sin(a*4.+r*9.-uTime*.9),2.2),ring=.5+.5*sin(r*26.-uTime*1.6);vec3 c=mix(uA,uB,arm*(.3+.5*uNear)*(1.-r*.35)+ring*.1);vec2 g=vU*vec2(17.);float s=step(.94,h(floor(g)))*smoothstep(.34,.05,length(fract(g)-.5))*(.5+.5*sin(uTime*1.7+h(floor(g)+3.)*20.));c+=s*vec3(1.,.95,.85)+uB*exp(-r*r*7.)*(.25+.6*uNear);gl_FragColor=vec4(c,(.78+.12*uNear)*smoothstep(1.,.93,r));
#include <colorspace_fragment>
}`;
/** The colours of the light in a gate, by its place in the list. */
const TONES=[['#0b2a3a','#f3cf86'],['#0c3329','#9fe3c0'],['#2a1a3d','#e3b6f0'],['#33200d','#ffcf8a'],['#102a4a','#9fd0ff'],['#3a1a1a','#ffb59a'],['#13302e','#bfeee2']] as const;
function Lit({p,built,where}:{p:Place;built:Built;where:()=>P}){
 const own=useMemo(()=>{const water=new MeshStandardMaterial({color:'#2f6f78',roughness:.07,metalness:.1,transparent:true,opacity:.86}),root=new Group(),skins:ShaderMaterial[]=[];
  for(const q of built.pools){const m=new Mesh(new CircleGeometry(1,48).rotateX(-Math.PI/2),water);m.scale.set(q.r,1,q.rz??q.r);m.position.set(q.x,q.y,q.z);m.receiveShadow=true;root.add(m)}
  built.skins.forEach((s,i)=>{const tone=TONES[i%TONES.length],mat=new ShaderMaterial({uniforms:{uTime:{value:0},uNear:{value:0},uA:{value:new Vector3()},uB:{value:new Vector3()}},vertexShader:VERT,fragmentShader:LIGHT,transparent:true,depthWrite:false,side:DoubleSide});tone.forEach((c,k)=>{const n=parseInt(c.slice(1),16),f=(v:number)=>(v/255)**2.2;mat.uniforms[k?'uB':'uA'].value.set(f(n>>16),f(n>>8&255),f(n&255))});skins.push(mat);const m=new Mesh(new PlaneGeometry(2,2),mat);m.scale.set(s.r,s.r*(s.great?1:1.18),1);m.position.set(s.x,s.y,s.z);m.rotation.y=s.yaw;root.add(m)});
  const jet=built.jet?new InstancedMesh(new SphereGeometry(.045,5,4),new MeshBasicMaterial({color:'#dff3f5',transparent:true,opacity:.75,blending:AdditiveBlending,depthWrite:false}),84):null;if(jet){jet.frustumCulled=false;root.add(jet)}return{root,water,skins,jet,m:new Matrix4()}},[built]);
 useEffect(()=>()=>{own.root.traverse(o=>{if(o instanceof Mesh)(o.geometry as BufferGeometry).dispose()});own.water.dispose();own.skins.forEach(s=>s.dispose());if(own.jet){(own.jet.material as Material).dispose();own.jet.dispose()}},[own]);
 useFrame(({clock})=>{const t=clock.elapsedTime,q=where(),j=built.jet,d=Math.hypot(q.x-p.x,q.z-p.z);built.skins.forEach((s,i)=>{const w=toWorld(s,p),u=own.skins[i].uniforms,n=Math.max(0,1-Math.max(0,Math.hypot(w.x-q.x,w.z-q.z)-3)/12);u.uTime.value=t;u.uNear.value+=(n-u.uNear.value)*.08});
  if(own.jet&&j){own.jet.visible=d<150;if(d<150){for(let i=0;i<84;i++){const f=(t*.62+hash(i,1,630))%1,a=hash(i,2,630)*6.283,o=j.out*(.35+.75*hash(i,3,630)),s=.7+.8*hash(i,4,630);own.m.makeScale(s,s*(1+1.6*Math.abs(1-2*f)),s).setPosition(j.x+Math.sin(a)*o*f,j.y+j.up*(f*2.6-f*f*2.85)*(.8+.2*hash(i,5,630)),j.z+Math.cos(a)*o*f);own.jet.setMatrixAt(i,own.m)}own.jet.instanceMatrix.needsUpdate=true}}});
 return<primitive object={own.root} dispose={null}/>;
}
/** One place: fine up close, the same shapes in fewer pieces from a distance, nothing beyond. */
function PlaceView({p,where,finish}:{p:Place;where:()=>P;finish:Finish|null}){
 const reach=finish?REACH.high:REACH.low,at=()=>{const q=where();return Math.hypot(q.x-p.x,q.z-p.z)},[near,setNear]=useState(()=>at()<reach.fine+p.r),far=useMemo(()=>buildPlace(p,false),[p]),fine=useMemo(()=>near?buildPlace(p,true):null,[p,near]),box=useRef<Group>(null);
 useFrame(()=>{const d=at();if(box.current)box.current.visible=d<reach.all;if(d<reach.fine+p.r!==near&&Math.abs(d-reach.fine-p.r)>6)setNear(!near)});
 useEffect(()=>{const plants=far.plants.map(([kind,x,z,size],i):Plant=>({kind,...toWorld({x,z},p),y:p.pad-.04,size,yaw:hash(i,p.r,631)*6.283,tone:hash(i,p.r,632)})),outer=new Group(),g=far.kit.group();g.rotation.y=p.yaw;outer.add(g);
  // Paving and walls keep the meadow off themselves; between them it grows on.
  const lawn=lawnOf(outer,{x:p.x,y:p.pad,z:p.z},p.r+1);drop(g);settle('plan:'+p.id,{plants,lawn,x:p.x,z:p.z});return()=>settle('plan:'+p.id,null)},[far,p]);
 return<group ref={box} position={[p.x,p.pad,p.z]} rotation={[0,p.yaw,0]} name={'plan-'+p.id}><Kitted key={fine?'fine':'far'} id={p.id+(fine?'':'-far')} built={fine??far} finish={finish}/><Lit p={p} built={far} where={where}/></group>;
}
/** Benches, planters, stalls, tables and the stones round street trees: one draw for each material of each kind. */
function Furniture({ground,where,finish}:{ground:Ground;where:()=>P;finish:Finish|null}){
 const own=useMemo(()=>{const all=ground.world.masterplan?.furniture??[],root=new Group(),kinds=(Object.keys(FURNITURE) as FurnitureKind[]).map(kind=>{const list=all.filter(f=>f[0]===kind),kit=FURNITURE[kind]().group();if(!finish)plain(kit);return{list,meshes:kit.children.map(c=>{const s=c as Mesh,q=new InstancedMesh(s.geometry as BufferGeometry,s.material as Material,Math.max(1,list.length));q.count=0;q.frustumCulled=false;q.castShadow=Boolean(finish);q.receiveShadow=true;root.add(q);return q})}});return{root,kinds,m:new Matrix4(),at:{x:1e9,z:1e9,n:-1}}},[ground,finish]);
 useEffect(()=>()=>{for(const k of own.kinds)for(const q of k.meshes){q.geometry.dispose();(q.material as Material).dispose();q.dispose()}},[own]);
 useFrame(()=>{const p=where();if(Math.hypot(p.x-own.at.x,p.z-own.at.z)<16&&own.at.n===ground.loaded)return;own.at={x:p.x,z:p.z,n:ground.loaded};const far=(finish?REACH.high:REACH.low).small;
  for(const k of own.kinds){let n=0;for(const[,x,z,yaw]of k.list){if(Math.hypot(x-p.x,z-p.z)>far||!ground.ready(x,z))continue;own.m.makeRotationY(yaw).setPosition(x,ground.land(x,z),z);for(const q of k.meshes)q.setMatrixAt(n,own.m);n++}for(const q of k.meshes){q.count=n;q.visible=n>0;q.instanceMatrix.needsUpdate=true}}});
 return<primitive object={own.root} dispose={null}/>;
}
/** The trees and planters of the streets, in sets of their own so that the land can leave out the far ones. */
export function streetPlants(ground:Ground):Map<string,Plant[]>{
 const sets=new Map<string,Plant[]>();(ground.world.masterplan?.furniture??[]).forEach(([kind,x,z,yaw],i)=>{if(kind!=='tree'&&kind!=='planter'||!ground.ready(x,z))return;const key=Math.round(x/70)+','+Math.round(z/70),l=sets.get(key)??[],y=ground.land(x,z);sets.set(key,l);const one=(k:Plant['kind'],a:number,up:number,size:number,n:number)=>l.push({kind:k,...toWorld({x:a,z:0},{x,z,yaw}),y:y+up,size,yaw:hash(i,n,640)*6.283,tone:hash(i,n,641)});
  if(kind==='tree')one((['sycamore','oak','valley-oak'] as const)[Math.floor(i/6)%3],0,-.04,5.4+1.8*hash(i,0,642),0);else for(let n=0;n<4;n++)one((['encelia','monkeyflower','sage','buckwheat'] as const)[(i+n)%4],-.54+n*.36,.42,.5+.2*hash(i,n,643),n+1)});return sets;
}
function Streets({ground}:{ground:Ground}){
 const [at,set]=useState(-1),clock=useRef(0),ids=useRef<string[]>([]);useFrame((_,dt)=>{clock.current-=dt;if(clock.current>0)return;clock.current=1.2;if(ground.loaded!==at)set(ground.loaded)});
 useEffect(()=>{const sets=streetPlants(ground);for(const[k,plants]of sets){const id='street:'+k;if(ids.current.includes(id+'|'+plants.length))continue;ids.current=[...ids.current.filter(q=>!q.startsWith(id+'|')),id+'|'+plants.length];settle(id,{plants,lawn:null,x:plants[0].x,z:plants[0].z})}},[ground,at]);
 useEffect(()=>()=>{for(const q of ids.current)settle(q.split('|')[0],null);ids.current=[]},[]);return null;
}
/** The name of a new place, close by, and that it is a concept. */
function Names({places,where}:{places:readonly Place[];where:()=>P}){
 const [near,setNear]=useState<string|null>(null),clock=useRef(0);useFrame((_,dt)=>{clock.current-=dt;if(clock.current>0)return;clock.current=.3;const p=where();let id:string|null=null,d:number=REACH.words;for(const q of places){const e=Math.max(0,Math.hypot(q.x-p.x,q.z-p.z)-q.r*.9);if(e<d){d=e;id=q.id}}if(id!==near)setNear(id)});
 const q=places.find(p=>p.id===near);return q?<Html position={[q.x,q.pad+(q.kind==='gateway'?5.2:3.7),q.z]} center zIndexRange={[4,0]}><div className="earth-sign"><strong>{q.name}</strong><span>{q.line}</span><span>Game concept, not an approved place</span></div></Html>:null;
}
export function MasterplanView({ground,where,finish,words}:{ground:Ground;where:()=>P;finish:Finish|null;words:boolean}){
 const m=ground.world.masterplan,[near,setNear]=useState<readonly string[]>([]),clock=useRef(0),far=(finish?REACH.high:REACH.low).all;
 // One new place at a time, nearest first.
 useFrame((_,dt)=>{if(!m)return;clock.current-=dt;if(clock.current>0)return;clock.current=.15;const p=where(),d=(q:P)=>Math.hypot(q.x-p.x,q.z-p.z),keep=m.places.filter(q=>near.includes(q.id)&&d(q)<far+80),more=m.places.filter(q=>!near.includes(q.id)&&d(q)<far).sort((a,b)=>d(a)-d(b)).slice(0,1);if(more.length||keep.length!==near.length)setNear([...keep,...more].map(q=>q.id))});
 if(!m)return null;return<group name="masterplan">{m.places.filter(p=>near.includes(p.id)).map(p=><PlaceView key={p.id} p={p} where={where} finish={finish}/>)}<Furniture ground={ground} where={where} finish={finish}/><Streets ground={ground}/>{words&&<Names places={m.places} where={where}/>}</group>;
}
