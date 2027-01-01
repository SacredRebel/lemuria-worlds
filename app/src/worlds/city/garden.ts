// The garden's practice bed, where one digs, plants, waters and lifts a stone. The rules are pure (powers/rules.mjs, land/land.mjs);
// this file only shows them: the player's own movements, the trees, the stones, the water, the mark on the ground, and the record.
import {CylinderGeometry,DodecahedronGeometry,Group,IcosahedronGeometry,Mesh,MeshBasicMaterial,MeshStandardMaterial,RingGeometry,SphereGeometry,type BufferGeometry,type Material} from 'three';
import {apply,heightAt,load,PLOT,save,stoneAt,thirsty,treeAt,treeSize,why,type Land,type Tree,type Wish} from '../../land/land.mjs';
import {newSelf,rested,use} from '../../powers/rules.mjs';
import type {Play} from './City';
import {redraw} from './dug';
import {beds,dug,ground,putSolid,solidsAt,terrain,toPath,type P2} from './plan';
import {SITS} from './stones';
import type {Offer} from './tasks';

export type Do='dig'|'heap'|'plant'|'water'|'stone'|'undo'|'back';
type Host={play:Play;group:Group;scope:string;say:(words:string)=>void;still:()=>boolean;act:(id:string,o:{tool?:string;seconds:number;at?:P2;then?:()=>void})=>void};
/** Which power each wish is, what it is aimed at, and the movement that goes with it. */
const WAYS={dig:['earth-shape','soil','act-dig','shovel',1.9],heap:['earth-shape','soil','act-magic_1h_upward','',1.8],plant:['plant-grow','soil','act-plant-tree','seedling',2.2],water:['water-move','tree','act-tai-wild-horse','',2.4],stone:['telekinesis','loose','act-magic_idle','',.9]} as const;
const LENT=['earth-shape','plant-grow','water-move','telekinesis'];
/** The place's own word: what stays as it is. */
export function blocked(x:number,z:number):string|null{
 if(toPath(x,z).d<.3)return'A path runs here';
 if(beds.some(b=>Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5))return'The bed stays as it is';
 if(solidsAt(x,z).some(s=>s.bx===undefined&&s.id!=='dug'&&Math.hypot(s.x-x,s.z-z)<s.r+.5))return'Something stands here';
 if(SITS.some(s=>Math.hypot(s.x-x,s.z-z)<1))return'A seat stands here';
 return null;
}
const today=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*60000)/86400000)};
const clock=()=>performance.now()/1000;

