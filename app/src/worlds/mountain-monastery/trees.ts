// Everything that grows on the mountain: windswept pines, bushes and grass as cards cut from the city's leaf picture, and the city's
// own great tree, made small enough for a summit, with blossom that waits for the water.
import {DoubleSide,Group,InstancedMesh,Mesh,Object3D,type BufferGeometry} from 'three';
import {Clay} from '../city/clay';
import type {Materials} from '../city/look';
import {Cards,Leaf,oldTree} from '../city/nature';
import {terrain as cityGround,TREE} from '../city/plan';
import {chance} from './draw';
import {BAND,HALF,LEGS,legY,rock,SUMMIT,TERRACES,THINGS,way,Z} from './land';

/** One pine, 4 high: a crooked trunk leaning with the wind, flat pads of needles. */
function pineShape(r:()=>number,lean:number,pads:number){
 const wood=new Clay([1.9,1.6,1.35],1.2),green=new Cards();wood.moss=0;
 const at=(t:number):[number,number,number]=>[lean*t*t*1.6+Math.sin(t*6)*.12,t*3.7,Math.sin(t*4+1)*.1];
 wood.tube([at(0),at(.25),at(.5),at(.75),at(1)],[.2,.15,.11,.07,.025],5,{caps:false});
 for(let j=0;j<pads;j++){const u=j/(pads-1),[x,y,z]=at(.34+u*.63),R=(1.55-u*1.05)*(.85+r()*.3),k=.75+.5*u;
  for(let i=0;i<3;i++){const a=i*2.094+j*1.3+r()*.5,wind=1+.45*Math.max(0,Math.sin(a))*Math.sign(lean);green.card(x,y-.05+r()*.12,z,Leaf.Needle,R*1.1,R*1.15*wind,a,1.3+r()*.2,[k,k*1.05,k*.92],.03+.04*u,[Math.sin(a)*.5,.85,Math.cos(a)*.5])}
  for(const a of[j,j+1.57])green.card(x,y-R*.22,z,Leaf.Needle,R*1.25,R*.7,a+r(),0,[k*.9,k*.95,k*.85],.03,[0,.8,.5])}
 green.card(at(1)[0],3.45,0,Leaf.Needle,.6,.75,0,0,[1.25,1.3,1.1],.08);
 return{wood:wood.geometry(),green:green.geometry()};
}
function many(parts:[BufferGeometry,Mesh['material']][],places:Object3D[]){
 return parts.map(([g,m])=>{const mesh=new InstancedMesh(g,m,places.length);places.forEach((o,i)=>{o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});mesh.castShadow=true;mesh.receiveShadow=false;return mesh});
}
const clear=(x:number,z:number,room:number)=>[[0,0],[room,0],[-room,0],[0,room],[0,-room]].every(([a,b])=>way(x+a,z+b)===-Infinity);

