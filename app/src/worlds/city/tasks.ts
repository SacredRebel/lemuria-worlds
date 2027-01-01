// The one small thing each keeper asks for. A task says where to go next, what the hand can do here, and when it is done. What is
// done of a longer one is kept (open-doors.ts), so nobody begins again.
import {AdditiveBlending,Color,Group,Mesh,MeshBasicMaterial,MeshLambertMaterial,RingGeometry,SphereGeometry,Sprite,SpriteMaterial,CylinderGeometry,TorusGeometry,CircleGeometry,CanvasTexture,BoxGeometry,OctahedronGeometry,SRGBColorSpace,Vector3,type Object3D} from 'three';
import {campaignKey,updateCampaign,readCampaign} from '../../game/sanctuary-campaign';
import type {PlotId} from '../../game/garden-challenge';
import type {Mover} from '../../movement/index.mjs';
import {puff} from './look';
import {beds,DREAM,FLOWER,ground,LANTERNS,MASON,seedOf,SIGNS,terrain,TERRACE,doorOf,type P2} from './plan';
import {archStone,ARCHSTONES,wedge} from './stones';
import type {Soul} from './people';

export type Offer={word:string;icon:string;run:()=>void};
export type Hold={/** Something in both arms while one walks; null puts it away. */carry:(tool:string|null)=>void;/** Sits or stands in something until it is let go; a step of one's own ends it. */rest:(id:string|null,at?:P2)=>void;resting:()=>boolean;/** Rides away on the horse or the eagle. */ride:(what:'horse'|'eagle',o:{home:P2&{yaw:number};each:(at:{x:number;y:number;z:number})=>void})=>void;riding:()=>boolean;/** From the saddle, wherever that is now. */down:()=>void};
export type Ctx=Hold&{me:Mover;scene:Object3D;keeper:Soul;scope:string;still:()=>boolean;/** The player does something, facing `at`; walking off before the end leaves it undone. */act:(id:string,o:{tool?:string;seconds:number;at?:P2;then?:()=>void;hold?:boolean})=>void;/** Bits of this task done on an earlier day. */part:number;keep:(bits:number)=>void;done:()=>void;say:(text:string)=>void};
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

// ---- small helpers for the others ------------------------------------------------------------------------------------------------------
const near=(a:P2,b:P2)=>Math.hypot(a.x-b.x,a.z-b.z),glow=(colour:string,size:number,opacity=.8)=>{const s=new Sprite(new SpriteMaterial({map:puff(),color:colour,transparent:true,opacity,depthWrite:false,blending:AdditiveBlending,fog:false}));s.scale.setScalar(size);s.renderOrder=6;return s};
const bits=(n:number)=>{let c=0;for(;n;n>>=1)c+=n&1;return c};
const ahead=(id:string,far:number,beside=0)=>{const d=doorOf(id)!;return{x:d.x+Math.sin(d.yaw)*far+Math.cos(d.yaw)*beside,z:d.z+Math.cos(d.yaw)*far-Math.sin(d.yaw)*beside}};

