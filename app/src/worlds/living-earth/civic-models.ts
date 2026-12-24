// Models for the community projects, one per stage, built from plain shapes in code. Each stage is one mesh with its
// colours in the corners, so a finished village adds only a dozen draws. Concept forms, not engineering or a design.
import {BoxGeometry,BufferAttribute,BufferGeometry,Color,ConeGeometry,CylinderGeometry,Euler,IcosahedronGeometry,Matrix4,Quaternion,TorusGeometry,Vector3} from 'three';
import {PARTS} from './coop';
import type {WorkId} from './civic';
import type {Solid} from './movement';

type V=readonly[number,number,number];
const WOOD='#a5794d',DARK='#4b3a2c',STONE='#a59c88',PALE='#d8cdb4',EARTH='#b98457',EARTH2='#a8734a',CLAY='#c4704a',LEAF='#6f9a4c',LEAF2='#54803f',SOIL='#5d4630',GLASS='#27435c',STEEL='#8fa3a5',WATER='#3f7f86',STRAW='#cbb27a';
export class Shape{
 private at:number[]=[];private nor:number[]=[];private col:number[]=[];
 private add(g:BufferGeometry,colour:string,p:V,r:V=[0,0,0],s:V=[1,1,1]){
  const m=new Matrix4().compose(new Vector3(...p),new Quaternion().setFromEuler(new Euler(...r)),new Vector3(...s)),q=g.index?g.toNonIndexed():g;q.applyMatrix4(m);q.computeVertexNormals();
  const c=new Color(colour),n=q.attributes.position.count;this.at.push(...q.attributes.position.array);this.nor.push(...q.attributes.normal.array);for(let i=0;i<n;i++)this.col.push(c.r,c.g,c.b);g.dispose();q.dispose();return this;
 }
 box(p:V,s:V,c:string,r:V=[0,0,0]){return this.add(new BoxGeometry(...s),c,p,r)}
 rod(p:V,r0:number,r1:number,h:number,c:string,sides=10,r:V=[0,0,0]){return this.add(new CylinderGeometry(r0,r1,h,sides),c,p,r)}
 cone(p:V,r0:number,h:number,c:string,sides=10){return this.add(new ConeGeometry(r0,h,sides),c,p)}
 ball(p:V,r0:number,c:string,s:V=[1,1,1]){return this.add(new IcosahedronGeometry(r0,1),c,p,[0,p[0]*2,0],s)}
 ring(p:V,r0:number,t:number,c:string,arc=Math.PI*2,r:V=[Math.PI/2,0,0]){return this.add(new TorusGeometry(r0,t,6,28,arc),c,p,r)}
 done(){const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(this.at),3));g.setAttribute('normal',new BufferAttribute(new Float32Array(this.nor),3));g.setAttribute('color',new BufferAttribute(new Float32Array(this.col),3));g.computeBoundingSphere();return g}
}
const posts=(s:Shape,xs:readonly number[],zs:readonly number[],h:number)=>{for(const x of xs)for(const z of zs)s.rod([x,h/2,z],.08,.1,h,WOOD,8)};
const wave=(i:number)=>{const v=Math.sin(i*12.9898)*43758.5453;return v-Math.floor(v)};
function bush(s:Shape,x:number,z:number,size:number,i:number,bloom?:string){s.ball([x,size*.6,z],size*.62,i%2?LEAF:LEAF2,[1,.95,1]);s.ball([x+size*.35,size*.45,z+size*.2],size*.42,i%2?LEAF2:LEAF);if(bloom)for(let k=0;k<5;k++)s.ball([x+Math.cos(k*2.4+i)*size*.5,size*(.75+.25*wave(k+i)),z+Math.sin(k*2.4+i)*size*.5],.06,bloom)}
function tree(s:Shape,x:number,z:number,h:number,i:number,fruit?:string){s.rod([x,h*.28,z],h*.025,h*.045,h*.56,'#6a5440',7);s.ball([x,h*.74,z],h*.27,LEAF);s.ball([x+h*.17,h*.62,z+h*.07],h*.19,LEAF2);s.ball([x-h*.16,h*.6,z-h*.08],h*.19,'#7a9a56');if(fruit)for(let k=0;k<7;k++)s.ball([x+Math.cos(k*2.4+i)*h*.24,h*(.58+.2*wave(k*3+i)),z+Math.sin(k*2.4+i)*h*.24],h*.022,fruit)}

