// Draws the everyday things of the settlement and the Temple of Resonance. Things of one kind share one draw for each material:
// finely made ones close by, plainer ones in one draw further off, nothing beyond. Where they stand is decided in site.ts and the land file.
import {Component,Suspense,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html,useGLTF} from '@react-three/drei';
import {Group,InstancedMesh,MeshBasicMaterial,Matrix4,Mesh,MeshLambertMaterial,type BufferGeometry,type Material,type MeshStandardMaterial} from 'three';
import {useFinish,type Finish} from '../Buildings';
import {replant,settle} from '../nature/replant';
import type {Ground} from '../terrain';
import {PIECES,type PieceId} from './pieces';
import {Shapes} from './shapes';
import {craftPlants,type Temple} from './site';

type P={x:number;z:number};
/** Metres: finely made up to `fine`, plainly up to `far`. */
const REACH={high:{fine:22,far:150},low:{fine:0,far:75}} as const,/** Kinds that often stand side by side come in two makes. */TWICE:readonly PieceId[]=['bench','pots','planter'],/** Large enough that their shadow is seen from far off. */TALL:readonly PieceId[]=['loggia','cafe','table'];
const matt=(g:Group)=>{g.traverse(o=>{if(!(o instanceof Mesh))return;const m=o.material as MeshStandardMaterial;if(!m.isMeshStandardMaterial||m.transparent)return;const low=new MeshLambertMaterial({color:m.color,vertexColors:m.vertexColors});low.name=m.name;low.customProgramCacheKey=()=>'earth-plan-plain';o.material=low;m.dispose()});return g};

function Things({ground,where,finish}:{ground:Ground;where:()=>P;finish:Finish|null}){
 const own=useMemo(()=>{const l=ground.world.life!,all:{kind:PieceId;x:number;z:number;yaw:number;y?:number}[]=[...l.pieces.map(([kind,x,z,yaw])=>({kind,x,z,yaw})),...l.rails.map(([x,z,yaw,y])=>({kind:'railing' as const,x,z,yaw,y}))],root=new Group();
  const kinds=[...new Set(all.map(a=>a.kind))].flatMap(kind=>Array.from({length:TWICE.includes(kind)?2:1},(_,sort)=>{const list=all.filter(a=>a.kind===kind).filter((_,i)=>!TWICE.includes(kind)||i%2===sort),make=(light:boolean)=>{const s=new Shapes(light);PIECES[kind].make(s,sort*17+3);const g=light?s.whole():s.group();if(!finish)matt(g);
    return g.children.map(c=>{const m=c as Mesh,q=new InstancedMesh(m.geometry as BufferGeometry,m.material as Material,Math.max(1,list.length));q.count=0;q.visible=false;q.castShadow=Boolean(finish);q.receiveShadow=true;root.add(q);return q})};const plain=make(true);if(!TALL.includes(kind))for(const q of plain)q.castShadow=false;const fine=finish?make(false):[];if(finish){/* What stands close casts its shadow as one plain shape, not once for each material. */for(const f of fine)f.castShadow=false;const q=new InstancedMesh(plain[0].geometry,new MeshBasicMaterial({colorWrite:false,depthWrite:false}),Math.max(1,list.length));q.count=0;q.visible=false;q.castShadow=true;root.add(q);fine.push(q)}return{list,fine,plain}})).filter(k=>k.list.length);
  return{root,kinds,m:new Matrix4(),at:{x:1e9,z:1e9,n:-1}}},[ground,finish]);
 useFinish(own.root,'craft',finish,false);
 useEffect(()=>()=>own.root.traverse(o=>{if(o instanceof InstancedMesh){o.geometry.dispose();(o.material as Material).dispose();o.dispose()}}),[own]);
 useFrame(()=>{const p=where();if(Math.hypot(p.x-own.at.x,p.z-own.at.z)<6&&own.at.n===ground.loaded)return;own.at={x:p.x,z:p.z,n:ground.loaded};const r=finish?REACH.high:REACH.low;
  for(const k of own.kinds){let a=0,b=0;for(const q of k.list){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d>r.far||!ground.ready(q.x,q.z))continue;own.m.makeRotationY(q.yaw).setPosition(q.x,q.y??ground.land(q.x,q.z),q.z);if(d<r.fine){for(const m of k.fine)m.setMatrixAt(a,own.m);a++}else{for(const m of k.plain)m.setMatrixAt(b,own.m);b++}}
   for(const[l,n]of[[k.fine,a],[k.plain,b]]as const)for(const m of l){m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;if(n)m.computeBoundingSphere()}}});
 return<primitive object={own.root} dispose={null}/>;
}
function Beds({ground}:{ground:Ground}){
 const [at,set]=useState(-1),clock=useRef(0),laid=useRef(new Map<string,number>());useFrame((_,dt)=>{clock.current-=dt;if(clock.current>0)return;clock.current=1.2;if(ground.loaded!==at)set(ground.loaded)});
 useEffect(()=>{for(const[k,plants]of craftPlants(ground)){const id='craft:'+k;if(laid.current.get(id)===plants.length)continue;laid.current.set(id,plants.length);settle(id,{plants,lawn:null,x:plants[0].x,z:plants[0].z})}},[ground,at]);
 useEffect(()=>{const l=laid.current;return()=>{for(const id of l.keys())settle(id,null);l.clear()}},[]);return null;
}

