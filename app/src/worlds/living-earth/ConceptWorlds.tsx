// The seven concept worlds (Seven Worlds page) and the concept yard, as places on the land: each world stands in its own
// level clearing (world.json `worlds`), built from the same models the Seven Worlds page composes (base, detail, landmark).
// Fetched only within reach and let go further out, like the buildings. None of them is part of the Black Mountain plan.
import {signPlace} from './sign-place';
import {sizedPictures} from '../../game/pictures';
import {Component,Suspense,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html,useGLTF} from '@react-three/drei';
import {BufferAttribute,Matrix4,Mesh,Vector3,type BufferGeometry,type Group} from 'three';
import {sevenWorlds} from '../seven-worlds/seven-worlds';
import {detailUrl} from '../seven-worlds/world-detail';
import {useFinish,type Finish} from './Buildings';
import {lawnOf,replant,settle} from './nature/replant';
import type {Solid} from './movement';
import type {EarthWorld} from './terrain';

type P={x:number;z:number};
export type WorldSpot=NonNullable<EarthWorld['worlds']>[number];
const REACH={take:420,leave:520,sign:45} as const;
/** Lifted a hand's breadth over the levelled ground, so the model's own floor and the land never fight for a pixel. */
const LIFT=.04;
/** A world's own far hills (batched with its plants) would wall the clearing in: the land's own ground stands there instead. */
const KEEP=44;
/** The triangles of a geometry that lie within `keep` of the world's middle, as a new index on the same vertices. */
export function trimmed(g:BufferGeometry,m:Mesh,keep:number):BufferGeometry{
 const pos=g.getAttribute('position'),idx=g.getIndex(),n=idx?idx.count:pos.count,at=(i:number)=>idx?idx.getX(i):i,v=new Vector3(),out:number[]=[];
 for(let i=0;i+2<n;i+=3){let x=0,z=0;for(let k=0;k<3;k++){v.fromBufferAttribute(pos,at(i+k)).applyMatrix4(m.matrixWorld);x+=v.x;z+=v.z}
  if(Math.hypot(x/3,z/3)<=keep)out.push(at(i),at(i+1),at(i+2))}
 if(out.length===n)return g;
 const t=g.clone();t.setIndex(new BufferAttribute(pos.count>65535?new Uint32Array(out):new Uint16Array(out),1));return t;
}

/** Where nobody walks through a wall or a tree: the Seven Worlds page's own colliders, circles as they are, boxes as rows of circles. */
export function worldSolids(spots:readonly WorldSpot[]):Solid[]{
 return spots.flatMap(s=>{const w=sevenWorlds.find(v=>v.id===s.id);if(!w)return[];
  return w.colliders.flatMap(c=>{
   if(c.kind==='circle')return[{x:s.x+c.x,z:s.z+c.z,r:c.r??.4}];
   const bw=c.w??0,bd=c.d??0,r=Math.max(.2,Math.min(bw,bd)/2),n=Math.max(1,Math.ceil(Math.max(bw,bd)/(2*r))),long=bw>=bd;
   return Array.from({length:n},(_,i)=>{const t=(i+.5)/n-.5;return{x:s.x+c.x+(long?t*bw:0),z:s.z+c.z+(long?0:t*bd),r}});
  });
 });
}

