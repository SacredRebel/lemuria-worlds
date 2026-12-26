// The movement course: a small open-air practice ground with a slope, stairs, uneven stones, a bench and a rail, where a body can be
// walked, run, crouched, jumped and sat down in, in third or first person, with people about. It is also where the bodies are
// checked: `?course` opens it at once and window.__course steps it one exact frame at a time.
import {Suspense,useEffect,useMemo,useRef,useState,type MutableRefObject} from 'react';
import {allowFullPictures} from './full-pictures';
import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {Matrix4,PerspectiveCamera,Quaternion,Vector3} from 'three';
import {PACES,stand,step,type Floor,type Input,type Walk} from './character-controller';
import {PersonBody,detailAt} from './person-body';
import {defaultLook,people,tones,type PersonLook} from './people';
import {mouthAt,speak} from './lip-sync';
import type {KitMove} from './motion-kit';

/** Slope (12°) up to a deck, stairs (0.17 m risers) down the other side, a patch of uneven stones. */
const RAMP={x:-4,w:2.6,z0:-1,z1:-7.6,h:1.36},DECK={z0:-7.6,z1:-9.6},STAIR={x:-.6,w:2.2,n:8,rise:.17,run:.3},SEAT={x:4.2,z:-1.4,h:.45,w:1.7,d:.5},RAIL={x:3.2,z:-6,h:1.04,l:3};
const STONES=Array.from({length:26},(_,i)=>({x:3.6+(i%5)*.62+((i*7)%3)*.09,z:1.6+Math.floor(i/5)*.6+((i*5)%4)*.05,r:.3,h:.05+((i*37)%7)*.025}));
export function courseHeight(x:number,z:number):number{
 if(Math.abs(x-RAMP.x)<RAMP.w/2&&z<=RAMP.z0&&z>RAMP.z1)return(RAMP.z0-z)/(RAMP.z0-RAMP.z1)*RAMP.h;
 if(z<=DECK.z0&&z>DECK.z1&&x>RAMP.x-RAMP.w/2&&x<STAIR.x+STAIR.w/2)return RAMP.h;
 if(Math.abs(x-STAIR.x)<STAIR.w/2&&z>DECK.z0&&z<DECK.z0+STAIR.n*STAIR.run)return Math.max(0,RAMP.h-Math.floor((z-DECK.z0)/STAIR.run+1)*STAIR.rise);
 let h=0;for(const s of STONES)if(Math.hypot(x-s.x,z-s.z)<s.r)h=Math.max(h,s.h);return h;
}
const FLOOR:Floor={half:13,height:(x,z)=>Math.abs(x-SEAT.x)<SEAT.w/2+.1&&Math.abs(z-SEAT.z)<SEAT.d/2+.05?SEAT.h+.6:courseHeight(x,z)};
const TALKS=['Take the slope first, then the stairs. Your feet will find them.','Nice to meet you. What brings you here today?','I like how quiet it is before everyone wakes up.'];

export type CourseInput=Input&{view:'third'|'first';act:KitMove|null;actId:number;sit:boolean;touch:boolean;yaw:number;pitch:number};
type Hook={ready:()=>boolean;step:(seconds:number)=>void;input:CourseInput;walk:()=>Walk;feet:()=>{left:number;right:number;ground:[number,number];sole:[number,number];drop:number;gaze:number};calls:()=>number;tris:()=>number;crowd:()=>string[];showing:()=>string;put:(x:number,z:number,yaw:number)=>void;camera:(eye:number[]|null,look?:number[],fov?:number)=>void;hand:()=>number[];eye:()=>number[]};
declare global{interface Window{__course?:Hook}}

