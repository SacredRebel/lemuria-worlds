// The walk-in buildings of Living Earth. They stand kilometres apart, so each one comes and goes with the player:
// the light model from far off, the full one with its doors and floors close by, and nothing at all beyond that.
import {sizedPictures} from '../../game/pictures';
import {Component,Suspense,useEffect,useMemo,useReducer,useRef,useState,type ReactNode,type RefObject} from 'react';
import {useFrame} from '@react-three/fiber';
import {useGLTF} from '@react-three/drei';
import {BufferGeometry,Matrix4,Mesh,Texture,type Group,type Material} from 'three';
import {PlaceDoors} from '../../game/PlaceDoors';
import {floorAt} from '../../game/place-interactions';
import {AskAgain} from '../../shared/spatial/AskAgain';
import {readInteraction} from '../residences/residence-walk';
import {modelUrl,toLocal,type Placed} from './terrain';
import {finishBuilding,useLibrary} from './render/library';
import {useRooms} from './render/rooms';
import type {Sun} from './render/Daylight';
import {replant,settle} from './nature/replant';
import {bakeLight,contactTexture} from './bake';
import {placeHouse,shut,type House,type Walker} from './world-walk';

/** The player, or the tour camera with its height, so a high flight fetches only light models. */
type P={x:number;z:number;y?:number};
type Loaded={scene:Group;parser:{json:Parameters<typeof readInteraction>[0]}};
/** Metres from the player. A building is let go further out than it is fetched, so walking to and fro loads nothing twice. */
export const REACH={swap:120,near:135,nearGone:185,far:450,farGone:560} as const;
/** Which buildings should be held now, given the ones already held. */
export function held(buildings:readonly Placed[],at:P,now:ReadonlySet<string>,take:number,leave:number):ReadonlySet<string>{
 const next=new Set(buildings.filter(b=>Math.hypot(b.x-at.x,b.z-at.z,Math.max(0,(at.y??b.pad)-b.pad-20))<(now.has(b.id)?leave:take)).map(b=>b.id));
 return next.size===now.size&&[...next].every(id=>now.has(id))?now:next;
}

class Quiet extends Component<{children:ReactNode;onFail:()=>void},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return{failed:true}}componentDidCatch(){this.props.onFail()}render(){return this.state.failed?null:this.props.children}}

// Several buildings can share a model, so its memory is freed when the last one goes.
const users=new Map<string,number>();
function free(url:string,scene:Group){
 scene.traverse(o=>{if(!(o instanceof Mesh))return;o.geometry.dispose();for(const m of(Array.isArray(o.material)?o.material:[o.material]) as Material[]){for(const v of Object.values(m))if(v instanceof Texture)v.dispose();m.dispose()}});
 useGLTF.clear(url);
}
export function useModel(url:string){
 const g=useGLTF(url,true,true,sizedPictures) as unknown as Loaded;
 useEffect(()=>{users.set(url,(users.get(url)??0)+1);return()=>{const n=(users.get(url)??1)-1;users.set(url,n);window.setTimeout(()=>{if(users.get(url)===0){users.delete(url);free(url,g.scene)}},0)}},[url,g]);
 return g;
}

/** Leaves out the simple trees and bushes a model carries for its gallery picture: the land grows real ones in the same places (scatter.ts). */
export function unplanted(model:Group):()=>void{
 const own:BufferGeometry[]=[];
 model.traverse(o=>{if(!(o instanceof Mesh))return;const from=o.geometry as BufferGeometry,cut=from.userData.planted as [first:number,count:number][]|undefined;if(!cut?.length||from.index)return;
  const n=from.getAttribute('position').count,keep:number[]=[];for(let i=0;i<n;i++)if(!cut.some(([a,c])=>i>=a&&i<a+c))keep.push(i);
  if(!keep.length){o.visible=false;return}const g=new BufferGeometry();for(const[k,v]of Object.entries(from.attributes))g.setAttribute(k,v);g.setIndex(keep);g.boundingSphere=from.boundingSphere?.clone()??null;o.geometry=g;own.push(g)});
 return()=>own.forEach(g=>g.dispose());
}
/** What the physical profiles add to a building: the size of its material maps, whether rooms have stored light, and today's sun. */
export type Finish={maps:number;rooms:boolean;sun:Sun};
export function useFinish(o:Group,url:string,f:Finish|null,near:boolean,/** Its moving door leaves. */doors?:RefObject<Group>){
 const lib=useLibrary(f?.maps??0),rooms=useRooms(url,Boolean(f?.rooms)&&near);
 // In its own space: the copy may not be in the scene yet, and geometry is measured from the building's middle.
 useEffect(()=>{if(!f)return;const undo=finishBuilding(o,lib,rooms,f.sun);if(!near)o.traverse(m=>{if(m instanceof Mesh)m.castShadow=m.receiveShadow=(m.material as Material).name!=='glass'});return undo},[o,lib,rooms,f,near]);
 useEffect(()=>f&&doors?.current?finishBuilding(doors.current,lib,rooms,f.sun,'timber_light'):undefined,[doors,lib,rooms,f]);
}
/** A building's own copy of a loaded model, as it stands on the land. */
function useStanding(from:Group,light:'none'|'near'|'far',/** Given for the near model: vines on its pergolas are grown on the land. */at?:Placed,walk?:string){
 const made=useMemo(()=>{const o=from.clone(true);
  // Same walk mesh as the residence explorer. Keep it for navigation only.
  const collider=walk?o.getObjectByName(walk):null;
  if(collider instanceof Mesh)collider.removeFromParent();
  if(light!=='none')bakeLight(o,light==='far');const drop=unplanted(o);return{o,drop,vines:at?replant(o,new Matrix4().makeRotationY(at.yaw).setPosition(at.x,at.pad,at.z),Math.round(at.x*3+at.z),true):[]}},[from,light,at,walk]);
 useEffect(()=>{if(!at||!made.vines.length)return;settle('vines-'+at.id,{plants:made.vines,lawn:null,x:at.x,z:at.z});return()=>settle('vines-'+at.id,null)},[made,at]);
 useEffect(()=>made.drop,[made]);return made.o;
}

