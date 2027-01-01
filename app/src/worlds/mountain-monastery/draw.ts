// Shapes for the mountain: everything still is gathered by what it is made of into a few meshes, so a whole monastery stays a handful
// of draw calls. The grain of the wood, the rows of tiles and the paper of the windows are painted here, once.
import {BoxGeometry,BufferAttribute,BufferGeometry,CanvasTexture,Color,ConeGeometry,CylinderGeometry,DoubleSide,Euler,Group,IcosahedronGeometry,LatheGeometry,Matrix4,Mesh,MeshBasicMaterial,MeshLambertMaterial,Quaternion,RepeatWrapping,SphereGeometry,SRGBColorSpace,Vector2,Vector3,type Material,type Object3D} from 'three';
import {mergeGeometries,mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {dress,picture,type Level} from '../city/look';
import {lumps} from './land';

export const STONE='#c2b59c',PALE='#e9dcc2',WOOD='#7d5a39',DARK='#55402f',TILE='#86453a',GOLD='#d9b26a',SAND='#d8cfb8',PAVE='#d2c8b4';
/** A steady little chance, so that the mountain is the same each time. */
export function chance(seed=5){const next=()=>(seed=seed*16807%2147483647)/2147483647;next();next();return next}

type Kind='stone'|'paved'|'wood'|'plaster'|'tile'|'sand'|'plain';
const KIND:Record<string,Kind>={[STONE]:'stone',[WOOD]:'wood',[DARK]:'wood',[PALE]:'plaster',[SAND]:'sand',[TILE]:'tile',[PAVE]:'paved'};
/** Metres one picture covers, and how much brighter the colour must be to stay itself under the picture. */
const TILE_OF:Record<Kind,[number,number]>={stone:[2.4,1.3],paved:[4,1.65],wood:[1.6,1.25],plaster:[2.2,1],tile:[1.5,1.35],sand:[2.4,.95],plain:[2,1]};
export type Mats=Record<Kind,Material>;

function painted(w:number,h:number,paint:(g:CanvasRenderingContext2D,r:()=>number)=>void){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d')!,chance(w+h));const t=new CanvasTexture(c);t.wrapS=t.wrapT=RepeatWrapping;t.colorSpace=SRGBColorSpace;t.anisotropy=4;return t}
/** Long streaks along the board, and a knot here and there. */
const grain=()=>painted(256,256,(g,r)=>{g.fillStyle='#d8d0c4';g.fillRect(0,0,256,256);
 for(let i=0;i<420;i++){const y=r()*256,v=r()<.6?120+r()*60:230+r()*25;g.strokeStyle=`rgba(${v},${v*.95},${v*.88},${.16+r()*.45})`;g.lineWidth=.6+r()*2.6;g.beginPath();const x=r()*256,l=50+r()*200,b=(r()-.5)*7;for(const d of[0,-256]){g.moveTo(x+d,y);g.quadraticCurveTo(x+d+l/2,y+b,x+d+l,y)}g.stroke()}
 for(let i=0;i<7;i++){const x=r()*256,y=r()*256;g.strokeStyle='rgba(90,66,45,.55)';for(let k=1;k<4;k++){g.beginPath();g.ellipse(x,y,k*3.4,k*1.3,0,0,6.3);g.stroke()}}});
/** Rows of rounded tiles, each row casting on the one below. */
const tiles=()=>painted(256,256,(g,r)=>{g.fillStyle='#6d665f';g.fillRect(0,0,256,256);
 for(let row=0;row<6;row++){const y=row*256/6;for(let i=-1;i<9;i++){const x=(i+(row%2)*.5)*32,v=170+r()*80,q=g.createLinearGradient(x,0,x+32,0);q.addColorStop(0,`rgb(${v*.5},${v*.48},${v*.46})`);q.addColorStop(.5,`rgb(${v},${v*.97},${v*.93})`);q.addColorStop(1,`rgb(${v*.5},${v*.48},${v*.46})`);g.fillStyle=q;g.beginPath();g.moveTo(x+1,y);g.lineTo(x+31,y);g.lineTo(x+31,y+34);g.arc(x+16,y+34,15,0,Math.PI);g.closePath();g.fill()}
  const q=g.createLinearGradient(0,y,0,y+14);q.addColorStop(0,'rgba(20,14,10,.75)');q.addColorStop(1,'rgba(20,14,10,0)');g.fillStyle=q;g.fillRect(0,y,256,14)}});
/** Raked sand: soft furrows and grains. */
const furrows=()=>painted(256,256,(g,r)=>{g.fillStyle='#d6d0c4';g.fillRect(0,0,256,256);for(let i=0;i<8;i++){const y=i*32;for(const[o,c]of[[0,'rgba(90,76,56,.34)'],[9,'rgba(255,250,236,.75)']] as const){g.strokeStyle=c;g.lineWidth=8;g.beginPath();for(let x=0;x<=256;x+=8)g.lineTo(x,y+o+8+Math.sin(x/256*6.283*2)*3);g.stroke()}}
 for(let i=0;i<2600;i++){const v=r()<.5?90:250;g.fillStyle=`rgba(${v},${v*.93},${v*.8},.4)`;g.fillRect(r()*256,r()*256,2,2)}});
/** Paper over a wooden lattice, brighter in the middle of the room behind it. */
export const paper=()=>painted(128,128,(g,r)=>{const q=g.createRadialGradient(64,64,6,64,64,90);q.addColorStop(0,'#fff6dc');q.addColorStop(1,'#f1d9a6');g.fillStyle=q;g.fillRect(0,0,128,128);
 for(let i=0;i<500;i++){g.fillStyle=`rgba(150,110,60,${r()*.09})`;g.fillRect(r()*128,r()*128,1+r()*5,1)}g.fillStyle='#6b4a2e';for(let i=0;i<3;i++){g.fillRect(i*64-3,0,6,128);g.fillRect(0,i*64-3,128,6)}g.fillRect(31,0,2,128);g.fillRect(95,0,2,128)});

export function builtMaterials(level:Level):Mats{
 const relief=level!=='low',stone=relief?{normalMap:picture('stone-relief',false),normalScale:new Vector2(.7,.7)}:{};
 const make=(name:Kind,o:ConstructorParameters<typeof MeshLambertMaterial>[0])=>dress(new MeshLambertMaterial({vertexColors:true,...o}),'mono-'+name+level);
 return{stone:make('stone',{map:picture('stone'),...stone}),paved:make('paved',{map:picture('paving'),...(relief?{normalMap:picture('paving-relief',false)}:{})}),
  wood:make('wood',{map:grain()}),plaster:make('plaster',{normalMap:picture('stone-relief',false),normalScale:new Vector2(.45,.45)}),
  sand:make('sand',{map:furrows()}),tile:make('tile',{map:tiles(),side:DoubleSide}),plain:make('plain',{side:DoubleSide})};
}

/** A smooth lumpy stone of radius r. */
export function pebble(r:number,seed=1,detail=2){
 const g=mergeVertices(new IcosahedronGeometry(r,detail).deleteAttribute('uv').deleteAttribute('normal')),p=g.getAttribute('position');
 for(let i=0;i<p.count;i++){const x=p.getX(i)/r,y=p.getY(i)/r,z=p.getZ(i)/r,k=1+.28*lumps(x*1.6+seed,z*1.6+y*1.2);p.setXYZ(i,x*r*k,y*r*k,z*r*k)}
 g.computeVertexNormals();return g;
}
/** Each face takes the picture from the side it looks to, so nothing stretches. */
function project(g:BufferGeometry,tile:number){
 const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i+=3){let ax=0,ay=0,az=0;for(let k=0;k<3;k++){ax+=Math.abs(n.getX(i+k));ay+=Math.abs(n.getY(i+k));az+=Math.abs(n.getZ(i+k))}
  for(let k=i;k<i+3;k++){const x=p.getX(k),y=p.getY(k),z=p.getZ(k),up=ay>=ax&&ay>=az;
   // boards run with their longer side: along x on floors and walls, upright on posts
   const u=up?x:ax>az?z:x,v=up?z:y;uv[k*2]=u/tile;uv[k*2+1]=v/tile}}
 g.setAttribute('uv',new BufferAttribute(uv,2));
}
type Put={x?:number;y?:number;z?:number;rx?:number;ry?:number;rz?:number;sx?:number;sy?:number;sz?:number};
export class Pile{
 /** `lean` is the phone's pile: fewer sides, and no undersides that nobody sees. */
 constructor(readonly lean=false){}
 private all=new Map<Kind,BufferGeometry[]>();
 add(g:BufferGeometry,colour:string,p:Put={},jitter=0,r?:()=>number){
  const n=g.index?g.toNonIndexed():g;if(n!==g)g.dispose();if(!n.getAttribute('normal'))n.computeVertexNormals();
  const kind=KIND[colour]??'plain',[tile,gain]=TILE_OF[kind],own=kind==='tile'&&n.getAttribute('uv');
  const c=new Color(colour).multiplyScalar(gain),count=n.getAttribute('position').count,data=new Float32Array(count*3);if(jitter&&r){const k=1+(r()-.5)*jitter;c.multiplyScalar(k)}
  for(let i=0;i<count;i++)c.toArray(data,i*3);n.setAttribute('color',new BufferAttribute(data,3));
  n.applyMatrix4(new Matrix4().compose(new Vector3(p.x??0,p.y??0,p.z??0),new Quaternion().setFromEuler(new Euler(p.rx??0,p.ry??0,p.rz??0)),new Vector3(p.sx??1,p.sy??1,p.sz??1)));
  if(!own)project(n,tile);let list=this.all.get(kind);if(!list)this.all.set(kind,list=[]);list.push(n);return this}
 /** A block from its underside `y0` to its top `y1`. */
 box(colour:string,x:number,y0:number,y1:number,z:number,w:number,d:number,jitter=0,r?:()=>number){const g=new BoxGeometry(w,y1-y0,d);if(this.lean){const i=Array.from(g.index!.array);i.splice(18,6);g.setIndex(i)}return this.add(g,colour,{x,y:(y0+y1)/2,z},jitter,r)}
 /** A post from `y0` to `y1`. */
 post(colour:string,x:number,y0:number,y1:number,z:number,top:number,low=top,sides=7){return this.add(new CylinderGeometry(top,low,y1-y0,this.lean?Math.min(sides,5):sides,1,this.lean&&top<.06),colour,{x,y:(y0+y1)/2,z})}
 ball(colour:string,x:number,y:number,z:number,r:number,squash=1,sides=10){return this.add(new SphereGeometry(r,this.lean?6:sides,this.lean?4:Math.max(5,sides>>1)),colour,{x,y,z,sy:squash})}
 cone(colour:string,x:number,y:number,z:number,r:number,h:number,sides=7){return this.add(new ConeGeometry(r,h,sides),colour,{x,y:y+h/2,z})}
 lathe(colour:string,x:number,y:number,z:number,profile:[number,number][],sides=12,ry=0){return this.add(new LatheGeometry(profile.map(([a,b])=>new Vector2(a,b)),this.lean?Math.ceil(sides*.6):sides),colour,{x,y,z,ry})}
 /** A roof over w by d: four hollow slopes of tiles, eaves that sweep up to the corners, a ridge along x. */
 roof(x:number,y:number,z:number,w:number,d:number,h:number,colour=TILE){
  const a=w/2+1,b=d/2+1,ridge=Math.max(.3,w/2-d/2),up=.62,NU=10,NV=5;
  const face=(e0:number[],e1:number[],t0:number[],t1:number[])=>{
   const at=(i:number,j:number)=>{const u=i/NU,v=j/NV,s=2*u-1,q=[0,1,2].map(k=>(e0[k]+(e1[k]-e0[k])*u)*(1-v)+(t0[k]+(t1[k]-t0[k])*u)*v);q[1]=h*v**1.55+up*Math.abs(s)**3*(1-v)**2;return q};
   const p:number[]=[],uv:number[]=[],len=Math.hypot(e1[0]-e0[0],e1[2]-e0[2]),slope=Math.hypot(h,b);
   for(let i=0;i<NU;i++)for(let j=0;j<NV;j++)for(const[m,n]of[[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]]){const q=at(m,n);p.push(q[0],q[1],q[2]);uv.push((m/NU-.5)*len*(1-.5*n/NV)/1.5,n/NV*slope/1.5)}
   const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));g.computeVertexNormals();this.add(g,colour,{x,y,z});
   // the board under the eave
   for(let i=0;i<NU;i++){const m=at(i,0),n=at(i+1,0),l=Math.hypot(n[0]-m[0],n[1]-m[1],n[2]-m[2]),across=Math.abs(n[0]-m[0])>Math.abs(n[2]-m[2]);this.add(new BoxGeometry(l+.04,.14,.16),DARK,{x:x+(m[0]+n[0])/2,y:y+(m[1]+n[1])/2-.07,z:z+(m[2]+n[2])/2,ry:across?0:Math.PI/2,rz:across?Math.atan2(n[1]-m[1],n[0]-m[0]):-Math.atan2(n[1]-m[1],n[2]-m[2])})}
  };
  const c=[[-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b]],t=[[-ridge,h,0],[ridge,h,0]];
  face(c[1],c[0],t[1],t[0]);face(c[3],c[2],t[0],t[1]);face(c[2],c[1],t[1],t[1]);face(c[0],c[3],t[0],t[0]);
  // rounded tiles down the four hips and along the ridge
  for(const[cx,cz]of[[-a,-b],[a,-b],[a,b],[-a,b]])for(let j=0;j<NV;j++){const q=(v:number)=>new Vector3(cx+(Math.sign(cx)*ridge-cx)*v,h*v**1.55+up*(1-v)**2+.06,cz*(1-v)),m=q(j/NV),n=q((j+1)/NV),dir=n.clone().sub(m),g=new CylinderGeometry(.1,.11,dir.length()+.08,6);g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),dir.normalize()));this.add(g,DARK,{x:x+(m.x+n.x)/2,y:y+(m.y+n.y)/2,z:z+(m.z+n.z)/2})}
  this.box(DARK,x,y+h-.08,y+h+.24,z,ridge*2+.4,.3);for(const s of[-1,1])this.ball(GOLD,x+s*(ridge+.1),y+h+.38,z,.18);return this}
 /** One mesh of one material, or one mesh for each thing this is made of. */
 mesh(m:Material):Mesh;mesh(m:Mats):Object3D;mesh(m:Material|Mats):Object3D{
  const join=(list:BufferGeometry[])=>{for(const a of list)if(!a.getAttribute('uv'))project(a,2);const g=mergeGeometries(list,false)!;for(const a of list)a.dispose();return g};
  const kinds=[...this.all];this.all=new Map();
  if((m as Material).isMaterial)return new Mesh(kinds.length?join(kinds.flatMap(k=>k[1])):new BufferGeometry(),m as Material);
  const out=kinds.map(([k,list])=>new Mesh(join(list),(m as Mats)[k]));if(out.length===1)return out[0];const g=new Group();g.add(...out);return g}
}
export const glowing=(map?:CanvasTexture)=>new MeshBasicMaterial({vertexColors:true,map:map??null,toneMapped:false});