function Scene({look,input,crowd}:{look:PersonLook;input:MutableRefObject<CourseInput>;crowd:number}){
 const {scene,camera,gl,invalidate,setFrameloop}=useThree(),walk=useRef<Walk>(stand(0,3,FLOOR,Math.PI)),me=useRef<PersonBody|null>(null),others=useRef<{b:PersonBody;x:number;z:number;yaw:number;line:ReturnType<typeof speak>|null;at:number;kind:'talk'|'listen'|'stand'}[]>([]);
 const sit=useRef({on:false,t:0,up:false}),seen=useRef(0),time=useRef(0),fp=useRef(0),fixed=useRef<{eye:Vector3;look:Vector3;fov:number}|null>(null),manual=useRef(false),tmp=useMemo(()=>({eye:new Vector3(),aim:new Vector3(),m:new Matrix4(),q:new Quaternion(),q2:new Quaternion(),a:new Vector3()}),[]);
 useEffect(()=>{let on=true;const was=me.current;void PersonBody.make(look,true,['idle','stroll','walk','jog','run','crouchIdle','crouchWalk','jumpStart','jumpAir','jumpLand','sitDown','standUp','sitLook','turnLeft','turnRight']).then(b=>{if(!on){b.dispose();return}was?.dispose();me.current=b;scene.add(b.group)});return()=>{on=false}},[look.id,scene]);// eslint-disable-line react-hooks/exhaustive-deps
 // Full-size skin and cloth, except on a touch screen, where memory is short.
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

 const tick=useRef((_:number)=>{});tick.current=(dt:number)=>{
  const i=input.current,b=me.current;time.current+=dt;const t=time.current;
  // --- the player ---
  const s=sit.current,bench={x:SEAT.x,z:SEAT.z+SEAT.d/2};let w=walk.current;const asking=i.sit&&!s.on&&Math.hypot(w.x-bench.x,w.z-(bench.z+.3))<1.4;
  if(asking&&b){s.on=true;s.up=false;s.t=0;b.play('sitDown','sitLook',.25);w={...w,x:Math.max(SEAT.x-.5,Math.min(SEAT.x+.5,w.x)),z:bench.z+.22,yaw:w.yaw,vx:0,vz:0}}
  if(s.on&&b){
   s.t+=dt;const move=Math.hypot(i.x,i.z)>.2||!i.sit||i.jump;if(move&&!s.up&&s.t>1.4){s.up=true;s.t=0;b.play('standUp',null,.2)}
   const L=b.lengthOf(s.up?'standUp':'sitDown')||1.6,u=Math.max(0,Math.min(1,(s.t/L-.15)/.6)),e=u*u*(3-2*u),k=s.up?1-e:e;w={...w,z:bench.z+.22-.42*k,y:0,vx:0,vz:0,yaw:w.yaw+Math.atan2(Math.sin(-w.yaw),Math.cos(-w.yaw))*Math.min(1,dt*8)};if(s.up&&s.t>L-.25){s.on=false;b.play(null);w.z=bench.z+.22}
  }else w=step(w,i,FLOOR,dt);
  i.jump=false;walk.current=w;const speed=Math.hypot(w.vx,w.vz);
  if(b){
   if(i.actId!==seen.current){seen.current=i.actId;if(!s.on)b.play(i.act)}if(speed>.4&&b.acting&&!s.on)b.play(null);
   if(!s.on&&speed<.2&&Math.abs(w.turning)>1.4&&!b.acting)b.play(w.turning>0?'turnLeft':'turnRight',null,.12);
   const near=others.current.map(o=>({o,d:Math.hypot(o.x-w.x,o.z-w.z)})).filter(q=>q.d<5&&((q.o.x-w.x)*Math.sin(w.yaw)+(q.o.z-w.z)*Math.cos(w.yaw))/q.d>0).sort((a,c)=>a.d-c.d)[0];
   const rail=i.touch&&!s.on&&Math.abs(w.z-RAIL.z)<RAIL.l/2&&Math.abs(w.x-RAIL.x)<.75,side=rail?((RAIL.x-w.x)*Math.cos(w.yaw)-0>0?'Left':'Right') as 'Left'|'Right':'Right';
   b.setDetail('near');b.group.position.set(w.x,w.y,w.z);b.group.rotation.y=w.yaw;
   b.update(dt,{speed,planted:w.grounded&&!s.on,state:w.state,ground:courseHeight,look:near?new Vector3(near.o.x,near.o.b.group.position.y+near.o.b.look.height*.93,near.o.z):null,reach:rail?{side,at:tmp.a.set(RAIL.x,RAIL.h+.035,Math.max(RAIL.z-RAIL.l/2,Math.min(RAIL.z+RAIL.l/2,w.z+Math.cos(w.yaw)*.22))),weight:1}:null,warmth:near&&near.d<3?.4:0});
  }
  // --- everyone else ---
  for(const[n,o]of others.current.entries()){
   const d=Math.hypot(camera.position.x-o.x,camera.position.z-o.z);o.b.setDetail(detailAt(d,o.b.detail));o.b.group.position.set(o.x,courseHeight(o.x,o.z),o.z);o.b.group.rotation.y=o.yaw;
   if(o.kind==='talk'&&(!o.line||t-o.at>o.line.length+1.4)){o.line=speak(TALKS[Math.floor(t/5)%TALKS.length]);o.at=t}
   const m=Math.hypot(w.x-o.x,w.z-o.z),mate=o.kind==='talk'?others.current[1]:o.kind==='listen'?others.current[0]:null;
   o.b.update(dt,{speed:0,planted:true,ground:d<16?courseHeight:undefined,look:m<2.6?new Vector3(w.x,w.y+look.height*.93,w.z):mate?new Vector3(mate.x,mate.b.look.height*.93,mate.z):null,mouth:o.line?mouthAt(o.line.shapes,t-o.at):null,warmth:n<2?.3:0});
  }
  // --- camera: one rig, sliding between the eyes and the shoulder ---
  const cam=camera as PerspectiveCamera;if(fixed.current){camera.position.copy(fixed.current.eye);camera.lookAt(fixed.current.look);cam.fov=fixed.current.fov;cam.updateProjectionMatrix();return}
  fp.current=Math.max(0,Math.min(1,fp.current+(i.view==='first'?1:-1)*dt/.5));const f=fp.current*fp.current*(3-2*fp.current),eyeH=(look.height*.935-(i.crouch?.5:0)-(s.on?.42:0)),dir=tmp.a.set(-Math.sin(i.yaw)*Math.cos(i.pitch),-Math.sin(i.pitch),-Math.cos(i.yaw)*Math.cos(i.pitch));
  const far=3.4*(1-f),over=.38*(1-f);tmp.eye.set(w.x-dir.x*far+Math.cos(i.yaw)*over+Math.sin(w.yaw)*.1*f,w.y+eyeH+(1-f)*.12-dir.y*far,w.z-dir.z*far-Math.sin(i.yaw)*over+Math.cos(w.yaw)*.1*f);tmp.eye.y=Math.max(tmp.eye.y,courseHeight(tmp.eye.x,tmp.eye.z)+.25);
  const ease=1-Math.exp(-(f>.99?60:12)*dt);camera.position.lerp(tmp.eye,manual.current&&time.current<.1?1:ease);tmp.aim.copy(camera.position).add(dir);camera.lookAt(tmp.aim);
  const fov=60+(speed>3.6?5:0);if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*(1-Math.exp(-5*dt));cam.updateProjectionMatrix()}
  if(b)b.group.visible=f<.72;
 };
 useFrame((_,dt)=>{if(!manual.current)tick.current(Math.min(dt,.1))});
 useEffect(()=>{const at=(n:string)=>{const v=new Vector3();me.current!.group.getObjectByName(n)!.getWorldPosition(v);return v};
  window.__course={ready:()=>Boolean(me.current)&&others.current.length===crowd,input:input.current,step:s=>{if(!manual.current){manual.current=true;setFrameloop('never')}/* only the frames asked for are drawn */const n=Math.max(1,Math.round(s*60));for(let k=0;k<n;k++)tick.current(s/n);gl.render(scene,camera)},walk:()=>walk.current,
   feet:()=>{const b=me.current!;b.group.updateMatrixWorld(true);const l=at('LeftFoot'),r=at('RightFoot'),lt=at('LeftToeBase'),rt=at('RightToeBase');return{...b.layer.report,ground:[courseHeight(l.x,l.z),courseHeight(r.x,r.z)],sole:[Math.min(l.y,lt.y+.06),Math.min(r.y,rt.y+.06)]}},
   calls:()=>gl.info.render.calls,tris:()=>gl.info.render.triangles,crowd:()=>others.current.map(o=>o.b.detail),showing:()=>me.current?.showing??'',put:(x,z,yaw)=>{walk.current=stand(x,z,FLOOR,yaw)},camera:(eye,l,fov=40)=>{fixed.current=eye?{eye:new Vector3(...eye as [number,number,number]),look:new Vector3(...(l??[0,1,0]) as [number,number,number]),fov}:null},hand:()=>{me.current!.group.updateMatrixWorld(true);return at('LeftHand').toArray()},eye:()=>camera.position.toArray()};
  return()=>{delete window.__course}},[crowd,gl,scene,camera,input,invalidate,setFrameloop]);
 const wood='#a98558',stone='#b9ab8d';
 return<>
  <color attach="background" args={['#cfdcdb']}/><fog attach="fog" args={['#cfdcdb',18,60]}/>
  <hemisphereLight args={['#eaf1f4','#7d6f52',1.05]}/><directionalLight position={[5,8,4]} intensity={2.5} color="#fff1dc" castShadow shadow-mapSize={[2048,2048]} shadow-bias={-.0004} shadow-normalBias={.02}><orthographicCamera attach="shadow-camera" args={[-11,11,11,-13,.5,30]}/></directionalLight><directionalLight position={[-6,3,-5]} intensity={.7} color="#bcd4ea"/>
  <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><circleGeometry args={[60,64]}/><meshStandardMaterial color="#a9a580" roughness={1}/></mesh>
  <Ramp color={wood}/>
  <mesh position={[(RAMP.x-RAMP.w/2+STAIR.x+STAIR.w/2)/2,RAMP.h/2,(DECK.z0+DECK.z1)/2]} castShadow receiveShadow><boxGeometry args={[STAIR.x+STAIR.w/2-RAMP.x+RAMP.w/2,RAMP.h,DECK.z0-DECK.z1]}/><meshStandardMaterial color={wood} roughness={.9}/></mesh>
  {Array.from({length:STAIR.n-1},(_,n)=>{const h=RAMP.h-(n+1)*STAIR.rise;return<mesh key={n} position={[STAIR.x,h/2,DECK.z0+(n+.5)*STAIR.run]} castShadow receiveShadow><boxGeometry args={[STAIR.w,h,STAIR.run]}/><meshStandardMaterial color={n%2?'#b99364':'#ad8759'} roughness={.9}/></mesh>})}
  {STONES.map((q,n)=><mesh key={n} position={[q.x,q.h/2,q.z]} castShadow receiveShadow><cylinderGeometry args={[q.r*.97,q.r,q.h,12]}/><meshStandardMaterial color={n%3?stone:'#a59779'} roughness={1}/></mesh>)}
  <mesh position={[SEAT.x,SEAT.h-.04,SEAT.z]} castShadow receiveShadow><boxGeometry args={[SEAT.w,.08,SEAT.d]}/><meshStandardMaterial color={wood} roughness={.85}/></mesh>{[-1,1].map(q=><mesh key={q} position={[SEAT.x+q*.65,.2,SEAT.z]} castShadow><boxGeometry args={[.1,.4,SEAT.d*.85]}/><meshStandardMaterial color="#7b5b3c" roughness={.9}/></mesh>)}
  <mesh position={[RAIL.x,RAIL.h,RAIL.z]} rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[.03,.03,RAIL.l,12]}/><meshStandardMaterial color="#6d5034" roughness={.7}/></mesh>{[-1,0,1].map(q=><mesh key={q} position={[RAIL.x,RAIL.h/2,RAIL.z+q*RAIL.l*.48]} castShadow><cylinderGeometry args={[.035,.04,RAIL.h,10]}/><meshStandardMaterial color="#6d5034" roughness={.8}/></mesh>)}
 </>;
}
function Ramp({color}:{color:string}){const len=RAMP.z0-RAMP.z1,verts=useMemo(()=>{const x0=RAMP.x-RAMP.w/2,x1=RAMP.x+RAMP.w/2,a=[x0,0,RAMP.z0],b=[x1,0,RAMP.z0],c=[x1,RAMP.h,RAMP.z1],d=[x0,RAMP.h,RAMP.z1],e=[x1,0,RAMP.z1],f=[x0,0,RAMP.z1];return new Float32Array([a,b,c,a,c,d,b,e,c,a,d,f].flat())},[]);
 return<mesh castShadow receiveShadow userData={{len}}><bufferGeometry onUpdate={g=>g.computeVertexNormals()}><bufferAttribute attach="attributes-position" args={[verts,3]}/></bufferGeometry><meshStandardMaterial color={color} roughness={.95} side={2}/></mesh>}

