// The movement course: a practice ground with slopes, stairs, uneven stones, a narrow door, a gap, a pool and a climbing park, where
// a body walks, runs, jumps, climbs, swims and glides on the movement kit, in third or first person, with people about. It is also
// where the kit is checked: `?course` opens it at once and window.__course steps it one exact frame at a time. A second mover, the
// ready-made three-player-controller, can be switched in to compare; it is fetched only then. (The course of before is MovementCourse.tsx.)
import {Suspense,useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,DoubleSide,Group,Mesh,PerspectiveCamera,Shape,Vector3,Path} from 'three';
import {createCamera,createClimber,createMover,place as put,stand,stepCamera,stepPerson,TABLE,VIEW,type Climber,type Mover} from '../movement/index.mjs';
import {allowFullPictures} from './full-pictures';
import {BEAM,BOXES,clear,COURSE,courseHeight,DECK,HOLDS,LADDER,LEDGES,POLE,POOL,RAIL,RAMP,ROPE,SEAT,SLIDE,SPOTS,STAIR,STEEP,STONES,surfaceAt,TREE,WALL} from './course-land';
import {Prop} from './climb-demo';
import {hear,stepSound} from './footsteps';
import type {OtherMover} from './course-other';
// @ts-ignore
import {REAL as REAL0} from '../movement/real.mjs';
// @ts-ignore
import {FEEL} from '../movement/camera.mjs';
// @ts-ignore
import {Track} from '../movement/track.mjs';
// @ts-ignore
import {unpack} from '../movement/move-file.mjs';
const REAL=REAL0 as any;
import {mouthAt,speak} from './lip-sync';

import {PersonBody,detailAt} from './person-body';
import {defaultLook,people,tones,type PersonLook} from './people';

const TALKS=['Take the slope first, then the stairs. Your feet will find them.','Nice to meet you. What brings you here today?','I like how quiet it is before everyone wakes up.'];
export type CourseInput={x:number;z:number;/** Shift: a sprint. */run:boolean;/** The stick is pushed all the way. */full:boolean;jump:boolean;action:boolean;hold:boolean;crouch:boolean;view:'third'|'first';act:string|null;actId:number;sit:boolean;touch:boolean;yaw:number;pitch:number};
type Walk={x:number;y:number;z:number;yaw:number;vx:number;vz:number;state:string;speed:number;mode:string};
type Hook={ready:()=>boolean;step:(seconds:number)=>void;input:CourseInput;walk:()=>Walk;feet:()=>{slid:number;sole:[number,number];ground:[number,number];drop:number};calls:()=>number;tris:()=>number;crowd:()=>string[];showing:()=>string;offer:()=>string|null;put:(x:number,z:number,yaw:number,y?:number)=>void;camera:(eye:number[]|null,look?:number[],fov?:number)=>void;hand:()=>number[];eye:()=>number[];mover:(which:'ours'|'other')=>void;cost:()=>number};
declare global{interface Window{__course?:Hook}}
type Shown={word:string|null;speed:number;slide:number;did:string};