/** Trees and shrubs keep growing after planting: `grown` is 0 to 1. */
const BUILD:Record<WorkId,(s:Shape,stage:number,grown:number)=>void>={
 'rain-tanks':(s,n)=>{s.box([0,.12,0],[5.4,.24,2.6],STONE);if(n>1)for(const x of[-1.55,1.55]){s.rod([x,1.4,0],1.1,1.1,2.3,'#5f8b86',22);s.cone([x,2.75,0],1.2,.45,CLAY,22);for(const y of[.6,1.4,2.2])s.ring([x,y,0],1.11,.03,DARK);s.box([x,.5,1.15],[.1,.1,.2],'#c9a65e')}
  if(n>2){s.rod([0,2.35,0],.06,.06,2.2,STEEL,8,[0,0,Math.PI/2]);posts(s,[-3.4,3.4],[-1.8],3);s.box([0,3.1,-1.4],[7.2,.08,1.6],CLAY,[.16,0,0]);s.rod([0,2.92,-.6],.09,.09,7.2,STEEL,8,[0,0,Math.PI/2])}},
 'solar-roof':(s,n)=>{posts(s,[-2.7,0,2.7],[-1.5],2.3);posts(s,[-2.7,0,2.7],[1.5],3.2);if(n>1){for(const x of[-2.7,0,2.7])s.box([x,2.8,0],[.12,.16,3.5],WOOD,[-.29,0,0]);for(const z of[-1.5,1.5])s.box([0,z<0?2.3:3.2,z],[6,.14,.14],WOOD)}
  if(n>2){for(let i=0;i<4;i++)for(let k=0;k<2;k++)s.box([-2.25+i*1.5,2.94+(k?.24:-.24),(k?.82:-.82)],[1.42,.05,1.58],GLASS,[-.29,0,0]);s.box([0,.45,0],[2.2,.08,.5],WOOD);s.box([-.8,.22,0],[.1,.44,.4],DARK);s.box([.8,.22,0],[.1,.44,.4],DARK)}},
 battery:(s,n)=>{s.box([0,.12,0],[3.4,.24,2.6],STONE);if(n>1){s.box([0,1.2,-.95],[2.8,2,.12],PALE);for(const x of[-1.4,1.4])s.box([x,1.2,0],[.12,2,2],PALE);s.box([0,2.35,0],[3.4,.1,2.7],CLAY,[.1,0,0])}if(n>2)for(const x of[-.85,0,.85]){s.box([x,.95,-.55],[.66,1.3,.5],'#e8e6dd');s.box([x,1.4,-.28],[.3,.06,.02],'#7fe0a0')}},
 'reed-bed':(s,n)=>{s.ring([0,.12,0],3.2,.32,SOIL);if(n>1){s.rod([0,.1,0],3.05,3.05,.14,PALE,28);s.rod([0,.15,0],2.2,2.2,.12,WATER,28)}if(n>2)for(let i=0;i<70;i++){const a=i*2.4,r=.35+2.6*Math.sqrt(i/70),h=1.1+.8*wave(i);s.cone([Math.cos(a)*r,h/2+.1,Math.sin(a)*r],.045,h,i%3?LEAF:'#8aa85a',4);if(i%5===0)s.rod([Math.cos(a)*r,h+.05,Math.sin(a)*r],.05,.05,.26,'#6b4a2f',6)}},
 'food-forest':(s,n,g)=>{s.rod([0,.05,0],6.6,6.8,.12,n>0?'#8a7046':SOIL,30);if(n>1)for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;tree(s,Math.cos(a)*4.3,Math.sin(a)*4.3,1.6+3.4*g,i,['#d9542f','#e6b43c','#7a3f6b'][i%3])}if(n>1)tree(s,0,0,1.9+4.2*g,7,'#d9542f');
  if(n>2){for(let i=0;i<14;i++){const a=i*2.4,r=2+.32*i;bush(s,Math.cos(a)*r*.95,Math.sin(a)*r*.95,.45+.5*g*(.6+.4*wave(i)),i,i%2?'#c94f6d':undefined)}for(let i=0;i<26;i++){const a=i*2.4+1,r=1+.21*i;s.ball([Math.cos(a)*r,.14,Math.sin(a)*r],.26,i%2?'#89a95a':'#77994f',[1,.45,1])}}},
 hedgerow:(s,n,g)=>{for(let i=0;i<7;i++){const x=-5.1+i*1.7;s.rod([x,.4,.9],.03,.03,.8,WOOD,6)}s.rod([0,.72,.9],.015,.015,10.2,STRAW,5,[0,0,Math.PI/2]);if(n>1)for(let i=0;i<9;i++)bush(s,-5+i*1.25,.25*Math.sin(i*2),.6+.95*g*(.75+.25*wave(i)),i,['#e9a03b','#9a87c9','#f0e3a8'][i%3]);if(n>2)s.box([0,.05,0],[11.4,.1,1.9],'#8a7046')},
 creek:(s,n,g)=>{for(let k=0;k<3;k++)for(let i=0;i<5;i++)s.rod([0,.16+.1*(i%2),-3.4+k*3.4+i*.13],.07,.09,3.4,i%2?WOOD:DARK,6,[0,.12*(i-2),Math.PI/2]);
  if(n>1)for(let i=0;i<12;i++){const side=i%2?1:-1,z=-4.6+i*.85,h=.9+2.5*g*(.7+.3*wave(i));s.rod([side*2.1,h/2,z],.03,.05,h,'#7c6a4a',6);if(g>.1)s.ball([side*2.1,h*.8,z],.28+.55*g,i%3?'#8fb06a':'#7ba05c',[.8,1.2,.8])}if(n>2)for(let i=0;i<34;i++){const side=i%2?1:-1;s.cone([side*(1.2+1.9*wave(i)),.22,-5+i*.3],.09,.45,i%4?LEAF:'#e0b94e',4)}},
 'earth-home':(s,n)=>{s.box([0,.2,0],[9.4,.4,5.6],STONE);if(n>1){const h=2.5,y=.4+h/2;s.box([0,y,-2.45],[9,h,.45],EARTH);for(const x of[-4.3,0,4.3])s.box([x,y,0],[.45,h,4.9],x?EARTH:EARTH2);for(const x of[-3.55,-.85,.85,3.55])s.box([x,y,2.45],[1.35,h,.45],EARTH);for(const x of[-2.2,2.2])s.box([x,2.7,2.45],[1.5,.4,.45],EARTH2);for(let i=0;i<5;i++)s.box([0,.65+i*.5,-2.69],[9,.03,.04],EARTH2)}
  if(n>2){s.box([0,3.35,-1.55],[10.4,.16,4],'#6f8a4c',[-.2,0,0]);s.box([0,3.35,1.9],[10.4,.16,3.7],'#7b9656',[.2,0,0]);posts(s,[-4.4,4.4],[3.5],2.95);for(const x of[-2.2,2.2]){s.box([x,1.45,2.4],[1.3,2.1,.08],DARK);s.box([x*1.6,1.7,2.7],[.6,.7,.06],'#ffdf9c')}}},
 'seed-library':(s,n)=>{posts(s,[-1.5,1.5],[-.8,.8],2.4);s.box([0,2.55,0],[3.8,.12,2.4],CLAY,[.12,0,0]);if(n>1){s.box([0,1.2,-.72],[2.9,1.9,.08],WOOD);for(let i=0;i<6;i++)for(let k=0;k<5;k++){s.box([-1.17+i*.47,.5+k*.36,-.58],[.42,.31,.24],k%2?PALE:'#c9a77a');s.ball([-1.17+i*.47,.5+k*.36,-.44],.035,DARK)}}if(n>2){s.box([0,.78,.5],[2.2,.08,.6],WOOD);posts(s,[-1,1],[.5],.75);for(let i=0;i<5;i++)s.rod([-.8+i*.4,.93,.5],.11,.09,.22,['#e6b43c','#c94f6d','#7fae52','#9a87c9','#cf4a35'][i],10)}},
 'open-kitchen':(s,n)=>{s.rod([0,.08,0],4.2,4.3,.16,STONE,28);if(n>1){s.rod([0,.55,-2.3],.95,1.05,.9,STONE,18);s.ball([0,1.25,-2.3],.88,EARTH,[1,.85,1]);s.box([0,1.2,-1.5],[.5,.45,.3],DARK);s.rod([0,2.2,-2.6],.13,.17,1.2,EARTH2,8);posts(s,[-2.8,2.8],[-3,2.6],2.7);s.box([0,2.95,-1.6],[6.6,.12,3.4],CLAY,[-.14,0,0]);s.box([0,2.95,1.5],[6.6,.12,3.4],CLAY,[.14,0,0])}
  if(n>2){s.box([0,.86,1],[3.8,.09,1.1],WOOD);posts(s,[-1.6,1.6],[.7,1.3],.82);for(const z of[.05,1.95])s.box([0,.5,z],[3.6,.08,.36],WOOD);for(const z of[.05,1.95])posts(s,[-1.4,1.4],[z],.46);for(let i=0;i<5;i++)s.rod([-1.4+i*.7,.95,i%2?.75:1.25],.17,.1,.1,i%2?CLAY:'#2f8f86',12)}},
 makers:(s,n)=>{posts(s,[-3,0,3],[-1.8,1.8],2.8);if(n>1){s.box([0,3.1,-1.05],[7.2,.12,2.4],CLAY,[-.2,0,0]);s.box([0,3.1,1.05],[7.2,.12,2.4],CLAY,[.2,0,0])}if(n>2){for(const x of[-1.7,1.7]){s.box([x,.88,-.9],[2.3,.1,.8],WOOD);posts(s,[x-1,x+1],[-1.2,-.6],.84)}s.box([0,1.6,-1.78],[5.6,1.1,.06],WOOD);for(let i=0;i<9;i++)s.box([-2.4+i*.6,1.65,-1.72],[.07,.5+.2*wave(i),.05],i%2?STEEL:DARK);s.rod([2.2,.35,.9],.4,.4,.7,'#7c6a4a',12);s.rod([-1.6,.95,.9],.45,.45,.06,STONE,18)}},
};
export function workGeometry(id:WorkId,stage:number,grown=1){const s=new Shape();if(stage>0)BUILD[id](s,stage,Math.max(0,Math.min(1,grown)));return s.done()}
/** Four stakes and a board: where a project could go. */
export function stakesGeometry(r:number){const s=new Shape(),q=r*.72;for(const x of[-q,q])for(const z of[-q,q])s.rod([x,.35,z],.04,.05,.7,WOOD,6);for(const k of[-q,q]){s.rod([0,.6,k],.012,.012,q*2,STRAW,5,[0,0,Math.PI/2]);s.rod([k,.6,0],.012,.012,q*2,STRAW,5,[Math.PI/2,0,0])}return s.done()}
/** The commons frame, part by part: six posts, the ring beam, then the rafters and lantern. */
export function commonsGeometry(parts:number){const s=new Shape(),R=4.2,h=3;s.rod([0,.07,0],5,5.1,.14,STONE,30);
 for(let i=0;i<Math.min(6,parts);i++){const a=i*Math.PI/3;s.rod([Math.cos(a)*R,h/2,Math.sin(a)*R],.13,.16,h,WOOD,10)}
 if(parts>6)for(let i=0;i<6;i++){const a=(i+.5)*Math.PI/3,d=R*Math.cos(Math.PI/6);s.box([Math.cos(a)*d,h,Math.sin(a)*d],[.2,.24,R],WOOD,[0,-a,0])}
 if(parts>=PARTS){for(let i=0;i<12;i++){const a=i*Math.PI/6;s.rod([Math.cos(a)*R*.56,h+.95,Math.sin(a)*R*.56],.06,.08,4.4,DARK,6,[0,-a,Math.PI/2-.42])}s.ring([0,h+1.85,0],.55,.07,WOOD);s.ball([0,h+1.2,0],.28,'#ffe3a1')}
 return s.done()}