class Quiet extends Component<{children:ReactNode},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return{failed:true}}render(){return this.state.failed?null:this.props.children}}
function Model({url,finish,spot}:{url:string;finish:Finish|null;spot:WorldSpot}){
 const {scene}=useGLTF(url,true,true,sizedPictures) as unknown as {scene:Group},y=spot.pad+LIFT,grown=finish!==null;
 const {o,set}=useMemo(()=>{const c=scene.clone(true);c.updateMatrixWorld(true);c.traverse(m=>{if(m instanceof Mesh)m.geometry=trimmed(m.geometry,m,KEEP)});
  // The gallery's ball trees and bare green floor give way to the land's own trees, shrubs and meadow, in the same places.
  // On Low they stay as the model has them: whole trees there cost a slow computer a third of its speed in the village.
  if(!grown)return{o:c,set:null};
  const plants=replant(c,new Matrix4().makeTranslation(spot.x,y,spot.z),Math.round(spot.x*7+spot.z)),lawn=lawnOf(c,{x:spot.x,y,z:spot.z},KEEP);return{o:c,set:{plants,lawn,x:spot.x,z:spot.z}}},[scene,spot,y,grown]);
 useEffect(()=>{settle(url,set);return()=>settle(url,null)},[url,set]);
 useFinish(o,url,finish,false);useEffect(()=>()=>{useGLTF.clear(url);o.traverse(m=>{if(m instanceof Mesh)(m.geometry as BufferGeometry).dispose()})},[url,o]);return<primitive object={o} dispose={null}/>}

function World({spot,where,finish}:{spot:WorldSpot;where:()=>P;finish:Finish|null}){
 const w=sevenWorlds.find(v=>v.id===spot.id),[sign,setSign]=useState(false),door=w?{x:spot.x+w.spawn.x,z:spot.z+w.spawn.z}:spot;
 useFrame(()=>{const p=where(),near=Math.hypot(p.x-door.x,p.z-door.z)<REACH.sign;if(near!==sign)setSign(near)});
 if(!w)return null;
 const layers=[w.model,detailUrl(w.id),'/worlds/landmarks/'+w.id+'.glb'].filter((u):u is string=>Boolean(u));
 return<group position={[spot.x,spot.pad+LIFT,spot.z]}>
  {layers.map(u=><Quiet key={u}><Suspense fallback={null}><Model url={u} finish={finish} spot={spot}/></Suspense></Quiet>)}
  {sign&&<Html position={[w.spawn.x,2.6,w.spawn.z]} center zIndexRange={[4,0]} calculatePosition={signPlace}><div className="earth-sign"><strong>{w.title}</strong><span>Concept world · a story place, not part of the land plan</span></div></Html>}
 </group>;
}

function YardSign({at,where}:{at:{x:number;z:number;y:number};where:()=>P}){
 const [near,setNear]=useState(false);
 useFrame(()=>{const p=where(),n=Math.hypot(p.x-at.x,p.z-at.z)<60;if(n!==near)setNear(n)});
 return near?<Html position={[at.x,at.y+2.4,at.z]} center zIndexRange={[4,0]} calculatePosition={signPlace}><div className="earth-sign"><strong>Concept yard</strong><span>Drawn buildings the map has no site for yet · concept only</span></div></Html>:null;
}

export default function ConceptWorlds({world,where,onSolids,finish=null}:{finish?:Finish|null;world:EarthWorld;where:()=>P;onSolids:(s:Solid[])=>void}){
 const spots=useMemo(()=>world.worlds??[],[world]),[held,setHeld]=useState<ReadonlySet<string>>(new Set()),wait=useRef(0);
 useEffect(()=>{onSolids(worldSolids(spots));return()=>onSolids([])},[spots,onSolids]);
 useFrame((_,dt)=>{wait.current-=dt;if(wait.current>0)return;wait.current=.5;const p=where();
  setHeld(now=>{const next=new Set(spots.filter(s=>Math.hypot(s.x-p.x,s.z-p.z)<(now.has(s.id)?REACH.leave:REACH.take)).map(s=>s.id));return next.size===now.size&&[...next].every(id=>now.has(id))?now:next})});
 const yard=world.buildings.filter(b=>b.id.startsWith('yard-')),mid=yard.length?{x:yard.reduce((a,b)=>a+b.x,0)/yard.length,z:Math.max(...yard.map(b=>b.z+b.d/2))+1,y:yard[0].pad}:null;
 return<>{spots.filter(s=>held.has(s.id)).map(s=><World key={s.id} spot={s} where={where} finish={finish}/>)}{mid&&<YardSign at={mid} where={where}/>}</>;
}
