// World life around Lemuria Village: villagers (Lemuria's people, avatar-pack/people.ts) who keep a day of their own, talk with
// one another and with the player, and a few farm animals (Microsoft Rocketbox, MIT). All walk navmesh paths from three-pathfinding, which is
// cut from the real ground (terrain.ts heights) minus every building footprint, house collider and tree trunk, so
// nobody walks through a wall, and every body is set on ground.height each frame, so nobody floats or sinks.
// Nothing loads until the player comes near the village; only bodies within NEAR metres are updated or drawn.
import {useEffect,useRef,useState,type MutableRefObject} from 'react';
import {Html} from '@react-three/drei';
import {useFrame,useThree} from '@react-three/fiber';
import {AnimationMixer,Euler,Frustum,Group,Matrix4,Sphere,Mesh,SkinnedMesh,Vector3,type AnimationAction,type Object3D,type Skeleton} from 'three';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {Pathfinding} from 'three-pathfinding';
import {people,personOf,tones,type PersonLook} from '../../../avatar-pack/people';
import {PersonBody,detailAt} from '../../../avatar-pack/person-body';
import {NEIGHBOUR_LOOKS} from '../tale/looks';
import {mouthAt,speak,type Said} from '../../../avatar-pack/lip-sync';
import type {KitMove} from '../../../avatar-pack/motion-kit';
import {posedBox} from '../../../avatar-pack/posed-box';
import {readBody} from '../../../avatar-pack/wardrobe';
import {isWorldInputPaused} from '../../../plugs/world-input';
import {TRADES,destinationIndex,lineFor,routinePhase,taskAt,type Task,type Topic,type Trade} from './routines';
import DistrictLife from './DistrictLife';
import {inRect} from '../../residences/residence-walk';
import type {Solid} from '../movement';
import type {Near,Sim} from '../Play';
import {toLocal,type Ground} from '../terrain';
import type {House} from '../world-walk';
import {inGarden,inPlot} from '../interact';
import {navGeometry} from './navmesh';
import type {Ways} from './ways';
import {quality} from './quality';
import {reached,separation,steer,walkOn} from './walkers';
import {FEET,lift,press} from '../nature/feet';
import {Horse,HORSE_FILE} from './horse';
import {wearCoat} from '../render/fur';
import {lie,RIDE,rider} from './ride';

/** The navmesh square: centred on the village, 200 m across, a vertex every 2.5 m. Life wakes within WAKE m of it. */
const VILLAGE_NAMES=['Ari','Mira','Tavi','Nela','Elan','Sora','Iven','Lina','Ravi','Mina','Oren','Luma','Kian','Sela'];
const ZONE='village',CENTRE={x:10,z:-15},HALF=100,CELL=2.5,WAKE=170,NEAR=80;
/** Animals: height in metres to the top of the ears or horns, and walking speed in m/s. Each file says its clip's own pace. */
const SPECIES={dog:{h:.85,speed:.85},cow:{h:1.48,speed:.7},horse:{h:2.02,speed:1.1},goat:{h:.92,speed:.65},donkey:{h:1.46,speed:.7}} as const;
type Species=keyof typeof SPECIES;
/** How many villagers and which animals. The first villagers are all different people, never the player's own; the rest are the same ten in other clothes. */
const CAST={high:{humans:14,animals:['dog','cow','horse','goat','donkey','cow','goat'] as Species[]},low:{humans:4,animals:['dog','cow','horse'] as Species[]}};
/** Log seats round the square: metres from the centre, and which way the sitter faces. */
const SEAT={h:.44,r:.24},TALK=2.6,HEAR=9;
type Soul={id:string;who:PersonBody;name:string;trade:Trade;phase:number;task:Task;seat:number;met:number;said:number;/** Speaking until `until`: the mouth follows `shapes`. */line:{text:string;shapes:Said;at:number;until:number}|null;mate:Agent|null;turnAt:number;aside:number;indoors:boolean;/** Getting up from a seat. */up:boolean};
type Agent={kind:'human'|'animal';root:Group;/** The posed body, and its own skeletons: kept here because the scene is emptied before the clean-up runs. */body:Object3D;skeletons:Skeleton[];mixer:AnimationMixer|null;acts:Partial<Record<'idle'|'walk'|'talk'|'wave'|'eat'|'idle2',AnimationAction>>;now:AnimationAction|null;
 x:number;z:number;yaw:number;face:number;speed:number;/** Metres a second right now, easing in and out of a walk. */pace:number;soul?:Soul;path:Vector3[];at:number;state:'walk'|'pause';wait:number;home:{x:number;z:number};range:number;near:boolean;waved:number;stuck?:number;
 species?:Species;/** The horse to ride. */horse?:Horse;/** Seconds since the player greeted it; below zero it has not begun to eat. */greeted?:number|null};
type LifeReport={state:string;/** Milliseconds Recast took for the finer ways; 0 while everyone walks on the quick mesh. */fine:number;tris:number;groups:number;pois:number;agents:Agent[]};
declare global{interface Window{__life?:{/** For checks: sets an animal down here, standing. */put:(species:string,x:number,z:number)=>void;ground:(x:number,z:number)=>number;/** Each hoof of the ridden horse above the ground under it, in metres. */hooves:()=>number[];near:()=>{x:number;y:number;z:number}[];talk:()=>string|null;day:()=>{hour:number;rain:number;people:{trade:Trade;doing:string;indoors:boolean;visible:boolean;x:number;z:number}[]};state:()=>string;screen:(i:number)=>Vector3|null;nav:()=>{fine:number;/** The way they would walk from one place to another. */way:(a:{x:number;z:number},b:{x:number;z:number})=>Vector3[]|null;places:{x:number;z:number}[];tris:number;groups:number;pois:number};sample:()=>{kind:string;species?:string;trade?:Trade;doing?:string;indoors?:boolean;yaw:number;bob?:number;x:number;y:number;z:number;ground:number;feet:number;state:string;clip:string;visible:boolean}[]}}}