// ---- Residences: the lanterns of Cedar Lane ----------------------------------------------------------------------------------------------
const bulb=new SphereGeometry(.085,12,10);
function lanterns(c:Ctx):Task{
 let lit=c.part,busy=false;const made=LANTERNS.map(p=>{const y=terrain(p.x,p.z)+1.66,g=new Group(),m=new Mesh(bulb,new MeshBasicMaterial({color:'#6b5a3c',fog:false,toneMapped:false})),s=glow('#ffc56b',1.5,0);m.scale.y=1.35;g.position.set(p.x,y,p.z);g.add(m,s);c.scene.add(g);return{g,m,s,k:0}}),mark=new Beacon(c.scene,LANTERNS[0],'#ffd08a');
 const all=(1<<LANTERNS.length)-1,left=()=>LANTERNS.map((p,i)=>({p,i})).filter(o=>!(lit>>o.i&1)).sort((a,b)=>near(a.p,c.me)-near(b.p,c.me));
 return{goal:()=>({icon:'sun',name:'Light the lanterns',line:`${bits(lit)} of 6 along Cedar Lane`}),target:()=>left()[0]?.p??null,
  offer:()=>{const n=left()[0];return busy||!n||near(n.p,c.me)>1.5?null:{word:'Light the lantern',icon:'sun',run:()=>{busy=true;c.act('interact',{seconds:1.1,at:n.p,then:()=>{busy=false;lit|=1<<n.i;c.keep(lit);if(lit===all)c.done()}})}}},
  tick(dt){const n=left()[0];mark.on=!!n&&!busy;if(n)mark.move(n.p);mark.tick(dt,c.still());made.forEach((l,i)=>{l.k+=((lit>>i&1)-l.k)*(1-Math.exp(-4*dt));l.s.material.opacity=.75*l.k;(l.m.material as MeshBasicMaterial).color.set('#6b5a3c').lerp(WARM,l.k)})},
  dispose(){mark.dispose();window.setTimeout(()=>made.forEach(l=>{l.g.removeFromParent();(l.m.material as MeshBasicMaterial).dispose();l.s.material.dispose()}),lit===all?600000:0)}};
}
const WARM=new Color('#fff0c4');

// ---- Seven Worlds: seven signs ------------------------------------------------------------------------------------------------------------
const TINT=['#8fd18a','#7cc8e6','#f2c26b','#c79bff','#5fd3b4','#e9a06c','#ecd08f'],hoop=new TorusGeometry(.13,.016,8,28);
function signs(c:Ctx):Task{
 let got=c.part,t=0;const high=(p:typeof SIGNS[number])=>(p.y<0?terrain(p.x,p.z):p.y)+1.12,made=SIGNS.map((p,i)=>{const g=new Group(),m=new MeshBasicMaterial({color:TINT[i],fog:false,toneMapped:false}),s=glow(TINT[i],1.1,.5);for(let k=0;k<3;k++){const o=new Mesh(hoop,m);o.position.set(.075*Math.sin(k*2.094),.075*Math.cos(k*2.094),0);g.add(o)}g.add(s);g.position.set(p.x,high(p),p.z);c.scene.add(g);return{g,m,s,k:1}});
 return{goal:()=>({icon:'compass',name:'Find the seven signs',line:`${bits(got)} of 7 found`}),
  target:()=>SIGNS.filter((_,i)=>!(got>>i&1)).sort((a,b)=>near(a,c.me)-near(b,c.me))[0]??null,offer:()=>null,
  tick(dt){t+=c.still()?0:dt;SIGNS.forEach((p,i)=>{const o=made[i],have=got>>i&1;if(!have&&near(p,c.me)<1.5&&Math.abs(high(p)-c.me.y-1)<1.4){got|=1<<i;c.keep(got);const n=bits(got);c.say(n<7?`${n} of seven.`:'All seven!');if(n===7)c.done()}
    o.k+=((have?0:1)-o.k)*(1-Math.exp(-(have?2.4:6)*dt));o.g.visible=o.k>.02;o.g.scale.setScalar(have?1+2.2*(1-o.k):1);o.g.rotation.y=t*.9+i;o.g.position.y=high(p)+Math.sin(t*1.6+i)*.05+(have?(1-o.k)*1.1:0);o.s.material.opacity=.5*o.k;o.m.transparent=!!have;o.m.opacity=o.k})},
  dispose(){for(const o of made){o.g.removeFromParent();o.m.dispose();o.s.material.dispose()}}};
}