function Scene({look,input,crowd,other,onShown}:{look:PersonLook;input:MutableRefObject<CourseInput>;crowd:number;other:boolean;onShown:(s:Shown)=>void}){
 const {scene,camera,gl,invalidate,setFrameloop}=useThree(),mover=useRef<Mover>(createMover(0,0,3,Math.PI)),climber=useRef<Climber>(createClimber()),view=useRef(createCamera()),me=useRef<PersonBody|null>(null),others=useRef<{b:PersonBody;x:number;z:number;yaw:number;line:ReturnType<typeof speak>|null;at:number;kind:'talk'|'listen'|'stand'}[]>([]);
 const sit=useRef({on:false,t:0,up:false}),seen=useRef(0),time=useRef(0),fp=useRef(0),landed=useRef(9),fixed=useRef<{eye:Vector3;look:Vector3;fov:number}|null>(null),manual=useRef(false),solid=useRef<Group>(null),rope=useRef<Mesh>(null),wing=useRef<Group>(null),second=useRef<OtherMover|null>(null),cost=useRef(0);
 const slide=useRef({slid:0,far:0,toes:[null,null] as (Vector3|null)[],told:0}),tmp=useMemo(()=>({look:new Vector3(),toe:new Vector3(),at:new Vector3()}),[]);
 useEffect(()=>{let on=true;const was=me.current;void PersonBody.make(look,true,['idle','stroll','walk','jog','run','crouchIdle','crouchWalk','jumpStart','jumpAir','jumpLand','sitDown','standUp','sitLook']).then(b=>{if(!on){b.dispose();return}was?.dispose();me.current=b;scene.add(b.group);
   // Whoever comes here means to climb: those moves are fetched while they look round.
   const Q=new URLSearchParams(location.search);(FEEL as any).on=Q.has('feel');
   (window as any).__gait=async(n:string,as='walk')=>{const B=b.kit!.body as any,t:any=/^(laf-.|[rs][abc])$/.test(n)?new (Track as any)((unpack as any)(await(await fetch(`/assets/moves/real/${n}.move`)).arrayBuffer()),B.rig):await b.kit!.moves.need(n);for(const k of as==='walk'?['walk','stroll']:[as]){const c=Object.create(t);Object.defineProperty(c,'name',{value:k});B.own.set(k,c)}B.fresh=true;B.now=null;if(as==='walk')(TABLE as any).walk=Math.max(.7,t.pace*B.rig.size);return[t.pace,t.pace*B.rig.size]};
   if(b.kit&&Q.has('real'))void(async()=>{const B=b.kit!.body as any;REAL.d=await(await fetch('/assets/moves/real/real.json')).json();for(const n of Object.keys(REAL.d)){if(['ld','sl','su'].includes(n))continue; /* Paul, 28 Dec 2026: the earlier ladder and slide look more real */const r=new (Track as any)((unpack as any)(await(await fetch(`/assets/moves/real/${n}.move`)).arrayBuffer()),B.rig);r.real=true;r.low=['rl','sl','su'].includes(n);r.t0=REAL.d[n].t0;r.t1=REAL.d[n].t1;REAL.m[n]=r}for(const[n,k]of[['bm','tightrope-walk']])if(REAL.m[n])B.own.set(k,REAL.m[n]);REAL.s=B.rig.size;for(const k of['run','sprint','still','land'])if(Q.get('j'+k))REAL[k]=Q.get('j'+k);REAL.on=true;(window as any).__B=B})();(window as any).__real=REAL;
   if(b.kit)for(const as of['walk','jog','run'])if(Q.get(as))void (window as any).__gait(Q.get(as),as);
   void b.kit?.moves.ahead('climbup-1m-rm','ledge-climb-up','ledge-hang','climb-ladder','climb-wall','climb-pipe','rope-hang','rope-swing','wall-run','slide-start','slide','slide-exit','flying-forward-super','glide','swim','swimIdle','roll-rm','tightrope-walk')});return()=>{on=false}},[look.id,scene]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{allowFullPictures(window.matchMedia('(pointer:coarse)').matches?null:gl);return()=>allowFullPictures(null)},[gl]);
 useEffect(()=>{me.current?.wear(look)},[look]);
 useEffect(()=>()=>{me.current?.dispose();me.current=null},[]);
 useEffect(()=>{let on=true;const made:PersonBody[]=[];others.current=[];void(async()=>{
   for(let i=0;i<crowd&&on;i++){
    const pair=i<3,p=people[(i*3+(people.findIndex(q=>q.id===look.id)+1))%people.length],k=(l:readonly string[],n:number)=>l[(i*7+n)%l.length];
    const b=await PersonBody.make(i<people.length?defaultLook(p.id):{...defaultLook(p.id),height:1.6+(i*13%30)/100,build:((i*17)%12-4)/10,skin:k(tones.skin,1),hair:k(tones.hair,2),top:k(tones.cloth,3),bottom:k(tones.cloth,5)},i<12,['idle','talkWarm','listen']);
    if(!on){b.dispose();return}made.push(b);scene.add(b.group);
    const spot=pair?[[1.7,-2.2,-1.9],[.7,-2.6,1.25],[6.9,-5.4,-1.2]][i]:[-10+((i-3)%12)*1.75+(i%3)*.3,-13-Math.floor((i-3)/12)*1.7,((i*29)%60)/60-.5];
    others.current.push({b,x:spot[0],z:spot[1],yaw:spot[2],line:null,at:0,kind:i===0?'talk':i===1?'listen':'stand'});if(i<2)b.play(i?'listen':'talkWarm');else if(i%5===4)b.play('lookAround');
   }})();return()=>{on=false;made.forEach(b=>b.dispose())}},[crowd,look.id,scene]);
 // The other mover: the same person, the same ground, somebody else's code.
 useEffect(()=>{if(!other)return;let on=true;void import('./course-other').then(({otherMover})=>otherMover({look,scene,camera:camera as PerspectiveCamera,solid:solid.current!,at:mover.current})).then(o=>{if(!on){o.dispose();return}second.current=o;if(me.current)me.current.group.visible=false},e=>console.warn('The other mover did not start: '+e.message));
  return()=>{on=false;const o=second.current;second.current=null;if(o){const p=o.place();put(mover.current,p.x,courseHeight(p.x,p.z),p.z,p.yaw);o.dispose()}if(me.current)me.current.group.visible=true}},[other,look,scene,camera]);

 const tick=useRef((_:number)=>{});tick.current=(dt:number)=>{
  const i=input.current,b=me.current,m=mover.current,c=climber.current,cam=camera as PerspectiveCamera,o2=second.current;time.current+=dt;const t=time.current;let word:string|null=null;
  // --- the player ---
  const s=sit.current,bench={x:SEAT.x,z:SEAT.z+SEAT.d/2};fp.current=Math.max(0,Math.min(1,fp.current+(i.view==='first'?1:-1)*dt/.5));const f=fp.current*fp.current*(3-2*fp.current);
  if(o2){o2.step({x:i.x,z:i.z,yaw:i.yaw,run:i.run||i.full,jump:i.jump},dt);const p=o2.place();m.vx=(p.x-m.x)/dt;m.vz=(p.z-m.z)/dt;m.speed=Math.hypot(m.vx,m.vz);m.x=p.x;m.y=p.y;m.z=p.z;m.yaw=p.yaw;m.mode='ground'}
  else{
   const near=Math.hypot(m.x-bench.x,m.z-(bench.z+.3))<1.4;if(i.sit&&!s.on&&near&&b&&!c.doing){s.on=true;s.up=false;s.t=0;b.play('sitDown','sitLook',.25);m.x=Math.max(SEAT.x-.5,Math.min(SEAT.x+.5,m.x));m.vx=m.vz=m.speed=m.want=0;m.turn=null}
   if(s.on&&b){
    s.t+=dt;const go=Math.hypot(i.x,i.z)>.2||!i.sit||i.jump;if(go&&!s.up&&s.t>1.4){s.up=true;s.t=0;b.play('standUp',null,.2)}
    const L=b.lengthOf(s.up?'standUp':'sitDown')||1.6,u=Math.max(0,Math.min(1,(s.t/L-.15)/.6)),e=u*u*(3-2*u),k=s.up?1-e:e;m.z=bench.z+.22-.42*k;m.y=0;m.yaw+=Math.atan2(Math.sin(-m.yaw),Math.cos(-m.yaw))*Math.min(1,dt*8);m.events=[];if(s.up&&s.t>L-.25){s.on=false;b.play(null);m.z=bench.z+.22}
   }else{const push={x:i.x,z:i.z,run:i.full,sprint:i.run,crouch:i.crouch,jump:i.jump,action:i.action&&!(near&&!c.offer),hold:i.hold,...(f>.6?{face:i.yaw+Math.PI}:{})};stepPerson(c,m,push,COURSE,dt)}
   word=c.offer?.word??(near&&!s.on?'Sit':null);
  }
  if(m.events.includes('land'))landed.current=0;else landed.current+=dt;i.jump=false;i.action=false;const speed=m.speed;
  if(b&&!o2){
   if(i.actId!==seen.current){seen.current=i.actId;if(!s.on){if(i.act)b.kit?.play(i.act);else b.play(null)}}
   const q=others.current.map(o=>({o,d:Math.hypot(o.x-m.x,o.z-m.z)})).filter(q=>q.d<5&&((q.o.x-m.x)*Math.sin(m.yaw)+(q.o.z-m.z)*Math.cos(m.yaw))/q.d>0).sort((a,c)=>a.d-c.d)[0];
   const rail=i.touch&&!s.on&&m.mode==='ground'&&Math.abs(m.z-RAIL.z)<RAIL.l/2&&Math.abs(m.x-RAIL.x)<.75,side=rail&&(RAIL.x-m.x)*Math.cos(m.yaw)>0?'Left':'Right';
   b.setDetail('near');if(b.kit)m.scale=b.kit.scale;stand(b.group,m);const t0=performance.now();
   b.update(dt,{mover:m,speed,planted:m.mode==='ground'&&!s.on,ground:courseHeight,look:q?tmp.look.set(q.o.x,q.o.b.group.position.y+q.o.b.look.height*.93,q.o.z):null,reach:rail?{side,at:tmp.at.set(RAIL.x,RAIL.h+.035,Math.max(RAIL.z-RAIL.l/2,Math.min(RAIL.z+RAIL.l/2,m.z+Math.cos(m.yaw)*.22))),weight:1}:null,warmth:q&&q.d<3?.4:0});cost.current+=(performance.now()-t0-cost.current)*.05;
   if(b.kit)hear(b.kit.body,m,()=>surfaceAt(m.x,m.z,m.y),stepSound);
   // How far a toe that carries weight has really moved, read from the bones.
   b.group.updateMatrixWorld(true);const S=slide.current;for(const[n,k]of['LeftToeBase','RightToeBase'].entries()){const on=!!b.kit?.body.feet[n].pin,p=b.group.getObjectByName(k)!.getWorldPosition(tmp.toe);if(on&&S.toes[n])S.slid+=Math.hypot(p.x-S.toes[n]!.x,p.z-S.toes[n]!.z);S.toes[n]=on?p.clone():null}if(m.mode==='ground')S.far+=speed*dt;
  }
  if(rope.current){const e=m.ropeEnd,on=c.doing?.act==='rope'&&e,mesh=rope.current,low=ROPE.top-ROPE.bottom;if(on){mesh.position.set((ROPE.x+e.x)/2,(ROPE.top+e.y)/2,(ROPE.z+e.z)/2);tmp.at.set(e.x-ROPE.x,e.y-ROPE.top,e.z-ROPE.z);const l=tmp.at.length();mesh.scale.y=(l+.5)/low;mesh.quaternion.setFromUnitVectors(tmp.look.set(0,-1,0),tmp.at.normalize());mesh.position.addScaledVector(tmp.at,.25)}else{mesh.position.set(ROPE.x,(ROPE.top+ROPE.bottom)/2,ROPE.z);mesh.quaternion.identity();mesh.scale.y=1}}
  if(wing.current){wing.current.visible=!!m.wing;if(m.wing){stand(wing.current,m);wing.current.translateY(REAL.on?1.95:2.02)}}
  // --- everyone else ---
  for(const[n,o]of others.current.entries()){
   const d=Math.hypot(camera.position.x-o.x,camera.position.z-o.z);o.b.setDetail(detailAt(d,o.b.detail));o.b.group.position.set(o.x,courseHeight(o.x,o.z),o.z);o.b.group.rotation.y=o.yaw;
   if(o.kind==='talk'&&(!o.line||t-o.at>o.line.length+1.4)){o.line=speak(TALKS[Math.floor(t/5)%TALKS.length]);o.at=t}
   const far=Math.hypot(m.x-o.x,m.z-o.z),mate=o.kind==='talk'?others.current[1]:o.kind==='listen'?others.current[0]:null;
   o.b.update(dt,{speed:0,planted:true,ground:d<16?courseHeight:undefined,look:far<2.6?new Vector3(m.x,m.y+look.height*.93,m.z):mate?new Vector3(mate.x,mate.b.look.height*.93,mate.z):null,mouth:o.line?mouthAt(o.line.shapes,t-o.at):null,warmth:n<2?.3:0});
  }
  // --- camera: the kit's, sliding between the eyes and the shoulder ---
  const S=slide.current;if(t-S.told>.2){S.told=t;onShown({word,speed,slide:S.far>.5?S.slid/S.far:0,did:b?.showing??''});S.slid*=.97;S.far*=.97}
  if(fixed.current){camera.position.copy(fixed.current.eye);camera.lookAt(fixed.current.look);cam.fov=fixed.current.fov;cam.updateProjectionMatrix();return}
  const v=view.current;v.yaw=i.yaw;v.pitch=i.pitch;stepCamera(v,m,{ground:courseHeight,clear},manual.current&&t<.1?1:dt,{first:f,high:look.height*.935+(1-f)*.12-(m.crouch?.5:0)-(s.on?.42:0)});
  camera.position.fromArray(v.eye);camera.lookAt(v.aim[0],v.aim[1],v.aim[2]);if((v as any).roll)camera.rotateZ((v as any).roll);if(Math.abs(cam.fov-v.fov)>.02){cam.fov=v.fov;cam.updateProjectionMatrix()}if(b)b.group.visible=f<.72&&!o2;
 };
 useFrame((_,dt)=>{if(!manual.current)tick.current(Math.min(dt,.1))});
 useEffect(()=>{const at=(n:string)=>{const v=new Vector3();me.current!.group.getObjectByName(n)!.getWorldPosition(v);return v};
  window.__course={ready:()=>Boolean(me.current)&&others.current.length===crowd,input:input.current,step:s=>{if(!manual.current){manual.current=true;setFrameloop('never')}/* only the frames asked for are drawn */const n=Math.max(1,Math.round(s*60));for(let k=0;k<n;k++)tick.current(s/n);gl.render(scene,camera)},
   walk:()=>{const m=mover.current;return{x:m.x,y:m.y,z:m.z,yaw:m.yaw,vx:m.vx,vz:m.vz,speed:m.speed,mode:m.mode,state:m.mode==='air'?m.vy>0?'jumpStart':'jumpAir':m.mode!=='ground'?m.mode:m.crouch?'crouch':landed.current<.3?'jumpLand':'ground'}},
   feet:()=>{const b=me.current!;b.group.updateMatrixWorld(true);const l=at('LeftFoot'),r=at('RightFoot'),lt=at('LeftToeBase'),rt=at('RightToeBase');return{slid:b.kit?.body.report.slid??b.layer.report.slid,drop:b.kit?.body.report.drop??0,ground:[courseHeight(l.x,l.z),courseHeight(r.x,r.z)],sole:[Math.min(l.y,lt.y+.06),Math.min(r.y,rt.y+.06)]}},
   calls:()=>gl.info.render.calls,tris:()=>gl.info.render.triangles,crowd:()=>others.current.map(o=>o.b.detail),showing:()=>me.current?.showing??'',offer:()=>climber.current.offer?.word??null,cost:()=>cost.current,mover:()=>{},
   put:(x,z,yaw,y)=>{put(mover.current,x,y??courseHeight(x,z),z,yaw);climber.current=createClimber();sit.current.on=false},camera:(eye,l,fov=40)=>{fixed.current=eye?{eye:new Vector3(...eye as [number,number,number]),look:new Vector3(...(l??[0,1,0]) as [number,number,number]),fov}:null},hand:()=>{me.current!.group.updateMatrixWorld(true);return at('LeftHand').toArray()},eye:()=>camera.position.toArray()};
  return()=>{delete window.__course}},[crowd,gl,scene,camera,input,invalidate,setFrameloop]);
 return<>
  <color attach="background" args={['#cfdcdb']}/><fog attach="fog" args={['#cfdcdb',26,86]}/>
  <hemisphereLight args={['#eaf1f4','#7d6f52',1.05]}/><Sun at={mover}/><directionalLight position={[-6,3,-5]} intensity={.7} color="#bcd4ea"/>
  <group ref={solid}><Solids/></group><Dressing/>
  <mesh ref={rope} position={[ROPE.x,(ROPE.top+ROPE.bottom)/2,ROPE.z]} castShadow><cylinderGeometry args={[.022,.026,ROPE.top-ROPE.bottom,8]}/><meshStandardMaterial color="#b79a68" roughness={1}/></mesh>
  <group ref={wing} visible={false}><mesh rotation={[-.12,0,0]} castShadow><Sail/><meshStandardMaterial color="#d9b77a" roughness={.9} side={DoubleSide}/></mesh><mesh rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.014,.014,1.1,8]}/><meshStandardMaterial color="#6d5034"/></mesh></group>
 </>;
}
/** The sun goes with the walker, so that shadows stay fine on a course this long. */
function Sun({at}:{at:MutableRefObject<Mover>}){const light=useRef<import('three').DirectionalLight>(null);useFrame(()=>{const l=light.current;if(!l)return;const x=Math.round(at.current.x/2)*2,z=Math.round(at.current.z/2)*2;l.position.set(x+5,9,z+4);l.target.position.set(x,0,z);l.target.updateMatrixWorld()});
 return<directionalLight ref={light} intensity={2.5} color="#fff1dc" castShadow shadow-mapSize={[2048,2048]} shadow-bias={-.0004} shadow-normalBias={.02}><orthographicCamera attach="shadow-camera" args={[-13,13,13,-13,.5,34]}/></directionalLight>}
