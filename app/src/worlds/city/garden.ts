// The garden's practice bed, where one digs, plants, waters and lifts a stone. The rules are pure (powers/rules.mjs, land/land.mjs);
// this file only shows them: the player's own movements, the trees, the stones, the water, the mark on the ground, and the record.
import {BufferAttribute,DodecahedronGeometry,Group,Mesh,MeshBasicMaterial,MeshStandardMaterial,RingGeometry,SphereGeometry,Vector3,type BufferGeometry,type Material} from 'three';
import {armsOf,type Arms} from '../../avatar-pack/held-tool';
import {Clay} from './clay';
import {Cards,smallTree} from './nature';
import {apply,heightAt,load,PLOT,save,stoneAt,thirsty,treeAt,treeSize,why,type Land,type Tree,type Wish} from '../../land/land.mjs';
import {newSelf,rested,use as spend} from '../../powers/rules.mjs';
import type {Play} from './City';
import {dress_,redraw} from './dug';
import {beds,dice,dug,noise,ground,putSolid,solidsAt,terrain,toPath,type P2} from './plan';
import {SITS} from './stones';
import type {Offer} from './tasks';
import type {Place,PlaceAct} from '../../place-acts/place-acts.mjs';

export type Do='dig'|'heap'|'plant'|'water'|'stone'|'undo'|'back';
type Host={play:Play;group:Group;scope:string;say:(words:string)=>void;still:()=>boolean;busy:()=>boolean;act:(id:string,o:{tool?:string;seconds:number;at?:P2;then?:()=>void})=>void};
/** Which power each wish is, what it is aimed at, and the movement that goes with it. */
const WAYS={dig:['earth-shape','soil','act-dig','shovel',1.9],heap:['earth-shape','soil','act-magic_1h_upward','',1.8],plant:['plant-grow','soil','act-plant-tree','seedling',2.2],water:['water-move','tree','act-tai-wild-horse','',2.4],stone:['telekinesis','loose','act-carry-box','',.9]} as const;
const LENT=['earth-shape','plant-grow','water-move','telekinesis'];
/** The place's own word: what stays as it is. */
export function blocked(x:number,z:number):string|null{
 if(toPath(x,z).d<.3)return'A path runs here';
 if(beds.some(b=>Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5))return'The bed stays as it is';
 if(solidsAt(x,z).some(s=>s.bx===undefined&&s.id!=='dug'&&Math.hypot(s.x-x,s.z-z)<s.r+.5))return'Something stands here';
 if(SITS.some(s=>Math.hypot(s.x-x,s.z-z)<1))return'A seat stands here';
 return null;
}
/** A weathered field stone in the city's own stone: a ball pushed in and out, mossy where it meets the ground. */
function boulder(){
 const g=new SphereGeometry(.23,28,18),p=g.attributes.position,u=g.attributes.uv,c=new Float32Array(p.count*3),v=new Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const{x,y,z}=v,k=.74+.34*noise(x*7+3+y*4,z*7-y*5)+.14*noise(x*19+y*11,z*19+9);p.setXYZ(i,x*k*1.18,y*k*(y<0?.55:.8),z*k);
  const moss=Math.max(0,Math.min(1,(noise(x*11+5,z*11+y*13)-.5)*3+(-y)*2.5)),tone=.6+.34*noise(x*15,z*15+y*15);c.set([tone*(1-moss*.4),tone*(1-moss*.22),tone*(1-moss*.68)],i*3);u.setXY(i,u.getX(i)*.42+.08,u.getY(i)*.2+.05)}
 g.setAttribute('color',new BufferAttribute(c,3));g.computeVertexNormals();return g;
}
const today=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/86400000)};
const clock=()=>performance.now()/1000;