const ring=(n:number,r:number,size:number,off=0):Solid[]=>Array.from({length:n},(_,i)=>({x:Math.cos(i*2*Math.PI/n+off)*r,z:Math.sin(i*2*Math.PI/n+off)*r,r:size}));
/** What blocks walking once a project has that stage, in the site's own frame. */
export function workSolids(id:WorkId,stage:number):Solid[]{
 if(stage<1)return[];const at=(...p:[number,number,number][])=>p.map(([x,z,r])=>({x,z,r}));
 switch(id){
  case'rain-tanks':return stage>1?at([-1.55,0,1.25],[1.55,0,1.25]):[];case'solar-roof':return at([-2.7,-1.5,.15],[0,-1.5,.15],[2.7,-1.5,.15],[-2.7,1.5,.15],[0,1.5,.15],[2.7,1.5,.15]);
  case'battery':return stage>1?at([-.9,-.4,.9],[0,-.4,.9],[.9,-.4,.9]):[];case'food-forest':return stage>1?[...ring(6,4.3,.3,.3),{x:0,z:0,r:.35}]:[];
  case'hedgerow':return stage>1?Array.from({length:9},(_,i)=>({x:-5+i*1.25,z:0,r:.6})):[];
  case'earth-home':return stage>1?at(...Array.from({length:13},(_,i)=>[-4.5+i*.75,-2.45,.42] as [number,number,number]),...[-4.3,0,4.3].flatMap(x=>[-1.6,-.8,0,.8,1.6].map(z=>[x,z,.42] as [number,number,number])),[-3.55,2.45,.6],[-.85,2.45,.6],[.85,2.45,.6],[3.55,2.45,.6],[-2.2,2.45,.6],[2.2,2.45,.6]):[];
  case'seed-library':return stage>1?at([-1,-.7,.45],[0,-.7,.45],[1,-.7,.45]):[];case'open-kitchen':return stage>1?at([0,-2.3,1.15],...(stage>2?[[-1.2,1,.7],[0,1,.7],[1.2,1,.7]] as [number,number,number][]:[])):[];
  case'makers':return at([-3,-1.8,.18],[0,-1.8,.18],[3,-1.8,.18],[-3,1.8,.18],[0,1.8,.18],[3,1.8,.18],...(stage>2?[[-1.7,-.9,.75],[1.7,-.9,.75]] as [number,number,number][]:[]));
  default:return[];
 }
}
export const commonsSolids=(parts:number)=>ring(6,4.2,.2).slice(0,Math.min(6,parts));
