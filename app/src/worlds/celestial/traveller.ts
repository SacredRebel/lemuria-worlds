// The player's own figure on the ground: the same robe, hood, cape and wings (hero.ts), with feet that stand where they are set, cloth
// that follows the body, a crouch and the practices a robe can show. In the air, and for everybody else, hero.ts poses them as it
// always did; "As this world was made" gives the player that walk back too.
import * as THREE from 'three';
import {bendLeg,drape,Legs,Robe,type Manner} from '../../movement/index.mjs';
import {figure,type Figure,type Pose} from './hero';
export type Grounded={/** Sitting, breathing in, bowing, crouching: 0 to 1. */sit:number;breath:number;bow:number;crouch:number;manner:Manner|null;/** The floor under a foot. */ground:(x:number,z:number)=>number};
export type Traveller=Figure&{/** With `k` the kit walks it, without it the walk of this world. */go:(p:Pose,dt:number,k:Grounded|null)=>void};
const WAIST=.98,HIP=.8,THIGH=.375,SHIN=.35,WIDE=.1,X=new THREE.Vector3(1,0,0);
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v)),soft=(v:number)=>v*v*(3-2*v),mix=(a:number,b:number,k:number)=>a+(b-a)*k;
type Cloth={p:THREE.BufferAttribute;n:THREE.BufferAttribute;rest:Float32Array;up:Float32Array;all:number[]};
/** The meshes of one part as loose points in the part's own space, y moved by `high`; their materials and shadows stay. */
function loosen(part:THREE.Object3D,high:number):Cloth[]{
 part.updateMatrixWorld(true);const back=part.matrixWorld.clone().invert(),out:Cloth[]=[],m4=new THREE.Matrix4(),v=new THREE.Vector3(),n3=new THREE.Matrix3(),found:THREE.Mesh[]=[];part.traverse(o=>{if((o as THREE.Mesh).isMesh)found.push(o as THREE.Mesh)});
 for(const m of found){m4.multiplyMatrices(back,m.matrixWorld);n3.getNormalMatrix(m4);const g=m.geometry,a=g.getAttribute('position'),b=g.getAttribute('normal'),P=new Float32Array(a.count*3),N=new Float32Array(a.count*3);
  for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m4);P.set([v.x,v.y+high,v.z],i*3);if(b){v.fromBufferAttribute(b,i).applyMatrix3(n3).normalize();N.set([v.x,v.y,v.z],i*3)}}
  const own=new THREE.BufferGeometry();for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')own.setAttribute(k,g.getAttribute(k));const p=new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage),n=new THREE.BufferAttribute(N,3).setUsage(THREE.DynamicDrawUsage);own.setAttribute('position',p);own.setAttribute('normal',n);own.setIndex(g.index);
  m.geometry=own;m.removeFromParent();m.position.set(0,-high,0);m.quaternion.identity();m.scale.setScalar(1);part.add(m);out.push({p,n,rest:P.slice(),up:N.slice(),all:Array.from({length:a.count},(_,i)=>i)})}
 return out;
}
export function traveller(parts:Map<string,THREE.Object3D>):Traveller{
 const f=figure(parts),{P,lean}=f,o=f.o,robe=new Robe(),walk=new Legs({hip:HIP,wide:WIDE,thigh:THIGH,shin:SHIN});let made=true,fly=0,prayer=0,steps=0,last=0,low=0;
 // The legs hang from the hips of the whole figure, not from the leaning robe; flying they stretch out behind it.
 const legs=[P.legR,P.legL].map(g=>({g,home:g.position.clone(),cloth:[] as Cloth[]})),upper=new THREE.Group(),robes:Cloth[]=[];let cape:Cloth[]=[];
 const body=P.body,above=Object.keys(P).filter(k=>k!=='body'&&!k.startsWith('leg')).map(k=>P[k]);
 /** Half the width of the robe as it is drawn, its front and its back, every 10 cm from the floor up: no knee comes out through it. */
 const ring:number[][]=[];
 function onKit(){
  made=false;if(!robes.length){robes.push(...loosen(body,WAIST));for(const l of legs)l.cloth=loosen(l.g,0);cape=loosen(P.cape,P.cape.position.y+WAIST);
   for(let h=0;h<14;h++){const q=[.05,.05,-.05];for(const c of robes)for(let i=0;i<c.rest.length;i+=3)if(Math.abs(c.rest[i+1]-h*.1)<.09){q[0]=Math.max(q[0],Math.abs(c.rest[i]));q[1]=Math.max(q[1],c.rest[i+2]);q[2]=Math.min(q[2],c.rest[i+2])}ring.push(q)}lean.add(upper)}
  for(const q of above)upper.add(q);for(const l of legs)o.add(l.g);
 }
 function asDrawn(){
  made=true;for(const q of above)lean.add(q);for(const l of legs){lean.add(l.g);l.g.position.copy(l.home);l.g.quaternion.identity();l.g.visible=true;for(const c of l.cloth)put(c)}for(const c of[...robes,...cape])put(c);lean.scale.setScalar(1);P.cape.rotation.z=0;
 }
 const put=(c:Cloth)=>{(c.p.array as Float32Array).set(c.rest);(c.n.array as Float32Array).set(c.up);c.p.needsUpdate=c.n.needsUpdate=true};
 /** What would go into the ground lies on it, spread around the body. */
 const pool=(a:Float32Array,floor:number,spread:number)=>{for(let j=0;j<a.length;j+=3){const under=floor-a[j+1];if(under<=0)continue;const l=Math.hypot(a[j],a[j+2])||1,k=1+under*spread/l;a[j]*=k;a[j+2]*=k;a[j+1]=floor+(j%5)*.002}};
 const inside=(a:Float32Array,hip:number,drop:number)=>{for(let j=0;j<a.length;j+=3){const y=a[j+1]+HIP-drop,held=clamp((y-.22)/.16);if(!held)continue;const t=clamp(y*10,0,12.99),i=Math.floor(t),q=ring[i],r=ring[i+1],u=t-i,w=clamp((1.1-y)/.9)**2,x=a[j]+hip+robe.side*w+(y-WAIST)*Math.sin(lean.rotation.z),z=a[j+2]+robe.back*w-(y-WAIST)*Math.sin(lean.rotation.x),W=mix(q[0],r[0],u),D=z>0?mix(q[1],r[1],u):-mix(q[2],r[2],u),far=Math.hypot(x/W,z/D);if(far>.86){const k=1-held*(1-.86/far);a[j]-=x-x*k;a[j+2]-=z-z*k}}};
 const q0=new THREE.Quaternion(),v=new THREE.Vector3(),go=(p:Pose,dt:number,k:Grounded|null)=>{
  if(!k){if(!made)asDrawn();f.pose(p,dt);steps=f.step;return}if(made)onKit();
  const flying=p.act==='glide'||p.act==='fly';fly+=((flying?1:0)-fly)*(1-Math.exp(-dt*7));if(fly<.002&&!flying)fly=0;const was={x:lean.rotation.x,z:lean.rotation.z};f.pose(p,dt);
  const sit=soft(k.sit)*(1-fly),crouch=k.crouch*(1-fly),on=1-fly,M=k.manner;robe.manner=flying?null:M;robe.low=sit*.4+crouch*.17;
  const at={x:p.x,y:p.y,z:p.z,ry:p.yaw,air:p.act==='air'||flying};robe.step(at,dt);walk.step(at,robe,dt,k.ground);low+=(sit*.5+crouch*.17-low)*(1-Math.exp(-dt*20));
  prayer+=((p.act==='heart'?1:0)-prayer)*(1-Math.exp(-dt*7));
  const bend=(crouch*.5+k.bow*(sit?.3:.8)+prayer*.2)*on,sb=Math.sin(bend),cb=Math.cos(bend),drop=Math.max(0,walk.drop-robe.low)*(1-sit);
  lean.position.y=mix(WAIST+robe.bob*.8-drop-low-(M?.low??0),lean.position.y,fly);if(!flying){lean.rotation.x=mix(robe.lean*.8,was.x,Math.exp(-dt*(fly?7:60)));lean.rotation.z=mix(robe.roll,was.z,Math.exp(-dt*(fly?7:60)))}lean.rotation.y=robe.twist*.25*on;
  lean.scale.set(1+k.breath*.035,1+k.breath*.012,1+k.breath*.06);upper.rotation.x=bend;
  // arms: against the legs as anyone's, together in the lap when sitting, out a little in a leap
  const c=Math.cos(robe.phase)*robe.stride*(.26+Math.min(7,robe.speed)*.055),free=!p.carry&&p.act!=='heart'&&p.act!=='wave'&&!flying,air=robe.air?1:0;
  if(free){const a=mix(-.06-bend*.9,-.62,sit),w=.05+air*.3+Math.max(0,robe.wide)*.8;P.armL.rotation.x=a-c*(1-sit);P.armR.rotation.x=a+c*(1-sit);P.armL.rotation.z=mix(-w,.32,sit)-fly*.9;P.armR.rotation.z=mix(w,-.32,sit)+fly*.9}
  P.head.rotation.x+=(-bend*.35+crouch*-.12)*on;
  // the robe: behind the way it goes, bent at the waist, on the ground when sitting
  const floor=WAIST-lean.position.y+.02;for(const q of robes){const A=q.p.array as Float32Array;drape(robe,A,q.rest,q.all,1.12,.95,fly<.5);if(bend>.002)for(let j=0;j<A.length;j+=3){const y=A[j+1]-WAIST,t=soft(clamp((y+.14)/.26));if(!t)continue;const z=A[j+2],Y=y*cb-z*sb,Z=y*sb+z*cb;A[j+1]=WAIST+mix(y,Y,t);A[j+2]=mix(z,Z,t)}if(low+(M?.low??0)>.02)pool(A,floor,.34);q.p.needsUpdate=true}
  P.cape.rotation.x=mix(.05+robe.back*1.5+(robe.air?.25:0)-bend*.3,P.cape.rotation.x,fly)*(1-sit);P.cape.rotation.z=robe.side*1.2*on;
  for(const q of cape){const A=q.p.array as Float32Array;A.set(q.rest);if(low+(M?.low??0)>.02)for(let j=0;j<A.length;j+=3){const under=floor+.02-A[j+1];if(under>0){A[j+2]-=under*.55;A[j+1]=floor+.02+(j%5)*.003}}q.p.needsUpdate=true}
  if(low>.01)for(const n in P)if(n.startsWith('wing'))P[n].scale.multiplyScalar(1-.5*clamp(low/.5)*on);
  // the legs
  const H=HIP-walk.drop;for(const[i,l]of legs.entries()){const side=i?-WIDE:WIDE;l.g.visible=sit<.6;if(!l.g.visible)continue;const a=walk.angles[i],A={thigh:a.thigh*on,shin:a.shin*on,foot:a.foot*on,side:a.side*on};
   q0.copy(lean.quaternion);v.set(side,HIP-WAIST,0).applyQuaternion(q0).add(lean.position);l.g.position.set(mix(side,v.x,fly),mix(H,v.y,fly),mix(0,v.z,fly));l.g.quaternion.identity().slerp(q0.multiply(new THREE.Quaternion().setFromAxisAngle(X,.16)),fly);
   for(const q of l.cloth){const B=q.p.array as Float32Array;bendLeg(A,THIGH,SHIN,q.rest,q.up,B,q.n.array as Float32Array);if(on>.5)inside(B,side,walk.drop);q.p.needsUpdate=q.n.needsUpdate=true}}
  const s=Math.floor(robe.phase/Math.PI);if(s!==last){last=s;steps++}
 };
 return{...f,go,get step(){return steps},set step(n){steps=n}};
}