/** A cloth held by its four corners. */
function Sail(){const g=useMemo(()=>{const n=8,p:number[]=[],ix:number[]=[];for(let a=0;a<=n;a++)for(let b=0;b<=4;b++){const u=a/n*2-1,v=b/4*2-1;p.push(u*1.35,.42*(1-u*u)*(1-.35*v*v)+.02,v*.55*(1-.25*u*u))}for(let a=0;a<n;a++)for(let b=0;b<4;b++){const i=a*5+b;ix.push(i,i+1,i+5,i+1,i+6,i+5)}const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.setIndex(ix);g.computeVertexNormals();return g},[]);return<primitive object={g} attach="geometry"/>}

const wood='#a98558',stone='#b9ab8d',LOOKS={wood,stone,wall:'#c4b9a2'} as const;
/** Everything feet and hands meet. The other mover builds its ground from these very meshes. */
function Solids(){
 const land=useMemo(()=>{const s=new Shape();s.absarc(0,0,70,0,Math.PI*2);const h=new Path();h.moveTo(POOL.x0,-POOL.z0);h.lineTo(POOL.x1,-POOL.z0);h.lineTo(POOL.x1,-POOL.z1);h.lineTo(POOL.x0,-POOL.z1);h.closePath();s.holes.push(h);return s},[]);
 const bed=useMemo(()=>{const p:number[]=[],{x0,x1,z0,z1,deep,shore}=POOL,q=(a:number[],b:number[],c:number[],d:number[])=>p.push(...a,...b,...c,...a,...c,...d),e=x1-shore;q([x0,deep,z1],[e,deep,z1],[e,deep,z0],[x0,deep,z0]);q([e,deep,z1],[x1,0,z1],[x1,0,z0],[e,deep,z0]);q([x0,0,z0],[x0,deep,z0],[e,deep,z0],[e,0,z0]);q([e,0,z0],[e,deep,z0],[x1,0,z0],[x1,0,z0]);q([x0,deep,z1],[x0,0,z1],[e,0,z1],[e,deep,z1]);q([e,deep,z1],[e,0,z1],[x1,0,z1],[x1,0,z1]);q([x0,0,z1],[x0,deep,z1],[x0,deep,z0],[x0,0,z0]);const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));g.computeVertexNormals();return g},[]);
 const wedge=(x:number,w:number,za:number,zb:number,h:number)=>{const x0=x-w/2,x1=x+w/2,a=[x0,0,za],b=[x1,0,za],c=[x1,h,zb],d=[x0,h,zb],e=[x1,0,zb],f=[x0,0,zb];return new Float32Array([a,b,c,a,c,d,b,e,c,a,d,f].flat())},ramps=useMemo(()=>[wedge(RAMP.x,RAMP.w,RAMP.z0,RAMP.z1,RAMP.h),wedge(STEEP.x,STEEP.w,STEEP.z0,STEEP.z1,STEEP.h)],[]);
 const slide=useMemo(()=>{const{x0,x1,z,w,top}=SLIDE,a=[x0,top,z+w/2],b=[x0,top,z-w/2],c=[x1,0,z-w/2],d=[x1,0,z+w/2],e=[x0,0,z+w/2],f=[x0,0,z-w/2];return new Float32Array([a,b,c,a,c,d,a,d,e,b,f,c].flat())},[]);
 return<>
  <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><shapeGeometry args={[land,48]}/><meshStandardMaterial color="#a9a580" roughness={1}/></mesh><mesh geometry={bed} receiveShadow><meshStandardMaterial color="#c9b98f" roughness={1} side={DoubleSide}/></mesh>
  {ramps.map((v,n)=><mesh key={n} castShadow receiveShadow><bufferGeometry onUpdate={g=>g.computeVertexNormals()}><bufferAttribute attach="attributes-position" args={[v,3]}/></bufferGeometry><meshStandardMaterial color={wood} roughness={.95} side={DoubleSide}/></mesh>)}
  <mesh castShadow receiveShadow><bufferGeometry onUpdate={g=>g.computeVertexNormals()}><bufferAttribute attach="attributes-position" args={[slide,3]}/></bufferGeometry><meshStandardMaterial color="#cfc3a6" roughness={.35} metalness={.1} side={DoubleSide}/></mesh>
  <mesh position={[(RAMP.x-RAMP.w/2+STAIR.x+STAIR.w/2)/2,RAMP.h/2,(DECK.z0+DECK.z1)/2]} castShadow receiveShadow><boxGeometry args={[STAIR.x+STAIR.w/2-RAMP.x+RAMP.w/2,RAMP.h,DECK.z0-DECK.z1]}/><meshStandardMaterial color={wood} roughness={.9}/></mesh>
  <mesh position={[STEEP.x,STEEP.h/2,(STEEP.z1+STEEP.back)/2]} castShadow receiveShadow><boxGeometry args={[STEEP.w,STEEP.h,STEEP.z1-STEEP.back]}/><meshStandardMaterial color={wood} roughness={.9}/></mesh>
  {Array.from({length:STAIR.n-1},(_,n)=>{const h=RAMP.h-(n+1)*STAIR.rise;return<mesh key={n} position={[STAIR.x,h/2,DECK.z0+(n+.5)*STAIR.run]} castShadow receiveShadow><boxGeometry args={[STAIR.w,h,STAIR.run]}/><meshStandardMaterial color={n%2?'#b99364':'#ad8759'} roughness={.9}/></mesh>})}
  {STONES.map((q,n)=><mesh key={n} position={[q.x,q.h/2,q.z]} castShadow receiveShadow><cylinderGeometry args={[q.r*.97,q.r,q.h,12]}/><meshStandardMaterial color={n%3?stone:'#a59779'} roughness={1}/></mesh>)}
  {BOXES.map(b=><mesh key={b.id} position={[b.x,b.top/2,b.z]} castShadow receiveShadow><boxGeometry args={[b.w,b.top,b.d]}/><meshStandardMaterial color={LOOKS[b.look]} roughness={.92}/></mesh>)}
  <mesh position={[(-12.475-3.525)/2,2.6,9]} castShadow><boxGeometry args={[8.95,.25,.34]}/><meshStandardMaterial color="#8d6c46" roughness={.9}/></mesh>
  <mesh position={[BEAM.x,BEAM.y-.06,(BEAM.z0+BEAM.z1)/2]} castShadow receiveShadow><boxGeometry args={[BEAM.w,.12,BEAM.z1-BEAM.z0]}/><meshStandardMaterial color="#8d6c46" roughness={.9}/></mesh>
 </>;
}
/** Everything hands hold and eyes read. */
function Dressing(){
 const rungs=Math.floor(LADDER.top/.3),holds=useMemo(()=>HOLDS.map(([along,y],n)=>({z:WALL.z0+along,y,s:.042+((n*7)%4)*.006})),[]);
 return<>
  <mesh rotation={[-Math.PI/2,0,0]} position={[(POOL.x0+POOL.x1)/2,POOL.level,(POOL.z0+POOL.z1)/2]}><planeGeometry args={[POOL.x1-POOL.x0,POOL.z1-POOL.z0]}/><meshStandardMaterial color="#5f9c98" transparent opacity={.66} roughness={.12}/></mesh>
  <mesh position={[SEAT.x,SEAT.h-.04,SEAT.z]} castShadow receiveShadow><boxGeometry args={[SEAT.w,.08,SEAT.d]}/><meshStandardMaterial color={wood} roughness={.85}/></mesh>{[-1,1].map(q=><mesh key={q} position={[SEAT.x+q*.65,.2,SEAT.z]} castShadow><boxGeometry args={[.1,.4,SEAT.d*.85]}/><meshStandardMaterial color="#7b5b3c" roughness={.9}/></mesh>)}
  <mesh position={[RAIL.x,RAIL.h,RAIL.z]} rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[.03,.03,RAIL.l,12]}/><meshStandardMaterial color="#6d5034" roughness={.7}/></mesh>{[-1,0,1].map(q=><mesh key={q} position={[RAIL.x,RAIL.h/2,RAIL.z+q*RAIL.l*.48]} castShadow><cylinderGeometry args={[.035,.04,RAIL.h,10]}/><meshStandardMaterial color="#6d5034" roughness={.8}/></mesh>)}
  {LEDGES.map((l,n)=><mesh key={n} position={[(l.x0+l.x1)/2,l.y-.05,4.76]} castShadow><boxGeometry args={[l.x1-l.x0,.1,.12]}/><meshStandardMaterial color="#8d6c46" roughness={.9}/></mesh>)}
  {Array.from({length:rungs},(_,n)=><mesh key={n} position={[LADDER.x,(n+1)*.3,LADDER.z]} rotation={[0,0,Math.PI/2]} castShadow><cylinderGeometry args={[.017,.017,.5,8]}/><meshStandardMaterial color="#7b5b3c" roughness={.8}/></mesh>)}{[-.25,.25].map(q=><mesh key={q} position={[LADDER.x+q,LADDER.top/2+.45,LADDER.z]} castShadow><cylinderGeometry args={[.022,.022,LADDER.top+.9,8]}/><meshStandardMaterial color="#7b5b3c" roughness={.8}/></mesh>)}
  {holds.map((h,n)=><mesh key={n} position={[23.72,h.y,h.z]} scale={[.6,.7,1]} castShadow><sphereGeometry args={[h.s*1.5,8,6]}/><meshStandardMaterial color={n%3?'#8f7f66':'#a2703f'} roughness={1}/></mesh>)}
  <group position={[TREE.x,0,TREE.z]}><Prop id="climb-tree"/></group>
  <mesh position={[POLE.x,POLE.top/2,POLE.z]} castShadow><cylinderGeometry args={[.035,.035,POLE.top,12]}/><meshStandardMaterial color="#6d5034" roughness={.6}/></mesh>
  <mesh position={[ROPE.x,ROPE.top+.06,ROPE.z]} rotation={[0,0,Math.PI/2]} castShadow><cylinderGeometry args={[.07,.07,3.6,10]}/><meshStandardMaterial color="#7b5b3c" roughness={.9}/></mesh>{[-1.7,1.7].map(q=><mesh key={q} position={[ROPE.x+q,ROPE.top/2,ROPE.z]} castShadow><cylinderGeometry args={[.07,.08,ROPE.top,10]}/><meshStandardMaterial color="#7b5b3c" roughness={.9}/></mesh>)}
 </>;
}