export function pines(mats:Materials,light:boolean){
 const r=chance(61),count=light?72:260,shapes=[pineShape(r,.5,light?5:7),pineShape(r,-.25,light?5:7)],places:Object3D[]=[];
 for(let i=0;i<9000&&places.length<count;i++){const x=r()*120-60,z=r()*135-66,y=rock(x,z);if(y<2.4||!clear(x,z,2.6))continue;
  const flank=Math.abs(x)>28||z<-53,s=flank?.75+r()*1.15:.42+r()*.35,next=Math.floor((Z(0)-z)/13)+1;
  // On the cliffs a pine stays below the way above it, so that nobody loses sight of where they go.
  if(!flank&&next>=0&&next<LEGS&&y+3.9*s>legY(next,Math.max(-24,Math.min(24,x)))+.8)continue;
  if(Math.abs(rock(x+1,z)-y)>2.6)continue;
  const o=new Object3D();o.position.set(x,y-.4*s,z);o.scale.setScalar(s);o.rotation.y=(r()-.5)*1.2;places.push(o)}
 return shapes.flatMap((p,k)=>many([[p.wood,mats.wood],[p.green,mats.leaves]],places.filter((_,i)=>i%2===k)));
}
/** Bushes on the ledges, grass and flowers where the way meets the rock. */
export function growth(mats:Materials,light:boolean){
 const r=chance(67),one=(cell:Leaf,n:number,w:number,h:number)=>{const c=new Cards();for(let i=0;i<n;i++){const a=i*Math.PI/n,k=.9+r()*.2;c.card(Math.sin(a*2.3)*w*.14,0,Math.cos(a*2.3)*w*.14,cell,w,h*k,a,(r()-.5)*.3,[1,1,1],.05,[Math.sin(a)*.35,.9,Math.cos(a)*.35])}return c.geometry()};
 const spot=(x:number,y:number,z:number,s:number)=>{const o=new Object3D();o.position.set(x,y,z);o.scale.setScalar(s);o.rotation.y=r()*6.28;return o};
 const bushes:Object3D[]=[],grass:Object3D[]=[],flowers:Object3D[]=[];
 for(let i=0;i<9000&&bushes.length<(light?80:420);i++){const x=r()*104-52,z=r()*110-52,y=rock(x,z);if(y<1||!clear(x,z,1.5)||Math.abs(rock(x,z+.8)-y)>2)continue;bushes.push(spot(x,y-.3,z,.55+r()*1.1))}
 // along both sides of every bend and round every terrace: outside what one walks on, never in the air
 const edge=(x:number,y:number,z:number,ox:number,oz:number)=>{const d=.18+r()*.5,X=x+ox*d+(r()-.5)*.5,Z_=z+oz*d+(r()-.5)*.3,g=rock(X,Z_);if(way(X,Z_)!==-Infinity||Math.abs(g-y)>.9)return;(r()<.86?grass:flowers).push(spot(X,g-.08,Z_,.6+r()*.7))};
 const step=light?1.5:.5;
 for(let k=0;k<LEGS;k++)for(let x=-HALF;x<=HALF;x+=step)for(const s of[-1,1])edge(x,legY(k,x),Z(k)+s*BAND,0,s);
 for(const t of TERRACES){if(t.id==='jetty')continue;for(let x=t.x0;x<=t.x1;x+=step){edge(x,t.y,t.z0,0,-1);edge(x,t.y,t.z1,0,1)}for(let z=t.z0;z<=t.z1;z+=step){edge(t.x0,t.y,z,-1,0);edge(t.x1,t.y,z,1,0)}}
 const out=[...many([[one(Leaf.Bush,3,1.3,1.05),mats.leaves]],bushes),...many([[one(Leaf.Grass,2,.7,.42),mats.leaves]],grass),...many([[one(Leaf.Heads,2,.55,.5),mats.leaves]],flowers)];
 for(const m of out)m.castShadow=false;return out;
}
/** The old tree on the summit: the city's great tree at little more than half its size, and the blossom it will bear. */
export function summitTree(mats:Materials,blossom:Materials,light:boolean){
 const{wood,leaves}=oldTree(light?2:3),group=new Group(),k=.56,{x,z}=THINGS.tree;
 const body=[new Mesh(wood.geometry(),mats.wood),new Mesh(leaves.geometry(),mats.leaves)];
 // Blossom sits where leaves are: on every third card of the tree itself.
 const b=new Cards(),r=chance(131);for(let i=0;i+3<leaves.p.length/3;i+=light?8:16){const[px,py,pz]=[0,1,2].map(e=>(leaves.p[i*3+e]+leaves.p[(i+2)*3+e])/2);b.card(px,py-.2,pz,r()<.6?Leaf.Heads:Leaf.White,.62,.62,r()*6.28,(r()-.5)*1.6,[1.5,1.45,1.45],.05,[(r()-.5),.8,(r()-.5)])}
 const bloom=new Mesh(b.geometry(),blossom.leaves);blossom.leaves.side=DoubleSide;
 for(const m of[...body,bloom]){m.castShadow=true;group.add(m)}bloom.castShadow=false;
 group.scale.setScalar(k);group.position.set(x-TREE.x*k,SUMMIT-cityGround(TREE.x,TREE.z)*k,z-TREE.z*k);
 bloom.geometry.setDrawRange(0,0);return{group,bloom};
}