export class Garden{
 private land:Land;private self=newSelf();private key:string;private all=new Group();private trees=new Group();private rocks:Mesh[]=[];private mark:Mesh;private ball:Mesh;private crumbs:{m:Mesh;v:number[];t:number}[]=[];private trunks:(()=>void)[]=[];
 private made:(BufferGeometry|Material)[]=[];private pour:{t:number;to:P2&{y:number}}|null=null;private t=0;
 private g:Record<'trunk'|'leaf'|'rock'|'bit',BufferGeometry>;private m:Record<'wood'|'green'|'dry'|'rock'|'earth',Material>;
 constructor(private h:Host){
  this.key='lemuria-land-v1:'+h.scope+':sanctuary';let text:string|null=null;try{text=localStorage.getItem(this.key);
   // a record that cannot be read is set aside before anything writes over it
   if(text)try{JSON.parse(text)}catch{localStorage.setItem(this.key+':unreadable',text)}}catch{/* for this visit */}this.land=load(text);
  const own=<T extends BufferGeometry|Material>(x:T)=>{this.made.push(x);return x},clay=(color:string,flat=false)=>own(new MeshStandardMaterial({color,roughness:.92,flatShading:flat}));
  this.g={trunk:own(new CylinderGeometry(.55,1,1,8).translate(0,.5,0)),leaf:own(new IcosahedronGeometry(1,1)),rock:own(new DodecahedronGeometry(.27,0).scale(1.15,.78,1)),bit:own(new DodecahedronGeometry(.045,0))};
  this.m={wood:clay('#7a5534'),green:clay('#5f9b45',true),dry:clay('#a39a52',true),rock:clay('#b8ae98',true),earth:clay('#5a3f29')};
  this.mark=new Mesh(own(new RingGeometry(.32,.4,32).rotateX(-Math.PI/2)),own(new MeshBasicMaterial({color:'#f3dc9a',transparent:true,opacity:.75,depthWrite:false})));
  this.ball=new Mesh(own(new SphereGeometry(.16,16,12)),own(new MeshStandardMaterial({color:'#5cc8e8',emissive:'#1b6f90',transparent:true,opacity:.78,roughness:.15})));
  for(const _ of this.land.stones){const r=new Mesh(this.g.rock,this.m.rock);this.rocks.push(r);this.all.add(r)}
  this.mark.visible=this.ball.visible=false;this.all.add(this.trees,this.mark,this.ball);h.group.add(this.all);
  dug.at=(x,z)=>heightAt(this.land,x,z);this.show();
  document.addEventListener('visibilitychange',this.hidden);
 }
 private hidden=()=>{if(document.hidden)this.release()};
 /** Everything stands again on the ground as it is now. */
 private show(){
  redraw(this.land);this.trees.clear();for(const f of this.trunks)f();this.trunks=[];const day=today();
  for(const t of this.land.trees)this.grow(t,day);
 }
 private grow(t:Tree,day:number){
  const n=treeSize(t),dry=t.watered.length>0&&thirsty(t,day),y=terrain(t.x,t.z),tall=[.45,.85,1.4,2,2.6][n-1],o=new Group(),leaf=dry?this.m.dry:this.m.green;o.position.set(t.x,y,t.z);o.rotation.y=t.seed*6.28;
  const trunk=new Mesh(this.g.trunk,this.m.wood);trunk.position.y=-.05;trunk.scale.set(.02+n*.022,tall*.75+.05,.02+n*.022);o.add(trunk);
  const crown=.13+n*.11;for(let i=0;i<(n<3?n+1:7);i++){const a=i*2.4,r=i?crown*(.55+((t.seed*97+i*13)%10)/40):0,c=new Mesh(this.g.leaf,leaf);c.position.set(Math.sin(a)*r,tall*(dry?.72:.8)+(i?Math.cos(i*1.7)*crown*.45:crown*.5),Math.cos(a)*r);c.scale.set(crown*(i?.72:1),crown*(dry?.45:i?.62:.85),crown*(i?.72:1));o.add(c)}
  o.traverse(m=>{m.castShadow=false});this.trees.add(o);if(n>1)this.trunks.push(putSolid({x:t.x,z:t.z,r:.02+n*.03,y0:y-.3,y1:y+tall,thin:true,id:'dug'}));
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
  if(!this.here)return;const at=this.spot(what),wish=this.wish(what,at);
  if(what==='undo'||what==='back'){if(this.held)return this.h.say('Set the stone down first');const r=apply(this.land,wish);if(!r.state)return this.h.say(r.no);this.land=r.state;this.keep();this.show();return this.h.say(r.said!)}
  if(this.held&&what!=='stone')return this.h.say('Set the stone down first');
  // what the land says, then what the glow allows; only then is anything paid or moved
  const land=apply(this.land,wish);if(!land.state)return this.h.say(land.no);
  const[power,target,move,tool,seconds]=WAYS[what];const may=use(this.self,{power,now:clock(),world:'sanctuary',target,distance:Math.hypot(at.x-this.h.play.mover.x,at.z-this.h.play.mover.z),lent:LENT,doing:this.held?'hold':'stand'});if(!may.self)return this.h.say(may.no);this.self=may.self;
  const done=()=>{const r=apply(this.land,wish);if(!r.state)return;this.land=r.state;this.keep();this.show();if(r.said)this.h.say(r.said)};
  if(what==='stone'){const p=this.h.play,up=!this.held;done();p.drive={...p.drive,act:(up?move:null) as never,actId:p.drive.actId+1,how:up?{upper:true,hold:true}:undefined};return}
  if(what==='water'){const t=treeAt(this.land,at.x,at.z)!;this.pour={t:0,to:{x:t.x,z:t.z,y:terrain(t.x,t.z)}}}
  if((what==='dig'||what==='heap')&&!this.h.still())this.burst(at);
  this.h.act(move,{tool,seconds,at,then:done});
 }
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
  if(this.held&&(!this.here||this.energy<=0)){if(this.energy<=0)this.h.say('Your glow is low: the stone sinks down');this.release()}
  for(const q of this.land.stones){const o=this.rocks[q.id];if(q.id===this.land.held){const x=m.x+Math.sin(m.yaw)*.7-Math.cos(m.yaw)*.5,z=m.z+Math.cos(m.yaw)*.7+Math.sin(m.yaw)*.5,k=1-Math.exp(-7*dt);o.position.x+=(x-o.position.x)*k;o.position.z+=(z-o.position.z)*k;o.position.y+=(m.y+1.15+(this.h.still()?0:Math.sin(this.t*2.2)*.05)-o.position.y)*k;o.rotation.y+=this.h.still()?0:dt*.5}else{o.position.set(q.x,terrain(q.x,q.z)+.13,q.z);o.rotation.y=q.id*2.1}}
  const show=this.here&&p.since>1;this.mark.visible=show;if(show){const a=this.aim(),ok=!why(a.x,a.z,blocked)||!!treeAt(s,a.x,a.z);this.mark.position.set(a.x,terrain(a.x,a.z)+.05,a.z);(this.mark.material as MeshBasicMaterial).opacity=ok?.75:.2}
  if(this.pour){const w=this.pour,k=(w.t+=dt)/2.4,lift=Math.min(1,k/.45),over=Math.max(0,(k-.45)/.5),hx=m.x+Math.sin(m.yaw)*.55,hz=m.z+Math.cos(m.yaw)*.55;this.ball.visible=k<.98;this.ball.position.set(hx+(w.to.x-hx)*over,m.y+.5+.8*lift+Math.sin(Math.PI*over)*.5-Math.max(0,over-.5)*2*(m.y+1.3-w.to.y-.15),hz+(w.to.z-hz)*over);this.ball.scale.set(1+over*.4,Math.max(.25,lift*(1-over*over*.7)),1+over*.4);if(k>=1){this.pour=null;this.ball.visible=false}}
  for(let i=this.crumbs.length;i--;){const c=this.crumbs[i];c.t+=dt;if(c.t<0){c.m.visible=false;continue}c.m.visible=true;c.v[1]-=6*dt;c.m.position.x+=c.v[0]*dt;c.m.position.y+=c.v[1]*dt;c.m.position.z+=c.v[2]*dt;if(c.t>.3&&c.m.position.y<=terrain(c.m.position.x,c.m.position.z)){c.m.removeFromParent();this.crumbs.splice(i,1)}}
 }
 dispose(){this.release();document.removeEventListener('visibilitychange',this.hidden);dug.at=()=>0;redraw(null);for(const f of this.trunks)f();this.all.removeFromParent();for(const x of this.made)x.dispose()}
}
