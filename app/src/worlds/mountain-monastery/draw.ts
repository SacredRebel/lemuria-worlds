// Shapes for the mountain: everything still is gathered by colour into one mesh, so a whole monastery is a handful of draw calls.
import {BoxGeometry,BufferAttribute,BufferGeometry,Color,ConeGeometry,CylinderGeometry,DoubleSide,Euler,LatheGeometry,Matrix4,Mesh,MeshBasicMaterial,MeshLambertMaterial,Quaternion,SphereGeometry,Vector2,Vector3,type Material} from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const STONE='#c2b59c',PALE='#e9dcc2',WOOD='#7d5a39',DARK='#55402f',TILE='#86453a',GOLD='#d9b26a',LEAF='#3f5f45',SAND='#d8cfb8';
/** A steady little chance, so that the mountain is the same each time. */
export function chance(seed=5){const next=()=>(seed=seed*16807%2147483647)/2147483647;next();next();return next}
type Put={x?:number;y?:number;z?:number;rx?:number;ry?:number;rz?:number;sx?:number;sy?:number;sz?:number};
export class Pile{
 private all:BufferGeometry[]=[];
 add(g:BufferGeometry,colour:string,p:Put={},jitter=0,r?:()=>number){
  const n=g.index?g.toNonIndexed():g;if(n!==g)g.dispose();n.deleteAttribute('uv');
  const c=new Color(colour),count=n.getAttribute('position').count,data=new Float32Array(count*3);if(jitter&&r){const k=1+(r()-.5)*jitter;c.multiplyScalar(k)}
  for(let i=0;i<count;i++)c.toArray(data,i*3);n.setAttribute('color',new BufferAttribute(data,3));
  n.applyMatrix4(new Matrix4().compose(new Vector3(p.x??0,p.y??0,p.z??0),new Quaternion().setFromEuler(new Euler(p.rx??0,p.ry??0,p.rz??0)),new Vector3(p.sx??1,p.sy??1,p.sz??1)));this.all.push(n);return this}
 /** A block from its underside `y0` to its top `y1`. */
 box(colour:string,x:number,y0:number,y1:number,z:number,w:number,d:number,jitter=0,r?:()=>number){return this.add(new BoxGeometry(w,y1-y0,d),colour,{x,y:(y0+y1)/2,z},jitter,r)}
 /** A post from `y0` to `y1`. */
 post(colour:string,x:number,y0:number,y1:number,z:number,top:number,low=top,sides=7){return this.add(new CylinderGeometry(top,low,y1-y0,sides),colour,{x,y:(y0+y1)/2,z})}
 ball(colour:string,x:number,y:number,z:number,r:number,squash=1,sides=10){return this.add(new SphereGeometry(r,sides,Math.max(5,sides>>1)),colour,{x,y,z,sy:squash})}
 cone(colour:string,x:number,y:number,z:number,r:number,h:number,sides=7){return this.add(new ConeGeometry(r,h,sides),colour,{x,y:y+h/2,z})}
 lathe(colour:string,x:number,y:number,z:number,profile:[number,number][],sides=12,ry=0){return this.add(new LatheGeometry(profile.map(([a,b])=>new Vector2(a,b)),sides),colour,{x,y,z,ry})}
 /** A roof over w by d with upturned corners and a ridge along x. */
 roof(x:number,y:number,z:number,w:number,d:number,h:number,colour=TILE){
  const a=w/2+.9,b=d/2+.9,ridge=Math.max(.3,w/2-d/2),up=.45,p:number[]=[],tri=(...v:number[][])=>v.forEach(q=>p.push(...q));
  const c=[[-a,up,-b],[a,up,-b],[a,up,b],[-a,up,b]],m=[[0,0,-b],[a,0,0],[0,0,b],[-a,0,0]],t=[[-ridge,h,0],[ridge,h,0]];
  // front and back slopes, then the two gables; each eave dips in its middle so that the corners turn up
  tri(c[0],m[0],t[0],m[0],t[1],t[0],m[0],c[1],t[1]);tri(c[2],m[2],t[1],m[2],t[0],t[1],m[2],c[3],t[0]);
  tri(c[1],m[1],t[1],m[1],c[2],t[1]);tri(c[3],m[3],t[0],m[3],c[0],t[0]);
  const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.computeVertexNormals();this.add(g,colour,{x,y,z});
  this.box(DARK,x,y+h-.05,y+h+.22,z,ridge*2+.5,.3);for(const s of[-1,1])this.ball(GOLD,x+s*(ridge+.2),y+h+.35,z,.18);return this}
 mesh(m:Material){if(!this.all.length)return new Mesh(new BufferGeometry(),m);const g=mergeGeometries(this.all,false)!;for(const a of this.all)a.dispose();this.all=[];if(!g.getAttribute('normal'))g.computeVertexNormals();return new Mesh(g,m)}
}
export const solid=()=>new MeshLambertMaterial({vertexColors:true,side:DoubleSide,flatShading:true});
export const glowing=()=>new MeshBasicMaterial({vertexColors:true});