// ---- Masterworks: the last three stones of an arch ----------------------------------------------------------------------------------------
function stones(c:Ctx):Task{
 const shape=wedge().geometry(),mat=new MeshLambertMaterial({color:'#efe3ca'}),y=terrain(MASON.x,MASON.z),at=[4,6,5].map(i=>{const s=archStone(i),n=Math.sin(MASON.yaw),o=Math.cos(MASON.yaw);return{x:MASON.x+o*s.x,y:y+s.y,z:MASON.z-n*s.x,turn:s.turn}});void ARCHSTONES;void TERRACE;
 let set=c.part,carrying=-1,busy=false;const made=MASON.stones.map((p,i)=>{const m=new Mesh(shape,mat);m.castShadow=m.receiveShadow=true;m.position.set(p.x,terrain(p.x,p.z)+.16,p.z);m.rotation.set(1.2,i*2.1,.1);c.scene.add(m);return m}),place=(i:number)=>{const m=made[i],a=at[bitsBelow(set,i)];m.visible=true;m.position.set(a.x,a.y,a.z);m.rotation.set(0,MASON.yaw,0);m.rotateZ(-a.turn)};
 // Which gap comes next is a matter of how many are set already, not of which stone is brought.
 function bitsBelow(_:number,i:number){return order.indexOf(i)}const order=[0,1,2].filter(i=>set>>i&1);order.forEach(place);
 const foot={x:MASON.x+Math.sin(MASON.yaw)*1.05,z:MASON.z+Math.cos(MASON.yaw)*1.05},mark=new Beacon(c.scene,foot),left=()=>MASON.stones.map((p,i)=>({p,i})).filter(o=>!(set>>o.i&1)&&o.i!==carrying).sort((a,b)=>near(a.p,c.me)-near(b.p,c.me))[0];
 return{goal:()=>carrying>=0?{icon:'build',name:'Bring it to the arch',line:`${bits(set)} of 3 stones set`}:{icon:'build',name:'Bring the stones',line:`${bits(set)} of 3 set, they lie in the grass`},target:()=>carrying>=0?foot:left()?.p??null,
  offer:()=>{if(busy)return null;if(carrying>=0)return near(foot,c.me)>1.5?null:{word:'Set the stone',icon:'build',run:()=>{busy=true;c.carry(null);c.act('act-lift-box',{tool:'stone',seconds:1.1,at:MASON,then:()=>{busy=false;const i=carrying;carrying=-1;set|=1<<i;order.push(i);place(i);c.keep(set);if(bits(set)===3)c.done()}})}};
   const n=left();return!n||near(n.p,c.me)>1.5?null:{word:'Lift the stone',icon:'hand',run:()=>{busy=true;c.act('act-pick-low',{seconds:1.7,at:n.p,then:()=>{busy=false;carrying=n.i;made[n.i].visible=false;c.carry('stone')}})}}},
  tick(dt){const p=carrying>=0?foot:left()?.p;mark.on=!!p&&!busy;if(p)mark.move(p);mark.tick(dt,c.still())},
  dispose(){mark.dispose();c.carry(null);if(bits(set)<3){for(const m of made)m.removeFromParent();shape.dispose();mat.dispose()}}};
}

