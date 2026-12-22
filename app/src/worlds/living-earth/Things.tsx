// Buildings, garden, sanctuary, markers, sky and other players of Living Earth. Everything here is drawn from code or
// from the village models that npm run assets generates; nothing is a photograph of the land.
import {Component,Suspense,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html,useGLTF} from '@react-three/drei';
import {BackSide,Color,DirectionalLight,Fog,Mesh,ShaderMaterial,Vector3,type Group,type Material} from 'three';
import {ProceduralCharacter,type BodyMotion} from '../../avatar-pack/Character';
import {defaultSelf} from '../../avatar-pack/higher-self';
import {PlaceDoors} from '../../game/PlaceDoors';
import {readInteraction} from '../residences/residence-walk';
import {bedSpots,species,STATIONS,type Garden} from './garden';
import {ACCENTS,centre,GROUNDS,SIDE,type Item,type Plot} from './plot';
import {sharedSpots} from './interact';
import type {Placed,Spot,Area,Ground} from './terrain';
import {toLocal} from './terrain';
import {placeHouse,type House,type Walker} from './world-walk';
import type {Peer,SharedBed} from './coop';

const rootOf=(at:Placed)=>'/worlds/'+(at.root??'village')+'/';
type Loaded={scene:Group;parser:{json:Parameters<typeof readInteraction>[0]}};
class Quiet extends Component<{children:ReactNode;onFail:()=>void},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return{failed:true}}componentDidCatch(){this.props.onFail()}render(){return this.state.failed?null:this.props.children}}

/** One village building on its recorded spot: full model near, the light one far, moving doors for the one in use. */
function Building({at,where,walker,onReady,shadow}:{at:Placed;where:()=>{x:number;z:number};walker:()=>Walker;onReady:(h:House)=>void;shadow:boolean}){
 const near=useGLTF(rootOf(at)+at.model+'.glb') as unknown as Loaded,far=useGLTF(rootOf(at)+at.model+'-lod1.glb') as unknown as Loaded;
 const ix=useMemo(()=>readInteraction(near.parser.json),[near]),a=useMemo(()=>near.scene.clone(true),[near]),b=useMemo(()=>far.scene.clone(true),[far]),doors=useRef<Group>(null),nearest=useRef(false);
 useEffect(()=>{if(!ix)throw Error('This building has no walk-in data');onReady(placeHouse(at,ix))},[ix,at,onReady]);
 useEffect(()=>{a.traverse(o=>{if(o instanceof Mesh){const glass=(o.material as Material).name==='glass';o.castShadow=shadow&&!glass;o.receiveShadow=shadow}})},[a,shadow]);
 useFrame(()=>{const p=where(),d=Math.hypot(p.x-at.x,p.z-at.z);a.visible=d<120;b.visible=!a.visible&&(!at.root||d<FAR);nearest.current=d<45;if(doors.current)doors.current.visible=nearest.current});
 const traveller=()=>{const w=walker();if(w.inside?.house===at.id)return{level:w.inside.walk.level,...w.inside.walk.loco.position};return{level:0,...toLocal(w.body,at)}};
 return<group position={[at.x,at.pad,at.z]} rotation={[0,at.yaw,0]}><primitive object={a} dispose={null}/><primitive object={b} dispose={null}/>{ix&&<group ref={doors}><PlaceDoors ix={ix} traveller={traveller}/></group>}</group>;
}
/** A collection building far away: only its light model, and only once the player is within sight of it. */
function Distant({at,where}:{at:Placed;where:()=>{x:number;z:number}}){
 const far=useGLTF(rootOf(at)+at.model+'-lod1.glb') as unknown as Loaded,b=useMemo(()=>far.scene.clone(true),[far]);
 useFrame(()=>{const p=where();b.visible=Math.hypot(p.x-at.x,p.z-at.z)<FAR});
 return<group position={[at.x,at.pad,at.z]} rotation={[0,at.yaw,0]}><primitive object={b} dispose={null}/></group>;
}
// Collection buildings load in stages so a phone or a PC without a graphics card only ever holds what is near:
// nothing beyond SIGHT, the light model within it, the full walk-in model (doors, rooms, floors) within NEAR.
const FAR=1500,SIGHT=900,NEAR=180;
function Staged(p:{at:Placed;where:()=>{x:number;z:number};walker:()=>Walker;onReady:(h:House)=>void;shadow:boolean}){
 const [stage,setStage]=useState(0),now=useRef(0),[sign,setSign]=useState(false),signed=useRef(false);
 useFrame(()=>{const q=p.where(),d=Math.hypot(q.x-p.at.x,q.z-p.at.z),s=d<NEAR?2:d<SIGHT?1:0;if(s>now.current){now.current=s;setStage(s)}
  const near=d<Math.max(p.at.w,p.at.d)/2+14;if(near!==signed.current){signed.current=near;setSign(near)}});
 return<>{stage===2?<Suspense fallback={<Distant at={p.at} where={p.where}/>}><Building at={p.at} where={p.where} walker={p.walker} onReady={p.onReady} shadow={p.shadow}/></Suspense>:stage===1?<Distant at={p.at} where={p.where}/>:null}
  {sign&&<Html position={[p.at.x,p.at.pad+1.4,p.at.z]} center zIndexRange={[4,0]}><div className="earth-sign" data-testid="collection-sign"><strong>{p.at.name}</strong><span>{GROUP[p.at.group??'']??'Concept'} · concept design, not permitted or built</span></div></Html>}</>;
}
const GROUP:Record<string,string>={residences:'Founders Collection',sacred:'Sacred Collection',drawn:'Drawn buildings'};
export function Village(p:{buildings:readonly Placed[];where:()=>{x:number;z:number};walker:()=>Walker;onReady:(h:House)=>void;onFail:()=>void;shadow:boolean}){
 return<>{p.buildings.map(at=><Quiet key={at.id} onFail={p.onFail}><Suspense fallback={null}>{at.root?<Staged at={at} where={p.where} walker={p.walker} onReady={p.onReady} shadow={p.shadow}/>:<Building at={at} where={p.where} walker={p.walker} onReady={p.onReady} shadow={p.shadow}/>}</Suspense></Quiet>)}</>;
}

