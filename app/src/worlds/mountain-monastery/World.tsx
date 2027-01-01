// The mountain monastery: a steep island in the mist, seven bends up to an old tree, and a bowl of water one carries without touching
// it. What one holds tightly spills. Everything that moves the player comes from the kit; see docs/design/new-worlds/1-mountain-monastery.md.
import {useCallback,useMemo,useState} from 'react';
import {type Mesh,type Object3D,type Sprite} from 'three';
import {startAct} from '../../avatar-pack/doing';
import {WorldView,type Build,type Look} from '../../world-kit/WorldView';
import {builtMaterials,glowing,paper,Pile} from './draw';
import {makeWorld} from './land';
import {chime,life} from './life';
import {banks,bloomAt,flowers,houses,mist,paths,rockSpots,terrain,things} from './scene';
import {growth,pines,summitTree} from './trees';
import {people} from './people';
import {boulders,lights,rockMaterial} from './look';
import {materials,time} from '../city/look';
import {falls,fireflies,heaven,lake,mirrored,ranges,windowLight} from './air';
import {goal,offerAt,start,use,type State} from './trial';

// The kit's own two lamps are put out: look.ts lights the mountain.
const look:Look={sky:'#c9d3e6',air:.0031,sun:{power:0},shade:{power:0}};
const menu=()=>(window as unknown as {__lemuriaMenu?:{say(t:string,ms?:number):void;hud():void}}).__lemuriaMenu;
const say=(t:string)=>menu()?.say(t,6500);

const build=(state:State,told:(line:string)=>void):Build=>(scene,{light,gl,walk})=>{
 const made:Object3D[]=[],add=<T extends Object3D>(o:T)=>{made.push(o);scene.add(o);return o},lamp=glowing(paper());
 const still=new Pile(light),lit=new Pile(light);paths(still,light);houses(still,lit);things(still,lit);
 const level=light?'low':'high',sunlight=lights(scene,gl,light);const mats=materials(level),petals=materials(level),crag=rockMaterial(level);
 const ground=add(terrain(crag,light));ground.receiveShadow=true;add(boulders(rockSpots(light?50:170),crag,light?0:2));const stone=builtMaterials(level);const built=add(still.mesh(stone));built.traverse(o=>{o.castShadow=o.receiveShadow=true});add(lit.mesh(lamp));pines(mats,light).forEach(add);growth(mats,light).forEach(add);const tree=summitTree(mats,petals,light);add(tree.group);add(heaven());add(ranges(light));lake().forEach(add);falls().forEach(add);windowLight().forEach(add);const flies=fireflies(light?24:60);add(flies.dots);
 // The island stands twice: once in the air and once in the water. A phone does without the second.
 if(!light){const solid:Mesh[]=[ground];built.traverse(o=>{if((o as Mesh).isMesh)solid.push(o as Mesh)});mirrored(solid).forEach(add)}
 const{sheets,map}=mist();sheets.forEach(add);const clouds=banks();add(clouds.all);const blooms=add(flowers()),move=life(add,stone,state,say,tree.bloom),folk=people(scene,light);
 // The first look goes up: the summit and its window are seen from the water.
 walk.camera.pitch=-.17;
 let t=0,drops=0,line='',breathed=0;
 return{
  tick:(dt,w)=>{t+=dt;sunlight.tick();time.value=t;flies.drift(t);move(dt,w);folk.update(dt,t,w.mover);
   for(;drops<state.flowers.length;drops++)bloomAt(blooms,drops,state.flowers[drops]);
   // The mist moves as somebody breathes, very slowly; more deeply once one has breathed with it.
   if(state.secret)breathed+=dt;const deep=state.secret&&breathed<24?3:1,air=Math.sin(t*6.283/11);
   sheets[1].position.y=1.5+air*.14*deep;sheets[0].position.y=.8+air*.08*deep;clouds.all.position.x=Math.sin(t*.03)*5;clouds.all.position.y=air*.3*deep;
   map.offset.set(t*.0016,t*.0007+air*.004*deep);
   const now=goal(state);if(now!==line){line=now;told(now)}},
  offer:()=>{const m=walk.mover;if(m.mode!=='ground')return null;const o=offerAt(state,m.x,m.y,m.z);
   return o&&{word:o.word,run:()=>{use(state,o.id);if(o.say)say(o.say);if(o.act)startAct(o.act);if(o.id==='fill'||o.id==='float')chime(196)}}},
  free:()=>{sunlight.free();folk.free();for(const o of made){scene.remove(o);o.traverse(c=>{const mesh=c as Mesh;if(mesh.isMesh){mesh.geometry.dispose();for(const q of[mesh.material].flat())q.dispose()}})}map.dispose();clouds.map.dispose();(clouds.all.children[0] as Sprite).material.dispose()}};
};

export default function World(){
 const[state]=useState(start),[line,setLine]=useState(()=>goal(state)),land=useMemo(()=>makeWorld(state),[state]);
 const told=useCallback((l:string)=>{setLine(l);window.setTimeout(()=>menu()?.hud())},[]),draw=useMemo(()=>build(state,told),[state,told]);
 return <WorldView name="Mountain monastery" line={line} land={land} build={draw} look={look}/>;
}