function Far({at,full,where,low,finish}:{at:Placed;full:{current:boolean};where:()=>P;low:boolean;finish:Finish|null}){
 const g=useModel(modelUrl(at,true)),o=useStanding(g.scene,low?'far':'none');useFinish(o,modelUrl(at,true),finish,false);
 useFrame(()=>{const p=where();o.visible=!full.current||Math.hypot(p.x-at.x,p.z-at.z)>=REACH.swap});
 return<primitive object={o} dispose={null}/>;
}
function Near({at,full,where,walker,others,onReady,onGone,shadow,finish}:{finish:Finish|null;at:Placed;full:{current:boolean};where:()=>P;walker:()=>Walker;others?:Shared['others'];onReady:(h:House)=>void;onGone?:(id:string)=>void;shadow:boolean}){
 const g=useModel(modelUrl(at)),ix=useMemo(()=>readInteraction(g.parser.json),[g]),o=useStanding(g.scene,shadow?'none':'near',shadow?at:undefined/* slow computers keep the model's own simple vines */,ix?.walk),doors=useRef<Group>(null);useFinish(o,modelUrl(at),finish,true,doors);
 useEffect(()=>{if(!ix)throw Error('This building has no walk-in data');onReady(placeHouse(at,ix));shut.delete(at.id);full.current=true;return()=>{full.current=false;shut.set(at.id,at);onGone?.(at.id)}},[ix,at,onReady,onGone,full]);
 useEffect(()=>{o.traverse(m=>{if(m instanceof Mesh){const glass=(m.material as Material).name==='glass';m.castShadow=shadow&&!glass;m.receiveShadow=shadow}})},[o,shadow]);
 useFrame(()=>{const p=where(),d=Math.hypot(p.x-at.x,p.z-at.z);o.visible=d<REACH.swap;if(doors.current)doors.current.visible=d<45});
 const traveller=()=>{const w=walker();if(w.inside?.house===at.id)return{level:w.inside.walk.level,...w.inside.walk.loco.position};return{level:0,...toLocal(w.body,at)}};
 const company=()=>ix&&others?others().filter(q=>Math.hypot(q.x-at.x,q.z-at.z)<at.w+at.d).map(q=>({level:floorAt(ix.levels,q.y-at.pad),...toLocal(q,at)})):[];
 return<><primitive object={o} dispose={null}/>{ix&&<group ref={doors}><PlaceDoors ix={ix} traveller={traveller} others={company}/></group>}</>;
}
type Shared={where:()=>P;walker:()=>Walker;/** Other people on the land, who open doors too. */others?:()=>readonly {x:number;y:number;z:number}[];/** Its doors and floors can be used from now on. */onReady:(h:House)=>void;/** It was let go; it can no longer be entered. */onGone?:(id:string)=>void;onFail:()=>void;shadow:boolean;finish?:Finish|null};
function Building({at,near,...p}:Shared&{at:Placed;near:boolean}){
 const full=useRef(false),[failed,setFailed]=useState(false),[,again]=useReducer((n:number)=>n+1,0),waiting=<AskAgain ask={again}/>;
 // A model that will not load leaves open ground, not a picture of a house with nothing behind it.
 useEffect(()=>{if(failed)shut.delete(at.id)},[failed,at]);
 if(failed)return null;
 return<group position={[at.x,at.pad,at.z]} rotation={[0,at.yaw,0]}>
  <Quiet onFail={()=>undefined}><Suspense fallback={waiting}><Far at={at} full={full} where={p.where} low={!p.shadow} finish={p.finish??null}/></Suspense></Quiet>
  {!p.shadow&&<mesh rotation-x={-Math.PI/2} position-y={.04} renderOrder={-1}><planeGeometry args={[at.w+2.4,at.d+2.4]}/><meshBasicMaterial map={contactTexture()} color="#000" transparent depthWrite={false}/></mesh>}
  {near&&<Quiet onFail={()=>{setFailed(true);useGLTF.clear(modelUrl(at));p.onFail()}}><Suspense fallback={waiting}><Near at={at} full={full} where={p.where} walker={p.walker} others={p.others} onReady={p.onReady} onGone={p.onGone} shadow={p.shadow} finish={p.finish??null}/></Suspense></Quiet>}
 </group>;
}
export function Village({buildings,...p}:Shared&{buildings:readonly Placed[]}){
 const none:ReadonlySet<string>=useMemo(()=>new Set<string>(),[]),[near,setNear]=useState(none),[far,setFar]=useState(none),wait=useRef(0);
 useEffect(()=>{for(const b of buildings)shut.set(b.id,b);return()=>{for(const b of buildings)shut.delete(b.id)}},[buildings]);
 useFrame((_,dt)=>{wait.current-=dt;if(wait.current>0)return;wait.current=.25;const at=p.where();setNear(s=>held(buildings,at,s,REACH.near,REACH.nearGone));setFar(s=>held(buildings,at,s,REACH.far,REACH.farGone))});
 return<>{buildings.filter(b=>far.has(b.id)||near.has(b.id)).map(b=><Building key={b.id} at={b} near={near.has(b.id)} {...p}/>)}</>;
}