/** three-pathfinding's typings say getRandomNode returns a Node; its code returns that node's centroid. */
const randomNear=(pf:Ways,group:number,near:Vector3,range:number)=>pf.getRandomNode(ZONE,group,near,range) as unknown as Vector3;
const rand=(a:number,b:number)=>a+Math.random()*(b-a);
const turn=(from:number,to:number,k:number)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;
function play(a:Agent,name:keyof Agent['acts']){if(a.horse){if(name!=='walk')a.horse.rest=name==='eat'?'Eating':name==='idle2'?'Idle_2':'Idle';return}
 if(a.soul){a.soul.who.play(name==='idle'||name==='walk'?null:name as KitMove);return}const next=a.acts[name]??a.acts.idle;if(!next||next===a.now)return;const t=a.kind==='animal'&&(next===a.acts.eat||a.now===a.acts.eat)?.9:.35;// a head goes down to graze slowly
 next.reset().setEffectiveWeight(1).fadeIn(t).play();a.now?.fadeOut(t);a.now=next}
const clipName=(a:Agent)=>a.horse?a.horse.clip:a.soul?a.soul.who.showing:a.now?.getClip().name??'';
/** How far an animal stays from two people who talk, in metres. */
const GIVE_WAY=5.5;
/** Body radius for keeping apart: a person, else the animal's size. */
const radius=(a:Agent)=>a.kind==='human'?.4:Math.max(.35,(a.root.userData.h as number??1)*.45);
export {separation,steer} from './walkers';

/** The body at its rest pose, feet at the group's origin, `height` metres tall (as HumanModel prepares the player). */
function fitted(scene:Object3D,height:number,shadow:boolean){
 const inner=clone(scene),box=posedBox(inner),size=box.getSize(new Vector3()),s=height/size.y,c=box.getCenter(new Vector3());
 inner.scale.multiplyScalar(s);inner.position.set(-c.x*s,-box.min.y*s,-c.z*s);
 inner.traverse(o=>{if(o instanceof Mesh)o.castShadow=o.receiveShadow=shadow});
 const root=new Group();root.add(inner);root.visible=false;return{root,inner};
}