// ---- Sacred: the flower of life in the floor -----------------------------------------------------------------------------------------------
let lines:CanvasTexture|null=null;const flowerPicture=()=>{if(lines)return lines;const n=1024,e=document.createElement('canvas');e.width=e.height=n;const g=e.getContext('2d')!,k=n/6.3,R=FLOWER.r*k;g.strokeStyle='#fff';g.lineWidth=5;const ring=(x:number,y:number,r:number)=>{g.beginPath();g.arc(n/2+x*R,n/2+y*R,r*R,0,Math.PI*2);g.stroke()};ring(0,0,1);for(let i=0;i<6;i++){const a=i*Math.PI/3;ring(Math.sin(a),Math.cos(a),1)}ring(0,0,2);ring(0,0,2.06);lines=new CanvasTexture(e);lines.colorSpace=SRGBColorSpace;lines.anisotropy=8;return lines};
function flower(c:Ctx):Task{
 const y=terrain(FLOWER.x,FLOWER.z)+.045,petals:P2[]=[{x:FLOWER.x,z:FLOWER.z},...Array.from({length:6},(_,i)=>({x:FLOWER.x+Math.sin(i*Math.PI/3)*FLOWER.r,z:FLOWER.z+Math.cos(i*Math.PI/3)*FLOWER.r}))],plan=new Mesh(new CircleGeometry(3.15,56),new MeshBasicMaterial({map:flowerPicture(),color:'#ffdc94',transparent:true,opacity:.6,depthWrite:false,blending:AdditiveBlending,fog:false}));plan.rotation.x=-Math.PI/2;plan.position.set(FLOWER.x,y,FLOWER.z);plan.renderOrder=4;c.scene.add(plan);
 const lights=petals.map((p,i)=>{const m=new Mesh(new CircleGeometry(FLOWER.r*.93,40),new MeshBasicMaterial({color:['#fff4d8','#d9a7e8','#b49cff','#8f9cf0','#7cc8e6','#8fd1a8','#f0b9c8'][i],transparent:true,opacity:0,depthWrite:false,blending:AdditiveBlending,fog:false}));m.rotation.x=-Math.PI/2;m.position.set(p.x,y+.004+i*.002,p.z);m.renderOrder=4;c.scene.add(m);return m}),mark=new Beacon(c.scene,petals[0],'#ffe6b0',.8);let at=0,t=0;
 return{goal:()=>({icon:'sacred',name:'Walk the flower',line:at?`${at} of 7 petals`:'Begin in the middle'}),target:()=>petals[at]??null,offer:()=>null,
  tick(dt){t+=dt;if(at<7&&near(petals[at],c.me)<.62){at++;if(at===7)c.done()}mark.on=at<7;if(at<7)mark.move(petals[at]);mark.tick(dt,c.still());lights.forEach((l,i)=>{const m=l.material as MeshBasicMaterial;m.opacity+=((i<at?.30+(at===7?.16+.08*Math.sin(t*2+i):0):0)-m.opacity)*(1-Math.exp(-5*dt))});(plan.material as MeshBasicMaterial).opacity=.55+.05*at},
  dispose(){mark.dispose();window.setTimeout(()=>{plan.removeFromParent();plan.geometry.dispose();(plan.material as MeshBasicMaterial).dispose();for(const l of lights){l.removeFromParent();l.geometry.dispose();(l.material as MeshBasicMaterial).dispose()}},at===7?12000:0)}};
}

// ---- Lyra: four slow movements, done together -----------------------------------------------------------------------------------------------
const MOVES:[string,number,string][]=[['act-tai-chi',6.5,'The river'],['act-yoga-triangle',6,'The far star'],['act-stand1',6,'The heron'],['act-formal_bow',2.7,'The greeting']];
function movements(c:Ctx):Task{
 const spot=ahead('lyra',8.2,1.85),mark=new Beacon(c.scene,spot,'#ffe0a0'),light=glow('#ffd98a',2.4,0);light.position.set(spot.x,ground(spot.x,spot.z,4)+1.1,spot.z);c.scene.add(light);let at=0,busy=false,k=0;
 return{goal:()=>({icon:'dance',name:at<4?MOVES[at][2]:'Four movements',line:`${at} of 4, slowly, with Sol`}),target:()=>near(spot,c.me)>1.6?spot:null,
  offer:()=>busy||at>3||near(spot,c.me)>1.6?null:{word:at?'Follow the next one':'Follow the first movement',icon:'dance',run:()=>{busy=true;const[id,s]=MOVES[at];c.keeper.do(id,{seconds:s+.4});window.setTimeout(()=>c.act(id,{seconds:s,at:c.keeper.at,then:()=>{busy=false;at++;k=1;if(at===4)c.done();else c.say(['Yes. And the next.','You have it. One more.','And now we greet.'][at-1])}}),350)}},
  tick(dt){mark.on=!busy&&at<4;mark.tick(dt,c.still());k=Math.max(0,k-dt*.6);light.material.opacity=.7*k},dispose(){mark.dispose();light.removeFromParent();light.material.dispose()}};
}