const wood='#8a6744',dark='#5b4430';
function Box({at,size,colour,turn=0}:{at:[number,number,number];size:[number,number,number];colour:string;turn?:number}){return<mesh position={at} rotation={[0,turn,0]} castShadow receiveShadow><boxGeometry args={size}/><meshLambertMaterial color={colour}/></mesh>}
/** Wooden seat, used in the garden and the sanctuary. */
const Seat=()=><group><Box at={[0,.45,0]} size={[1.7,.07,.45]} colour={wood}/><Box at={[0,.75,-.2]} size={[1.7,.3,.06]} colour={wood}/><Box at={[-.7,.22,0]} size={[.08,.44,.4]} colour={dark}/><Box at={[.7,.22,0]} size={[.08,.44,.4]} colour={dark}/></group>;

function Crop({crop,growth,health,seed}:{crop:keyof typeof LOOK;growth:number;health:number;seed:number}){
 const s=species(crop),look=LOOK[crop],leaf=new Color(look.leaf).lerp(new Color('#a08a4e'),1-health),size=.22+.78*growth;
 return<>{Array.from({length:look.n},(_,i)=>{const x=((i%(look.n/2))-(look.n/2-1)/2)*(2.3/(look.n/2)),z=i<look.n/2?-.4:.4,v=.85+.3*Math.abs(Math.sin(seed*9+i*4.7));return<group key={i} position={[x,.36,z]} rotation={[0,i*1.7+seed,0]} scale={size*v}>
  <mesh position={[0,look.h*.5,0]} castShadow><coneGeometry args={[look.w*.35,look.h,5]}/><meshLambertMaterial color={leaf}/></mesh>
  {[0,1,2].map(k=><mesh key={k} position={[Math.cos(k*2.1)*look.w*.5,look.h*(.45+.16*k),Math.sin(k*2.1)*look.w*.5]} scale={[1,.55,1]} castShadow><icosahedronGeometry args={[look.w*.52,0]}/><meshLambertMaterial color={leaf} flatShading/></mesh>)}
  {growth>=.6&&[0,1,2].map(k=><mesh key={'f'+k} position={[Math.cos(k*2.4+1)*look.w*.55,look.h*(.55+.17*k),Math.sin(k*2.4+1)*look.w*.55]}><icosahedronGeometry args={[growth>=1?look.fruit:look.fruit*.55,1]}/><meshLambertMaterial color={growth>=1?s.colour:'#f1e6b8'}/></mesh>)}
 </group>})}</>;
}
const LOOK={clover:{n:10,h:.24,w:.32,leaf:'#5f9446',fruit:.055},beans:{n:6,h:1.05,w:.26,leaf:'#6a9a45',fruit:.06},squash:{n:4,h:.4,w:.55,leaf:'#4f8240',fruit:.17},tomato:{n:6,h:.85,w:.32,leaf:'#4d7d3c',fruit:.085},yarrow:{n:8,h:.6,w:.2,leaf:'#7f9a62',fruit:.09},sage:{n:6,h:.55,w:.34,leaf:'#93a383',fruit:.06}} as const;
const DRY=new Color('#a5845b'),WET=new Color('#4a3422');
export function GardenView({spot,garden,active}:{spot:Spot;garden:Garden;active:number|null}){
 return<group position={[spot.x,spot.pad,spot.z]}>
  {bedSpots.map((p,i)=>{const b=garden.beds[i],soil=DRY.clone().lerp(WET,b.water*.75+b.life*.25);return<group key={i} position={[p.x,0,p.z]}>
   <Box at={[0,.16,-.86]} size={[2.9,.34,.1]} colour={wood}/><Box at={[0,.16,.86]} size={[2.9,.34,.1]} colour={wood}/><Box at={[-1.4,.16,0]} size={[.1,.34,1.7]} colour={wood}/><Box at={[1.4,.16,0]} size={[.1,.34,1.7]} colour={wood}/>
   <mesh position={[0,.17,0]} receiveShadow><boxGeometry args={[2.72,.3,1.64]}/><meshLambertMaterial color={soil}/></mesh>
   {b.mulch>.15&&<mesh position={[0,.335,0]}><boxGeometry args={[2.66,.04*b.mulch+.01,1.58]}/><meshLambertMaterial color="#c9ab6b"/></mesh>}
   {b.crop&&<Crop crop={b.crop} growth={b.growth} health={b.health} seed={i}/>}
   {active===i&&<mesh position={[0,.03,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[1.86,1.98,4,1,Math.PI/4]}/><meshBasicMaterial color="#ffe08a"/></mesh>}
  </group>})}
  {STATIONS.map(s=><group key={s.id} position={[s.x,0,s.z]}>{s.id==='tank'?<><mesh position={[0,.95,0]} castShadow><cylinderGeometry args={[.85,.85,1.9,20]}/><meshLambertMaterial color="#5f8b86"/></mesh><mesh position={[0,1.98,0]} castShadow><coneGeometry args={[.95,.4,20]}/><meshLambertMaterial color="#7a5b3c"/></mesh><Box at={[.9,.5,0]} size={[.25,.08,.08]} colour="#c9a65e"/></>
   :s.id==='heap'?<><Box at={[0,.45,-.8]} size={[2.2,.9,.1]} colour={wood}/><Box at={[-1.05,.45,0]} size={[.1,.9,1.6]} colour={wood}/><Box at={[1.05,.45,0]} size={[.1,.9,1.6]} colour={wood}/><mesh position={[0,.25,0]} scale={[1,.55,.8]} castShadow><icosahedronGeometry args={[.95,1]}/><meshLambertMaterial color="#54402b" flatShading/></mesh></>
   :s.id==='bench'?<group rotation={[0,Math.PI,0]}><Seat/></group>
   :<><Box at={[0,.74,0]} size={[2,.08,1]} colour={wood}/><Box at={[-.85,.36,0]} size={[.1,.72,.8]} colour={dark}/><Box at={[.85,.36,0]} size={[.1,.72,.8]} colour={dark}/>{[-.5,.1,.6].map((x,i)=><mesh key={x} position={[x,.9,i%2?.2:-.15]} castShadow><cylinderGeometry args={[.2,.15,.22,12]}/><meshLambertMaterial color="#c79f5f"/></mesh>)}</>}</group>)}
 </group>;
}
/** The shared bed row for cooperative play, beside the player's own beds. */
export function SharedBeds({spot,beds}:{spot:Spot;beds:readonly SharedBed[]}){return<group position={[spot.x,spot.pad,spot.z]}>{beds.map((b,i)=><group key={i} position={[sharedSpots[i].x,0,sharedSpots[i].z]}><mesh position={[0,.12,0]} receiveShadow><cylinderGeometry args={[.75,.8,.24,16]}/><meshLambertMaterial color="#5d4630"/></mesh>{b.crop&&<group position={[0,-.12,0]} scale={.55}><Crop crop={b.crop} growth={Math.min(1,.2+b.care*.12)} health={1} seed={i}/></group>}</group>)}</group>}

export function PieceModel({item,accent}:{item:Pick<Item,'piece'>;accent:string}){
 switch(item.piece){
  case'path':return<>{[[-.2,-.22,.3],[.22,.05,.26],[-.15,.3,.22]].map(([x,z,r],i)=><mesh key={i} position={[x,.03,z]} receiveShadow><cylinderGeometry args={[r,r*1.06,.07,7]}/><meshLambertMaterial color="#b9b2a0"/></mesh>)}</>;
  case'planter':return<><Box at={[0,.25,0]} size={[1.8,.5,.8]} colour={wood}/>{[-.6,0,.6].map((x,i)=><mesh key={x} position={[x,.7,0]} castShadow><icosahedronGeometry args={[.32,1]}/><meshLambertMaterial color={i%2?'#6f9a4c':'#5c8a45'} flatShading/></mesh>)}{[-.45,.2,.65].map(x=><mesh key={x} position={[x,.98,.12]}><icosahedronGeometry args={[.08,0]}/><meshLambertMaterial color={accent}/></mesh>)}</>;
  case'bench':return<><Seat/><Box at={[0,.5,.02]} size={[1.5,.05,.38]} colour={accent}/></>;
  case'table':return<><mesh position={[0,.74,0]} castShadow receiveShadow><cylinderGeometry args={[.85,.85,.08,24]}/><meshLambertMaterial color={wood}/></mesh><mesh position={[0,.36,0]} castShadow><cylinderGeometry args={[.12,.3,.72,10]}/><meshLambertMaterial color={dark}/></mesh><mesh position={[0,.87,0]}><cylinderGeometry args={[.2,.12,.18,14]}/><meshLambertMaterial color={accent}/></mesh></>;
  case'lantern':return<><mesh position={[0,.5,0]} castShadow><cylinderGeometry args={[.04,.06,1,8]}/><meshLambertMaterial color={dark}/></mesh><mesh position={[0,1.12,0]}><boxGeometry args={[.22,.28,.22]}/><meshBasicMaterial color="#ffe3a1"/></mesh><mesh position={[0,1.32,0]} castShadow><coneGeometry args={[.22,.16,4]}/><meshLambertMaterial color={accent}/></mesh></>;
  case'arch':return<><mesh position={[0,1.35,0]} castShadow><torusGeometry args={[1.2,.07,8,24,Math.PI]}/><meshLambertMaterial color={wood}/></mesh>{[-1.2,1.2].map(x=><Box key={x} at={[x,.68,0]} size={[.13,1.36,.13]} colour={wood}/>)}{Array.from({length:11},(_,i)=>{const a=Math.PI*i/10;return<mesh key={i} position={[Math.cos(a)*1.2,1.35+Math.sin(a)*1.2,.03]} castShadow><icosahedronGeometry args={[.2,0]}/><meshLambertMaterial color={i%3?'#6c9550':accent} flatShading/></mesh>})}</>;
  case'water':return<><mesh position={[0,.2,0]} castShadow receiveShadow><cylinderGeometry args={[.85,.6,.4,24]}/><meshLambertMaterial color="#a59c88"/></mesh><mesh position={[0,.405,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.74,24]}/><meshStandardMaterial color="#3f7f86" roughness={.12} metalness={.2}/></mesh></>;
  case'tree':return<><mesh position={[0,.8,0]} castShadow><cylinderGeometry args={[.07,.13,1.6,7]}/><meshLambertMaterial color="#6a5440"/></mesh>{[[0,2.1,0,.75],[.45,1.8,.15,.5],[-.4,1.75,-.2,.52]].map(([x,y,z,r],i)=><mesh key={i} position={[x,y,z]} castShadow><icosahedronGeometry args={[r,1]}/><meshLambertMaterial color={['#6f9150','#64864a','#7a9a56'][i]} flatShading/></mesh>)}</>;
  case'flowers':return<>{Array.from({length:9},(_,i)=>{const a=i*2.4,r=.1+.035*i;return<group key={i} position={[Math.cos(a)*r,0,Math.sin(a)*r]}><mesh position={[0,.16,0]}><coneGeometry args={[.03,.32,4]}/><meshLambertMaterial color="#6f9150"/></mesh><mesh position={[0,.34,0]}><icosahedronGeometry args={[.06,0]}/><meshLambertMaterial color={i%3===0?'#f3e4a6':i%3===1?accent:'#e9a03b'}/></mesh></group>})}</>;
  case'screen':return<>{Array.from({length:9},(_,i)=><Box key={i} at={[-.8+i*.2,.85,i%2?.03:-.03]} size={[.17,1.6,.03]} colour={i%4===2?accent:'#b08d5b'}/>)}<Box at={[0,1.6,0]} size={[1.8,.07,.1]} colour={dark}/><Box at={[0,.2,0]} size={[1.8,.07,.1]} colour={dark}/></>;
  case'stones':return<>{[[0,.12,0,.42],[.03,.32,0,.34],[-.02,.48,.02,.3]].map(([x,y,z,r],i)=><mesh key={i} position={[x,y,z]} scale={[1,.42,.9]} rotation={[0,i,0]} castShadow><dodecahedronGeometry args={[r,0]}/><meshLambertMaterial color={['#8f8875','#a49c88','#98907c'][i]}/></mesh>)}</>;
  case'birdhouse':return<><mesh position={[0,.9,0]} castShadow><cylinderGeometry args={[.04,.05,1.8,8]}/><meshLambertMaterial color={dark}/></mesh><Box at={[0,1.95,0]} size={[.32,.34,.32]} colour={wood}/><mesh position={[0,2.2,0]} rotation={[0,Math.PI/4,0]} castShadow><coneGeometry args={[.33,.24,4]}/><meshLambertMaterial color={accent}/></mesh><mesh position={[0,1.97,.165]}><circleGeometry args={[.06,12]}/><meshBasicMaterial color="#2a1f17"/></mesh></>;
 }
}
export function PlotView({spot,plot,ghost}:{spot:Spot;plot:Plot;ghost:{item:Item;ok:boolean}|null}){
 const accent=ACCENTS.find(a=>a.id===plot.accent)!.colour,floor=GROUNDS.find(g=>g.id===plot.ground)!.colour,h=SIDE/2;
 const put=(i:Item)=>{const c=centre(i);return{position:[c.x,.05,c.z] as [number,number,number],rotation:[0,-i.turn*Math.PI/2,0] as [number,number,number]}};
 return<group position={[spot.x,spot.pad,spot.z]}>
  <mesh position={[0,.02,0]} receiveShadow><boxGeometry args={[SIDE,.06,SIDE]}/><meshLambertMaterial color={floor}/></mesh>
  {[[0,-h,SIDE,.16],[-h,0,.16,SIDE],[h,0,.16,SIDE],[-4.25,h,5.5,.16],[4.25,h,5.5,.16]].map(([x,z,w,d],i)=><Box key={i} at={[x,.13,z]} size={[w,.22,d]} colour="#a59c88"/>)}
  {[-1.35,1.35].map(x=><Box key={x} at={[x,.6,h]} size={[.2,1.2,.2]} colour={accent}/>)}
  {plot.items.map(i=><group key={i.piece+i.x+','+i.z} {...put(i)}><PieceModel item={i} accent={accent}/></group>)}
  {ghost&&<group {...put(ghost.item)}><Ghost ok={ghost.ok}><PieceModel item={ghost.item} accent={accent}/></Ghost></group>}
 </group>;
}
/** The piece about to be placed, see-through: green when it fits, red when it does not. */
function Ghost({ok,children}:{ok:boolean;children:ReactNode}){const g=useRef<Group>(null);useFrame(()=>g.current?.traverse(o=>{if(!(o instanceof Mesh))return;const m=o.material as Material&{color?:Color;opacity:number};if(!m.color)return;m.transparent=true;m.opacity=.55;m.depthWrite=false;m.color.set(ok?'#9be07f':'#e8705a');o.castShadow=false}));return<group ref={g} scale={1.02}>{children}</group>}

export function Markers({areas,ground,found,at}:{areas:readonly Area[];ground:Ground;found:readonly string[];at:{x:number;z:number}}){
 return<>{areas.map(a=>{const d=Math.hypot(a.x-at.x,a.z-at.z);if(d>1400||a.id==='area-l')return null;const y=ground.height(a.x,a.z),known=found.includes(a.id);return<group key={a.id} position={[a.x,y,a.z]}>
  <mesh position={[0,1.1,0]} castShadow><cylinderGeometry args={[.07,.09,2.4,8]}/><meshLambertMaterial color={dark}/></mesh><Box at={[0,1.75,.08]} size={[1.5,.62,.07]} colour={wood}/>
  {d>45&&<mesh position={[0,60,0]}><cylinderGeometry args={[.35,.35,120,6,1,true]}/><meshBasicMaterial color={known?'#8dd8cc':'#ffe08a'} transparent opacity={.32} depthWrite={false} fog={false}/></mesh>}
  {d<40&&<Html position={[0,2.6,0]} center zIndexRange={[4,0]}><div className="earth-sign"><strong>{a.name}</strong><span>Proposed area · nothing is built here</span></div></Html>}
 </group>})}</>;
}
export function Goal({at,ground}:{at:{x:number;z:number};ground:Ground}){const g=useRef<Group>(null);useFrame(({clock})=>{if(g.current)g.current.position.set(at.x,ground.height(at.x,at.z)+3.1+Math.sin(clock.elapsedTime*2)*.15,at.z)});return<group ref={g}><mesh rotation={[Math.PI,0,0]}><coneGeometry args={[.28,.6,4]}/><meshBasicMaterial color="#ffd873"/></mesh></group>}

export function PeerView({peer,ground}:{peer:Peer;ground:Ground}){
 const motion=useRef<BodyMotion['current']>({...peer.pose}),target=useRef(peer);target.current=peer;
 useFrame((_,dt)=>{const m=motion.current,p=target.current.pose,k=1-Math.exp(-10*Math.min(dt,.25)),far=Math.hypot(p.x-m.x,p.z-m.z)>12;m.x+=(p.x-m.x)*(far?1:k);m.z+=(p.z-m.z)*(far?1:k);m.y=Math.max(ground.height(m.x,m.z),m.y+(p.y-m.y)*(far?1:k));m.yaw+=Math.atan2(Math.sin(p.yaw-m.yaw),Math.cos(p.yaw-m.yaw))*k;m.speed=p.speed});
 return<><ProceduralCharacter appearance={defaultSelf} motion={motion}/><Html position={[peer.pose.x,peer.pose.y+2.3,peer.pose.z]} center zIndexRange={[4,0]}><div className="earth-peer">{Date.now()-peer.waved<4000?'👋 ':''}Traveller</div></Html></>;
}

/** Sky, sun and haze. The light moves gently with the garden's day. */
export function Sky({day,where,shadow,view}:{day:number;where:()=>{x:number;y:number;z:number};shadow:boolean;view:number}){
 const dome=useRef<Mesh>(null),sun=useRef<DirectionalLight>(null),dir=useMemo(()=>new Vector3(),[]);
 const material=useMemo(()=>new ShaderMaterial({side:BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new Color()},low:{value:new Color()},glow:{value:new Color()},sun:{value:new Vector3()}},vertexShader:'varying vec3 v;void main(){v=normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:'uniform vec3 top,low,glow,sun;varying vec3 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec3 d=normalize(v);float u=max(d.y,0.);vec3 c=mix(low,top,pow(u,.52));float s=max(dot(d,normalize(sun)),0.);c+=glow*(pow(s,900.)*2.5+pow(s,24.)*.22+pow(s,5.)*.1);if(d.y>.02){vec2 q=d.xz/(d.y+.18)*1.6;float k=n(q)*.55+n(q*2.3)*.3+n(q*5.1)*.15;c=mix(c,vec3(1.,.985,.95),smoothstep(.55,.85,k)*.6*smoothstep(.02,.2,d.y));}gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}),[]);
 useEffect(()=>()=>material.dispose(),[material]);
 const warm=Math.pow(Math.abs(day*2-1),2.2),high=(58-34*warm)*Math.PI/180,turn=(-70+140*day)*Math.PI/180;
 dir.set(Math.sin(turn+Math.PI)*-Math.cos(high),Math.sin(high),Math.cos(turn)*Math.cos(high)).normalize();
 material.uniforms.top.value.set('#4f8fc4').lerp(new Color('#6f8fb8'),warm);material.uniforms.low.value.set('#cfe1e6').lerp(new Color('#f2d3a4'),warm);material.uniforms.glow.value.set('#fff3d6').lerp(new Color('#ffbf73'),warm);material.uniforms.sun.value.copy(dir);
 const haze='#'+new Color('#c5d6d8').lerp(new Color('#e6cda6'),warm).getHexString();
 useFrame(({camera,scene})=>{dome.current?.position.copy(camera.position);if(scene.fog instanceof Fog){scene.fog.color.set(haze);scene.fog.near=view*.12;scene.fog.far=view}const l=sun.current,p=where();if(l){l.position.set(p.x+dir.x*70,p.y+dir.y*70,p.z+dir.z*70);l.target.position.set(p.x,p.y,p.z);l.target.updateMatrixWorld()}});
 return<><mesh ref={dome} material={material} renderOrder={-1} frustumCulled={false}><sphereGeometry args={[50,24,16]}/></mesh><hemisphereLight args={['#e6f0f2','#b39f73',2.15-warm*.4]}/><directionalLight ref={sun} color={new Color('#fff4dd').lerp(new Color('#ffc988'),warm)} intensity={2.7-warm*.5} castShadow={shadow} shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-.0005} shadow-normalBias={.05} shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={34} shadow-camera-bottom={-34} shadow-camera-near={5} shadow-camera-far={160}/></>;
}