export default function Life({ground,houses,solids,sim,shadow=false,hour,rain=()=>0,onMeet}:{/** Playing alone, the save remembers whom one has met; it answers with a greeting that shows it. */onMeet?:(id:string,name:string,role:string,x:number,z:number)=>string;/** Hour of the game's day, 0..24. */hour:()=>number;rain?:()=>number;ground:Ground;houses:MutableRefObject<House[]>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;sim:MutableRefObject<Sim>;shadow?:boolean}){
 const hours=useRef(hour);hours.current=hour;const rainfall=useRef(rain);rainfall.current=rain;const size=useThree(q=>q.size);
 const seats=useRef<{x:number;z:number;face:number;by:Agent|null}[]>([]),[stools,setStools]=useState<{x:number;y:number;z:number}[]>([]),[chat,setChat]=useState<{a:Agent;text:string;open:boolean}|null>(null),talkTo=useRef<{a:Agent;text:string;open:boolean}|null>(null);
 const camera=useThree(s=>s.camera),gl=useThree(s=>s.gl),scene=useThree(s=>s.scene),warm=useRef(false),holder=useRef<Group>(null),life=useRef<LifeReport>({state:'waiting',fine:0,tris:0,groups:0,pois:0,agents:[]});
 const nav=useRef<{pf:Ways;group:number;pois:Vector3[];names:string[]}|null>(null),tmp=useRef({a:new Vector3(),b:new Vector3()}),free=useRef<(x:number,z:number)=>boolean>(()=>true);

 useEffect(()=>{
  let live=true,quietSince=0,lastHouses=-1,timer=0;const L=life.current,owned:GLTF[]=[],coats:(()=>void)[]=[];
  window.__life={hooves:()=>L.agents.find(a=>a.horse)?.horse!.hooves().map(v=>v.y-ground.height(v.x,v.z))??[],ground:(x,z)=>ground.height(x,z),put:(s,x,z)=>{const a=L.agents.find(q=>q.species===s);if(a){a.x=x;a.z=z;a.state='pause';a.wait=20;a.greeted=null;play(a,'idle')}},near:()=>L.agents.filter(a=>a.soul&&!a.soul.indoors).map(a=>({x:a.x,y:a.root.position.y+(a.soul!.seat>=0?1.15:a.soul!.who.look.height*.93),z:a.z})),talk:()=>talkTo.current?.text??null,day:()=>({hour:hours.current(),rain:rainfall.current(),people:L.agents.flatMap(a=>a.soul?[{trade:a.soul.trade,doing:a.soul.task.doing,indoors:a.soul.indoors,visible:a.root.visible,x:a.x,z:a.z}]:[])}),state:()=>L.state,screen:i=>{const a=L.agents[i];return a?new Vector3(a.x,a.root.position.y+1,a.z).project(camera):null},nav:()=>({fine:L.fine,way:(a,b)=>nav.current?.pf.findPath(new Vector3(a.x,ground.height(a.x,a.z),a.z),new Vector3(b.x,ground.height(b.x,b.z),b.z),ZONE,nav.current.group)??null,places:nav.current?.pois.map(q=>({x:q.x,z:q.z}))??[],tris:L.tris,groups:L.groups,pois:L.pois}),
   sample:()=>L.agents.map(a=>{
    // the lowest point of the skinned body as the clip poses it now: the soles / hooves
    let feet=Infinity;a.root.updateMatrixWorld(true);a.root.traverse(o=>{if(o instanceof SkinnedMesh){o.computeBoundingBox();feet=Math.min(feet,o.boundingBox!.clone().applyMatrix4(o.matrixWorld).min.y)}});
    return{kind:a.kind,species:a.species,trade:a.soul?.trade,doing:a.soul?.task.doing,indoors:a.soul?.indoors,yaw:a.yaw,bob:a.horse?.bob,x:a.x,y:a.root.position.y,z:a.z,ground:ground.height(a.x,a.z),feet,state:a.state,clip:clipName(a),visible:a.root.visible}})};
  const corners=[[0,0],[-1,-1],[1,-1],[-1,1],[1,1]].map(([i,k])=>({x:CENTRE.x+i*(HALF-2),z:CENTRE.z+k*(HALF-2)}));
  // What a villager or an animal may not step on: footprints (with a margin), the houses' own colliders, trunks.
  const near=ground.world.buildings.filter(b=>Math.abs(b.x-CENTRE.x)<HALF+30&&Math.abs(b.z-CENTRE.z)<HALF+30);
  const blocked=(x:number,z:number)=>{
   if(inGarden(ground.world,{x,z})||inPlot(ground.world,{x,z},1))return true;// beds and what the player built
   for(const b of near){const q=toLocal({x,z},b);if(Math.abs(q.x)<b.w/2+1.5&&Math.abs(q.z)<b.d/2+1.5)return true}
   for(const h of houses.current)if(Math.abs(h.at.x-x)<40&&Math.abs(h.at.z-z)<40&&inRect(h.core,toLocal({x,z},h.at),1.2))return true;
   for(const s of solids.current(x,z))if(Math.hypot(s.x-x,s.z-z)<s.r+.6)return true;
   return false;
  };
  free.current=(x,z)=>Math.abs(x-CENTRE.x)<HALF&&Math.abs(z-CENTRE.z)<HALF&&!blocked(x,z);
  // Everyone sets off on the quick mesh above; Recast's finer one takes over a moment later, off the main path of loading.
  const finer=()=>{const start=async()=>{if(!live)return;const{recastWays}=await import('./ways');if(!live)return;const t0=performance.now(),geo=navGeometry({cx:CENTRE.x,cz:CENTRE.z,half:HALF,cell:1,height:(x,z)=>ground.height(x,z),blocked});await new Promise(r=>setTimeout(r));/* a picture in between */const w=await recastWays(geo,new Vector3(CENTRE.x,ground.height(CENTRE.x,CENTRE.z),CENTRE.z));geo.dispose();
    if(!w)return;if(!live||!nav.current)return w.free();fine?.free();fine=w;nav.current={...nav.current,pf:w,group:0};L.fine=Math.round(performance.now()-t0);console.info(`Life: finer ways from Recast, ${L.fine} ms`)};
   void start().catch(e=>console.warn('Life: the finer ways did not come,',e instanceof Error?e.message:e))};
  let fine:(Ways&{free():void})|null=null;
  const build=()=>{
   const t0=performance.now(),geo=navGeometry({cx:CENTRE.x,cz:CENTRE.z,half:HALF,cell:CELL,height:(x,z)=>ground.height(x,z),blocked});
   const pf=new Pathfinding(),zone=Pathfinding.createZone(geo);pf.setZoneData(ZONE,zone);
   // Places people go: in front of each building (towards the village square), the garden, the farm stand, the sanctuary.
   const spots=[...near.map(b=>{const dx=CENTRE.x-b.x,dz=CENTRE.z-b.z,l=Math.hypot(dx,dz)||1,r=Math.max(b.w,b.d)/2+5;return{x:b.x+dx/l*r,z:b.z+dz/l*r,name:b.name}}),
    {x:ground.world.grounds.garden.x,z:ground.world.grounds.garden.z+ground.world.grounds.garden.r+3,name:'Garden'},{x:ground.world.grounds.sanctuary.x,z:ground.world.grounds.sanctuary.z+ground.world.grounds.sanctuary.r+3,name:'Sanctuary'},{x:CENTRE.x,z:CENTRE.z,name:'Village square'}];
   const count=new Map<number,number>(),groupOf=spots.map(s=>{const g=pf.getGroup(ZONE,new Vector3(s.x,ground.height(s.x,s.z),s.z));if(g!==null)count.set(g,(count.get(g)??0)+1);return g});
   const group=[...count.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]??0;
   const pois=spots.filter((_,i)=>groupOf[i]===group).map(s=>pf.getClosestNode(new Vector3(s.x,ground.height(s.x,s.z),s.z),ZONE,group).centroid.clone());
   nav.current={pf,group,pois,names:spots.filter((_,i)=>groupOf[i]===group).map(s=>s.name)};L.tris=geo.index!.count/3;L.groups=zone.groups.length;L.pois=pois.length;geo.dispose();finer();
   console.info(`Life: navmesh ${L.tris} triangles, ${L.groups} groups, ${pois.length} places, ${Math.round(performance.now()-t0)} ms`);
  };
  const add=(kind:Agent['kind'],root:Group,mixer:AnimationMixer|null,acts:Agent['acts'],speed:number,home:{x:number;z:number},range:number,soul?:Soul)=>{
   const n=nav.current!,p=randomNear(n.pf,n.group,tmp.current.a.set(home.x,ground.height(home.x,home.z),home.z),range);
   const skeletons:Skeleton[]=[];root.traverse(o=>{if(o instanceof SkinnedMesh)skeletons.push(o.skeleton)});
   const a:Agent={kind,root,body:root.children[0],skeletons,mixer,acts,now:null,x:p.x,z:p.z,yaw:rand(-3,3),face:0,speed,pace:0,soul,path:[],at:0,state:'pause',wait:rand(.5,4),home,range,near:false,waved:-99};
   play(a,'idle');mixer?.update(rand(0,3));holder.current?.add(root);L.agents.push(a);return a;
  };
  const populate=async()=>{
   const cast=CAST[quality()],garden=ground.world.grounds.garden;
   L.state='animals';
   const kinds=new Map<Species,Promise<GLTF>>();for(const s of cast.animals)if(!kinds.has(s))kinds.set(s,new GLTFLoader().loadAsync('/assets/life/'+s+'.glb'));
   // Mark's horse, with a saddle; without it the plain one still grazes, but nobody rides it.
   const ridden=await new GLTFLoader().loadAsync(HORSE_FILE).catch(e=>{console.warn('Life: the horse to ride could not load',e);return null});if(!live)return;if(ridden)owned.push(ridden);
   for(const[i,s]of cast.animals.entries()){
    const gltf=await kinds.get(s)!;if(!live)return;if(!owned.includes(gltf))owned.push(gltf);
    const homeOf=s==='dog'?CENTRE:{x:garden.x+(i%2?18:-14),z:garden.z+(i%3)*6},far=s==='dog'?35:22;
    if(s==='horse'&&ridden){const horse=new Horse(ridden,gltf.animations,shadow);if(shadow)coats.push(wearCoat(horse.body,s));horse.root.userData.h=RIDE.long;horse.root.visible=false;const a=add('animal',horse.root,horse.mixer,{},SPECIES.horse.speed,homeOf,far);a.species=s;a.horse=horse;continue}
    const sp=SPECIES[s],h=sp.h*rand(.93,1.05),{root,inner}=fitted(gltf.scene,h,shadow);root.userData.h=h;if(shadow)coats.push(wearCoat(inner,s));const mixer=new AnimationMixer(inner),clip=(n:string)=>{const c=gltf.animations.find(a=>a.name===n);return c?mixer.clipAction(c):undefined};
    const acts={idle:clip('Idle'),idle2:clip('Idle_2'),walk:clip('Walk'),eat:clip('Eating')};const own=gltf.asset.extras as{pace:number;height:number};if(acts.walk)acts.walk.timeScale=sp.speed/(own.pace*root.userData.h/own.height);// hooves keep step with the ground
    // the dog keeps to the village square; the grazing animals to the open ground round the garden
    add('animal',root,mixer,acts,sp.speed,homeOf,far).species=s;
   }
   L.state='villagers';
   // seats: four free places round the square, each sitter facing it
   const spots:typeof seats.current=[];for(let i=0;i<24&&spots.length<4;i++){const t=i/24*Math.PI*2*5,x=CENTRE.x+Math.sin(t)*(7+i%4),z=CENTRE.z+Math.cos(t)*(7+i%4);if(free.current(x,z)&&spots.every(q=>Math.hypot(q.x-x,q.z-z)>2.2))spots.push({x,z,face:Math.atan2(CENTRE.x-x,CENTRE.z-z),by:null})}
   seats.current=spots;setStools(spots.map(q=>({x:q.x,y:ground.height(q.x,q.z),z:q.z})));
   const mine=readBody(),taken=new Set(NEIGHBOUR_LOOKS.map(l=>l.id)),folk=people.filter(q=>q.id!==mine).sort((a,b)=>Number(taken.has(a.id))-Number(taken.has(b.id)));// nobody meets their own double, and a neighbour's face comes last, in other colours
   for(let i=0;i<cast.humans;i++){
    const p=folk[i%folk.length],again=i>=folk.length||taken.has(p.id),wear=(list:readonly string[],k:number)=>list[(i*7+k)%list.length];
    const look:PersonLook={id:p.id,height:Math.round(p.height*rand(.97,1.03)*100)/100,build:Math.round(rand(-.35,.55)*100)/100,skin:again?wear(tones.skin,1):null,hair:again?wear(tones.hair,2):null,top:again||i%3===1?wear(tones.cloth,3):null,bottom:again?wear(tones.cloth,5):null};
    let who:PersonBody;try{who=await PersonBody.make(look,shadow)}catch(e){console.warn('Life: a villager could not load',e);continue}
    if(!live){who.dispose();return}
    const trade=TRADES[i%TRADES.length],phase=routinePhase(i),task=taskAt(trade,hours.current(),phase,rainfall.current());
    add('human',who.group,null,{},rand(1.05,1.4),CENTRE,60,{id:'village-'+i,who,name:VILLAGE_NAMES[i]??p.label,trade,phase,task,seat:-1,met:-99,said:0,line:null,mate:null,turnAt:0,aside:rand(4,9),indoors:false,up:false});
   }
   L.state='ready';
  };
  const wait=()=>{
   if(!live)return;const p=sim.current.walker.body;
   if(Math.hypot(p.x-CENTRE.x,p.z-CENTRE.z)<WAKE&&corners.every(c=>ground.ready(c.x,c.z))){
    // let the houses arrive (their colliders shape the navmesh): go when none came for 3 s, or all of them are here
    const n=houses.current.length,now=performance.now();if(n!==lastHouses){lastHouses=n;quietSince=now}
    if(n>=near.length||now-quietSince>3000){L.state='building';build();void populate().catch(e=>{L.state='failed';console.warn('Life could not start',e)});return}
   }
   timer=window.setTimeout(wait,1000);
  };
  wait();
  const s0=sim.current;
  return()=>{live=false;fine?.free();window.clearTimeout(timer);delete window.__life;s0.ride=s0.animal=null;
   const skeletons=new Set<Skeleton>();
   // Leaving the land, React has already taken every body out of its group by now: `root.children[0]` would be undefined.
   for(const a of L.agents){if(a.soul){a.soul.who.dispose();continue}a.mixer!.stopAllAction();a.mixer!.uncacheRoot(a.body);for(const s of a.skeletons)skeletons.add(s);a.horse?.dispose();a.root.removeFromParent()}
   coats.forEach(f=>f());skeletons.forEach(s=>s.dispose());L.agents.length=0;
   for(const g of owned)g.scene.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();for(const m of[o.material].flat())m.dispose()}});
  };
 },[ground,houses,solids,sim,shadow,camera]);

 /** The player's words to a villager, and the villager's written answer. */
 function ask(a:Agent,topic:Topic){const q=a.soul!;const known=topic==='hello'?onMeet?.(q.id,q.name,q.trade,a.x,a.z):undefined,line=lineFor(topic,q.name,q.task,hours.current(),q.said++),text=known?.startsWith('Welcome back')?known:line;say(a,text);if(!q.who.acting?.startsWith('sit'))q.who.play(topic==='hello'?(q.said>2?'nod':'wave'):topic==='bye'?'nod':q.said%2?'talkWarm':'talkLively');
  talkTo.current={a,text,open:topic!=='bye'};setChat(talkTo.current)}
 const asking=useRef(ask);asking.current=ask;
 useEffect(()=>{const topics:Topic[]=['doing','place','bye'];let n=0;const key=(e:KeyboardEvent)=>{const c=talkTo.current;if(e.code!=='KeyO'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||!c?.open||isWorldInputPaused()||(e.target instanceof HTMLElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)))return;asking.current(c.a,topics[n++%2])};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[]);

 const eye=useRef({frustum:new Frustum(),m:new Matrix4(),ball:new Sphere(new Vector3(),1.4),look:new Vector3()}),was=useRef({x:0,z:0,speed:0});
 useFrame((_,raw)=>{
  const L=life.current,n=nav.current;if(!n||!L.agents.length)return;
  const dt=Math.min(raw,.1),S=sim.current,p=S.walker.body,ride=S.ride??null,{a:from,b:to}=tmp.current,now=performance.now()/1000,E=eye.current;
  E.frustum.setFromProjectionMatrix(E.m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));was.current.speed=Math.hypot(p.vx,p.vz);
  const currentHour=hours.current(),currentRain=rainfall.current();
  const calm=S.arrived&&!S.walker.inside&&!ride;let best:Near|null=null,reach=Infinity;
  // who is near whom this frame: the visible bodies and the player
  const goes=(a:Agent)=>a.state!=='walk'?0:a.soul?a.pace:a.speed,bodies=L.agents.filter(a=>!a.soul?.indoors).map(a=>({x:a.x,z:a.z,vx:Math.sin(a.yaw)*goes(a),vz:Math.cos(a.yaw)*goes(a),r:radius(a),a}));bodies.push({x:p.x,z:p.z,vx:p.vx,vz:p.vz,r:.45,a:null as unknown as Agent});
  // Whoever is near the eye presses the grass aside; the player has place 0.
  {let i=1;for(const a of L.agents)if(i<FEET&&a.root.visible&&Math.hypot(a.x-camera.position.x,a.z-camera.position.z)<26)press(i++,a.x,a.root.position.y,a.z,a.soul?.42:radius(a)+.15);for(;i<FEET;i++)lift(i)}
  // the villager the player has walked up to
  const c=talkTo.current,close=L.agents.filter(a=>a.soul&&!a.soul.indoors).map(a=>({a,d:Math.hypot(a.x-p.x,a.z-p.z)})).sort((q,w)=>q.d-w.d)[0];
  if(c&&(Math.hypot(c.a.x-p.x,c.a.z-p.z)>TALK+1.6||(!c.open&&now>(c.a.soul!.line?.until??0)+1.2))){c.a.soul!.met=now;c.a.soul!.who.play(c.a.soul!.seat>=0?'sitLook':null);c.a.wait=Math.min(c.a.wait,3);talkTo.current=null;setChat(null)}
  else if(!c&&!ride&&close&&close.d<TALK&&was.current.speed<1.6&&now-close.a.soul!.met>14&&!close.a.soul!.who.acting?.match(/^(sitDown|standUp)/)){const a=close.a;if(a.state==='walk'){a.state='pause';a.wait=4}part(a);asking.current(a,'hello')}
  for(const a of L.agents){
   if(a.soul){villager(a,a.soul);continue}
   const d=Math.hypot(a.x-p.x,a.z-p.z),seen=d<NEAR;if(seen!==a.near){a.near=seen;a.root.visible=seen}if(!seen)continue;
   a.waved-=dt;const x0=a.x,z0=a.z;
   if(ride?.id===L.agents.indexOf(a)&&a.horse){// under the rider: kit/ride.ts moves it, and it waits where the rider gets off
    const gone=Math.hypot(ride.x-a.x,ride.z-a.z);a.x=ride.x;a.z=ride.z;a.yaw=a.face=ride.yaw;a.state='pause';a.wait=25;a.horse.rest='Idle';a.home={x:a.x,z:a.z};
    stand(a,ground);a.horse.move(gone,ride.v,dt);S.bob=a.horse.bob;
    const h=S.hands,m=S.body?.current;if(h&&m?.lean&&rider(ride).k>.6)a.horse.hold([h.left,h.right].map((v,i)=>to2[i].copy(v).applyEuler(turned.set(m.lean!.x,m.yaw,m.lean!.z)).add(from.set(m.x,m.y,m.z))));else a.horse.hold(null);
    const me=bodies.find(b=>b.a===a);if(me){me.x=a.x;me.z=a.z}continue}
   if(a.kind==='animal'){// within reach, in front of the player or of the view: it stands still for them
    const to=Math.atan2(a.x-p.x,a.z-p.z),ahead=Math.max(Math.cos(to-p.yaw),-Math.cos(to-S.yaw)),r=radius(a)+1.6;
    if(calm&&d<r&&(ahead>.2||d<radius(a)+.6)){if(d<reach){reach=d;best={id:L.agents.indexOf(a),name:a.species!,x:a.x,z:a.z,yaw:a.yaw,ride:Boolean(a.horse&&S.roam)}}
     if(a.state==='walk'){a.state='pause';a.face=a.yaw;play(a,'idle');a.wait=2}a.wait=Math.max(a.wait,1.2)}
    if(S.greet===L.agents.indexOf(a)){S.greet=null;a.greeted=0;a.state='pause';a.wait=11;play(a,'idle')}
   }
   const T=S.talk,off=T?Math.hypot(a.x-T.x,a.z-T.z):9;
   if(T&&off<GIVE_WAY){// somebody is talking here: it wanders off a few steps and grazes there
    const push={x:(a.x-T.x)/(off||1),z:(a.z-T.z)/(off||1)},nx=a.x+push.x*a.speed*dt,nz=a.z+push.z*a.speed*dt,go=free.current(nx,nz);if(go){a.x=nx;a.z=nz;a.yaw=turn(a.yaw,Math.atan2(push.x,push.z),1-Math.exp(-5*dt))}
    a.greeted=undefined;a.state=go?'walk':'pause';a.path=[];a.at=0;a.face=a.yaw;a.wait=rand(4,9);play(a,go?'walk':'idle');
   }else if(a.state==='walk'&&!a.path.length){a.state='pause';play(a,'eat')}
   else if(a.state==='walk'){
    {
     const t=a.path[a.at],dx=t.x-a.x,dz=t.z-a.z,len=Math.hypot(dx,dz),step=a.speed*dt;
     const push=separation(a.x,a.z,radius(a),bodies.filter(b=>b.a!==a),1.2),h=steer(dx,dz,push);
     if(len<=step){a.x=t.x;a.z=t.z;if(++a.at>=a.path.length)arrive(a)}
     else{const nx=a.x+h.x*step,nz=a.z+h.z*step;// a step that would leave the walkable ground keeps to the path
      if(free.current(nx,nz)){a.x=nx;a.z=nz}else{a.x+=dx/len*step;a.z+=dz/len*step}}
     if(len>.01)a.yaw=turn(a.yaw,Math.atan2(h.x,h.z),1-Math.exp(-8*dt));
    }
   }else{
    // standing: step aside a little when someone overlaps (the player walking through, a villager arriving)
    const push=separation(a.x,a.z,radius(a),bodies.filter(b=>b.a!==a),0);if(push.x||push.z){const nx=a.x+push.x*1.5*dt,nz=a.z+push.z*1.5*dt;if(free.current(nx,nz)){a.x=nx;a.z=nz}}
    if(a.greeted!=null){greet(a,p,dt)}else a.yaw=turn(a.yaw,a.face,1-Math.exp(-5*dt));a.wait-=dt;
    if(a.wait<=0){
     const goal=a.home;
     const g=randomNear(n.pf,n.group,to.set(goal.x,ground.height(goal.x,goal.z),goal.z),a.range);
     from.set(a.x,ground.height(a.x,a.z),a.z);
     let path=g&&n.pf.findPath(from,g,ZONE,n.group);
     // Left by its rider away from the paths, the horse grazes where it is instead of being set back on them.
     if(!path&&a.horse){a.wait=rand(8,14);play(a,'eat');continue}
     if(!path){const c=n.pf.getClosestNode(from,ZONE,n.group);if(c){a.x=c.centroid.x;a.z=c.centroid.z}path=g&&n.pf.findPath(c?c.centroid:from,g,ZONE,n.group)}
     if(path&&path.length){a.path=path;a.at=0;a.state='walk';play(a,'walk')}else a.wait=rand(1,3);
    }
   }
   stand(a,ground);if(a.horse){const gone=Math.hypot(a.x-x0,a.z-z0);a.horse.hold(null);a.horse.move(gone,a.state==='walk'?a.speed:0,dt)}else a.mixer!.update(dt);
   const me=bodies.find(b=>b.a===a);if(me){me.x=a.x;me.z=a.z}
  }
  // The reins' shader is made while the player stands by the horse, not in the moment of mounting.
  if(best?.ride&&!warm.current){warm.current=true;void gl.compileAsync(L.agents[best.id].horse!.root,camera,scene).catch(()=>undefined)}
  S.animal=best;

  /** One villager, one frame: where they are going, what they are at, whom they look at. */
  function villager(a:Agent,q:Soul){
   const d=Math.hypot(a.x-camera.position.x,a.z-camera.position.z),mine=talkTo.current?.a===a,task=taskAt(q.trade,currentHour,q.phase,currentRain);
   if(task!==q.task&&!mine){q.task=task;a.wait=Math.min(a.wait,rand(0,6));if(a.state==='walk'){const reserved=seats.current.find(s=>s.by===a);if(reserved)reserved.by=null;a.path=[];a.at=0;a.state='pause';a.face=a.yaw}}
   a.near=d<NEAR;const fine=quality()==='high',was=q.who.detail,at=detailAt(d,was,fine?1:.6);
   // On Low the full body, with its fingers and speaking face, is for someone one stands before.
   q.who.setDetail(q.indoors?'none':!fine&&at==='near'&&d>(was==='near'?5.4:4.8)?'mid':at);
   let goal=0;const act=q.who.acting,rising=q.up,sitting=q.seat>=0;
   if(q.indoors){a.wait-=dt;if(a.wait<=0&&task.spot!=='indoors'){q.indoors=false;a.state='pause';a.wait=.1}return}
   if(a.state==='walk'){
    const t=a.path[a.at],dx=t.x-a.x,dz=t.z-a.z,len=Math.hypot(dx,dz);let left=len;for(let i=a.at+1;i<a.path.length&&left<3;i++)left+=a.path[i].distanceTo(a.path[i-1]);
    // slows for the last metre and waits for the player to pass instead of walking into them
    const block=Math.hypot(p.x-a.x,p.z-a.z)<1.1&&Math.cos(Math.atan2(p.x-a.x,p.z-a.z)-a.yaw)>.4;goal=block?0:a.speed*Math.min(1,.35+left/1.4);
    if(block)a.stuck=0;const last=a.at===a.path.length-1;walkOn(a,t.x,t.z,goal,bodies.filter(b=>b.a!==a),free.current,dt);
    if(reached(a,t.x,t.z,last)){a.stuck=0;if(++a.at>=a.path.length)settle(a,q)}
    // Someone who cannot get on for a while looks for another way.
    else if((a.stuck??0)>3.5&&!block){a.stuck=0;const s=seats.current.find(s=>s.by===a);if(s)s.by=null;a.state='pause';a.face=a.yaw;a.wait=rand(.4,1.5)}
   }else{
    a.pace=Math.max(0,a.pace-2.6*dt);
    if(sitting){if(rising&&!act&&q.turnAt>.3){seats.current[q.seat].by=null;q.seat=-1;q.up=false}else if(!act)q.turnAt=0;}
    if(q.seat>=0){const s=seats.current[q.seat],L2=q.who.lengthOf(rising?'standUp':'sitDown')||1.6;q.turnAt+=dt;const u=Math.max(0,Math.min(1,(q.turnAt/L2-.15)/.6)),e=u*u*(3-2*u),k=rising?1-e:e;// the hips travel back over the seat as the knees fold
     a.x=s.x+Math.sin(s.face)*.4*(1-k);a.z=s.z+Math.cos(s.face)*.4*(1-k);a.yaw=turn(a.yaw,s.face,1-Math.exp(-8*dt));if(rising&&q.turnAt>=L2-.25){s.by=null;q.seat=-1;q.up=false;q.who.play(null)}}
    else{
     const push=separation(a.x,a.z,.4,bodies.filter(b=>b.a!==a),0);if(push.x||push.z){const nx=a.x+push.x*1.5*dt,nz=a.z+push.z*1.5*dt;if(free.current(nx,nz)){a.x=nx;a.z=nz}}
     if(mine)a.face=Math.atan2(p.x-a.x,p.z-a.z);else if(q.mate)a.face=Math.atan2(q.mate.x-a.x,q.mate.z-a.z);
     const off=Math.atan2(Math.sin(a.face-a.yaw),Math.cos(a.face-a.yaw));if(Math.abs(off)>.9&&!act)q.who.play(off>0?'turnLeft':'turnRight',null,.15);a.yaw+=Math.max(-2.4*dt,Math.min(2.4*dt,off));
    }
    if(!mine)a.wait-=dt;q.aside-=dt;
    if(q.mate)chatter(a,q);
    else if(!mine&&!sitting&&q.aside<0){q.aside=rand(9,18);const list=q.task.asides;if(list.length&&act)q.who.play(list[Math.floor(Math.random()*list.length)],act as KitMove);else if(list.length)q.who.play(list[Math.floor(Math.random()*list.length)])}
    if(a.wait<=0&&!mine){
     part(a);if(q.seat>=0){if(!q.up&&q.who.has('standUp')){q.up=true;q.turnAt=0;q.who.play('standUp',null,.2)}return stay(a,q,d)}
     leave(a,q);
    }
   }
   stay(a,q,d);
  }
  /** Puts the body where the villager is, on the ground, looking at whoever matters. */
  function stay(a:Agent,q:Soul,d:number){
   const y=ground.height(a.x,a.z),E=eye.current;a.root.position.set(a.x,y,a.z);a.root.rotation.y=a.yaw;const me=bodies.find(b=>b.a===a);if(me){me.x=a.x;me.z=a.z}
   E.ball.center.set(a.x,y+1,a.z);const pd=Math.hypot(a.x-p.x,a.z-p.z),mine=talkTo.current?.a===a;
   let look:Vector3|null=null;if(mine||(pd<5&&!q.mate&&Math.sin(now*.31+q.said+a.speed*9)>.1))look=E.look.set(p.x,p.y+1.55,p.z);else if(q.mate)look=E.look.set(q.mate.x,q.mate.root.position.y+(q.mate.soul?.who.look.height??1.7)*.93,q.mate.z);
   const l=q.line;if(l&&now>l.until)q.line=null;
   q.who.update(dt,{speed:a.pace,planted:q.seat<0,ground:d<20?(x,z)=>ground.height(x,z):undefined,look,mouth:l&&now<l.until?mouthAt(l.shapes,now-l.at):null,warmth:mine?.8:q.mate?.35:0,inView:E.frustum.intersectsSphere(E.ball)});
  }
  /** Off to wherever the hour asks for. */
  function leave(a:Agent,q:Soul){
   const spot=q.task.spot,g=ground.world.grounds,seat=spot==='seat'?seats.current.findIndex(s=>!s.by):-1;let goal:{x:number;z:number}=CENTRE,range=6;
   if(seat>=0){const s=seats.current[seat];s.by=a;goal={x:s.x+Math.sin(s.face)*.4,z:s.z+Math.cos(s.face)*.4};range=0}
   else if(spot==='garden')goal={x:g.garden.x+rand(-1,1)*g.garden.r,z:g.garden.z+g.garden.r+2};else if(spot==='sanctuary')goal={x:g.sanctuary.x,z:g.sanctuary.z+g.sanctuary.r+3};
   else if(spot==='buildings'||spot==='indoors'||Math.random()<.25){const named=destinationIndex(q.task,n!.names),v=n!.pois[named>=0?named:Math.floor(Math.random()*n!.pois.length)];if(v){goal={x:v.x,z:v.z};range=spot==='indoors'?1:4}}
   from.set(a.x,ground.height(a.x,a.z),a.z);const end=range?randomNear(n!.pf,n!.group,to.set(goal.x,ground.height(goal.x,goal.z),goal.z),range):to.set(goal.x,ground.height(goal.x,goal.z),goal.z).clone();
   let path=end&&n!.pf.findPath(from,end,ZONE,n!.group);if(!path){const c=n!.pf.getClosestNode(from,ZONE,n!.group);path=c&&end?[c.centroid.clone(),...(n!.pf.findPath(c.centroid,end,ZONE,n!.group)??[])]:null}
   if(path&&path.length){if(seat>=0)path.push(new Vector3(goal.x,0,goal.z));a.path=path;a.at=0;a.state='walk';a.wait=0;q.who.play(null)}else{if(seat>=0)seats.current[seat].by=null;a.wait=rand(1,3)}
  }
  /** Arrived: sit, go in, join someone, or get on with the task. */
  function settle(a:Agent,q:Soul){
   a.state='pause';a.face=a.yaw;const seat=seats.current.findIndex(s=>s.by===a),[lo,hi]=q.task.stay;a.wait=rand(lo,hi);
   if(seat>=0){q.seat=seat;q.turnAt=0;q.who.need('standUp').catch(()=>{});q.who.need('sitDown').then(()=>{q.turnAt=0;q.who.play('sitDown','sitLook',.25)},()=>{q.turnAt=0});return}
   if(q.task.spot==='indoors'){q.indoors=true;return}
   const mate=L.agents.find(o=>o!==a&&o.soul&&!o.soul.indoors&&o.soul.seat<0&&!o.soul.mate&&o.state==='pause'&&talkTo.current?.a!==o&&o.soul.task.move!=='work'&&Math.hypot(o.x-a.x,o.z-a.z)<6);
   if(mate&&q.task.move!=='work'){q.mate=mate;mate.soul!.mate=a;a.wait=mate.wait=rand(14,26);q.aside=0;return}
   q.who.play(q.task.move==='idle'||q.task.spot==='seat'?null:q.task.move);// every seat taken: rest standing
  }
  /** Two villagers in turn: one speaks with their hands, the other listens, nods or laughs. */
  function chatter(a:Agent,q:Soul){const m=q.mate!.soul!;if(q.line||m.line||q.aside>0)return;const t=['Have you seen how the beds are coming along?','The light on the hill this morning, though.','I told them the roof would hold, and it did.','Walk over later. There will be soup.','I would move that path a little, myself.'];
   say(a,t[Math.floor(Math.random()*t.length)]);q.who.play(Math.random()<.5?'talkWarm':'talkLively');m.who.play((['listen','listen','nod','laugh'] as const)[Math.floor(Math.random()*4)],'listen');m.aside=rand(.3,1);q.aside=6}
 });
 return<><group ref={holder}/>
  <DistrictLife ground={ground} sim={sim} solids={solids} hour={hour} shadow={shadow} onMeet={onMeet}/>
  {stools.map((q,i)=><mesh key={i} position={[q.x,q.y+SEAT.h/2-.03,q.z]} castShadow={shadow} receiveShadow={shadow}><cylinderGeometry args={[SEAT.r,SEAT.r*1.08,SEAT.h,14]}/><meshStandardMaterial color="#7b5b3c" roughness={.95}/></mesh>)}
  {chat&&<Talk chat={chat} narrow={size.width<640} ask={t=>asking.current(chat.a,t)}/>}</>;
}
const SOFT={minHeight:44,padding:'8px 12px',border:'1px solid #0002',borderRadius:12,background:'#fff',color:'#26302c',font:'inherit',cursor:'pointer'} as const;
const over=new Vector3();
/** What a villager says floats above their head and never catches a click or a drag; the player's answers sit in the corner the tools leave free. */
function Talk({chat,narrow,ask}:{chat:{a:Agent;text:string;open:boolean};narrow:boolean;ask:(t:Topic)=>void}){
 const at=useRef<Group>(null);useFrame(()=>at.current?.position.set(chat.a.x,chat.a.root.position.y+(chat.a.soul!.seat>=0?1.5:chat.a.soul!.who.look.height+.12),chat.a.z));
 return<group ref={at}><Html zIndexRange={[4,0]} pointerEvents="none" calculatePosition={(o,camera,size)=>{const v=over.setFromMatrixPosition(o.matrixWorld).project(camera),w=(narrow?246:296)/2+6;/* whole on the screen, also over somebody at its edge */return[Math.max(w,Math.min(size.width-w,(v.x+1)*size.width/2)),Math.max(150,(1-v.y)*size.height/2)]}} style={{transform:'translate3d(-50%,-100%,0)',pointerEvents:'none'}}><div data-testid="villager-talk" style={{width:narrow?220:270,padding:'8px 12px',borderRadius:14,background:'#fffdf6ee',color:'#26302c',font:'15px/1.4 system-ui,sans-serif',boxShadow:'0 6px 24px #0003'}}>
  <b>{chat.a.soul!.name}</b> <small style={{opacity:.75}}>villager, written lines</small><p role="status" style={{margin:'2px 0 0'}}>{chat.text}</p></div></Html>
  {chat.open&&<Html zIndexRange={[5,0]} pointerEvents="none" calculatePosition={(_,__,size)=>narrow?[size.width/2,size.height-264]:[size.width-150,size.height-222]/* above the menu's own buttons, which lie over the picture */} style={{transform:'translate3d(-50%,-100%,0)',pointerEvents:'none'}}><div role="group" aria-label={'Answer '+chat.a.soul!.name} data-testid="villager-answers" style={{display:'flex',flexDirection:narrow?'row':'column',flexWrap:narrow?'wrap':'nowrap',justifyContent:'center',gap:6,width:narrow?300:200}}>
   {([['doing','What are you doing?'],['place','What is this place?'],['bye','Goodbye']] as const).map(([t,l])=><button key={t} type="button" style={{...SOFT,pointerEvents:'auto'}} onClick={()=>ask(t)}>{l}</button>)}</div></Html>}</group>;
}
function say(a:Agent,text:string){const{shapes,length}=speak(text),at=performance.now()/1000;a.soul!.line={text,shapes,at,until:at+length}}
/** Ends a talk between two villagers. */
function part(a:Agent){const m=a.soul!.mate;if(!m)return;for(const o of[a,m]){o.soul!.mate=null;o.soul!.line=null;if(o.soul!.seat<0)o.soul!.who.play(null)}m.wait=rand(2,6)}

