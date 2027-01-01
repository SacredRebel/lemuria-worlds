// A traveller's body: a capsule against the collision model, with doors and the bridge as boxes that can go away.
// How it walks, runs, turns, stops, swims and jumps is the movement kit's (src/movement); where it can go is settled here.
import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {STAR_WALK} from '../../avatar-pack/made-walks';
import {createMover,place as putMover,stepMover,TABLE,type Mover} from '../../movement/index.mjs';
import PLAN from './data/plan.json';
export const RADIUS=.32,TALL=1.72,STEP=.64;
/** What the kit is told of the ground: none in the air and in deep water, a level floor otherwise. */
const FLOOR={ground:()=>0},NONE={ground:()=>-1e6};
export type Block={id:string;x:number;y:number;z:number;yaw:number;hx:number;hy:number;hz:number;on:boolean};
export async function loadSolid(url:string){
 const s=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url)).scene;s.updateMatrixWorld(true);const pos:number[][]=[];let n=0;const parts:{p:Float32Array;i:ArrayLike<number>}[]=[];
 s.traverse(o=>{const m=o as T.Mesh;if(!m.isMesh)return;const g=m.geometry.clone().applyMatrix4(m.matrixWorld);parts.push({p:g.attributes.position.array as Float32Array,i:g.index!.array});n+=g.attributes.position.count});void pos;
 const P=new Float32Array(n*3),I=new Uint32Array(parts.reduce((a,q)=>a+q.i.length,0));let v=0,k=0;for(const q of parts){P.set(q.p,v*3);for(let i=0;i<q.i.length;i++)I[k++]=q.i[i]+v;v+=q.p.length/3}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setIndex(new T.BufferAttribute(I,1));return new MeshBVH(g,{maxLeafTris:8} as object);
}
export type Solid=Awaited<ReturnType<typeof loadSolid>>;
const river=PLAN.river as number[][],pool=PLAN.pool as number[],cen=PLAN.cenote;
/** Height of open water here, or null where there is none. */
export function waterAt(x:number,z:number):number|null{
 const n=-z;if(Math.hypot(x-cen.x,n-cen.n)<cen.r+1)return cen.water;if(Math.hypot(x-pool[0],n-pool[1])<pool[2]*1.1)return pool[3];
 let best=1e9,lv=0;for(let i=1;i<river.length;i++){const a=river[i-1],b=river[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(n-a[1])*dy)/(dx*dx+dy*dy))),d=Math.hypot(x-a[0]-t*dx,n-a[1]-t*dy);if(d<best){best=d;lv=a[2]+(b[2]-a[2])*t}}return best<15?lv:null;
}
const FEET=[[0,0],[.16,0],[-.16,0],[0,.16],[0,-.16]] as const;
const box=new T.Box3(),seg=new T.Line3(),tp=new T.Vector3(),cp=new T.Vector3(),nor=new T.Vector3(),ray=new T.Ray(),dirv=new T.Vector3();
export class Body{
 at=new T.Vector3();vel=new T.Vector3();ground=true;swim=false;yaw=0;speed=0;air=0;safe=new T.Vector3();private since=0;/** What the kit knows of this walker; `mover` is the same, put where the body is. */private legs=createMover();
 constructor(private solid:Solid,private blocks:Block[]){}
 place(p:T.Vector3,yaw=this.yaw){this.at.copy(p);this.at.y+=.05;this.vel.set(0,0,0);this.yaw=yaw;this.safe.copy(this.at);this.ground=true}
 /** wish: direction along the ground, already turned to the camera, no longer than 1. */
 step(dt:number,wish:T.Vector3,run:boolean,jump:boolean,full=false,o:{crouch?:boolean;/** As this world was made. */made?:boolean}={}){
  const m=this.legs,said=m.events,was=this.ground,g=o.made?STAR_WALK.gravity:TABLE.gravity;
  if(o.made){const top=(run||full?STAR_WALK.run:STAR_WALK.walk)*(this.swim?.55:1),f=1-Math.exp(-(this.ground||this.swim?14:3.5)*dt);this.vel.x+=(wish.x*top-this.vel.x)*f;this.vel.z+=(wish.z*top-this.vel.z)*f;if(wish.lengthSq()>.01){let d=(Math.atan2(wish.x,wish.z)-this.yaw)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;this.yaw+=d*(1-Math.exp(-12*dt))}m.want=wish.length()*top;m.crouch=false}
  else{if(Math.abs(m.yaw-this.yaw)>1e-6)putMover(m,0,0,0,this.yaw);m.mode=this.swim?'swim':this.ground?'ground':'air';m.x=m.y=m.z=0;m.vx=this.vel.x;m.vz=this.vel.z;m.vy=0;m.speed=Math.hypot(m.vx,m.vz);
  stepMover(m,{x:wish.x,z:wish.z,run:full,sprint:run,crouch:o.crouch},this.swim||!this.ground?NONE:FLOOR,dt);this.vel.x=m.vx;this.vel.z=m.vz;this.yaw=m.yaw}
  const w=waterAt(this.at.x,this.at.z),deep=w===null?-1:w-this.at.y;this.swim=deep>1.15;
  if(this.swim){this.vel.y+=((deep-1.25)*5-this.vel.y)*Math.min(1,dt*6);this.wet=1.6}
  else this.vel.y=Math.max(-28,this.vel.y-g*dt);
  // Anyone who falls in can pull themselves out: push against the bank.
  this.wet=Math.max(0,this.wet-dt);if(this.wet>0&&this.touch&&wish.lengthSq()>.1&&w!==null&&this.at.y<w+2.4)this.vel.y=3.4;
  if(jump&&this.ground&&!this.swim&&!m.crouch){this.vel.y=o.made?STAR_WALK.jump:Math.sqrt(2*TABLE.gravity*TABLE.jump);this.ground=false;m.jumps=1;m.turn=null;said.push('jump')}
  const n=Math.max(1,Math.ceil(this.vel.length()*dt/.14)),h=dt/n;let on=this.ground;this.touch=false;const falls=-this.vel.y;
  for(let i=0;i<n;i++){this.at.addScaledVector(this.vel,h);this.push();on=this.stand(on)}
  this.ground=on;if(on&&!was&&!this.swim){m.hit=falls;m.jumps=0;said.push('land')}else if(!on&&was&&!said.includes('jump'))said.push('fall');
  if(said!==m.events)m.events=[...said,...m.events];if(on&&this.vel.y<0)this.vel.y=-1;this.air=on||this.swim?0:this.air+dt;this.lift*=Math.exp(-13*dt);
  const flat=Math.hypot(this.vel.x,this.vel.z);this.speed=flat;
  if((this.since+=dt)>1&&on){this.since=0;this.safe.copy(this.at)}if(this.at.y<-60||!Number.isFinite(this.at.y))this.place(this.safe);
 }
 touch=false;private wet=0;
 /** The kit's own state of this walker where the body really is: what the figure is posed from. Whoever reads its events empties them. */
 get mover():Mover{const m=this.legs;m.mode=this.swim?'swim':this.ground?'ground':'air';m.x=this.at.x;m.y=this.at.y+(this.swim?.1:0);m.z=this.at.z;m.vx=this.vel.x;m.vz=this.vel.z;m.vy=this.ground?0:this.vel.y;m.yaw=this.yaw;m.speed=this.speed;return m}
 /** The floor under a foot. */
 floor=(x:number,z:number,from:number)=>{let best=-Infinity;const top=from+.1;ray.origin.set(x,top,z);ray.direction.set(0,-1,0);const t=this.solid.raycastFirst(ray,T.DoubleSide);if(t&&t.face&&Math.abs(t.face.normal.y)>.5)best=top-t.distance;for(const b of this.blocks){if(!b.on)continue;const c=Math.cos(b.yaw),s=Math.sin(b.yaw),mx=x-b.x,mz=z-b.z,f=b.y+b.hy;if(f>best&&f<=top&&Math.abs(mx*c-mz*s)<=b.hx&&Math.abs(mx*s+mz*c)<=b.hz)best=f}return best};
 /** The way a move itself covers (a cartwheel): walked along the same walls and floors. */
 carry=(x:number,z:number)=>{const{at}=this,X=at.x,Y=at.y,Z=at.z,lift=this.lift;at.x+=x;at.z+=z;this.push();if(!this.stand(true))at.set(X,Y,Z);this.lift=lift};
 /** How far the feet jumped on a step just now. The picture follows over a moment, so stairs feel smooth. */
 lift=0;
 /** Rays under the feet find the floor. It may be a knee higher than the last one, or a little lower. */
 private stand(was:boolean){
  if(this.vel.y>.5&&!this.wet)return false;let best=-1e9,steep:T.Vector3|null=null;const top=this.at.y+STEP;
  for(const[ox,oz]of FEET){const x=this.at.x+ox,z=this.at.z+oz;ray.origin.set(x,top,z);ray.direction.set(0,-1,0);const t=this.solid.raycastFirst(ray,T.DoubleSide);if(t&&t.face){const y=top-t.distance,ny=Math.abs(t.face.normal.y);if(ny>.62)best=Math.max(best,y);else if(!ox&&!oz&&y>this.at.y-.02){steep=nor.copy(t.face.normal);if(steep.y<0)steep.negate();this.at.x+=steep.x*.06;this.at.z+=steep.z*.06;if(this.at.y<y)this.at.y=y}}
   for(const b of this.blocks){if(!b.on)continue;const c=Math.cos(b.yaw),s=Math.sin(b.yaw),mx=x-b.x,mz=z-b.z,f=b.y+b.hy;if(Math.abs(mx*c-mz*s)<=b.hx&&Math.abs(mx*s+mz*c)<=b.hz&&f<=top)best=Math.max(best,f)}}
  if(best<-1e8||this.swim&&best<this.at.y-.05)return false;const d=best-this.at.y;if(d<(was?-.36:-.03))return false;if(Math.abs(d)>.05)this.lift=Math.max(-.6,Math.min(.6,this.lift-d));this.at.y=best;return true;
 }
 /** Moves the upper body out of whatever it is in. Below the knee is left to stand(). */
 private push(){
  for(let round=0;round<3;round++){
   seg.start.set(this.at.x,this.at.y+STEP+RADIUS,this.at.z);seg.end.set(this.at.x,this.at.y+TALL-RADIUS,this.at.z);box.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end);box.min.addScalar(-RADIUS);box.max.addScalar(RADIUS);let moved=false;
   const out=(d:number,v:T.Vector3)=>{const deep=RADIUS-d;if(deep<=0)return;moved=true;seg.start.addScaledVector(v,deep);seg.end.addScaledVector(v,deep);if(Math.abs(v.y)<.62)this.touch=true;const into=this.vel.dot(v);if(into<0)this.vel.addScaledVector(v,-into)};
   this.solid.shapecast({intersectsBounds:b=>b.intersectsBox(box),intersectsTriangle:tri=>{const d=tri.closestPointToSegment(seg,tp,cp);if(d<RADIUS){if(d<1e-5)tri.getNormal(nor);else nor.copy(cp).sub(tp).divideScalar(d);
    out(d,nor)}return false}});
   for(const b of this.blocks){if(!b.on)continue;const c=Math.cos(b.yaw),s=Math.sin(b.yaw),mx=(seg.start.x-b.x),mz=(seg.start.z-b.z),lx=mx*c-mz*s,lz=mx*s+mz*c,y0=seg.start.y-b.y,y1=seg.end.y-b.y;
    const px=Math.min(b.hx,Math.max(-b.hx,lx)),pz=Math.min(b.hz,Math.max(-b.hz,lz)),py=y0>b.hy?b.hy:y1<-b.hy?-b.hy:Math.min(b.hy,Math.max(-b.hy,y0)),sy=Math.min(y1,Math.max(y0,py)),dx=lx-px,dy=sy-py,dz=lz-pz,d=Math.hypot(dx,dy,dz);if(d>=RADIUS)continue;
    if(d>1e-5)nor.set((dx*c+dz*s)/d,dy/d,(-dx*s+dz*c)/d);else{const e=lz>0?1:-1;nor.set(s*e,0,c*e)}out(d,nor)}
   this.at.set(seg.start.x,seg.start.y-STEP-RADIUS,seg.start.z);if(!moved)break}
 }
 /** How far the way is clear from a point, up to `far`. */
 clear(from:T.Vector3,to:T.Vector3,far:number){dirv.copy(to).normalize();ray.origin.copy(from);ray.direction.copy(dirv);const h=this.solid.raycastFirst(ray,T.DoubleSide);let d=h?Math.min(far,h.distance):far;
  for(const b of this.blocks){if(!b.on||b.hy<.5)continue;const c=Math.cos(b.yaw),s=Math.sin(b.yaw),ox=from.x-b.x,oz=from.z-b.z,o=[ox*c-oz*s,from.y-b.y,ox*s+oz*c],v=[dirv.x*c-dirv.z*s,dirv.y,dirv.x*s+dirv.z*c],H=[b.hx,b.hy,b.hz];let a=0,z=d,ok=true;for(let i=0;i<3;i++){if(Math.abs(v[i])<1e-6){if(Math.abs(o[i])>H[i])ok=false;continue}const p=(-H[i]-o[i])/v[i],q=(H[i]-o[i])/v[i];a=Math.max(a,Math.min(p,q));z=Math.min(z,Math.max(p,q))}if(ok&&a<z&&a>0)d=Math.min(d,a)}return d}
}