// ---- The Infinite Dream: four breaths by the pool --------------------------------------------------------------------------------------------
function breaths(c:Ctx):Task{
 const y=terrain(DREAM.x,DREAM.z),seat={x:DREAM.x+Math.sin(.6)*(DREAM.r+.85),z:DREAM.z+Math.cos(.6)*(DREAM.r+.85)},mark=new Beacon(c.scene,seat,'#e3ccff'),pool=new Mesh(new CircleGeometry(DREAM.r-.1,40),new MeshBasicMaterial({color:'#c79bff',transparent:true,opacity:.25,depthWrite:false,fog:false,blending:AdditiveBlending})),light=glow('#d8b8ff',2.4,.3),moths=Array.from({length:14},(_,i)=>{const s=glow(['#ffffff','#e9d2ff','#bfe6ff'][i%3],.16,.9);c.scene.add(s);return s});pool.rotation.x=-Math.PI/2;pool.position.set(DREAM.x,y+.30,DREAM.z);light.position.set(DREAM.x,y+1,DREAM.z);c.scene.add(pool,light);
 let sat=false,done=0,phase=0,t=0,b=0;const LONG=5.2;
 return{goal:()=>sat?{icon:'heart',name:'Breathe with the light',line:`${done} of 4 breaths`}:{icon:'sit',name:'Sit by the pool',line:'Close to the door of the Infinite Dream'},target:()=>sat?null:seat,look:()=>sat?DREAM:null,
  offer:()=>!sat?near(seat,c.me)>1.4?null:{word:'Sit down',icon:'sit',run:()=>{sat=true;c.rest('meditate',DREAM)}}:phase>0||done>3?null:{word:done?'Breathe in again':'Breathe in',icon:'heart',run:()=>{phase=LONG}},
  tick(dt){t+=c.still()?dt*.2:dt;if(sat&&!c.resting()&&done<4){sat=false;phase=0}mark.on=!sat;mark.tick(dt,c.still());
   if(phase>0){phase=Math.max(0,phase-dt);if(!phase){done++;if(done===4){c.done();window.setTimeout(()=>c.rest(null),2600)}}}const u=phase>0?1-phase/LONG:0,w=phase>0?Math.sin(Math.min(1,u*1.0)*Math.PI):0;b+=(w-b)*(1-Math.exp(-4*dt));
   (pool.material as MeshBasicMaterial).opacity=.14+.10*done/4+.24*b;light.material.opacity=.10+.05*done+.22*b;light.scale.setScalar(2.2+3.4*b+done*.35);moths.forEach((s,i)=>{const a=i*2.4+t*(.25+i%3*.07),r=(1.5-.9*b)*(.4+(i*.37%1));s.position.set(DREAM.x+Math.sin(a)*r,y+.45+b*1.5*(.3+(i*.61%1))+.1*Math.sin(t+i*2),DREAM.z+Math.cos(a)*r);s.material.opacity=.25+.6*b+.08*done})},
  dispose(){mark.dispose();window.setTimeout(()=>{for(const o of[pool,light,...moths])o.removeFromParent();pool.geometry.dispose();(pool.material as MeshBasicMaterial).dispose();light.material.dispose();for(const s of moths)s.material.dispose()},done>3?9000:0)}};
}

// ---- Black Mountain: once round on the horse ----------------------------------------------------------------------------------------------------
export const HORSE={...ahead('black-mountain',7.6,-2.6),yaw:doorOf('black-mountain')!.yaw+1.2};
function round(c:Ctx):Task{
 // Eight places on the ring path; whichever way one rides, all of them are passed.
 const from=63.3,spots=Array.from({length:8},(_,i)=>{const a=(from+45*(i+1))*Math.PI/180;return{x:-49.6*Math.sin(a),z:49.6*Math.cos(a)}}),marks=spots.map(p=>new Beacon(c.scene,p,'#ffcf8a',2.2));let got=0;
 const next=()=>spots.map((p,i)=>({p,i})).filter(o=>!(got>>o.i&1)).sort((a,b)=>near(a.p,c.me)-near(b.p,c.me))[0];
 return{goal:()=>!c.riding()&&got<255?{icon:'horse',name:'Get on the horse',line:'She waits beside the door'}:{icon:'horse',name:'Once round the ring',line:`${bits(got)} of 8 lights`},target:()=>c.riding()?next()?.p??null:HORSE,
  offer:()=>c.riding()||near(HORSE,c.me)>2.3?null:{word:'Get on the horse',icon:'horse',run:()=>c.ride('horse',{home:HORSE,each:p=>{spots.forEach((s,i)=>{if(!(got>>i&1)&&near(s,p)<4.6){got|=1<<i;if(got===255)c.done()}})}})},
  tick(dt){marks.forEach((m,i)=>{m.on=c.riding()&&!(got>>i&1);m.tick(dt,c.still())})},dispose(){marks.forEach(m=>m.dispose())}};
}

