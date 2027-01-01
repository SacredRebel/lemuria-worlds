// The Together Meadow as it is drawn: the stone, the gate, seats, lamps, plants, the soft patch of ground, the barn, the two locks
// and the bucket line. Original simple shapes, made here in code; still parts are one mesh. It shows what the store holds and
// decides nothing.
import {AdditiveBlending,BoxGeometry,BufferAttribute,BufferGeometry,CircleGeometry,Color,ConeGeometry,CylinderGeometry,DoubleSide,Float32BufferAttribute,Group,IcosahedronGeometry,Matrix4,Mesh,MeshBasicMaterial,MeshStandardMaterial,Quaternion,RingGeometry,SphereGeometry,TorusGeometry,Vector3,Euler} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {BEDS,DOORS,LAMPS,MEADOW,SEATS,SOIL,STONES} from './spots';
import {plantSize,STEP,type Door,type Lamp,type Plant,type Soil,type Stone} from './kinds/simple';
import {BARN,handsFor,inLine,isUp,lineSpots,missionOf,spotFor,type Run} from './kinds/mission';
import type {SharedStore} from './store';
export type At=(alias:string)=>{x:number;y:number;z:number;yaw:number}|null;
type Part=[BufferGeometry,string,number,number,number,number?,number?,number?];
const WOOD='#7a5a40',DARK='#54402f',PALE='#c39a69',STONE='#8f8b80',GOLD='#e5bd6a',SOIL_='#5b4130',LEAF='#5d8a4a';
/** Many shapes as one mesh, each with its own colour. */
function solid(parts:readonly Part[]):BufferGeometry{
 const list=parts.map(([g,c,x,y,z,rx=0,ry=0,rz=0])=>{const q=g.index?g.toNonIndexed():g.clone();q.deleteAttribute('uv');q.applyMatrix4(new Matrix4().compose(new Vector3(x,y,z),new Quaternion().setFromEuler(new Euler(rx,ry,rz)),new Vector3(1,1,1)));const k=new Color(c),n=q.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)k.toArray(a,i*3);q.setAttribute('color',new BufferAttribute(a,3));g.dispose();return q}),all=mergeGeometries(list)!;for(const g of list)g.dispose();return all;
}
const box=(w:number,h:number,d:number)=>new BoxGeometry(w,h,d),pole=(r:number,h:number,r2=r)=>new CylinderGeometry(r2,r,h,8);
const rock=(r:number,seed:number)=>{const g=new IcosahedronGeometry(r,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.1*Math.sin(x*5.1/r+seed)+.08*Math.sin(y*4.3/r+seed*2)+.08*Math.cos(z*5.7/r+seed);p.setXYZ(i,x*k*1.15,y*k*.72,z*k)}g.computeVertexNormals();return g};
const ease=(a:number,b:number,dt:number,rate=5)=>a+(b-a)*(1-Math.exp(-rate*dt));
/** One frame of the barn, its feet at the origin, standing. */
const bent=():BufferGeometry=>{const s=Math.atan2(1.9,4.3);return solid([[box(.24,3.2,.24),WOOD,-4,1.6,0],[box(.24,3.2,.24),WOOD,4,1.6,0],[box(8.5,.24,.22),WOOD,0,3.1,0],[box(4.75,.2,.2),PALE,-2.1,4.1,0,0,0,s],[box(4.75,.2,.2),PALE,2.1,4.1,0,0,0,-s],[box(.2,1.9,.2),PALE,0,4.05,0],[box(1.5,.15,.15),DARK,-3.5,2.6,0,0,0,Math.PI/4],[box(1.5,.15,.15),DARK,3.5,2.6,0,0,0,-Math.PI/4]])};
const ROOF=Math.atan2(1.9,4.3);
export class Meadow{
 readonly root=new Group();private mats={solid:new MeshStandardMaterial({vertexColors:true,roughness:.86}),glow:new MeshBasicMaterial({color:'#ffd48a'}),dim:new MeshStandardMaterial({color:'#9c8b6a',roughness:.5}),halo:new MeshBasicMaterial({color:'#ffcf80',transparent:true,opacity:.28,blending:AdditiveBlending,depthWrite:false}),ring:new MeshBasicMaterial({color:'#ffd98f',transparent:true,opacity:.8,depthWrite:false,side:DoubleSide}),faint:new MeshBasicMaterial({color:'#f4ead0',transparent:true,opacity:.35,depthWrite:false,side:DoubleSide}),water:new MeshStandardMaterial({color:'#5fa9b4',roughness:.15,metalness:.1}),green:new MeshStandardMaterial({color:LEAF,roughness:.9})};
 private stones=new Map<string,{o:Group;y:number}>();private leaves=new Map<string,Group>();private lamps=new Map<string,{bulb:Mesh;halo:Mesh;k:number}>();private plants=new Map<string,{o:Group;fruit:Mesh|null;k:number}>();
 private bents:{o:Group;k:number;pegs:Mesh}[]=[];private ridge=new Mesh();private roof=new Group();private roofK=0;private rings:Mesh[]=[];private me:Mesh;private soil:Mesh|null=null;private soilWas='';private locks:{o:Group;k:number}[]=[];private shutters:[Group,Group]|null=null;private shutK=0;private shine:Mesh|null=null;private buckets:Mesh[]=[];private sprouts=new Group();private settled=0;private placed:{o:Group|Mesh;x:number;z:number;dy:number}[]=[];private base=0;private slope={x:0,z:0};private uniforms={plane:{value:new Vector3()},mid:{value:new Vector3(SOIL.x,0,SOIL.z)}};
 constructor(private ground:(x:number,z:number)=>number,shadows:boolean){
  const r=this.root,put=(o:Group|Mesh,x:number,z:number,dy=0)=>{o.position.set(x,ground(x,z)+dy,z);this.placed.push({o,x,z,dy});r.add(o);return o},mesh=(g:BufferGeometry,m=this.mats.solid as Mesh['material'])=>{const o=new Mesh(g,m);o.castShadow=shadows;o.receiveShadow=shadows;return o},group=(...l:(Mesh|Group)[])=>{const g=new Group();g.add(...l);return g};
  let n=0;for(const k of Object.keys(STONES)){const o=group(mesh(solid([[rock(.52,++n*2),n%2?STONE:'#a4967d',0,.42,0],[pole(.045,2),WOOD,-.34,.13,0,Math.PI/2],[pole(.045,2),WOOD,.34,.13,0,Math.PI/2],[box(.8,.05,.1),DARK,0,.13,-.4],[box(.8,.05,.1),DARK,0,.13,.4]])));r.add(o);this.stones.set(k,{o,y:0})}
  for(const[k,at]of Object.entries(DOORS)){const leaf=group(mesh(solid([...[0,1,2,3,4].map((i):Part=>[box(.3,1.55-.1*Math.abs(i-2),.06),i%2?WOOD:PALE,.2+i*.36,.95,0]),[box(1.8,.1,.1),DARK,.92,.5,0],[box(1.8,.1,.1),DARK,.92,1.35,0]])));leaf.position.set(-.92,0,0);this.leaves.set(k,leaf);put(group(mesh(solid([[box(.28,2.7,.28),WOOD,-1.1,1.35,0],[box(.28,2.7,.28),WOOD,1.1,1.35,0],[box(3.1,.22,.36),DARK,0,2.75,0],[box(2.6,.12,.28),PALE,0,2.98,0],...[-5.2,-3.8,-2.5,2.5,3.8,5.2].map((x):Part=>[box(.16,1,.16),WOOD,x,.5,0]),...[-1,1].flatMap((s):Part[]=>[[box(4.2,.09,.07),PALE,s*3.25,.85,0],[box(4.2,.09,.07),PALE,s*3.25,.45,0]])])),leaf),at.x,at.z)}
  put(mesh(solid([[box(2.9,.09,.5),PALE,0,.45,0],[box(2.9,.5,.07),WOOD,0,.82,.27,.12],[box(.12,.45,.44),DARK,-1.2,.22,0],[box(.12,.45,.44),DARK,1.2,.22,0]])),(SEATS['bench-1'].x+SEATS['bench-2'].x)/2,SEATS['bench-1'].z+.1);
  put(mesh(solid([[new CylinderGeometry(.27,.29,3,12),DARK,0,.22,0,Math.PI/2]])),SEATS['log-1'].x+.05,(SEATS['log-1'].z+SEATS['log-2'].z)/2);
  for(const[k,at]of Object.entries(LAMPS)){const bulb=new Mesh(new SphereGeometry(.13,12,8),this.mats.dim),halo=new Mesh(new SphereGeometry(.42,14,10),this.mats.halo);bulb.position.y=halo.position.y=2.02;halo.visible=false;this.lamps.set(k,{bulb,halo,k:0});put(group(mesh(solid([[pole(.06,2.3,.045),DARK,0,1.15,0],[box(.5,.05,.05),DARK,0,2.3,0],[new ConeGeometry(.24,.18,8),DARK,0,2.28,0],[new CylinderGeometry(.14,.14,.04,8),DARK,0,1.84,0],[new CylinderGeometry(.2,.26,.16,8),STONE,0,.08,0]])),bulb,halo),at.x,at.z)}
  for(const[k,at]of Object.entries(BEDS)){const tree=k.startsWith('apple'),o=new Group(),fruit=tree?mesh(solid([[1,.2],[2.4,-.3],[3.9,.25],[5.1,-.1]].flatMap(([a,y],i):Part[]=>[[new SphereGeometry(.09,8,6),'#c8432f',Math.cos(a)*.95,2.2+y,Math.sin(a)*.95],[new SphereGeometry(.09,8,6),'#d6633a',Math.cos(a+.7+i)*.7,1.85+y,Math.sin(a+.7+i)*.75]]))):null;
   o.add(mesh(solid(tree?[[pole(.11,1.5,.07),DARK,0,.75,0],[rock(.95,1),LEAF,0,2.25,0],[rock(.7,3),'#6d9a52',.55,1.95,.3],[rock(.66,5),'#527d43',-.5,2.0,-.35]]:Array.from({length:11},(_,i):Part=>[new ConeGeometry(.07,.75+(i%3)*.15,5),i%3?'#8fa382':'#8272ab',Math.cos(i*2.4)*.07*Math.sqrt(i+1)*1.5,.4,Math.sin(i*2.4)*.07*Math.sqrt(i+1)*1.5,Math.sin(i*2.4)*.35,0,-Math.cos(i*2.4)*.35]))));if(fruit)o.add(fruit);o.visible=false;this.plants.set(k,{o,fruit,k:0});
   put(group(mesh(solid([[new CylinderGeometry(1.02,1.08,.1,20),SOIL_,0,.03,0],...Array.from({length:12},(_,i):Part=>[rock(.17,i),STONE,Math.cos(i*Math.PI/6)*1.08,.07,Math.sin(i*Math.PI/6)*1.08])])),o),at.x,at.z)}
  // --- the barn: three frames, a ridge beam, and the roof that closes when it is done ---
  for(let i=0;i<3;i++){const pegs=mesh(solid([[new CylinderGeometry(.05,.05,.36,6),GOLD,-4,3.1,.05,Math.PI/2],[new CylinderGeometry(.05,.05,.36,6),GOLD,4,3.1,.05,Math.PI/2],[new CylinderGeometry(.05,.05,.36,6),GOLD,0,4.9,.05,Math.PI/2]]));pegs.visible=false;const o=group(mesh(bent()),pegs);o.rotation.order='YXZ';put(o,BARN.x,BARN.z+2.2-i*2);this.bents.push({o,k:0,pegs})}
  this.ridge=mesh(solid([[box(.24,.26,4.9),DARK,0,0,0]]));put(this.ridge,BARN.x,BARN.z+.2,.2);
  for(const s of[-1,1])this.roof.add(mesh(solid(Array.from({length:9},(_,i):Part=>{const d=.28+i*.54;return[box(.52,.06,5.4),i%2?'#9a6b45':'#a97a50',s*d*Math.cos(ROOF),5.16-d*Math.sin(ROOF),0,0,0,-s*ROOF]}))));this.roof.add(mesh(solid([[new SphereGeometry(.1,8,6),GOLD,-2.6,2.8,2.1],[new SphereGeometry(.1,8,6),GOLD,2.6,2.8,2.1]]),this.mats.glow));this.roof.visible=false;put(this.roof,BARN.x,BARN.z+.2);
  // --- two locks and the old shutters between them ---
  const keys=missionOf('keys')!;for(const p of keys.stages[0].parts){const wheel=group(mesh(solid([[new TorusGeometry(.34,.05,8,20),GOLD,0,0,0],[box(.68,.06,.06),GOLD,0,0,0],[box(.06,.68,.06),GOLD,0,0,0]])));wheel.position.set(0,1.25,.36);this.locks.push({o:wheel,k:0});put(group(mesh(solid([[new CylinderGeometry(.36,.46,1.9,7),STONE,0,.95,0],[new CylinderGeometry(.5,.5,.16,7),'#a29a89',0,1.94,0],[new CylinderGeometry(.62,.7,.18,7),'#7d796f',0,.09,0]])),wheel),p.spots[0].x,p.spots[0].z-1)}
  const wing=(s:number)=>{const g=group(mesh(solid([...[0,1,2].map((i):Part=>[box(.42,2.2,.08),i%2?WOOD:DARK,-s*(.24+i*.44),1.3,0]),[box(1.3,.1,.1),GOLD,-s*.68,.7,.02],[box(1.3,.1,.1),GOLD,-s*.68,1.9,.02]])));g.position.x=s*1.36;return g};this.shutters=[wing(-1),wing(1)];this.shine=new Mesh(new CircleGeometry(1.25,32),new MeshBasicMaterial({color:'#ffe3ab'}));this.shine.position.set(0,1.35,-.12);this.shine.visible=false;
  put(group(mesh(solid([[box(.5,3,.7),STONE,-1.62,1.5,0],[box(.5,3,.7),STONE,1.62,1.5,0],[box(3.9,.5,.8),'#a29a89',0,3.2,0],[box(2.9,2.7,.1),'#3b3a3a',0,1.35,-.25],[box(4.2,.2,1.3),'#7d796f',0,.06,.1]])),this.shine,...this.shutters),keys.at.x,keys.at.z);
  // --- the bucket line ---
  const[from,to]=missionOf('buckets')!.stages[0].parts[0].spots,pool=new Mesh(new CircleGeometry(.95,24).rotateX(-Math.PI/2),this.mats.water);pool.position.y=.34;put(group(mesh(solid(Array.from({length:14},(_,i):Part=>[rock(.3,i),i%2?STONE:'#a29a89',Math.cos(i*Math.PI/7)*1.1,.2,Math.sin(i*Math.PI/7)*1.1]))),pool),from.x-1.9,from.z);
  for(let i=0;i<26;i++){const a=i*2.4,d=.28*Math.sqrt(i),s=new Mesh(new ConeGeometry(.09,.5,5),this.mats.green);s.position.set(Math.cos(a)*d*1.5,.18,Math.sin(a)*d);this.sprouts.add(s)}put(group(mesh(solid([[new CylinderGeometry(2.3,2.45,.14,24),'#a5835e',0,0,0]])),this.sprouts),to.x+2.7,to.z);
  for(let i=0;i<6;i++){const b=mesh(solid([[new CylinderGeometry(.17,.13,.3,10),WOOD,0,0,0],[new CylinderGeometry(.15,.15,.02,10),'#5fa9b4',0,.13,0],[new TorusGeometry(.17,.014,5,14,Math.PI),DARK,0,.15,0]]));b.visible=false;r.add(b);this.buckets.push(b)}
  // --- where everybody stands ---
  const flat=new RingGeometry(.52,.66,36).rotateX(-Math.PI/2);for(let i=0;i<8;i++){const o=new Mesh(flat,this.mats.faint);o.visible=false;r.add(o);this.rings.push(o)}this.me=new Mesh(new RingGeometry(.5,.74,40).rotateX(-Math.PI/2),this.mats.ring);this.me.visible=false;r.add(this.me);
 }
 dispose(){this.root.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()});for(const m of Object.values(this.mats))m.dispose();(this.shine?.material as MeshBasicMaterial|undefined)?.dispose();(this.soil?.material as MeshStandardMaterial|undefined)?.dispose()}
 /** The land arrives in pieces: until it has, everything is set down again. */
 private settle(dt:number){this.settled-=dt;if(this.settled>0)return;this.settled=1.5;let moved=false;for(const p of this.placed){const y=this.ground(p.x,p.z)+p.dy;if(Math.abs(y-p.o.position.y)>.01&&p.o!==this.ridge){p.o.position.y=y;moved=true}}if(moved)this.soilWas=''}
 tick(dt:number,t:number,s:Pick<SharedStore,'get'|'all'>,me:string,at:At){
  this.settle(dt);const g=this.ground;
  for(const[k,v]of this.stones){const o=s.get<Stone>('stone:'+k);if(!o)continue;const a=o.up?at(o.hold[0]):null,b=o.up?at(o.hold[1]):null,lift=a&&b?1:o.hold.length?.12:0;v.y=ease(v.y,lift,dt,4);
   if(a&&b){v.o.position.set((a.x+b.x)/2,(a.y+b.y)/2+.82*v.y,(a.z+b.z)/2);v.o.rotation.y=Math.atan2(b.x-a.x,b.z-a.z)}else v.o.position.set(ease(v.o.position.x||o.at.x,o.at.x,dt,10),g(o.at.x,o.at.z)+.82*v.y,ease(v.o.position.z||o.at.z,o.at.z,dt,10))}
  for(const[k,leaf]of this.leaves){const o=s.get<Door>('door:'+k);leaf.rotation.y=ease(leaf.rotation.y,o?.open?1.75:0,dt,3.5)}
  for(const[k,l]of this.lamps){const on=Boolean(s.get<Lamp>('lamp:'+k)?.lit);l.k=ease(l.k,on?1:0,dt,4);l.bulb.material=l.k>.3?this.mats.glow:this.mats.dim;l.halo.visible=l.k>.02;l.halo.scale.setScalar(.3+l.k*(1+.04*Math.sin(t/420)))}
  for(const[k,p]of this.plants){const o=s.get<Plant>('plant:'+k),size=o?plantSize(o,t):0;p.k=ease(p.k,size,dt,1.6);p.o.visible=p.k>.01;p.o.scale.setScalar(Math.max(.01,p.k));p.o.rotation.z=.012*Math.sin(t/900);if(p.fruit)p.fruit.visible=p.k>.93}
  this.dig(s.get<Soil>('soil:meadow'));this.barn(dt,t,s.get<Run>('mission:barn'));this.keys(dt,t,s.get<Run>('mission:keys'));this.line(s.get<Run>('mission:buckets'),at,t);this.places(s,me,t);
 }
 private barn(dt:number,t:number,r:Run|null){
  const m=missionOf('barn')!,stage=r?.stage??-1,up=r?isUp(r,t):false,on=r?r.team.filter(h=>h.job==='lift'&&!h.away&&h.on>0).length:0,need=r?handsFor(r):1;
  this.bents.forEach((b,i)=>{const k=stage>i?1:stage===i?(up?1:on?Math.min(.55,.2+.35*on/need):.05):.05;b.k=ease(b.k,k,dt,up?2.2:3.5);b.o.rotation.x=-(1-b.k)*1.5;b.pegs.visible=stage>i||(stage===i&&(r!.did.peg??0)>0);b.o.visible=stage<0?i===0||true:true});
  const beam=stage>3?1:stage===3?(up?1:on?.35:0):0;this.ridge.position.y=ease(this.ridge.position.y,g0(this.ground,BARN)+.2+beam*4.86,dt,2.4);
  this.roofK=ease(this.roofK,stage>=m.stages.length?1:0,dt,1.1);this.roof.visible=this.roofK>.02;this.roof.scale.set(1,Math.max(.01,this.roofK),1);this.roof.scale.setScalar(Math.max(.01,this.roofK*.15+.85));this.roof.children.forEach((o,i)=>{o.position.y=(1-this.roofK)*(2+i*.4)});
 }
 private keys(dt:number,t:number,r:Run|null){const m=missionOf('keys')!,stage=r?.stage??-1;this.locks.forEach((l,i)=>{const job=m.stages[0].parts[i].job,h=r?.team.find(x=>x.job===job),held=h&&h.on>0&&t-h.on<1500;l.k=ease(l.k,Math.max(0,stage)+(held?.7:0),dt,6);l.o.rotation.z=-l.k*Math.PI/2});
  const open=stage>=m.stages.length?1:stage>0?.18:0;this.shutK=ease(this.shutK,open,dt,1.8);if(this.shutters){this.shutters[0].rotation.y=this.shutK*-1.9;this.shutters[1].rotation.y=this.shutK*1.9}if(this.shine)this.shine.visible=this.shutK>.03}
 private line(r:Run|null,at:At,t:number){const m=missionOf('buckets')!,line=r?inLine(r):[],spots=r&&line.length?lineSpots(m,line.length):[],wet=r?r.stage>=1?6:r.did.line??0:0;
  this.buckets.forEach((b,i)=>{const k=r?.stage===0?r.buckets[i]:undefined;b.visible=k!==undefined&&Boolean(line[k]);if(k===undefined||!line[k])return;const a=at(line[k])??{...spots[k],y:this.ground(spots[k].x,spots[k].z),yaw:0};b.position.set(a.x+Math.sin(a.yaw)*.44,a.y+1.02,a.z+Math.cos(a.yaw)*.44)});
  this.sprouts.children.forEach((o,i)=>{const k=Math.max(0,Math.min(1,wet*26/6-i));o.visible=k>0;o.scale.setScalar(.4+.6*k+.03*Math.sin(t/700+i))})}
 private places(s:Pick<SharedStore,'get'>,me:string,t:number){
  let n=0;this.me.visible=false;for(const id of['barn','keys','buckets']){const m=missionOf(id)!,r=s.get<Run>('mission:'+id);if(!r||r.stage<0||r.stage>=m.stages.length||!r.team.some(h=>h.who===me&&!h.away))continue;
   for(const h of r.team){if(h.away)continue;const p=spotFor(m,r,h.who);if(!p)continue;const o=h.who===me?this.me:this.rings[n++];if(!o)continue;o.visible=true;o.position.set(p.x,this.ground(p.x,p.z)+.06,p.z);if(h.who===me)o.scale.setScalar(1+.07*Math.sin(t/260))}}
  for(;n<this.rings.length;n++)this.rings[n].visible=false;
 }
 /** The soft patch. What lies lower than the land is drawn into it: each point takes the depth of the land its own sight line
  *  crosses, so the land does not cover it and people still stand in front of it. */
 private dig(v:Soil|null){
  const key=v?JSON.stringify(v.h):'';if(!v||key===this.soilWas&&this.soil)return;this.soilWas=key;const n=SOIL.cells,w=SOIL.size/n,g=this.ground;
  if(!this.soil){const geo=new BufferGeometry(),index:number[]=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;index.push(a,c,b,b,c,d)}geo.setIndex(index);geo.setAttribute('position',new Float32BufferAttribute(new Float32Array((n+1)**2*3),3));geo.setAttribute('color',new Float32BufferAttribute(new Float32Array((n+1)**2*3),3));
   const mat=new MeshStandardMaterial({vertexColors:true,roughness:1}),u=this.uniforms;mat.onBeforeCompile=s=>{s.uniforms.uPlane=u.plane;s.uniforms.uMid=u.mid;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vSoil;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSoil=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vSoil;uniform vec3 uPlane;uniform vec3 uMid;uniform mat4 projectionMatrix;').replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 gl_FragDepth=gl_FragCoord.z;float low=vSoil.y-(uMid.y+dot(vSoil.xz-uMid.xz,uPlane.xy));
 if(low<.05){vec3 dir=vSoil-cameraPosition;vec3 nn=vec3(-uPlane.x,1.,-uPlane.y);float top=dot(vec3(uMid.x,uMid.y+.05,uMid.z)-cameraPosition,nn)/dot(dir,nn);if(top>0.&&top<1.){vec3 q=cameraPosition+dir*top;if(max(abs(q.x-uMid.x),abs(q.z-uMid.z))>${(SOIL.size/2).toFixed(2)})discard;vec4 c=projectionMatrix*viewMatrix*vec4(q,1.);gl_FragDepth=min(gl_FragCoord.z,c.z/c.w*.5+.5)-.00002;}}`)};
   this.soil=new Mesh(geo,mat);this.soil.receiveShadow=false;this.soil.frustumCulled=false;this.root.add(this.soil)}
  const H=SOIL.size/2;this.base=g(SOIL.x,SOIL.z);this.slope={x:(g(SOIL.x+H,SOIL.z)-g(SOIL.x-H,SOIL.z))/SOIL.size,z:(g(SOIL.x,SOIL.z+H)-g(SOIL.x,SOIL.z-H))/SOIL.size};this.uniforms.plane.value.set(this.slope.x,this.slope.z,0);this.uniforms.mid.value.set(SOIL.x,this.base,SOIL.z);
  const pos=this.soil.geometry.attributes.position as BufferAttribute,col=this.soil.geometry.attributes.color as BufferAttribute,cell=(i:number,j:number)=>i<0||j<0||i>=n||j>=n?0:(v.h[j*n+i]??0),c=new Color(),rim=(i:number,j:number)=>i===0||j===0||i===n||j===n;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const k=j*(n+1)+i,x=SOIL.x-H+i*w,z=SOIL.z-H+j*w,h=rim(i,j)?0:(cell(i-1,j-1)+cell(i,j-1)+cell(i-1,j)+cell(i,j))/4*STEP;pos.setXYZ(k,x,g(x,z)+(rim(i,j)?-.02:.05)+h,z);c.set(h<-.02?'#4a3426':h>.02?'#7a5a3e':SOIL_).multiplyScalar(.92+.16*(((i*7+j*13)%5)/5)).toArray(col.array as Float32Array,k*3)}
  pos.needsUpdate=col.needsUpdate=true;this.soil.geometry.computeVertexNormals();
 }
}
const g0=(g:(x:number,z:number)=>number,p:{x:number;z:number})=>g(p.x,p.z);
export const inMeadow=(x:number,z:number,more=0)=>Math.hypot(x-MEADOW.x,z-MEADOW.z)<MEADOW.r+more;
