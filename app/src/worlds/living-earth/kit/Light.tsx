// The moment something is done: a braid of golden light rises around the player from a ring on the ground. Played by Effekseer (MIT), which
// draws into the game's own picture, so walls and trees stand in front of it. Loaded in a quiet moment after the arrival; without it the
// chime and the gleam of the menu are the reward, as before.
import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,Mesh,MeshBasicMaterial,type Camera} from 'three';
import {kitRoot} from '../terrain';
import {emitKit,onKit} from './events';

type Handle={exists:boolean;setScale(x:number,y:number,z:number):void;setSpeed(s:number):void;setAllColor(r:number,g:number,b:number,a:number):void;stopRoot():void};
type Effect={isLoaded:boolean};
type Context={init(gl:WebGL2RenderingContext,o?:{instanceMaxCount?:number;squareMaxCount?:number}):void;setRestorationOfStatesFlag(on:boolean):void;loadEffect(path:string,scale:number,done:()=>void,failed:(m:string)=>void):Effect;
 play(e:Effect,x:number,y:number,z:number):Handle|null;update(frames:number):void;draw():void;setProjectionMatrix(m:ArrayLike<number>):void;setCameraMatrix(m:ArrayLike<number>):void};
type Effekseer={initRuntime(wasm:string,done:()=>void,failed:()=>void):void;createContext():Context;releaseContext(c:Context):void};
declare global{interface Window{effekseer?:Effekseer;__light?:{ready:boolean;played:number;alive:number;failed:string|null;/** For checks: as if a step had just been done here. */show(x:number,y:number,z:number,big:boolean):void}}}

const root=kitRoot+'light/';let runtime:Promise<Effekseer>|null=null;
const start=()=>runtime??=new Promise<Effekseer>((ok,no)=>{const s=document.createElement('script');s.src=root+'effekseer.min.js';s.onerror=()=>no(Error('script'));s.onload=()=>{const e=window.effekseer;if(!e)return no(Error('runtime'));e.initRuntime(root+'effekseer.wasm',()=>ok(e),()=>no(Error('wasm')))};document.head.append(s)}).catch(e=>{runtime=null;throw e});

/** `linear`: on High the picture is light, not yet colour (../render/Finish.tsx), so the strands are laid on deeper and more than once. */
export function Light({reduced,linear}:{reduced:boolean;linear:boolean}){
 const deep=useRef(linear);deep.current=linear;
 const gl=useThree(s=>s.gl),camera=useThree(s=>s.camera),own=useRef<{c:Context;strands:Effect;ring:Effect}|null>(null),alive=useRef<Handle[]>([]);
 const eye=useRef<Camera>(camera);eye.current=camera;
 // Nothing to see by itself (a triangle without size; not colorWrite:false, which would silence Effekseer too): it is the last thing drawn of the land, and Effekseer draws right after it, into the same picture and depth.
 const last=useMemo(()=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(9),3));const m=new Mesh(g,new MeshBasicMaterial({transparent:true,depthWrite:false,depthTest:false}));m.frustumCulled=false;m.renderOrder=1e4;m.visible=false;
  m.onAfterRender=(_r,_s,cam)=>{const o=own.current;if(!o||cam!==eye.current)return;o.c.setProjectionMatrix(cam.projectionMatrix.elements);o.c.setCameraMatrix(cam.matrixWorldInverse.elements);for(let i=deep.current?3:1;i--;)o.c.draw()};return m},[]);
 useEffect(()=>()=>{last.geometry.dispose();(last.material as MeshBasicMaterial).dispose()},[last]);
 useEffect(()=>{if(reduced)return undefined;let live=true,lib:Effekseer|null=null;const report:NonNullable<Window['__light']>={ready:false,played:0,alive:0,failed:null,show:(x:number,y:number,z:number,big:boolean)=>emitKit({type:'reward',x,y,z,big})};window.__light=report;
  const timer=window.setTimeout(()=>void start().then(async e=>{if(!live)return;lib=e;const c=e.createContext();own.current=null;c.init(gl.getContext() as WebGL2RenderingContext,{instanceMaxCount:400,squareMaxCount:1600});c.setRestorationOfStatesFlag(true);
   const load=(n:string)=>new Promise<Effect>((ok,no)=>{const x=c.loadEffect(root+n+'.efk',1,()=>window.setTimeout(()=>ok(x)),no)});
   const[strands,ring]=await Promise.all([load('strands'),load('ring')]);if(!live){e.releaseContext(c);return}
   own.current={c,strands,ring};report.ready=true}).catch(e=>{report.failed=String(e instanceof Error?e.message:e);console.warn('Light: no effects,',report.failed)}),9000);
  const stop=onKit(ev=>{const o=own.current;if(ev.type!=='reward'||!o)return;const k=ev.big?1.1:.8;
   const a=o.c.play(o.strands,ev.x,ev.y+.05,ev.z),b=deep.current?null:o.c.play(o.ring,ev.x,ev.y+.08,ev.z);if(deep.current)a?.setAllColor(255,150,52,255);a?.setScale(.2*k,.2*k,.2*k);b?.setScale(.3*k,.3*k,.3*k);b?.setAllColor(236,208,143,255);
   for(const h of[a,b])if(h){alive.current.push(h);window.setTimeout(()=>h.exists&&h.stopRoot(),ev.big?2600:1700)}report.played++});
  return()=>{live=false;stop();window.clearTimeout(timer);alive.current=[];const o=own.current;own.current=null;if(o&&lib)lib.releaseContext(o.c);delete window.__light}},[gl,reduced]);
 useFrame((_,dt)=>{const o=own.current;if(!o||!alive.current.length){last.visible=false;return}o.c.update(Math.min(dt,.1)*60);alive.current=alive.current.filter(h=>h.exists);last.visible=alive.current.length>0;if(window.__light)window.__light.alive=alive.current.length});
 return<primitive object={last}/>;
}