const KEYS:Record<string,'f'|'b'|'l'|'r'>={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
const WAVES:readonly[string,string][]=[['wave','Wave'],['talkLively','Talk'],['laugh','Laugh'],['clap','Clap'],['shrug','Shrug'],['think','Think'],['dance1','Dance']];
export default function PracticeCourse({look}:{look:PersonLook}){
 const q=useMemo(()=>new URLSearchParams(window.location.search),[]),[crowd,setCrowd]=useState(Math.max(0,Math.min(120,Number(q.get('crowd')??3)||0))),[first,setFirst]=useState(false),[crouch,setCrouch]=useState(false),[sit,setSit]=useState(false),[touch,setTouch]=useState(true),[other,setOther]=useState(q.get('mover')==='other'),[shown,setShown]=useState<Shown>({word:null,speed:0,slide:0,did:''});
 const input=useRef<CourseInput>({x:0,z:0,run:false,full:false,jump:false,action:false,hold:false,crouch:false,view:'third',act:null,actId:0,sit:false,touch:true,yaw:0,pitch:.12}),held=useRef(new Set<string>()),stick=useRef({x:0,z:0}),box=useRef<HTMLDivElement>(null);
 // Assigned, never replaced: the scene and the checks hold on to the same object.
 Object.assign(input.current,{view:first?'first':'third',crouch,sit,touch});
 const aim=()=>{const h=held.current,i=input.current;let x=Number(h.has('r'))-Number(h.has('l')),z=Number(h.has('b'))-Number(h.has('f'));if(!x&&!z){x=stick.current.x;z=stick.current.z}const s=Math.sin(i.yaw),c=Math.cos(i.yaw);i.x=x*c+z*s;i.z=z*c-x*s;i.run=h.has('run');i.full=Math.hypot(stick.current.x,stick.current.z)>.92;if(x||z)setSit(false)};
 /** The one action button: what fits the place in front. */
 const use=(down:boolean)=>{const i=input.current;i.hold=down;if(!down)return;if(shown.word==='Sit'||sit){setSit(v=>!v);return}i.action=true};
 const key=(e:React.KeyboardEvent,down:boolean)=>{const k=KEYS[e.code]??(e.code.startsWith('Shift')?'run':null);if(k){e.preventDefault();if(down)held.current.add(k);else held.current.delete(k);aim();return}if(e.code==='KeyE'){if(!e.repeat)use(down);return}if(!down||e.repeat)return;if(e.code==='Space'){e.preventDefault();input.current.jump=true}else if(e.code==='KeyZ')setCrouch(v=>!v);else if(e.code==='KeyC'||e.code==='KeyV')setFirst(v=>!v)};
 const act=(m:string)=>{input.current.act=m;input.current.actId++;setSit(false);box.current?.focus()},go=(n:string)=>{const[x,z,yaw,y]=SPOTS[n];window.__course?.put(x,z,yaw,y);input.current.yaw=yaw+Math.PI;setSit(false);box.current?.focus()};
 const drag=useRef<{id:number;x:number;y:number}|null>(null),button='min-h-11 select-none rounded-lg border bg-white/90 px-3 text-sm text-stone-900 aria-pressed:bg-stone-800 aria-pressed:text-white';
 return<section aria-label="Movement course" className="space-y-2">
  <div ref={box} tabIndex={0} role="application" aria-label="Movement course. Arrow keys or W A S D walk, Shift sprints, Space jumps, E does what fits the place in front, Z crouches, C changes view." className="relative h-[66dvh] min-h-[340px] touch-none overflow-hidden rounded-2xl border outline-offset-2" data-testid="movement-course"
   onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={()=>{held.current.clear();input.current.hold=false;aim()}}
   onPointerDown={e=>{if((e.target as HTMLElement).closest('button,[data-stick]'))return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;const i=input.current;i.yaw-=(e.clientX-d.x)*.006;i.pitch=Math.max(VIEW.low,Math.min(VIEW.top,i.pitch+(e.clientY-d.y)*.004));d.x=e.clientX;d.y=e.clientY;aim()}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}>
   <Canvas shadows dpr={[1,1.75]} camera={{position:[0,1.9,6.6],fov:60,near:.05,far:160}}><Suspense fallback={null}><Scene look={look} input={input} crowd={crowd} other={other} onShown={setShown}/></Suspense></Canvas>
   <Stick move={v=>{stick.current=v;aim()}}/>
   <output className="pointer-events-none absolute left-3 top-3 rounded-lg bg-stone-900/60 px-2 py-1 text-xs tabular-nums text-white" data-testid="course-numbers">{shown.speed.toFixed(1)} m/s · {other?'three-player-controller':'our kit · '+shown.did+' · foot slides '+(shown.slide*100).toFixed(1)+' cm a metre'}</output>
   <div className="absolute bottom-3 right-3 grid justify-items-end gap-2">
    {shown.word&&!other&&<button type="button" data-testid="course-action" className={button+' min-w-24 bg-[#e6d4a1] text-base font-semibold'} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);use(true)}} onPointerUp={()=>use(false)} onPointerCancel={()=>use(false)}>{shown.word}<span className="ml-2 hidden text-xs opacity-60 sm:inline">E</span></button>}
    <div className="grid gap-2 sm:grid-cols-2"><button type="button" className={button} onPointerDown={e=>{e.preventDefault();input.current.jump=true}}>Jump</button><button type="button" className={button} aria-pressed={crouch} onClick={()=>setCrouch(v=>!v)}>Crouch</button>
    <button type="button" className={button} aria-pressed={first} onClick={()=>setFirst(v=>!v)}>First person</button><button type="button" className={button} aria-pressed={sit} onClick={()=>setSit(v=>!v)}>Sit (at bench)</button></div>
   </div>
  </div>
  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Go to a part of the course">{Object.keys(SPOTS).map(n=><button key={n} type="button" className={button} onClick={()=>go(n)}>{n}</button>)}</div>
  <div className="flex flex-wrap items-center gap-2">{WAVES.map(([m,l])=><button key={m} type="button" className={button} onClick={()=>act(m)}>{l}</button>)}
   <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={other} onChange={e=>setOther(e.target.checked)}/>The ready-made mover, to compare</label>
   <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={touch} onChange={e=>setTouch(e.target.checked)}/>Hand on the rail</label>
   <label className="flex min-h-11 items-center gap-2 text-sm">People<input type="range" min={0} max={60} step={3} value={crowd} aria-valuetext={crowd+' people'} onChange={e=>setCrowd(Number(e.target.value))}/>{crowd}</label></div>
  <p className="text-xs text-muted-foreground">Walk {TABLE.walk} m/s, the stick pushed all the way runs {TABLE.run} m/s, Shift sprints {TABLE.sprint} m/s. W A S D or the stick, Space jumps, E climbs, vaults, grabs, dives or sits, whatever fits, Z crouches, C changes view. Practice only: nothing here is saved or counted.</p>
 </section>;
}
function Stick({move}:{move:(v:{x:number;z:number})=>void}){
 const [at,setAt]=useState({x:0,z:0}),on=useRef<number|null>(null),set=(e:React.PointerEvent)=>{const r=e.currentTarget.getBoundingClientRect();let x=(e.clientX-r.left)/r.width*2-1,z=(e.clientY-r.top)/r.height*2-1;const n=Math.hypot(x,z);if(n>1){x/=n;z/=n}setAt({x,z});move({x,z})},end=()=>{on.current=null;setAt({x:0,z:0});move({x:0,z:0})};
 return<div data-stick aria-hidden className="absolute bottom-3 left-3 h-28 w-28 touch-none rounded-full border-2 border-white/70 bg-black/15" onPointerDown={e=>{on.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);set(e)}} onPointerMove={e=>{if(on.current===e.pointerId)set(e)}} onPointerUp={end} onPointerCancel={end}><i className="absolute left-1/2 top-1/2 block h-11 w-11 rounded-full bg-white/85" style={{transform:`translate(calc(-50% + ${at.x*36}px),calc(-50% + ${at.z*36}px))`}}/></div>;
}