const turned=new Euler(0,0,0,'YXZ'),to2=[new Vector3(),new Vector3()];
/** Feet on the ground; an animal also lies along the slope, or two of its hooves would hang in the air. */
function stand(a:Agent,ground:Ground){
 a.root.position.set(a.x,ground.height(a.x,a.z),a.z);if(a.kind==='human'){a.root.rotation.y=a.yaw;return}
 const h=a.root.userData.h as number,q=lie((x,z)=>ground.height(x,z),a.x,a.z,a.yaw,h,h*.35);a.root.rotation.set(q.x,a.yaw,q.z,'YXZ');
}
/** Greeted: it steps round to face the player, looks, then grazes. */
function greet(a:Agent,p:{x:number;z:number},dt:number){
 const off=Math.atan2(p.x-a.x,p.z-a.z)-a.yaw,left=Math.atan2(Math.sin(off),Math.cos(off));
 if(a.greeted===0&&Math.abs(left)>.2){a.yaw+=Math.sign(left)*Math.min(Math.abs(left),1.7*dt);a.face=a.yaw;play(a,'walk');return}
 if(a.greeted===0)play(a,'idle');a.greeted!+=dt;if(a.greeted!>1.6){a.greeted=null;play(a,'eat')}
}

/** At the end of a walk an animal grazes or rests. */
function arrive(a:Agent){a.state='pause';a.face=a.yaw;play(a,Math.random()<.55?'eat':Math.random()<.5?'idle2':'idle');a.wait=rand(5,14)}
