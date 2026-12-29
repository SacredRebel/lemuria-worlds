// The one small thing each keeper asks for. A task says where to go next, what the hand can do here, and when it is done. What is
// done of a longer one is kept (open-doors.ts), so nobody begins again.
import {AdditiveBlending,Group,Mesh,MeshBasicMaterial,MeshLambertMaterial,RingGeometry,SphereGeometry,Sprite,SpriteMaterial,CylinderGeometry,Vector3,type Object3D} from 'three';
import {campaignKey,updateCampaign,readCampaign} from '../../game/sanctuary-campaign';
import type {PlotId} from '../../game/garden-challenge';
import type {Mover} from '../../movement/index.mjs';
import {puff} from './look';
import {beds,ground,seedOf,terrain,type P2} from './plan';
import type {Soul} from './people';

export type Offer={word:string;icon:string;run:()=>void};
export type Ctx={me:Mover;scene:Object3D;keeper:Soul;scope:string;still:()=>boolean;/** The player does something, facing `at`; walking off before the end leaves it undone. */act:(id:string,o:{tool?:string;seconds:number;at?:P2;then?:()=>void;hold?:boolean})=>void;/** Bits of this task done on an earlier day. */part:number;keep:(bits:number)=>void;done:()=>void;say:(text:string)=>void};
export type Task={goal:()=>{icon:string;name:string;line:string};/** Where to go next, for the compass and the guide. */target:()=>P2|null;offer:()=>Offer|null;tick:(dt:number)=>void;dispose:()=>void;/** Something to be seen now: the view comes round to it. */look?:()=>P2|null;/** The keeper walks along to here. */along?:P2&{yaw:number}};

// ---- a place on the ground that asks to be stood on: a golden ring and a breath of light ----------------------------------------------
const ringShape=new RingGeometry(.52,.6,48),ringMat=()=>new MeshBasicMaterial({color:'#ffd98a',transparent:true,opacity:.85,depthWrite:false,fog:false,toneMapped:false});
export class Beacon{
 readonly group=new Group();private ring:Mesh;private glow:Sprite;private t=0;private k=0;on=false;
 constructor(parent:Object3D,public at:P2&{y?:number},colour='#ffe0a0',private size=1){
  this.ring=new Mesh(ringShape,ringMat());this.ring.rotation.x=-Math.PI/2;this.ring.renderOrder=5;(this.ring.material as MeshBasicMaterial).color.set(colour);
  this.glow=new Sprite(new SpriteMaterial({map:puff(),color:colour,transparent:true,opacity:.5,depthWrite:false,blending:AdditiveBlending,fog:false}));this.glow.renderOrder=6;this.glow.position.y=.9;this.glow.scale.set(.9*size,2.8*size,1);
  this.group.add(this.ring,this.glow);this.move(at);parent.add(this.group);this.group.visible=false}
 move(at:P2&{y?:number}){this.at=at;this.group.position.set(at.x,(at.y??ground(at.x,at.z,6))+.03,at.z)}
 tick(dt:number,still=false){this.k+=((this.on?1:0)-this.k)*(1-Math.exp(-5*dt));this.group.visible=this.k>.02;if(!this.group.visible)return;this.t+=still?0:dt;const p=.5+.5*Math.sin(this.t*2.2);this.ring.scale.setScalar(this.size*(1+.10*p));(this.ring.material as MeshBasicMaterial).opacity=this.k*(.55+.35*p);this.glow.material.opacity=this.k*(.28+.14*p)}
 dispose(){this.group.removeFromParent();(this.ring.material as MeshBasicMaterial).dispose();this.glow.material.dispose()}
}