const ROOT='/worlds/resonance/grand-temple',NEAR=165,SEEN=1500,/** Inner radius of the round hall, and how high its air reaches under the lantern, in metres. */HALL={r:14,top:19};
class Quiet extends Component<{children:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return{failed:true}}render(){return this.state.failed?null:this.props.children}}
function Hall({t,near,finish}:{t:Temple;near:boolean;finish:Finish|null}){
 const url=ROOT+(near?'':'-lod1')+'.glb',{scene}=useGLTF(url);
 const made=useMemo(()=>{const o=scene.clone(true);o.traverse(m=>{if(!(m instanceof Mesh))return;const kind=(m.material as Material).name;m.castShadow=Boolean(finish)&&kind!=='glass'&&kind!=='glow';m.receiveShadow=Boolean(finish)});
  // Its clipped hedges become the plants that grow everywhere else on the land.
  const plants=near?replant(o,new Matrix4().makeRotationY(t.yaw).setPosition(t.x,t.pad,t.z),72):[];return{o,plants}},[scene,near,finish,t]);
 useEffect(()=>{if(!made.plants.length)return;settle('temple',{plants:made.plants,lawn:null,x:t.x,z:t.z});return()=>settle('temple',null)},[made,t]);
 useFinish(made.o,url,finish,false);return<primitive object={made.o} dispose={null}/>;
}
function TempleView({t,where,finish,words}:{t:Temple;where:()=>P;finish:Finish|null;words:boolean}){
 const [d,set]=useState(2),clock=useRef(0);useFrame((_,dt)=>{clock.current-=dt;if(clock.current>0)return;clock.current=.25;const p=where(),m=Math.hypot(p.x-t.x,p.z-t.z),gap=d===0?20:0,next=m<NEAR+gap?0:m<SEEN+(d<2?80:0)?1:2;if(next!==d)set(next);
  // The air of the hall, for the sunbeams that come in by its windows and lantern.
  const s=finish?.sun;if(s){s.hall.value.set(t.x,t.pad+.05,t.z,m<90?HALL.r:0);s.hallTop.value=HALL.top}});
 useEffect(()=>()=>{finish?.sun.hall.value.setW(0)},[finish]);
 const [close,setClose]=useState(false);useFrame(()=>{const p=where(),r=Math.hypot(p.x-t.x,p.z-t.z),on=words&&r<34&&r>17;if(on!==close)setClose(on)});
 return<group position={[t.x,t.pad+.03,t.z]} rotation={[0,t.yaw,0]} name="temple-of-resonance">{d<2&&<Quiet><Suspense fallback={null}><Hall key={d} t={t} near={d===0} finish={finish}/></Suspense></Quiet>}
  {close&&<Html position={[0,4.2,t.d/2+1]} center zIndexRange={[4,0]}><div className="earth-sign"><strong>{t.name}</strong><span>{t.line}</span><span>{t.note}</span></div></Html>}</group>;
}
export function CraftView({ground,where,finish,words}:{ground:Ground;where:()=>P;finish:Finish|null;words:boolean}){
 const{life,temple}=ground.world;return<>{life&&<><Things ground={ground} where={where} finish={finish}/><Beds ground={ground}/></>}{temple&&<TempleView t={temple} where={where} finish={finish} words={words}/>}</>;
}