const KEYS:Record<string,'f'|'b'|'l'|'r'>={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
const WAVES:readonly[KitMove,string][]=[['wave','Wave'],['talkLively','Talk'],['laugh','Laugh'],['clap','Clap'],['shrug','Shrug'],['think','Think'],['dance1','Dance']];
export default function MovementCourse({look}:{look:PersonLook}){
 const q=useMemo(()=>new URLSearchParams(window.location.search),[]),[crowd,setCrowd]=useState(Math.max(0,Math.min(120,Number(q.get('crowd')??3)||0))),[first,setFirst]=useState(false),[crouch,setCrouch]=useState(false),[sit,setSit]=useState(false),[touch,setTouch]=useState(true);
 const input=useRef<CourseInput>({x:0,z:0,view:'third',act:null,actId:0,sit:false,touch:true,yaw:0,pitch:.12}),held=useRef(new Set<string>()),stick=useRef({x:0,z:0}),box=useRef<HTMLDivElement>(null);
 // Assigned, never replaced: the scene and the checks hold on to the same object.
 Object.assign(input.current,{view:first?'first':'third',crouch,sit,touch});
 const aim=()=>{const h=held.current,i=input.current;let x=Number(h.has('r'))-Number(h.has('l')),z=Number(h.has('b'))-Number(h.has('f'));if(!x&&!z){x=stick.current.x;z=stick.current.z}const s=Math.sin(i.yaw),c=Math.cos(i.yaw);i.x=x*c+z*s;i.z=z*c-x*s;i.run=h.has('run')||Math.hypot(stick.current.x,stick.current.z)>.92;if(x||z)setSit(false)};
 const key=(e:React.KeyboardEvent,down:boolean)=>{const k=KEYS[e.code]??(e.code.startsWith('Shift')?'run':null);if(k){e.preventDefault();if(down)held.current.add(k);else held.current.delete(k);aim();return}if(!down||e.repeat)return;if(e.code==='Space'){e.preventDefault();input.current.jump=true}else if(e.code==='KeyC')setCrouch(v=>!v);else if(e.code==='KeyV')setFirst(v=>!v);else if(e.code==='KeyE')setSit(v=>!v)};
 const act=(m:KitMove)=>{input.current.act=m;input.current.actId++;setSit(false);box.current?.focus()};
 const drag=useRef<{id:number;x:number;y:number}|null>(null),button='min-h-11 rounded-lg border bg-white/90 px-3 text-sm text-stone-900 aria-pressed:bg-stone-800 aria-pressed:text-white';
 return<section aria-label="Movement course" className="space-y-2">
  <div ref={box} tabIndex={0} role="application" aria-label="Movement course. Arrow keys or W A S D walk, Shift runs, Space jumps, C crouches, V changes view, E sits on the bench." className="relative h-[66dvh] min-h-[340px] touch-none overflow-hidden rounded-2xl border outline-offset-2" data-testid="movement-course"
   onKeyDown={e=>key(e,true)} onKeyUp={e=>key(e,false)} onBlur={()=>{held.current.clear();aim()}}
   onPointerDown={e=>{if((e.target as HTMLElement).closest('button,[data-stick]'))return;drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{const d=drag.current;if(!d||d.id!==e.pointerId)return;const i=input.current;i.yaw-=(e.clientX-d.x)*.006;i.pitch=Math.max(-.7,Math.min(1.1,i.pitch+(e.clientY-d.y)*.004));d.x=e.clientX;d.y=e.clientY;aim()}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}>
   <Canvas shadows dpr={[1,1.75]} camera={{position:[0,1.9,6.6],fov:60,near:.05,far:120}}><Suspense fallback={null}><Scene look={look} input={input} crowd={crowd}/></Suspense></Canvas>
   <Stick move={v=>{stick.current=v;aim()}}/>
   <div className="absolute bottom-3 right-3 grid gap-2 sm:grid-cols-2">
    <button type="button" className={button} onClick={()=>{input.current.jump=true}}>Jump</button><button type="button" className={button} aria-pressed={crouch} onClick={()=>setCrouch(v=>!v)}>Crouch</button>
    <button type="button" className={button} aria-pressed={first} onClick={()=>setFirst(v=>!v)}>First person</button><button type="button" className={button} aria-pressed={sit} onClick={()=>setSit(v=>!v)}>Sit (at bench)</button>
   </div>
  </div>
  <div className="flex flex-wrap items-center gap-2">{WAVES.map(([m,l])=><button key={m} type="button" className={button} onClick={()=>act(m)}>{l}</button>)}
   <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={touch} onChange={e=>setTouch(e.target.checked)}/>Hand on the rail</label>
   <label className="flex min-h-11 items-center gap-2 text-sm">People<input type="range" min={0} max={60} step={3} value={crowd} aria-valuetext={crowd+' people'} onChange={e=>setCrowd(Number(e.target.value))}/>{crowd}</label></div>
  <p className="text-xs text-muted-foreground">Walk {PACES.walk} m/s, run {PACES.run} m/s. W A S D or the stick, Shift runs, Space jumps, C crouches, V changes view, E sits on the bench. Practice only: nothing here is saved or counted.</p>
 </section>;
}
function Stick({move}:{move:(v:{x:number;z:number})=>void}){
 const [at,setAt]=useState({x:0,z:0}),on=useRef<number|null>(null),set=(e:React.PointerEvent)=>{const r=e.currentTarget.getBoundingClientRect();let x=(e.clientX-r.left)/r.width*2-1,z=(e.clientY-r.top)/r.height*2-1;const n=Math.hypot(x,z);if(n>1){x/=n;z/=n}setAt({x,z});move({x,z})},end=()=>{on.current=null;setAt({x:0,z:0});move({x:0,z:0})};
 return<div data-stick aria-hidden className="absolute bottom-3 left-3 h-28 w-28 touch-none rounded-full border-2 border-white/70 bg-black/15" onPointerDown={e=>{on.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);set(e)}} onPointerMove={e=>{if(on.current===e.pointerId)set(e)}} onPointerUp={end} onPointerCancel={end}><i className="absolute left-1/2 top-1/2 block h-11 w-11 rounded-full bg-white/85" style={{transform:`translate(calc(-50% + ${at.x*36}px),calc(-50% + ${at.z*36}px))`}}/></div>;
}