// ---- a flower that comes up ------------------------------------------------------------------------------------------------------------
const ball=new SphereGeometry(1,14,10),stalk=new CylinderGeometry(.012,.017,1,7);
class Flower{
 readonly group=new Group();private stem=new Group();private head=new Group();private petals:Mesh[]=[];private leaves:Mesh[]=[];private mats:MeshLambertMaterial[];k=0;want=0;
 constructor(parent:Object3D,at:P2,y:number){
  const green=new MeshLambertMaterial({color:'#6fa04a'}),rose=new MeshLambertMaterial({color:'#f2a3b8',emissive:'#5b1f33'}),gold=new MeshLambertMaterial({color:'#ffd36a',emissive:'#6b4a10'}),earth=new MeshLambertMaterial({color:'#5a3d28'});this.mats=[green,rose,gold,earth];
  const mound=new Mesh(ball,earth);mound.scale.set(.17,.06,.17);this.group.add(mound);const s=new Mesh(stalk,green);s.position.y=.5;this.stem.add(s);
  for(let i=0;i<4;i++){const l=new Mesh(ball,green),a=i*2.4;l.scale.set(.05,.012,.13);l.position.set(Math.sin(a)*.10,.16+i*.13,Math.cos(a)*.10);l.rotation.set(-.55,a,0,'YXZ');this.stem.add(l);this.leaves.push(l)}
  for(let i=0;i<10;i++){const p=new Mesh(ball,rose);p.scale.set(.045,.014,.088);this.head.add(p);this.petals.push(p)}const c=new Mesh(ball,gold);c.scale.set(.045,.03,.045);this.head.add(c);this.head.position.y=1;this.stem.add(this.head);this.group.add(this.stem);
  this.group.position.set(at.x,y,at.z);this.group.scale.setScalar(1.35);this.group.traverse(o=>{if((o as Mesh).isMesh)o.castShadow=true});parent.add(this.group);this.tick(0)}
 tick(dt:number){this.k+=Math.max(-dt*.4,Math.min(dt*.42,this.want-this.k));const k=this.k,up=Math.max(.02,Math.min(1,k*1.25)),open=Math.max(0,Math.min(1,(k-.55)/.45)),e=open*open*(3-2*open);this.stem.visible=k>.01;this.stem.scale.set(.5+.5*up,.72*up,.5+.5*up);this.head.scale.set(.4+.6*e,(.4+.6*e)/Math.max(.3,up*.72),.4+.6*e);
  this.petals.forEach((p,i)=>{const a=i/10*Math.PI*2+(i%2)*.1,lift=(1-e)*1.25+.18+(i%2)*.16;p.position.set(Math.sin(a)*.075*(.35+.65*e),.02+.07*Math.sin(lift),Math.cos(a)*.075*(.35+.65*e));p.rotation.set(-lift,a,0,'YXZ')})}
 dispose(){this.group.removeFromParent();this.mats.forEach(m=>m.dispose())}
}
/** Drops from the can. */
class Drops{
 private list:{m:Mesh;v:Vector3;t:number}[]=[];private mat=new MeshBasicMaterial({color:'#cfefff',transparent:true,opacity:.8,fog:false});private owe=0;pour=0;
 constructor(private parent:Object3D,private from:()=>Vector3,private to:P2&{y:number}){}
 tick(dt:number){if(this.pour>0){this.pour-=dt;this.owe+=dt*46;while(this.owe>1&&this.list.length<60){this.owe--;const m=new Mesh(ball,this.mat);m.scale.set(.008,.02,.008);m.position.copy(this.from());const fly=.42,v=new Vector3((this.to.x-m.position.x+(Math.random()-.5)*.22)/fly,0,(this.to.z-m.position.z+(Math.random()-.5)*.22)/fly);v.y=(this.to.y-m.position.y+4.9*fly*fly)/fly;this.parent.add(m);this.list.push({m,v,t:0})}}
  this.list=this.list.filter(d=>{d.t+=dt;d.v.y-=9.8*dt;d.m.position.addScaledVector(d.v,dt);if(d.m.position.y<this.to.y||d.t>1){d.m.removeFromParent();return false}return true})}
 dispose(){for(const d of this.list)d.m.removeFromParent();this.mat.dispose()}
}

// ---- Living Earth: a seed in the garden, and water --------------------------------------------------------------------------------------
const PLOTS:PlotId[]=['north','middle','south'];
function garden(c:Ctx):Task{
 // The first of the three beds that is still waiting; whoever planted all three long ago plants one more among them.
 const key=campaignKey(c.scope),state=(()=>{try{return readCampaign(key).garden}catch{return null}})(),i=Math.max(0,PLOTS.findIndex(p=>(state?.[p]??0)<2)),b=beds[i],{side,stand,...own}=seedOf(b),y=terrain(b.x,b.z)+.27,spot={x:own.x,z:own.z,y};
 const raise=(to:1|2)=>{updateCampaign(key,k=>({...k,garden:{...k.garden,[PLOTS[i]]:Math.max(k.garden[PLOTS[i]],to) as 0|1|2}}))};
 const mark=new Beacon(c.scene,stand),flower=new Flower(c.scene,spot,y),drops=new Drops(c.scene,()=>{const m=c.me;return new Vector3(m.x+Math.sin(m.yaw)*.55,m.y+.92,m.z+Math.cos(m.yaw)*.55)},spot);let step:0|1|2|3=0,busy=false,t=0;flower.group.visible=false;
 return{along:{x:stand.x+1.9,z:stand.z+side*.5,yaw:Math.atan2(spot.x-stand.x-1.9,spot.z-stand.z)},
  goal:()=>step===0?{icon:'leaf',name:'Plant a seed',line:'In the living gardens, by the golden ring'}:step===1?{icon:'water',name:'Water the seed',line:'It has everything else'}:{icon:'leaf',name:'It is growing',line:'Watch it come up'},
  target:()=>step<2?stand:null,look:()=>step>=2?spot:null,
  offer:()=>busy||step>1||Math.hypot(c.me.x-stand.x,c.me.z-stand.z)>1.5?null:step===0?{word:'Plant the seed',icon:'leaf',run:()=>{busy=true;c.act('farm-plantseed',{seconds:2.8,at:spot,then:()=>{busy=false;step=1;flower.group.visible=true;raise(1);c.say('Now some water.')}})}}:{word:'Water it',icon:'water',run:()=>{busy=true;t=0;c.act('farm-watering',{tool:'can',seconds:3.8,at:spot,then:()=>{busy=false;step=2;flower.want=1;raise(2);t=0}});drops.pour=2.4}},
  tick(dt){mark.on=step<2&&!busy;mark.tick(dt,c.still());drops.tick(dt);flower.tick(dt);if(step===2){t+=dt;if(flower.k>.97&&t>1){step=3;c.done()}}},
  dispose(){mark.dispose();drops.dispose();window.setTimeout(()=>flower.dispose(),60000)}};
}
export const tasks:Record<string,(c:Ctx)=>Task>={'living-earth':garden};