// ---- Skysea: through three rings round the crystal ------------------------------------------------------------------------------------------------
export const EAGLE={...ahead('skysea',9.5,-3.4),yaw:doorOf('skysea')!.yaw};
export const HOOPS=[[-24,17,14],[6,25,-25],[25,20,12]] as const;
function rings(c:Ctx):Task{
 const shape=new TorusGeometry(4.2,.16,10,56),made=HOOPS.map((r,i)=>{const n=HOOPS[(i+1)%3],p=HOOPS[(i+2)%3],m=new Mesh(shape,new MeshBasicMaterial({color:'#ffd98a',fog:false,toneMapped:false,transparent:true})),s=glow('#ffe3a8',9,.35);m.position.set(r[0],r[1],r[2]);m.rotation.y=Math.atan2(n[0]-p[0],n[2]-p[2]);s.position.copy(m.position);c.scene.add(m,s);return{m,s,k:1}});let got=0,t=0;
 const next=()=>HOOPS.map((r,i)=>({x:r[0],y:r[1],z:r[2],i})).filter(o=>!(got>>o.i&1)).sort((a,b)=>near(a,c.me)-near(b,c.me))[0];
 return{goal:()=>!c.riding()?{icon:'wing',name:'Get on the eagle',line:'It sits in front of the door'}:{icon:'wing',name:'Through the three rings',line:`${bits(got)} of 3`},target:()=>c.riding()?next()??null:EAGLE,
  offer:()=>c.riding()||near(EAGLE,c.me)>3.2?null:{word:'Fly',icon:'wing',run:()=>c.ride('eagle',{home:EAGLE,each:p=>{HOOPS.forEach((r,i)=>{if(!(got>>i&1)&&Math.hypot(p.x-r[0],p.y+1.2-r[1],p.z-r[2])<5.6){got|=1<<i;c.say(['The first!','And another.','That was all three.'][bits(got)-1]);if(got===7){c.done();window.setTimeout(()=>c.down(),900)}}})}})},
  tick(dt){t+=dt;made.forEach((o,i)=>{o.k+=((got>>i&1?0:1)-o.k)*(1-Math.exp(-3*dt));(o.m.material as MeshBasicMaterial).opacity=o.k;o.m.scale.setScalar(1+(1-o.k)*.8);o.m.visible=o.s.visible=o.k>.02;o.s.material.opacity=o.k*(.28+.1*Math.sin(t*2+i))})},
  dispose(){for(const o of made){o.m.removeFromParent();o.s.removeFromParent();(o.m.material as MeshBasicMaterial).dispose();o.s.material.dispose()}shape.dispose()}};
}
// ---- The Celestial Kingdom: three fallen stars, sent home ------------------------------------------------------------------------------------
/** Where the realms' small things lie, before their doors: metres ahead and beside. */
export const FALLEN=(id='celestial')=>[[9,-3.5],[13,.5],[9.5,4]].map(([a,b])=>ahead(id,a,b));
const starShape=new OctahedronGeometry(.17);
function fallen(c:Ctx):Task{
 let got=c.part,busy=false,t=0;const at=FALLEN(),mark=new Beacon(c.scene,at[0],'#ffe2a0'),made=at.map((p,i)=>{const m=new Mesh(starShape,new MeshBasicMaterial({color:'#ffe9b0',fog:false,toneMapped:false,transparent:true})),s=glow('#ffe2a0',1.1,.6),y=terrain(p.x,p.z)+.12;m.position.set(p.x,y,p.z);s.position.copy(m.position);c.scene.add(m,s);return{m,s,y,k:got>>i&1}});
 const left=()=>at.map((p,i)=>({p,i})).filter(o=>!(got>>o.i&1)).sort((a,b)=>near(a.p,c.me)-near(b.p,c.me))[0];
 return{goal:()=>({icon:'sun',name:'Send the stars home',line:`${bits(got)} of 3 fallen stars`}),target:()=>left()?.p??null,
  offer:()=>{const n=left();return busy||!n||near(n.p,c.me)>1.5?null:{word:'Pick up the star',icon:'hand',run:()=>{busy=true;c.act('act-pick-low',{seconds:1.7,at:n.p,then:()=>{busy=false;got|=1<<n.i;c.keep(got);if(got===7)c.done()}})}}},
  tick(dt){t+=c.still()?0:dt;const n=left();mark.on=!!n&&!busy;if(n)mark.move(n.p);mark.tick(dt,c.still());made.forEach((o,i)=>{if(got>>i&1)o.k=Math.min(1,o.k+dt*.4);const up=o.k*o.k*14;o.m.position.y=o.s.position.y=o.y+up;o.m.rotation.y=t+i;o.m.visible=o.s.visible=o.k<1;(o.m.material as MeshBasicMaterial).opacity=1-o.k;o.s.material.opacity=.6*(1-o.k)})},
  dispose(){mark.dispose();for(const o of made){o.m.removeFromParent();o.s.removeFromParent();(o.m.material as MeshBasicMaterial).dispose();o.s.material.dispose()}}};
}

