// The people of the story, each their own body of Lemuria's people (looks.ts) in a top of their own colour. They load
// only when the player comes near. Where that body cannot load, one of the four older bodies stands in.
import {personSign} from '../sign-place';
import {memo,useEffect,useRef,useState} from 'react';
import {useFrame} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import {AnimationMixer,Box3,Group,Mesh,MeshStandardMaterial,Vector3,type AnimationAction,type Object3D} from 'three';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {downloadStockAvatar} from '../../../avatar-pack/stock-avatars';
import {fetchLook} from '../../../avatar-pack/wardrobe';
import {Saying} from '../../../avatar-pack/moods';
import {loadKitClips} from '../../../avatar-pack/motion-kit';
import {PersonBody,detailAt} from '../../../avatar-pack/person-body';
import type {Ground} from '../terrain';
import {quality} from '../kit/quality';
import {COMMONS,NEIGHBOURS,PEOPLE,site,type Body,type P,type Person,type PersonId} from './places';
import {lookOf} from './looks';
import {helpers,type Tale} from './tale';
import {voice} from './voice';
const SEX:Record<Body,'masculine'|'feminine'>={aarav:'masculine',ananya:'feminine',feminine:'feminine',masculine:'masculine'};
type Clip='idle'|'walk'|'talk'|'wave';type Loaded={gltf:GLTF;clips:Awaited<ReturnType<typeof loadKitClips>>};
const shelf=new Map<Body,Promise<Loaded>>();
function sized(scene:Object3D,height:number,shadow:boolean){const inner=clone(scene);inner.updateMatrixWorld(true);const box=new Box3().setFromObject(inner),size=box.getSize(new Vector3()),s=height/size.y,c=box.getCenter(new Vector3());inner.scale.multiplyScalar(s);inner.position.set(-c.x*s,-box.min.y*s,-c.z*s);inner.traverse(o=>{if(o instanceof Mesh)o.castShadow=shadow});return inner}
/** One copy of each body for the whole visit; a failed download may be tried again later. */
function body(id:Body){let p=shelf.get(id);if(!p){p=(async()=>{const file=id==='aarav'||id==='ananya'?await downloadStockAvatar(id):await fetchLook(id),gltf=await new GLTFLoader().parseAsync(await file.arrayBuffer(),'');
  if(id==='aarav'||id==='ananya')gltf.scene.traverse(o=>{if(o instanceof Mesh)for(const m of[o.material].flat())if(m instanceof MeshStandardMaterial)m.metalness=0});
  return{gltf,clips:await loadKitClips(sized(gltf.scene,1.8,false),SEX[id],['idle','walk','talk','wave'],gltf.scene)}})();p.catch(()=>shelf.delete(id));shelf.set(id,p)}return p}