export class Garden{
 private land:Land;private self=newSelf();private key:string;private all=new Group();private trees=new Group();private rocks:Mesh[]=[];private mark:Mesh;private ball:Mesh;private crumbs:{m:Mesh;v:number[];t:number}[]=[];private trunks:(()=>void)[]=[];private drawn:unknown=null;private next:Do|null=null;private body:Play["body"]|null=null;private arms:Arms|null=null;private L=new Vector3();private R=new Vector3();
 private made:(BufferGeometry|Material)[]=[];private pour:{t:number;to:P2&{y:number}}|null=null;private t=0;
 private g:Record<'rock'|'bit',BufferGeometry>;private m:Record<'earth',Material>;
 constructor(private h:Host){
  this.key='lemuria-land-v1:'+h.scope+':sanctuary';let text:string|null=null;try{text=localStorage.getItem(this.key);
   // a record that cannot be read is set aside before anything writes over it
   if(text)try{JSON.parse(text)}catch{localStorage.setItem(this.key+':unreadable',text)}}catch{/* for this visit */}this.land=load(text);
  const own=<T extends BufferGeometry|Material>(x:T)=>{this.made.push(x);return x},clay=(color:string,flat=false)=>own(new MeshStandardMaterial({color,roughness:.92,flatShading:flat}));
  this.g={rock:own(boulder()),bit:own(new DodecahedronGeometry(.045,0))};this.m={earth:own(new MeshStandardMaterial({color:'#5a3f29',roughness:1}))};
  this.mark=new Mesh(own(new RingGeometry(.32,.4,32).rotateX(-Math.PI/2)),own(new MeshBasicMaterial({color:'#f3dc9a',transparent:true,opacity:.75,depthWrite:false})));
  this.ball=new Mesh(own(new SphereGeometry(.16,16,12)),own(new MeshStandardMaterial({color:'#5cc8e8',emissive:'#1b6f90',transparent:true,opacity:.78,roughness:.15})));
  for(const _ of this.land.stones){const r=new Mesh(this.g.rock);r.castShadow=r.receiveShadow=true;r.visible=false;this.rocks.push(r);this.all.add(r)}
  this.mark.visible=this.ball.visible=false;this.all.add(this.trees,this.mark,this.ball);h.group.add(this.all);
  dug.at=(x,z)=>heightAt(this.land,x,z);this.show();
  document.addEventListener('visibilitychange',this.hidden);
 }
 private hidden=()=>{if(document.hidden)this.release()};
 /** Everything stands again on the ground as it is now: the city's own leaf cards and wood, one mesh of each for all trees. */
 private show(){
  redraw(this.land);for(const o of this.trees.children)(o as Mesh).geometry.dispose();this.trees.clear();for(const f of this.trunks)f();this.trunks=[];
  const mats=this.drawn=dress_;if(!mats||!this.land.trees.length)return;const leaves=new Cards(),wood=new Clay(undefined,1.5),day=today();for(const t of this.land.trees)this.grow(t,day,leaves,wood);
  for(const[g,m]of[[leaves.geometry(),mats.leaves],[wood.geometry(),mats.wood]]as const){const o=new Mesh(g,m);o.castShadow=o.receiveShadow=true;this.trees.add(o)}
 }
 private grow(t:Tree,day:number,leaves:Cards,wood:Clay){
  const n=treeSize(t),dry=t.watered.length>0&&thirsty(t,day),y=terrain(t.x,t.z),tall=[.55,.95,1.6,2.3,3][n-1],thick=[.18,.3,.48,.68,.9][n-1];wood.floor=y;
  smallTree(leaves,wood,t.x,t.z,tall,dice(1+Math.floor(t.seed*1e6)),thick,dry?[1.5,1,.45]:[1,1,1]);
  if(n>1)this.trunks.push(putSolid({x:t.x,z:t.z,r:.2*thick,y0:y-.3,y1:y+tall,thin:true,id:'dug'}));
 }
 private keep(){try{localStorage.setItem(this.key,save(this.land))}catch{/* lasts for this visit */}}
 /** Where the player is looking, a good step ahead. */
 private aim(){const{mover:m,view:v}=this.h.play;return{x:m.x-Math.sin(v.yaw)*1.6,z:m.z-Math.cos(v.yaw)*1.6}}
 /** Where a wish lands: ahead; water and lifting find the nearest tree or loose stone within two good steps, wherever one looks. */
 private spot(what:Do):P2{const at=this.aim(),m=this.h.play.mover;if(what==='water')return treeAt(this.land,at.x,at.z)??treeAt(this.land,m.x,m.z,2.6)??at;if(what==='stone'&&!this.held)return stoneAt(this.land,at.x,at.z,.8)??stoneAt(this.land,m.x,m.z,2)??at;return at}
 get here(){const{mover:m}=this.h.play;return m.x>PLOT.x-1.5&&m.x<PLOT.x+PLOT.w+1.5&&m.z>PLOT.z-1.5&&m.z<PLOT.z+PLOT.d+1.5&&Math.abs(m.y-ground(m.x,m.z,m.y))<1.5}
 get held(){return this.land.held!==null}
 get energy(){return rested(this.self,clock(),this.held?'hold':'stand').energy}
 private wish(what:Do,at:P2):Wish{const name=what==='stone'?this.held?'drop':'lift':what,m=this.h.play.mover;return{do:name,at,from:m,day:today(),chance:Math.random(),blocked}}
 /** One of the buttons, a number key, or E. */
 go(what:Do){
  if(!this.here)return;if(this.h.busy()){this.next=what;return}const at=this.spot(what),wish=this.wish(what,at);
  if(what==='undo'||what==='back'){if(this.held)return this.h.say('Set the stone down first');const r=apply(this.land,wish);if(!r.state)return this.h.say(r.no);this.land=r.state;this.keep();this.show();return this.h.say(r.said!)}
  if(this.held&&what!=='stone')return this.h.say('Set the stone down first');
  // what the land says, then what the glow allows; only then is anything paid or moved
  const land=apply(this.land,wish);if(!land.state)return this.h.say(land.no);
  const[power,target,move,tool,seconds]=WAYS[what];const may=spend(this.self,{power,now:clock(),world:'sanctuary',target,distance:Math.hypot(at.x-this.h.play.mover.x,at.z-this.h.play.mover.z),lent:LENT,doing:this.held?'hold':'stand'});if(!may.self)return this.h.say(may.no);this.self=may.self;
  const done=()=>{const r=apply(this.land,wish);if(!r.state)return;this.land=r.state;this.keep();this.show();if(r.said)this.h.say(r.said)};
  if(what==='stone'){const p=this.h.play,up=!this.held;done();p.drive={...p.drive,act:(up?move:null) as never,actId:p.drive.actId+1,how:up?{upper:true}:undefined};return}
  if(what==='water'){const t=treeAt(this.land,at.x,at.z)!;this.pour={t:0,to:{x:t.x,z:t.z,y:terrain(t.x,t.z)}}}
  if((what==='dig'||what==='heap')&&!this.h.still())this.burst(at);
  this.h.act(move,{tool,seconds,at,then:done});
 }
 /** The buttons of this bed: what fits at this step first. With a stone in the arms there is one thing to do. */
 get place():Place|null{
  if(!this.here)return null;const s=this.land,act=(id:Do,icon:string,word:string,o:Partial<PlaceAct>={}):PlaceAct=>({id,icon,word,...o,run:()=>this.go(id)}),base={id:'city-garden',name:'The garden',line:'Your garden: dig, plant, water, or lift a stone',glow:Math.round(this.energy)};
  if(this.held)return{...base,acts:[act('stone','rock','Set down',{on:true})]};
  const at=this.aim(),free=!why(at.x,at.z,blocked),bare=free&&heightAt(s,at.x,at.z)<-.08,w=this.spot('water'),t=treeAt(s,w.x,w.z),p=this.spot('stone'),stone=stoneAt(s,p.x,p.z,.8);
  if(this.seen!==s){this.seen=s;this.changed=s.past.length>0||s.trees.length>0||s.h.some(v=>v!==0)}
  return{...base,acts:[act('dig','spade','Dig',{fits:free?4:0}),act('heap','hill','Heap',{fits:free?2:0}),act('plant','leaf','Tree',{says:'Plant a tree',fits:bare&&!t?6:free&&!t?3:0}),act('water','water','Water',{fits:t&&t.watered.at(-1)!==today()?7:0}),act('stone','rock','Stone',{says:'Lift the stone',fits:stone?8:0}),
   ...(s.past.length?[act('undo','undo','Undo',{more:true})]:[]),...(this.changed?[act('back','restore','Restore',{says:'Give the land back',more:true,sure:true})]:[])]};
 }
 private seen:Land|null=null;private changed=false;
 /** What E does here: the one thing that fits what lies ahead. */
 offer():Offer|null{
  if(!this.here)return null;const word=(w:string,icon:string,d:Do)=>({word:w,icon,run:()=>this.go(d)});
  if(this.held)return word('Set it down','hand','stone');
  const at=this.aim(),s=this.land;if(stoneAt(s,at.x,at.z,.8))return word('Lift the stone','gem','stone');
  const t=treeAt(s,this.spot('water').x,this.spot('water').z);if(t&&t.watered.at(-1)!==today())return word('Water it','water','water');
  if(why(at.x,at.z,blocked))return null;return heightAt(s,at.x,at.z)<-.08?word('Plant a tree','leaf','plant'):word('Dig','hand','dig');
 }
 /** Whatever is held goes back on the ground: ahead if it may lie there, else where it was lifted. */
 release(){if(!this.held)return;const r=apply(this.land,this.wish('stone',this.aim()));this.land=r.state??{...this.land,held:null};this.keep();const p=this.h.play;p.drive={...p.drive,act:null,actId:p.drive.actId+1,how:undefined};this.show()}
 private burst(at:P2){const y=terrain(at.x,at.z);for(let i=0;i<14;i++){const m=new Mesh(this.g.bit,this.m.earth);m.position.set(at.x,y+.05,at.z);this.all.add(m);this.crumbs.push({m,v:[(Math.random()-.5)*1.4,1.2+Math.random()*1.4,(Math.random()-.5)*1.4],t:-.7-Math.random()*.3})}}
 tick(dt:number){
  this.t+=dt;const p=this.h.play,m=p.mover,s=this.land;
  if(this.held&&(!this.here||this.energy<=0)){this.h.say(this.energy<=0?'Your glow is low: the stone sinks down':'The stone stays in its garden');this.release()}
  if(this.next&&!this.h.busy()){const d=this.next;this.next=null;this.go(d)}
  if(this.drawn!==dress_)this.show();
  if(this.body!==p.body){this.body=p.body as Group;this.arms=null}this.arms??=p.body?armsOf(p.body):null;
  for(const q of this.land.stones){const o=this.rocks[q.id];o.visible=!!dress_;if(dress_)o.material=dress_.stone;
   if(q.id===this.land.held){const fx=Math.sin(m.yaw),fz=Math.cos(m.yaw),still=this.h.still();let y=m.y+1.25,out=.46;
    // a hand's width over the palms, never behind the chest
    if(this.arms){this.arms.hands[0].getWorldPosition(this.L);this.arms.hands[1].getWorldPosition(this.R);const a=this.L.add(this.R).multiplyScalar(.5);y=a.y+.25;out=Math.min(.65,Math.max(.45,(a.x-m.x)*fx+(a.z-m.z)*fz+.14))}
    const k=1-Math.exp(-10*dt),x=m.x+fx*out,z=m.z+fz*out;o.position.x+=(x-o.position.x)*k;o.position.z+=(z-o.position.z)*k;o.position.y+=(y+(still?0:Math.sin(this.t*2.2)*.025)-o.position.y)*k;o.rotation.y+=still?0:dt*.35}
   else{/* bedded to its widest part at its lowest edge: on its rounded underside it seemed to hover */o.position.set(q.x,Math.min(terrain(q.x-.2,q.z),terrain(q.x+.2,q.z),terrain(q.x,q.z-.2),terrain(q.x,q.z+.2))+.02,q.z);o.rotation.y=q.id*2.1}}
  const show=this.here&&p.since>1;this.mark.visible=show;if(show){const a=this.aim(),ok=!why(a.x,a.z,blocked)||!!treeAt(s,a.x,a.z);this.mark.position.set(a.x,terrain(a.x,a.z)+.05,a.z);(this.mark.material as MeshBasicMaterial).opacity=ok?.75:.2}
  if(this.pour){const w=this.pour,k=(w.t+=dt)/2.4,lift=Math.min(1,k/.45),over=Math.max(0,(k-.45)/.5),hx=m.x+Math.sin(m.yaw)*.55,hz=m.z+Math.cos(m.yaw)*.55;this.ball.visible=k<.98;this.ball.position.set(hx+(w.to.x-hx)*over,m.y+.5+.8*lift+Math.sin(Math.PI*over)*.5-Math.max(0,over-.5)*2*(m.y+1.3-w.to.y-.15),hz+(w.to.z-hz)*over);this.ball.scale.set(1+over*.4,Math.max(.25,lift*(1-over*over*.7)),1+over*.4);if(k>=1){this.pour=null;this.ball.visible=false}}
  for(let i=this.crumbs.length;i--;){const c=this.crumbs[i];c.t+=dt;if(c.t<0){c.m.visible=false;continue}c.m.visible=true;c.v[1]-=6*dt;c.m.position.x+=c.v[0]*dt;c.m.position.y+=c.v[1]*dt;c.m.position.z+=c.v[2]*dt;if(c.t>.3&&c.m.position.y<=terrain(c.m.position.x,c.m.position.z)){c.m.removeFromParent();this.crumbs.splice(i,1)}}
 }
 dispose(){this.next=null;this.release();for(const o of this.trees.children)(o as Mesh).geometry.dispose();document.removeEventListener('visibilitychange',this.hidden);dug.at=()=>0;redraw(null);for(const f of this.trunks)f();this.all.removeFromParent();for(const x of this.made)x.dispose()}
}