// ---- The Lost Star Calendar: three stones, turned in the order of the day -----------------------------------------------------------------
const disc=new CylinderGeometry(.5,.56,.3,20),notch=new BoxGeometry(.1,.04,.42);
function dial(c:Ctx):Task{
 let n=bits(c.part),busy=false;const at=FALLEN('star-calendar'),names=['sunrise','noon','evening'],mark=new Beacon(c.scene,at[0],'#7ff0c4'),stone=new MeshLambertMaterial({color:'#b9ad8c'}),made=at.map((p,i)=>{const g=new Group(),top=new Group(),m=new MeshBasicMaterial({color:['#f2a56b','#ffe9a0','#9fb4ff'][i],fog:false,toneMapped:false}),hand=new Mesh(notch,m),dot=new Mesh(ball,m);hand.position.set(0,.17,.16);dot.scale.setScalar(.07);dot.position.y=.17;top.add(new Mesh(disc,stone),hand,dot);top.children[0].castShadow=top.children[0].receiveShadow=true;g.add(top);g.position.set(p.x,terrain(p.x,p.z)+.06,p.z);c.scene.add(g);top.rotation.y=i<n?0:2.2+i;return{g,top,m}});
 return{goal:()=>({icon:'compass',name:'Turn the stone of '+names[Math.min(n,2)],line:`${n} of 3, in the order of the day`}),target:()=>at[n]??null,
  offer:()=>busy||n>2||near(at[n],c.me)>1.5?null:{word:'Turn the stone',icon:'hand',run:()=>{busy=true;c.act('interact',{seconds:1.4,at:at[n],then:()=>{busy=false;n++;c.keep((1<<n)-1);if(n===3)c.done();else c.say('Now '+names[n]+'.')}})}},
  tick(dt){mark.on=n<3&&!busy;if(n<3)mark.move(at[n]);mark.tick(dt,c.still());made.forEach((o,i)=>{if(i<n)o.top.rotation.y*=Math.exp(-3*dt)})},
  dispose(){mark.dispose();window.setTimeout(()=>{for(const o of made){o.g.removeFromParent();o.m.dispose()}stone.dispose()},n>2?60000:0)}};
}
export const tasks:Record<string,(c:Ctx)=>Task>={celestial:fallen,'star-calendar':dial,'living-earth':garden,'black-mountain':round,skysea:rings,lyra:movements,'infinite-dream':breaths,'seven-worlds':signs,masterworks:stones,sacred:flower,residences:lanterns};