/** Where everyone stands now: at home, round a mending day, or in the circle on the last evening. */
export function standing(t:Tale,evening:boolean):Record<PersonId,P&{face:P|null}>{
 const out=Object.fromEntries(PEOPLE.map(p=>[p.id,{...p.at,face:null}])) as Record<PersonId,P&{face:P|null}>;
 if(t.party){const s=site(t.party.site);helpers(t).forEach((id,i)=>{const a=i*2.1+.6;out[id]={x:s.x+Math.cos(a)*3.3,z:s.z+Math.sin(a)*3.3,face:s}})}
 if(evening)PEOPLE.forEach((p,i)=>{const a=(i+.5)*Math.PI/4+.4;out[p.id]={x:COMMONS.x+Math.cos(a)*2.7,z:COMMONS.z+Math.sin(a)*2.7,face:COMMONS}});
 return out;
}
function Figure({p,spot,ground,me,talking,wants,met}:{p:Person;spot:P&{face:P|null};ground:Ground;me:{readonly current:P};talking:boolean;wants:boolean;met:boolean}){
 const root=useRef<Group>(null),holder=useRef<Group>(null),[got,setGot]=useState(false),[near,setNear]=useState(false),kit=useRef<{mixer:AnimationMixer;acts:Partial<Record<Clip,AnimationAction>>;now:AnimationAction|null;busy:number}|null>(null),own=useRef<{who:PersonBody;busy:number}|null>(null),say=useRef(talking);say.current=talking;
 useEffect(()=>{let live=true,body0:Object3D|null=null;
  const older=()=>body(quality()==='low'?SEX[p.body]:p.body).then(({gltf,clips})=>{if(!live||!holder.current)return;const o=body0=sized(gltf.scene,p.height,quality()!=='low'),mixer=new AnimationMixer(o),acts:Partial<Record<Clip,AnimationAction>>={};for(const n of['idle','walk','talk','wave'] as const)if(clips[n])acts[n]=mixer.clipAction(clips[n]!);holder.current.add(o);kit.current={mixer,acts,now:null,busy:0};mixer.update(p.at.x%3);setGot(true)});
  void PersonBody.make(lookOf(p.id),quality()!=='low',['idle','wave','talk']).then(who=>{if(!live||!holder.current){who.dispose();return}own.current={who,busy:0};holder.current.add(who.group);setGot(true)},older).catch(e=>console.warn('A neighbour could not load; a plain figure stands in.',e));
  return()=>{live=false;own.current?.who.dispose();own.current=null;if(kit.current){kit.current.mixer.stopAllAction();if(body0)kit.current.mixer.uncacheRoot(body0)}body0?.removeFromParent();kit.current=null}},[p]);
 const greeted=useRef(false),line=useRef(new Saying()),heard=useRef(0),eyes=useRef(new Vector3());
 useFrame((_,raw)=>{const g=root.current;if(!g)return;const dt=Math.min(raw,.1),d=Math.hypot(me.current.x-spot.x,me.current.z-spot.z),close=d<16;if(close!==near)setNear(close);
  const look=d<7||!spot.face?me.current:spot.face,want=d<14||spot.face?Math.atan2(look.x-spot.x,look.z-spot.z):g.rotation.y;g.rotation.y+=Math.atan2(Math.sin(want-g.rotation.y),Math.cos(want-g.rotation.y))*(1-Math.exp(-4*dt));
  const o=own.current;if(o){
   // The line on the screen is theirs: mouth, hands and feeling go with the words and rest when these are over.
   const v=voice(),mine=v?.who===p.id?v:null;if((mine?.n??0)!==heard.current){heard.current=mine?.n??0;if(mine)line.current.start(mine.text,mine.mood);else line.current.stop()}
   const tell=line.current.tick(dt,{close:o.who.detail==='near',calm:mine?.calm,warmth:say.current||mine?.8:.2});
   // Lemuria's people carry their own moves: a wave on meeting, a warm way of talking, eyes on the player.
   o.busy-=dt;if(d<7&&!greeted.current&&!say.current&&!mine){greeted.current=true;o.busy=2.4;o.who.play('wave')}if(d>25)greeted.current=false;
   const act=o.who.acting;if(tell.on){if(act!=='talk')o.who.play('talk')}else if(act==='talk')o.who.play(null);
   o.who.setDetail(detailAt(d,o.who.detail,quality()==='high'?1:.6));eyes.current.set(me.current.x,g.position.y+1.6,me.current.z);
   o.who.update(dt,{speed:0,planted:true,ground:d<20?(x,z)=>ground.height(x,z):undefined,look:d<7?eyes.current:null,mouth:tell.mouth,feeling:tell.feeling,warmth:tell.warmth,listening:!!mine&&!mine.calm&&!tell.on});return}
  const k=kit.current;if(!k||d>90)return;k.busy-=dt;if(d<7&&!greeted.current){greeted.current=true;k.busy=2.4}if(d>25)greeted.current=false;
  const next=k.acts[say.current?'talk':k.busy>0?'wave':'idle']??k.acts.idle;if(next&&next!==k.now){next.reset().fadeIn(.35).play();k.now?.fadeOut(.35);k.now=next}k.mixer.update(dt)});
 return<group ref={root} position={[spot.x,ground.height(spot.x,spot.z),spot.z]}><group ref={holder}/>
  {!got&&<><mesh position={[0,.78,0]} castShadow><capsuleGeometry args={[.24,.9,4,10]}/><meshLambertMaterial color={p.colour}/></mesh><mesh position={[0,1.62,0]} castShadow><sphereGeometry args={[.15,14,12]}/><meshLambertMaterial color="#a9795a"/></mesh></>}
  {wants&&!talking&&<mesh position={[0,2.55,0]} rotation={[Math.PI,0,0]}><coneGeometry args={[.11,.24,4]}/><meshBasicMaterial color="#ffd873"/></mesh>}
  {near&&!talking&&<Html position={[0,2.2,0]} center zIndexRange={[4,0]} calculatePosition={personSign}><div className="earth-sign"><strong>{met?p.name:'Someone new'}</strong><span>{p.role}</span></div></Html>}</group>;
}
export const TalePeople=memo(function TalePeople({ground,tale,evening,at,me,talking,wants}:{ground:Ground;tale:Tale;evening:boolean;at:P;me:{readonly current:P};talking:PersonId|null;wants:string}){
 const spots=standing(tale,evening);
 return<>{PEOPLE.map(p=>{const s=spots[p.id];return Math.hypot(s.x-at.x,s.z-at.z)<115?<Figure key={p.id} p={p} spot={s} ground={ground} me={me} talking={talking===p.id} wants={wants.split(' ').includes(p.id)} met={tale.met.includes(p.id)}/>:null})}</>;
},(a,b)=>a.at===b.at&&a.evening===b.evening&&a.talking===b.talking&&a.wants===b.wants&&a.tale.party===b.tale.party&&a.tale.met===b.tale.met&&a.ground===b.ground);
