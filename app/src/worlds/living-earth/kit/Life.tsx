// World life around Lemuria Village: a few villagers (the four humans, moved by the motion kit's idle / walk / talk /
// wave clips) and a few farm animals (Microsoft Rocketbox, MIT) walking navmesh paths from three-pathfinding. The navmesh is
// cut from the real ground (terrain.ts heights) minus every building footprint, house collider and tree trunk, so
// nobody walks through a wall, and every body is set on ground.height each frame, so nobody floats or sinks.
// Nothing loads until the player comes near the village; only bodies within NEAR metres are updated or drawn.
import {useEffect,useRef,type MutableRefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {AnimationMixer,Box3,Euler,Group,Mesh,MeshStandardMaterial,SkinnedMesh,Vector3,type AnimationAction,type AnimationClip,type Object3D,type Skeleton} from 'three';
import {GLTFLoader,type GLTF} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {Pathfinding} from 'three-pathfinding';
import {downloadStockAvatar} from '../../../avatar-pack/stock-avatars';
import {fetchLook} from '../../../avatar-pack/wardrobe';
import {KIT_PACE,loadKitClips} from '../../../avatar-pack/motion-kit';
import {inRect} from '../../residences/residence-walk';
import type {Solid} from '../movement';
import type {Near,Sim} from '../Play';
import {toLocal,type Ground} from '../terrain';
import type {House} from '../world-walk';
import {inGarden,inPlot} from '../interact';
import {navGeometry} from './navmesh';
import {quality} from './quality';
import {Horse,HORSE_FILE} from './horse';
import {lie,RIDE,rider} from './ride';

/** The navmesh square: centred on the village, 200 m across, a vertex every 2.5 m. Life wakes within WAKE m of it. */
const ZONE='village',CENTRE={x:10,z:-15},HALF=100,CELL=2.5,WAKE=170,NEAR=80;
type HumanId='aarav'|'ananya'|'feminine'|'masculine';
const HUMAN_SEX:Record<HumanId,'masculine'|'feminine'>={aarav:'masculine',ananya:'feminine',feminine:'feminine',masculine:'masculine'};
/** Animals: height in metres to the top of the ears or horns, and walking speed in m/s. Each file says its clip's own pace. */
const SPECIES={dog:{h:.85,speed:.85},cow:{h:1.48,speed:.7},horse:{h:2.02,speed:1.1},goat:{h:.92,speed:.65},donkey:{h:1.46,speed:.7}} as const;
type Species=keyof typeof SPECIES;
const CAST={high:{humans:['feminine','masculine','aarav','ananya','feminine','masculine'] as HumanId[],animals:['dog','cow','horse','goat','donkey','cow','goat'] as Species[]},
 low:{humans:['feminine','masculine','feminine'] as HumanId[],animals:['dog','cow','horse'] as Species[]}};
const WALK_PACE=KIT_PACE.walk!;// the kit's walk clip, m/s

type Agent={kind:'human'|'animal';root:Group;/** The posed body, and its own skeletons: kept here because the scene is emptied before the clean-up runs. */body:Object3D;skeletons:Skeleton[];mixer:AnimationMixer;acts:Partial<Record<'idle'|'walk'|'talk'|'wave'|'eat'|'idle2',AnimationAction>>;now:AnimationAction|null;
 x:number;z:number;yaw:number;face:number;speed:number;path:Vector3[];at:number;state:'walk'|'pause';wait:number;home:{x:number;z:number};range:number;near:boolean;waved:number;
 species?:Species;/** The horse to ride. */horse?:Horse;/** Seconds since the player greeted it; below zero it has not begun to eat. */greeted?:number|null};
type LifeReport={state:string;tris:number;groups:number;pois:number;agents:Agent[]};
declare global{interface Window{__life?:{/** For checks: sets an animal down here, standing. */put:(species:string,x:number,z:number)=>void;ground:(x:number,z:number)=>number;/** Each hoof of the ridden horse above the ground under it, in metres. */hooves:()=>number[];state:()=>string;screen:(i:number)=>Vector3|null;nav:()=>{tris:number;groups:number;pois:number};sample:()=>{kind:string;species?:string;yaw:number;bob?:number;x:number;y:number;z:number;ground:number;feet:number;state:string;clip:string;visible:boolean}[]}}}

/** three-pathfinding's typings say getRandomNode returns a Node; its code returns that node's centroid. */
const randomNear=(pf:Pathfinding,group:number,near:Vector3,range:number)=>pf.getRandomNode(ZONE,group,near,range) as unknown as Vector3;
const rand=(a:number,b:number)=>a+Math.random()*(b-a);
const turn=(from:number,to:number,k:number)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*k;
function play(a:Agent,name:keyof Agent['acts']){if(a.horse){if(name!=='walk')a.horse.rest=name==='eat'?'Eating':name==='idle2'?'Idle_2':'Idle';return}
 const next=a.acts[name]??a.acts.idle;if(!next||next===a.now)return;const t=a.kind==='animal'&&(next===a.acts.eat||a.now===a.acts.eat)?.9:.35;// a head goes down to graze slowly
 next.reset().setEffectiveWeight(1).fadeIn(t).play();a.now?.fadeOut(t);a.now=next}
const clipName=(a:Agent)=>a.horse?a.horse.clip:a.now?.getClip().name??'';
/** Body radius for keeping apart: a person, else the animal's size. */
const radius=(a:Agent)=>a.kind==='human'?.4:Math.max(.35,(a.root.userData.h as number??1)*.45);
/** Reynolds separation: a push away from every body nearer than both radii plus `gap`, strongest when touching. */
export function separation(x:number,z:number,r:number,others:readonly{x:number;z:number;r:number}[],gap=1){
 let px=0,pz=0;for(const o of others){const dx=x-o.x,dz=z-o.z,d=Math.hypot(dx,dz),reach=r+o.r+gap;if(d>=reach||d<1e-6)continue;const w=(reach-d)/reach;px+=dx/d*w;pz+=dz/d*w}
 return{x:px,z:pz};
}
/** The heading to walk: towards the waypoint, bent away from neighbours; head-on, it steps to the right instead of stalling. */
export function steer(dx:number,dz:number,push:{x:number;z:number}){
 const len=Math.hypot(dx,dz)||1,ux=dx/len,uz=dz/len,m=Math.hypot(push.x,push.z);if(m<1e-6)return{x:ux,z:uz};
 let vx=ux+push.x*1.6,vz=uz+push.z*1.6;if((push.x*ux+push.z*uz)/m<-.7){vx+=-uz*m;vz+=ux*m}// right of the path
 const l=Math.hypot(vx,vz);return l<1e-6?{x:-uz,z:ux}:{x:vx/l,z:vz/l};
}

async function loadHuman(id:HumanId):Promise<GLTF>{
 const file=id==='aarav'||id==='ananya'?await downloadStockAvatar(id):await fetchLook(id);
 const gltf=await new GLTFLoader().parseAsync(await file.arrayBuffer(),'');
 if(id==='aarav'||id==='ananya')gltf.scene.traverse(o=>{if(o instanceof Mesh)for(const m of[o.material].flat())if(m instanceof MeshStandardMaterial)m.metalness=0});
 return gltf;
}
/** The body at its rest pose, feet at the group's origin, `height` metres tall (as HumanModel prepares the player). */
function fitted(scene:Object3D,height:number,shadow:boolean){
 const inner=clone(scene);inner.updateMatrixWorld(true);// bones first, or a skinned mesh's box is measured on unposed bones
 const box=new Box3().setFromObject(inner),size=box.getSize(new Vector3()),s=height/size.y,c=box.getCenter(new Vector3());
 inner.scale.multiplyScalar(s);inner.position.set(-c.x*s,-box.min.y*s,-c.z*s);
 inner.traverse(o=>{if(o instanceof Mesh)o.castShadow=shadow});
 const root=new Group();root.add(inner);root.visible=false;return{root,inner};
}

export default function Life({ground,houses,solids,sim,shadow=false}:{ground:Ground;houses:MutableRefObject<House[]>;solids:MutableRefObject<(x:number,z:number)=>Solid[]>;sim:MutableRefObject<Sim>;shadow?:boolean}){
 const camera=useThree(s=>s.camera),holder=useRef<Group>(null),life=useRef<LifeReport>({state:'waiting',tris:0,groups:0,pois:0,agents:[]});
 const nav=useRef<{pf:Pathfinding;group:number;pois:Vector3[]}|null>(null),tmp=useRef({a:new Vector3(),b:new Vector3()}),free=useRef<(x:number,z:number)=>boolean>(()=>true);

 useEffect(()=>{
  let live=true,quietSince=0,lastHouses=-1,timer=0;const L=life.current,owned:GLTF[]=[];
  window.__life={hooves:()=>L.agents.find(a=>a.horse)?.horse!.hooves().map(v=>v.y-ground.height(v.x,v.z))??[],ground:(x,z)=>ground.height(x,z),put:(s,x,z)=>{const a=L.agents.find(q=>q.species===s);if(a){a.x=x;a.z=z;a.state='pause';a.wait=20;a.greeted=null;play(a,'idle')}},state:()=>L.state,screen:i=>{const a=L.agents[i];return a?new Vector3(a.x,a.root.position.y+1,a.z).project(camera):null},nav:()=>({tris:L.tris,groups:L.groups,pois:L.pois}),
   sample:()=>L.agents.map(a=>{
    // the lowest point of the skinned body as the clip poses it now: the soles / hooves
    let feet=Infinity;a.root.updateMatrixWorld(true);a.root.traverse(o=>{if(o instanceof SkinnedMesh){o.computeBoundingBox();feet=Math.min(feet,o.boundingBox!.clone().applyMatrix4(o.matrixWorld).min.y)}});
    return{kind:a.kind,species:a.species,yaw:a.yaw,bob:a.horse?.bob,x:a.x,y:a.root.position.y,z:a.z,ground:ground.height(a.x,a.z),feet,state:a.state,clip:clipName(a),visible:a.root.visible}})};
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
  const build=()=>{
   const t0=performance.now(),geo=navGeometry({cx:CENTRE.x,cz:CENTRE.z,half:HALF,cell:CELL,height:(x,z)=>ground.height(x,z),blocked});
   const pf=new Pathfinding(),zone=Pathfinding.createZone(geo);pf.setZoneData(ZONE,zone);
   // Places people go: in front of each building (towards the village square), the garden, the farm stand, the sanctuary.
   const spots=[...near.map(b=>{const dx=CENTRE.x-b.x,dz=CENTRE.z-b.z,l=Math.hypot(dx,dz)||1,r=Math.max(b.w,b.d)/2+5;return{x:b.x+dx/l*r,z:b.z+dz/l*r}}),
    {x:ground.world.grounds.garden.x,z:ground.world.grounds.garden.z+ground.world.grounds.garden.r+3},{x:ground.world.grounds.sanctuary.x,z:ground.world.grounds.sanctuary.z+ground.world.grounds.sanctuary.r+3},{x:CENTRE.x,z:CENTRE.z}];
   const count=new Map<number,number>(),groupOf=spots.map(s=>{const g=pf.getGroup(ZONE,new Vector3(s.x,ground.height(s.x,s.z),s.z));if(g!==null)count.set(g,(count.get(g)??0)+1);return g});
   const group=[...count.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]??0;
   const pois=spots.filter((_,i)=>groupOf[i]===group).map(s=>pf.getClosestNode(new Vector3(s.x,ground.height(s.x,s.z),s.z),ZONE,group).centroid.clone());
   nav.current={pf,group,pois};L.tris=geo.index!.count/3;L.groups=zone.groups.length;L.pois=pois.length;geo.dispose();
   console.info(`Life: navmesh ${L.tris} triangles, ${L.groups} groups, ${pois.length} places, ${Math.round(performance.now()-t0)} ms`);
  };
  const add=(kind:Agent['kind'],root:Group,mixer:AnimationMixer,acts:Agent['acts'],speed:number,home:{x:number;z:number},range:number)=>{
   const n=nav.current!,p=randomNear(n.pf,n.group,tmp.current.a.set(home.x,ground.height(home.x,home.z),home.z),range);
   const skeletons:Skeleton[]=[];root.traverse(o=>{if(o instanceof SkinnedMesh)skeletons.push(o.skeleton)});
   const a:Agent={kind,root,body:root.children[0],skeletons,mixer,acts,now:null,x:p.x,z:p.z,yaw:rand(-3,3),face:0,speed,path:[],at:0,state:'pause',wait:rand(.5,4),home,range,near:false,waved:-99};
   play(a,'idle');mixer.update(rand(0,3));holder.current?.add(root);L.agents.push(a);return a;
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
    if(s==='horse'&&ridden){const horse=new Horse(ridden,gltf.animations,shadow);horse.root.userData.h=RIDE.long;horse.root.visible=false;const a=add('animal',horse.root,horse.mixer,{},SPECIES.horse.speed,homeOf,far);a.species=s;a.horse=horse;continue}
    const sp=SPECIES[s],h=sp.h*rand(.93,1.05),{root,inner}=fitted(gltf.scene,h,shadow);root.userData.h=h;const mixer=new AnimationMixer(inner),clip=(n:string)=>{const c=gltf.animations.find(a=>a.name===n);return c?mixer.clipAction(c):undefined};
    const acts={idle:clip('Idle'),idle2:clip('Idle_2'),walk:clip('Walk'),eat:clip('Eating')};const own=gltf.asset.extras as{pace:number;height:number};if(acts.walk)acts.walk.timeScale=sp.speed/(own.pace*root.userData.h/own.height);// hooves keep step with the ground
    // the dog keeps to the village square; the grazing animals to the open ground round the garden
    add('animal',root,mixer,acts,sp.speed,homeOf,far).species=s;
   }
   L.state='villagers';
   const clips=new Map<HumanId,Promise<{gltf:GLTF;clips:Partial<Record<string,AnimationClip>>}>>();
   for(const id of cast.humans){
    if(!clips.has(id))clips.set(id,loadHuman(id).then(async gltf=>{owned.push(gltf);const probe=fitted(gltf.scene,1.8,false).inner;return{gltf,clips:await loadKitClips(probe,HUMAN_SEX[id],['idle','walk','talk','wave'],gltf.scene)}}));
    let got;try{got=await clips.get(id)!}catch(e){console.warn('Life: a villager could not load',e);continue}
    if(!live)return;
    const{root,inner}=fitted(got.gltf.scene,1.8*rand(.95,1.04),shadow),mixer=new AnimationMixer(inner),act=(n:string)=>got.clips[n]?mixer.clipAction(got.clips[n]!):undefined;
    const acts={idle:act('idle'),walk:act('walk'),talk:act('talk'),wave:act('wave')};if(acts.walk)acts.walk.timeScale=1.25/WALK_PACE;
    add('human',root,mixer,acts,1.25,CENTRE,60);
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
  return()=>{live=false;window.clearTimeout(timer);delete window.__life;s0.ride=s0.animal=null;
   const skeletons=new Set<Skeleton>();
   // Leaving the land, React has already taken every body out of its group by now: `root.children[0]` would be undefined.
   for(const a of L.agents){a.mixer.stopAllAction();a.mixer.uncacheRoot(a.body);for(const s of a.skeletons)skeletons.add(s);a.horse?.dispose();a.root.removeFromParent()}
   skeletons.forEach(s=>s.dispose());L.agents.length=0;
   for(const g of owned)g.scene.traverse(o=>{if(o instanceof Mesh){o.geometry.dispose();for(const m of[o.material].flat())m.dispose()}});
  };
 },[ground,houses,solids,sim,shadow,camera]);

 useFrame((_,raw)=>{
  const L=life.current,n=nav.current;if(!n||!L.agents.length)return;
  const dt=Math.min(raw,.1),S=sim.current,p=S.walker.body,ride=S.ride??null,{a:from,b:to}=tmp.current;
  const calm=S.arrived&&!S.walker.inside&&!ride;let best:Near|null=null,reach=Infinity;
  // who is near whom this frame: the visible bodies and the player
  const bodies=L.agents.map(a=>({x:a.x,z:a.z,r:radius(a),a}));bodies.push({x:p.x,z:p.z,r:.45,a:null as unknown as Agent});
  for(const a of L.agents){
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
   if(a.state==='walk'){
    // a villager about to walk into the player stops and waves instead
    if(a.kind==='human'&&d<1.8&&a.waved<0){a.state='pause';a.wait=rand(2,3.5);a.face=Math.atan2(p.x-a.x,p.z-a.z);a.waved=20;play(a,'wave')}
    else{
     const t=a.path[a.at],dx=t.x-a.x,dz=t.z-a.z,len=Math.hypot(dx,dz),step=a.speed*dt;
     const push=separation(a.x,a.z,radius(a),bodies.filter(b=>b.a!==a),1.2),h=steer(dx,dz,push);
     if(len<=step){a.x=t.x;a.z=t.z;if(++a.at>=a.path.length)arrive(a,L.agents,p)}
     else{const nx=a.x+h.x*step,nz=a.z+h.z*step;// a step that would leave the walkable ground keeps to the path
      if(free.current(nx,nz)){a.x=nx;a.z=nz}else{a.x+=dx/len*step;a.z+=dz/len*step}}
     if(len>.01)a.yaw=turn(a.yaw,Math.atan2(h.x,h.z),1-Math.exp(-8*dt));
    }
   }else{
    // standing: step aside a little when someone overlaps (the player walking through, a villager arriving)
    const push=separation(a.x,a.z,radius(a),bodies.filter(b=>b.a!==a),0);if(push.x||push.z){const nx=a.x+push.x*1.5*dt,nz=a.z+push.z*1.5*dt;if(free.current(nx,nz)){a.x=nx;a.z=nz}}
    if(a.greeted!=null){greet(a,p,dt)}else a.yaw=turn(a.yaw,a.face,1-Math.exp(-5*dt));a.wait-=dt;
    if(a.wait<=0){
     const goal=a.kind==='human'?n.pois[Math.floor(Math.random()*n.pois.length)]:a.home;
     const g=randomNear(n.pf,n.group,to.set(goal.x,ground.height(goal.x,goal.z),goal.z),a.kind==='human'?4:a.range);
     from.set(a.x,ground.height(a.x,a.z),a.z);
     let path=g&&n.pf.findPath(from,g,ZONE,n.group);
     // Left by its rider away from the paths, the horse grazes where it is instead of being set back on them.
     if(!path&&a.horse){a.wait=rand(8,14);play(a,'eat');continue}
     if(!path){const c=n.pf.getClosestNode(from,ZONE,n.group);if(c){a.x=c.centroid.x;a.z=c.centroid.z}path=g&&n.pf.findPath(c?c.centroid:from,g,ZONE,n.group)}
     if(path&&path.length){a.path=path;a.at=0;a.state='walk';play(a,'walk')}else a.wait=rand(1,3);
    }
   }
   stand(a,ground);if(a.horse){const gone=Math.hypot(a.x-x0,a.z-z0);a.horse.hold(null);a.horse.move(gone,a.state==='walk'?a.speed:0,dt)}else a.mixer.update(dt);
   const me=bodies.find(b=>b.a===a);if(me){me.x=a.x;me.z=a.z}
  }
  S.animal=best;
 });
 return<group ref={holder}/>;
}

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

/** At the end of a walk: talk with a villager standing near, wave at the player close by, else rest (animals graze). */
function arrive(a:Agent,all:readonly Agent[],p:{x:number;z:number}){
 a.state='pause';a.wait=rand(3,9);a.face=a.yaw;
 if(a.kind==='animal'){play(a,Math.random()<.55?'eat':Math.random()<.5?'idle2':'idle');a.wait=rand(5,14);return}
 const mate=all.find(o=>o!==a&&o.kind==='human'&&o.state==='pause'&&Math.hypot(o.x-a.x,o.z-a.z)<5);
 if(mate){a.face=Math.atan2(mate.x-a.x,mate.z-a.z);mate.face=a.face+Math.PI;mate.wait=Math.max(mate.wait,a.wait=rand(6,11));play(a,'talk');play(mate,'talk');return}
 if(Math.hypot(p.x-a.x,p.z-a.z)<9&&a.waved<0){a.face=Math.atan2(p.x-a.x,p.z-a.z);a.waved=20;a.wait=rand(2.5,4);play(a,'wave');return}
 play(a,'idle');
}
