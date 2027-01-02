// The Celestial Kingdom: input, camera, time and the order of things. The rules are in gates.ts, the ground in plan.ts,
// the walking in body.ts; this file joins them to the screen. The shape is Skysea's: one start function, manual stepping
// for checks, a connection that can be swapped, and a save kept in this browser only.
import * as THREE from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
import {Body,still,type Motion,type Wish} from './body';
import {GATES,Run,readRun,TRIANGLE,type Actor,type Event,type View} from './gates';
import {clamp,COUNCIL,ease,freshSave,ground,ISLES,local,marks,nearest,newLand,readSave,SAVE,solid,SPAWN,turnTo,type V3} from './plan';
import {loadWorld,type Shelf,type World} from './world3d';
import {makeSky,starDir,type Sky} from './sky';
import {exposed,SUN,U} from './materials';
import {makeStage,type Stage} from './stage';
import {figure,robeOf,type Figure} from './hero';
import {traveller,type Traveller} from './traveller';
import {makeSound,type Sound} from './sound';
import {actWord,doing,watchAct} from '@/avatar-pack/doing';
import {asMade} from '@/avatar-pack/old-walker';
import {probe} from '@/avatar-pack/probe';
import {mannerNow,paceTable,RobeActor} from '@/avatar-pack/robe-acts';
import {stooping} from '@/game/stoop';
import {runs} from '@/game/walk-thumb';
import {makeUi} from './ui';
import type {Company,Mate,MateAct,Note} from './company';
import {PixelShare} from '../../shared/spatial/pixel-share';import {warmUp} from '../../shared/spatial/warm-up';import {Pace} from '../../shared/spatial/pace';
export type Options={/** Where a model file is. */shelf:Shelf;/** The caller moves time with step(). */manual?:boolean;/** The gates travel with an account, so the world cannot start over by itself. */account?:boolean;storage?:Pick<Storage,'getItem'|'setItem'>|null;/** Makes a company of browser windows. */tabs?:()=>Company;onLeave?:()=>void;/** The one game menu lies over this world: the controller's Start opens that one, not this world's own sheet. */shared?:boolean};
const LEVELS=[{px:1.75,shadow:2048,sea:.5,bloom:true,near:150,trees:80,grass:1},{px:1.35,shadow:1536,sea:.42,bloom:true,near:110,trees:55,grass:.75},{px:1.1,shadow:1024,sea:.34,bloom:false,near:80,trees:36,grass:.4},{px:.85,shadow:0,sea:.24,bloom:false,near:52,trees:22,grass:0}];
const RISE=7,DROP=190;
export type Celestial=Awaited<ReturnType<typeof startCelestial>>;
export async function startCelestial(root:HTMLElement,options:Options){
 const box=options.storage===undefined?(()=>{try{return localStorage}catch{return null}})():options.storage,save=readSave((()=>{try{return box?.getItem(SAVE)}catch{return null}})()),keep=()=>{if(S.guest)return;save.gate=S.open;save.mask=S.run.done?0:S.run.mask;save.done=S.won;try{box?.setItem(SAVE,JSON.stringify(save))}catch{/* a full or closed store only means nothing is kept */}};
 const canvas=document.createElement('canvas');canvas.className='cel-canvas';canvas.tabIndex=0;canvas.setAttribute('aria-label','The Celestial Kingdom, a world you walk through');root.append(canvas);
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.info.autoReset=false;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,1,.12,9000),land=newLand();
 const sun=new THREE.DirectionalLight('#ffcf9a',4.1),fill=new THREE.HemisphereLight('#8fa6ff','#c08a86',.62);sun.castShadow=true;sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;{const c=sun.shadow.camera;c.left=c.bottom=-62;c.right=c.top=62;c.near=10;c.far=420}scene.add(sun,sun.target,fill);
 const S={mode:'title' as 'title'|'play'|'scope'|'over',t:0,yaw:Math.PI-.0,pitch:-.06,open:save.gate,won:save.done,run:new Run(GATES[Math.min(12,save.gate)],save.mask),level:1,rise:null as null|{i:number;t:number},line:-1,ask:false,echo:null as Actor|null,note:null as Note|null,demo:0,demoAt:0,fade:0,then:null as null|(()=>void),dist:6,tone:0,shake:0,stopped:false,guest:false,held:0,end:0,seen:new Set<string>(),lastTend:null as null|{spots:readonly V3[];r:number;lines?:readonly string[]},finish:0};
 if(S.won)S.run=new Run(GATES[12],2**31-1>>>0&(2**6-1));
 const body=new Body({...SPAWN,yaw:Math.PI},S.open>=4||save.settings.flight);S.yaw=Math.PI*.80;
 const settle=()=>{for(let i=1;i<12;i++){const up=i<=S.open;land.sunk[i]=up?0:DROP;land.open[i-1]=up}land.open[11]=false;land.spans=S.open>=12?(S.won||S.run.index>0?4:S.run.count.done):0};settle();
 if(S.open>0||S.won){const i=Math.min(11,S.won?COUNCIL:S.open),g=S.won?local(COUNCIL,0,0,-52):{...marks(i,'gate')[0]};body.put({x:g.x,y:g.y+.1,z:g.z},ISLES[i].yaw);S.yaw=ISLES[i].yaw+.4}
 const manual=Boolean(options.manual),offs:(()=>void)[]=[],listen=<K extends string>(t:EventTarget,k:K,f:(e:never)=>void,o?:AddEventListenerOptions)=>{t.addEventListener(k,f as EventListener,o);offs.push(()=>t.removeEventListener(k,f as EventListener,o))};
 let world:World|null=null,sky:Sky|null=null,stage:Stage|null=null,me:Traveller|null=null,sound:Sound|null=null,company:Company|null=null,composer:EffectComposer|null=null,bloom:UnrealBloomPass|null=null,mates:Mate[]=[];const others=new Map<string,{f:Figure;x:number;y:number;z:number;yaw:number;k:number}>();
 const ui=makeUi(root,{start:()=>begin(),use:()=>press(),jump:()=>{input.jump=true},fly:()=>{input.fly=true},fast:()=>input.fast=!input.fast,rise:v=>{input.rise=v},menu:()=>menu(),map:()=>map(),tone:n=>playNote(n),answer:n=>answer(n),next:()=>press(),travel:i=>travel(i),
  set:(k,v)=>{(save.settings as Record<string,unknown>)[k]=v;if(k==='sound')sound?.volume(+v);if(k==='flight')body.canFly=S.open>=4||Boolean(v);if(k==='quality')quality();keep()},again:()=>{if(options.account)return;Object.assign(save,{...freshSave(),settings:save.settings});S.open=0;S.won=S.guest=false;S.run=new Run(GATES[0]);S.rise=null;S.echo=null;settle();world?.settle();body.canFly=save.settings.flight;body.put(SPAWN,Math.PI);S.yaw=Math.PI*.8;ui.close();keep()},
  close:()=>{ui.close();canvas.focus({preventScroll:true})},leave:options.onLeave,shared:options.shared,tabs:options.tabs?()=>{setCompany(company?null:options.tabs!());menu()}:undefined,join:id=>join(id)});
 // ---- size and detail
 const share=new PixelShare(root.clientWidth,root.clientHeight,Math.min(devicePixelRatio||1,LEVELS[S.level].px));
 const size=()=>{const w=Math.max(1,root.clientWidth),h=Math.max(1,root.clientHeight),l=LEVELS[S.level],px=manual?+(root.dataset.px??1):Math.min(devicePixelRatio||1,l.px)*(save.settings.quality==='auto'?share.k:1);renderer.setPixelRatio(px);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(composer){composer.setPixelRatio(px);composer.setSize(w,h)}};
 /** `walking`: the game steps down by itself. Shadows and glow then stay on or off as they are: switching either builds every material anew, a stop of seconds. */
 let shade=0;const quality=(walking=false)=>{const q=save.settings.quality;if(q==='light')S.level=3;else if(q==='full')S.level=0;const l=walking?{...LEVELS[S.level],bloom:Boolean(composer),shadow:shade&&Math.max(1024,LEVELS[S.level].shadow)}:LEVELS[S.level];shade=l.shadow;sun.castShadow=l.shadow>0;if(l.shadow&&sun.shadow.mapSize.x!==l.shadow){sun.shadow.mapSize.set(l.shadow,l.shadow);sun.shadow.map?.dispose();sun.shadow.map=null as never}
  if(l.bloom&&!composer){const rt=new THREE.WebGLRenderTarget(16,16,{type:THREE.HalfFloatType,samples:4});composer=new EffectComposer(renderer,rt);composer.addPass(new RenderPass(scene,camera));bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.26,.55,1.2);composer.addPass(bloom);composer.addPass(new OutputPass())}else if(!l.bloom&&composer){composer.dispose();composer=null;bloom=null}size()};
 const ro=new ResizeObserver(size);ro.observe(root);offs.push(()=>ro.disconnect());
 // ---- hands
 const robed=new RobeActor();let low=0;const foot=(x:number,z:number)=>{const g=ground(land,x,body.y,z);return g&&Math.abs(g.y-body.y)<.6?g.y:body.y};
 {let word='';offs.push(watchAct(()=>{const w=actWord()||(doing()?.act.name??'');if(w&&w!==word)ui.tip(actWord()?w:w+'. Any step ends it',actWord()?6:4);word=w}))}
 const down=new Set<string>(),input={jump:false,fly:false,fast:false,rise:0 as -1|0|1,sx:0,sz:0};let wasPad=0;
 const typing=(e:KeyboardEvent)=>(e.target as HTMLElement)?.closest?.('input,select,textarea,dialog');
 listen(window,'keydown',(e:KeyboardEvent)=>{if(S.stopped||typing(e)&&e.code!=='Escape')return;if(S.mode==='title'){if(e.code==='Enter'&&!e.repeat&&(e.target as HTMLElement).tagName!=='BUTTON')begin();return}const k=e.code;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)&&!(k==='Space'&&(e.target as HTMLElement).tagName==='BUTTON'))e.preventDefault();if(e.repeat){return}down.add(k);
  if(k==='Space')input.jump=true;else if(k==='KeyF')input.fly=true;else if(k==='KeyE'||k==='Enter'&&(e.target as HTMLElement).tagName!=='BUTTON')press();else if(k==='KeyM')map();else if(k==='Escape'){if(ui.isOpen())ui.close();else if(S.mode==='scope')leaveScope();else menu()}else if(k==='KeyH')greet('heart');else if(k==='KeyG')greet('wave');else if(/^Digit[1-8]$/.test(k)){const n=+k.slice(5)-1;if(S.ask)answer(n);else if(inCourt())playNote(n)}});
 listen(window,'keyup',(e:KeyboardEvent)=>{down.delete(e.code)});listen(window,'blur',()=>{down.clear();input.sx=input.sz=0;input.rise=0});
 const look=(dx:number,dy:number,k:number)=>{const s=save.settings.look*k*(S.mode==='scope'?.45:1);S.yaw-=dx*s;S.pitch=clamp(S.pitch-dy*s*(save.settings.invert?-1:1),-1.25,1.25);S.held=S.t};
 type T={x:number;y:number;px:number;py:number;stick:boolean};const touches=new Map<number,T>();
 listen(canvas,'pointerdown',(e:PointerEvent)=>{if(S.mode==='title')return;canvas.focus({preventScroll:true});const b=canvas.getBoundingClientRect(),stick=e.pointerType!=='mouse'&&e.clientX-b.left<b.width*.46&&![...touches.values()].some(t=>t.stick);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,stick});try{canvas.setPointerCapture(e.pointerId)}catch{/* fine */}
  if(stick)ui.stick(e.clientX-b.left,e.clientY-b.top);else if(e.pointerType==='mouse'&&!document.pointerLockElement){try{(canvas.requestPointerLock?.() as unknown as Promise<void>|undefined)?.catch?.(()=>{})}catch{/* dragging still works */}}});
 listen(canvas,'pointermove',(e:PointerEvent)=>{if(document.pointerLockElement===canvas){look(e.movementX,e.movementY,.0022);return}const t=touches.get(e.pointerId);if(!t)return;if(t.stick){const dx=e.clientX-t.x,dy=e.clientY-t.y,l=Math.hypot(dx,dy),m=Math.min(l,50)/(l||1),b=canvas.getBoundingClientRect();input.sx=dx*m/50;input.sz=dy*m/50;ui.stick(t.x-b.left,t.y-b.top,dx*m,dy*m)}else look(e.clientX-t.px,e.clientY-t.py,.0052);t.px=e.clientX;t.py=e.clientY});
 const lift=(e:PointerEvent)=>{const t=touches.get(e.pointerId);touches.delete(e.pointerId);if(t?.stick){input.sx=input.sz=0;ui.stick(null)}};listen(canvas,'pointerup',lift);listen(canvas,'pointercancel',lift);
 listen(document,'visibilitychange',()=>{if(document.hidden){down.clear();void (sound?.ctx as AudioContext|undefined)?.suspend?.()}else void (sound?.ctx as AudioContext|undefined)?.resume?.()});
 /** The controller where nobody walks: A begins the journey and presses what is marked, B closes a sheet, the cross goes from one thing to the next. */
 const padHere=()=>{const title=S.mode==='title';if(manual||!title&&!ui.isOpen())return;const p=navigator.getGamepads?.().find(Boolean);if(!p)return;const b=p.buttons.reduce((n,q,i)=>n|(q.pressed?1<<i:0),0),hit=b&~wasPad;wasPad=b;if(title){if(hit&1)begin();return}if(hit&2||!options.shared&&hit&(256|512)){ui.close();canvas.focus({preventScroll:true})}else if(hit&1)ui.choose();else if(hit&(1<<12|1<<14))ui.mark(-1);else if(hit&(1<<13|1<<15))ui.mark(1)};
 const wish=():Wish=>{const w=still();w.full=runs({x:input.sx,z:input.sz});let x=input.sx,z=input.sz,run=input.fast,up=input.rise>0,dn=input.rise<0;const k=(a:string,b:string)=>down.has(a)||down.has(b);if(k('KeyW','ArrowUp'))z-=1;if(k('KeyS','ArrowDown'))z+=1;if(k('KeyA','ArrowLeft'))x-=1;if(k('KeyD','ArrowRight'))x+=1;run||=k('ShiftLeft','ShiftRight');up||=down.has('Space');dn||=k('KeyC','ControlLeft');
  const p=manual?null:navigator.getGamepads?.().find(Boolean);if(p){const dz=(v:number)=>Math.abs(v)<.16?0:v;x+=dz(p.axes[0]);z+=dz(p.axes[1]);if(dz(p.axes[2])||dz(p.axes[3]))look(dz(p.axes[2])*16,dz(p.axes[3])*12,.0028);const b=p.buttons.reduce((n,q,i)=>n|(q.pressed?1<<i:0),0),hit=b&~wasPad;wasPad=b;if(hit&1)input.jump=true;if(hit&4)press();if(hit&8)input.fly=true;if(hit&512&&!options.shared)menu();if(hit&(options.shared?1<<12:256))map();run||=Boolean(b&(2|128));up||=Boolean(b&1);dn||=Boolean(b&64)}
  const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}const f=Math.sin(S.yaw),g=Math.cos(S.yaw);w.x=-z*f-x*g;w.z=-z*g+x*f;w.run=run;w.jump=input.jump;w.fly=input.fly;w.up=up;w.down=dn;w.made=asMade();w.crouch=stooping();input.jump=input.fly=false;return w};
 // ---- what the hands do
 const view=():View=>({me:{id:'me',x:body.x,y:body.y,z:body.z,speed:body.speed},others:mates,echo:S.echo,clock:clock()}),clock=()=>manual?S.t:Date.now()/1000%86400;
 const inCourt=()=>{if(S.open<11)return false;const c=local(11,0,.2,8);return Math.hypot(body.x-c.x,body.z-c.z)<9.5&&Math.abs(body.y-c.y)<3};
 const playNote=(n:number)=>{S.note={n,k:(S.note?.k??0)+1};heard(n,1);S.demo=0;if(n<8)on(S.run.note(n))};
 const heard=(n:number,gain:number)=>{sound?.play(n,gain);stage?.flash(n);if(n<8)ui.lit(n)};
 const instrument=()=>{if(S.open<11)return-1;const all=[...marks(11,'tone'),...marks(11,'pipe'),...marks(11,'harp'),...marks(11,'bell')];let b=-1,d=2.3;all.forEach((p,i)=>{const q=Math.hypot(p.x-body.x,p.z-body.z);if(q<(i<8?1.1:i<16?1.9:2.3)&&q<d&&Math.abs(body.y-p.y)<9){d=q;b=i}});return b};
 const offer=():{label:string;use:()=>void}|null=>{if(S.mode!=='play'||body.mode!=='ground'&&body.mode!=='fly')return null;const o=S.won?null:S.run.offer(view());if(o)return{label:o.label,use:()=>on(o.use())};const i=instrument();if(i>=0)return{label:i<8?`Play stone ${i+1}`:i<16?`Sound pipe ${i-7}`:i<18?'Play the harp':'Ring the bell',use:()=>playNote(i)};
  for(let g=0;g<S.open&&g<12;g++){const p=marks(g,'gate')[0];if(Math.hypot(p.x-body.x,p.z-body.z)<3&&Math.abs(p.y-body.y)<2.5&&(S.open>1||S.won))return{label:'Step through to another gate',use:()=>map()}}return null};
 const press=()=>{if(ui.isOpen())return;if(S.mode==='scope'){leaveScope();return}if(S.line>=0){nextLine();return}if(S.ask)return;offer()?.use()};
 const speak=(q:{who:string;lines:readonly string[]},i:number)=>{ui.say(q.who,q.lines[i]);sound?.soft()};
 const nextLine=()=>{const s=S.run.step;if(s?.kind!=='talk'){S.line=-1;ui.say(null);return}S.line++;if(S.line>=s.lines.length){S.line=-1;ui.say(null);on(S.run.heardAll())}else speak(s,S.line)};
 const question=()=>{const s=S.run.step;if(s?.kind!=='riddle'){S.ask=false;ui.ask(null);return}const i=s.ask.findIndex((_,k)=>!S.run.has(k));S.ask=true;ui.ask(s.ask[i])};
 const answer=(a:number)=>{const s=S.run.step;if(!S.ask||s?.kind!=='riddle')return;const i=s.ask.findIndex((_,k)=>!S.run.has(k));on(S.run.answer(i,a));if(S.run.step===s)question();else{S.ask=false;ui.ask(null)}};
 const enterScope=()=>{S.mode='scope';const c=TRIANGLE.reduce((a,q)=>a.add(starDir(q)),new THREE.Vector3()).normalize();S.yaw=Math.atan2(c.x,c.z)+.16;S.pitch=Math.asin(c.y)-.1;S.held=0;S.shake=0;ui.tip('Hold a named star inside the ring. [E] to step away',9)},leaveScope=()=>{S.mode='play';ui.scope(false);ui.names([]);S.pitch=-.06};
 const greet=(a:'heart'|'wave')=>{company?.gesture(a);S.end=S.t+2.5;S.shake=a==='heart'?1:2};
 const fade=(f:()=>void)=>{if(S.then)return;S.then=f;S.fade=.34;ui.veil(1)};
 const travel=(i:number)=>{ui.close();if(!(i===COUNCIL?S.won:i<S.open))return;fade(()=>{const p=i===COUNCIL?local(COUNCIL,0,0,-52):marks(i,'gate')[0];body.put({x:p.x,y:p.y,z:p.z},ISLES[i].yaw);S.yaw=ISLES[i].yaw;S.pitch=-.05;company?.leapt();sound?.wings(true);world?.expect(i)})};
 const map=()=>{if(S.mode==='title')return;if(ui.isOpen()){ui.close();return}document.exitPointerLock?.();ui.map(Math.min(12,S.open),nearest(body.x,body.z).i,S.won,mates.map(m=>({id:m.id,name:m.name,gate:readRun(m.run)?.mission.n??1})))};
 const menu=()=>{if(S.mode==='title')return;document.exitPointerLock?.();ui.menu(save.settings,{earned:S.open>=4,tabs:options.tabs?company?.kind==='tabs':null,gate:options.account?0:S.open,account:options.account})};
 /** Stand where a friend stands. Your own journey is kept as it was. */
 const join=(id:string)=>{const m=mates.find(q=>q.id===id),r=readRun(m?.run);if(!m||!r||r.mission.n<=S.open+1)return;keep();S.guest=true;S.open=r.mission.n-1;S.run=new Run(r.mission,r.mask&1);S.rise=null;settle();world?.settle();body.canFly=S.open>=4||save.settings.flight;ui.close();fade(()=>{const p=marks(Math.min(11,r.mission.n-1),'gate')[0];body.put(p,ISLES[Math.min(11,r.mission.n-1)].yaw);company?.leapt()})};
 const setCompany=(c:Company|null)=>{company?.close();company=c;for(const o of others.values())o.f.dispose();others.clear();mates=[];ui.company(0)};
 // ---- what happened
 const on=(events:Event[])=>{for(const e of events){const p={x:body.x,y:body.y+1.2,z:body.z};
  if(e==='mark'){sound?.mark();stage?.burst(p);const s=S.run.step;void s}else if(e==='talk'){S.line=-1;nextLine()}else if(e==='ask')question();else if(e==='scope')enterScope();else if(e==='echo'){S.echo={id:'echo',x:body.x,y:body.y,z:body.z,speed:0};sound?.soft();stage?.burst(p,24,1.6)}
  else if(e==='thread'){sound?.soft()}else if(e==='ring'){sound?.mark();stage?.burst(p,70,5)}else if(e==='late')ui.tip('The rings have faded. Go up and try again');else if(e==='turn')sound?.turn();else if(e==='lift')sound?.soft();else if(e==='wrong'){sound?.no();const s=S.run.step;if(s?.kind==='build')ui.tip('This stand asks for a different number of faces');else if(s?.kind==='melody'){S.demo=0;S.demoAt=S.t+1.6}else if(s?.kind==='riddle')ui.tip('Mirel shakes their head. Think of the tablets')}else if(e==='miss'){sound?.no();ui.tip('Wait until the light is on you, then strike')}else if(e==='solved')sound?.step2();
  else if(e==='step'){sound?.step2();S.echo=null;S.line=-1;S.ask=false;ui.say(null);ui.ask(null);if(S.mode==='scope'){leaveScope()}arrive()}else if(e==='done')finish()}
  if(events.some(e=>e==='mark'||e==='step')){const s=S.run.step;if(s?.kind==='tend'||S.lastTend){const q=S.lastTend;if(q&&events.includes('mark')){const i=q.spots.findIndex(v=>Math.hypot(v.x-body.x,v.z-body.z)<q.r&&Math.abs(v.y-body.y)<3.4);if(i>=0&&q.lines)ui.card('',q.lines[i],8)}S.lastTend=s?.kind==='tend'&&s.lines?s:null}keep()}};
 /** A new step begins. */
 const arrive=()=>{const s=S.run.step;if(!s)return;S.demo=0;S.demoAt=S.t+1.2;S.lastTend=s.kind==='tend'&&s.lines?s:null;const teach:Partial<Record<typeof s.kind,string>>=ui.coarse?{rings:'Tap Jump, then tap Wings while in the air',trace:'Walk onto a star to begin. The thread follows you',melody:'Tap the numbered stones'}:{rings:'[Space] to jump, [Space] again to open your wings',trace:'Walk onto a star to begin. The thread follows you',melody:'Play with [1] to [8], or stand on a stone and press [E]'};const q=teach[s.kind];if(q&&!S.seen.has(s.kind+s.id)){S.seen.add(s.kind+s.id);ui.tip(q,10)}};
 const finish=()=>{const m=S.run.mission;sound?.gate();stage?.burst({x:body.x,y:body.y+3,z:body.z},150,9);S.echo=null;S.shake=0;
  if(m.n===13){S.won=true;S.open=12;keep();ui.card('The Grand Council wakes',m.learned,9);S.end=S.t;S.finish=S.t+9;return}
  S.open=Math.max(S.open,m.n);ui.card(`Gate ${m.n} is open`,m.learned,7);S.run=new Run(GATES[m.n]);if(m.gift==='flight'){body.canFly=true;window.setTimeout(()=>ui.tip(ui.coarse?'The temple lends you its wind. Tap Fly to rise freely':'The temple lends you its wind. [F] to fly, [Space] up, [C] down',12),manual?0:7000)}
  if(m.n<12){S.rise={i:m.n,t:-1.4};world?.expect(m.n)}else{S.rise=null;land.spans=0;arrive()}keep()};
 const begin=()=>{if(S.mode!=='title'||!world)return;S.mode='play';ui.begin();canvas.focus({preventScroll:true});arrive();if(!manual&&!sound){try{const C=window.AudioContext??(window as unknown as{webkitAudioContext:typeof AudioContext}).webkitAudioContext;sound=makeSound(new C(),save.settings.sound)}catch{/* silence is fine */}}if(S.open===0&&S.run.mask===0)ui.card('Lanternrest','The floating village',5)};
 // ---- time
 const cam=new THREE.Vector3(body.x,body.y+3,body.z),aim=new THREE.Vector3(),tmp=new THREE.Vector3(),dirV=new THREE.Vector3();let wet=0,stepWas=0,armLength=6;
 const step=(dt:number)=>{if(S.stopped)return;S.t+=dt;U.time.value=S.t;const paused=S.mode==='title'||(ui.isOpen()&&!company);
  if(S.then&&(S.fade-=dt)<=0){const f=S.then;S.then=null;f();ui.veil(0);snap()}
  if(S.rise){const r=S.rise,b4=r.t;r.t+=dt;if(b4<0&&r.t>=0){sound?.rumble();ui.card(ISLES[r.i].name,`${ISLES[r.i].what[0].toUpperCase()+ISLES[r.i].what.slice(1)}, rising out of the cloud`,6)}const k=ease(0,1,clamp(r.t/RISE,0,1));land.sunk[r.i]=r.t<0?DROP:(1-k)*DROP*(1-.0)*(.55+.45*(1-k));if(r.t>=RISE){land.sunk[r.i]=0;land.open[r.i-1]=true;S.rise=null;arrive()}}
  // others
  if(company){mates=company.mates();for(const m of mates){on(S.won?[]:S.run.hear(m.id,m.run));const o=noted.get(m.id);if(m.note&&(!o||m.note.k>o)){noted.set(m.id,m.note.k);if(o!==undefined||m.note.k===1){const d=Math.hypot(m.x-body.x,m.y-body.y,m.z-body.z);heard(m.note.n,clamp(1.2-d/90,.05,1));if(m.note.n<8)on(S.run.note(m.note.n))}}}ui.company(mates.length)}
  let ev:Motion[]=[];
  if(!paused&&S.mode==='play'){const w=S.line>=0||S.ask?{...still(),made:asMade(),...(input.jump=input.fly=false,{})}:wish();body.walker.table=paceTable(mannerNow(true));ev=body.step(dt,w,land,company?.pace??99);if(!S.won)on(S.run.tick(dt,view()));if(S.line>=0){const s=S.run.step;if(s?.kind==='talk'){body.yaw+=turnTo(body.yaw,Math.atan2(s.at.x-body.x,s.at.z-body.z))*Math.min(1,dt*6)}}
   for(const e of ev){if(e==='fallen')fade(()=>{body.rescue();S.yaw=body.yaw;company?.leapt()});else if(e==='open')sound?.wings(true);else if(e==='fold'||e==='fly')sound?.wings(e==='fly');else if(e==='jump')sound?.jump();else if(e==='land'){sound?.land(clamp(body.drop/6,.15,1))}}
   if(S.run.mission.n===13&&!S.won)land.spans=S.run.index>0?4:S.run.count.done}
  if(S.mode==='scope')scopeTick(dt);
  // the line to play back
  const ph=S.run.phrase;if(ph&&S.mode==='play'&&!paused&&inCourt()){if(S.demo<ph.notes.length&&S.t>=S.demoAt&&S.run.played.length===0){heard(ph.notes[S.demo],.7);S.demo++;S.demoAt=S.t+(S.demo>=ph.notes.length?0:.62)}}
  if(S.finish&&S.t>S.finish){S.finish=0;document.exitPointerLock?.();ui.end()}
  company?.move({x:body.x,y:body.y,z:body.z,yaw:body.yaw,speed:Math.min(40,body.speed),act:act(),run:S.won?null:S.run.tag,note:S.note});
  // figures
  if(me){const made=asMade();robed.step(body.walker,dt,S.mode==='play'&&body.mode==='ground'&&S.line<0&&!S.ask&&S.run.carry<0);low+=((stooping()&&body.mode==='ground'?1:0)-low)*(1-Math.exp(-dt*10));
   me.go({x:body.x,y:body.y,z:body.z,yaw:body.yaw,speed:body.speed,act:act(),bank:body.bank,vy:body.vy,carry:S.run.carry>=0},dt,made?null:{sit:robed.sit,breath:robed.breath,bow:robed.bow,crouch:low,manner:mannerNow(true),ground:foot});probe({x:body.x,y:body.y,z:body.z,yaw:body.yaw,speed:body.speed},doing()?.act.id??act());const k=Math.floor(me.step);if(body.mode==='ground'&&body.speed>.8&&k!==stepWas&&body.under)sound?.step(body.under.kind,clamp(body.speed/8,.35,1));stepWas=k}
  const gone=new Set(others.keys());for(const m of mates){gone.delete(m.id);let o=others.get(m.id);if(!o&&world){o={f:figure(world.models.hero,{robe:robeOf(m.id),cape:'#7a4aa0'}),x:m.x,y:m.y,z:m.z,yaw:m.yaw,k:0};others.set(m.id,o);scene.add(o.f.o)}if(!o)continue;const jump=Math.hypot(m.x-o.x,m.y-o.y,m.z-o.z)>18,q=jump?1:1-Math.exp(-dt*9);const vy=(m.y-o.y)*6;o.x+=(m.x-o.x)*q;o.y+=(m.y-o.y)*q;o.z+=(m.z-o.z)*q;o.yaw+=turnTo(o.yaw,m.yaw)*q;o.f.pose({x:o.x,y:o.y,z:o.z,yaw:o.yaw,speed:m.speed,act:m.act,vy},dt)}
  for(const id of gone){others.get(id)!.f.dispose();others.delete(id)}
  if(world&&stage&&me){const s=S.run.step,fin=!S.won&&S.run.mission.n===13&&s?.id==='light'&&s.kind==='still'?clamp(S.run.held/s.secs,0,1):0;stage.update({run:S.run,open:S.won?12:S.open,t:S.t,dt,clock:clock(),me:body,speed:body.speed,echo:S.echo,land,cam:camera,hand:me.hand,hint:S.mode==='play'&&!S.won&&!S.rise,finale:fin,won:S.won},renderer.domElement.clientHeight*renderer.getPixelRatio())}
  if(sound){let d=1e9;for(const i of[1,5,8,12])if(world?.isles[i].seen)for(const p of marks(i,'fall'))d=Math.min(d,Math.hypot(p.x-body.x,p.y-body.y,p.z-body.z));if(land.sunk[8]<1)for(const p of marks(8,'spray'))d=Math.min(d,Math.hypot(p.x-body.x,p.y-body.y,p.z-body.z));wet+=(clamp(1-d/45,0,1)-wet)*Math.min(1,dt*2);sound.tick({speed:body.speed+Math.abs(body.vy),high:clamp(body.y/140,0,1),flying:body.mode==='glide'||body.mode==='fly',wet,lift:clamp(S.open/12,0,1)})}
  camTick(dt)};
 const noted=new Map<string,number>();
 const act=():MateAct=>S.end>S.t&&body.speed<.6&&S.shake?S.shake===1?'heart':'wave':body.mode==='glide'?'glide':body.mode==='fly'?'fly':body.mode==='air'?'air':body.speed>5.4?'run':body.speed>.35?'walk':'idle';
 const snap=()=>{aim.set(body.x,body.y+1.5,body.z);armLength=2;camTick(10)};
 const scopeTick=(dt:number)=>{const w=wish();look(-(w.x*Math.cos(S.yaw)-w.z*Math.sin(S.yaw))*-7,-(w.x*Math.sin(S.yaw)+w.z*Math.cos(S.yaw))*7,.004);S.pitch=clamp(S.pitch,.1,1.45);dirV.set(Math.sin(S.yaw)*Math.cos(S.pitch),Math.sin(S.pitch),Math.cos(S.yaw)*Math.cos(S.pitch));let best=-1,gap=.035;TRIANGLE.forEach((q,i)=>{const a=Math.acos(clamp(starDir(q).dot(dirV),-1,1));if(!S.run.has(i)&&a<gap){gap=a;best=i}});S.held=best>=0?S.held+dt:0;if(S.held>1e3)S.held=0;ui.scope(true,best>=0?clamp(S.held/.7,0,1):0);if(best>=0&&S.held>.7){S.held=0;const n=TRIANGLE[best].name;on(S.run.sighted(best));ui.tip(`${n} is in its place`,4)}};
 const camTick=(dt:number)=>{
  if(S.mode==='title'){const a=S.t*.012;camera.fov=52;cam.set(-58+Math.sin(a)*8,26+Math.sin(a*1.7)*2,292);camera.position.copy(cam);tmp.set(12,42,60);camera.lookAt(tmp);camera.updateProjectionMatrix();return}
  if(S.mode==='scope'){camera.position.set(body.x,body.y+1.6,body.z);dirV.set(Math.sin(S.yaw)*Math.cos(S.pitch),Math.sin(S.pitch),Math.cos(S.yaw)*Math.cos(S.pitch));camera.up.set(0,1,0);camera.lookAt(tmp.copy(camera.position).add(dirV));if(camera.fov!==30){camera.fov=30;camera.updateProjectionMatrix()}return}
  const fly=body.mode==='glide'||body.mode==='fly',k=1-Math.exp(-dt*(fly?7:11));aim.x+=(body.x-aim.x)*k;aim.z+=(body.z-aim.z)*k;aim.y+=(body.y+1.55-low*.4-robed.sit*.55-aim.y)*(1-Math.exp(-dt*(body.mode==='ground'?9:12)));if(aim.distanceTo(tmp.set(body.x,body.y+1.5,body.z))>6)aim.copy(tmp);
  const want=S.dist*(fly?1.35:1)*(S.line>=0?.62:1),c=Math.cos(S.pitch),fx=Math.sin(S.yaw)*c,fy=Math.sin(S.pitch),fz=Math.cos(S.yaw)*c,sx=-Math.cos(S.yaw)*.42,sz=Math.sin(S.yaw)*.42;
  let free=want;for(let d=.5;d<=want;d+=.34){if(solid(land,aim.x-fx*d+sx,aim.y-fy*d+.25,aim.z-fz*d+sz)){free=Math.max(.7,d-.45);break}}armLength=free<armLength?free+(armLength-free)*Math.exp(-dt*26):armLength+(free-armLength)*(1-Math.exp(-dt*3));
  camera.position.set(aim.x-fx*armLength+sx,aim.y-fy*armLength+.25,aim.z-fz*armLength+sz);camera.lookAt(aim.x+fx*6+sx,aim.y+fy*6+.25,aim.z+fz*6+sz);
  const fov=58+(save.settings.calm?0:clamp((body.speed-8)*.7,0,13));if(Math.abs(camera.fov-fov)>.05){camera.fov+=(fov-camera.fov)*Math.min(1,dt*4);camera.updateProjectionMatrix()}
  if(me)me.o.visible=armLength>1.15};
 // ---- the screen
 const words=()=>{if(S.mode==='title'){ui.arrow(null);return}const s=S.run.step,m=S.run.mission;
  if(S.won)ui.free('Every gate is open. Walk, glide and fly where you like.');else if(S.rise)ui.free(`${ISLES[S.rise.i].name} is rising. A bridge will follow.`,`${S.open} of 12 gates open`);else if(s){const c=S.run.count,held=s.kind==='still'?clamp(S.run.held/s.secs,0,1):s.kind==='pair'?clamp(S.run.held/s.secs,0,1):0;ui.task(m,mates.length&&s.shared?s.shared:s.text,c.done,c.of,held)}
  const o=S.line>=0||S.ask||S.mode==='scope'?null:offer();ui.use(o?.label??null);ui.keys(S.mode==='play'&&inCourt()&&S.line<0);ui.hands({canFly:body.canFly,flying:body.mode==='fly',air:body.mode==='air',wings:body.mode==='glide'});
  const w=root.clientWidth,h=root.clientHeight,list:{t:string;x:number;y:number;c?:string}[]=[],put=(p:THREE.Vector3)=>{tmp.copy(p).project(camera);return{x:(tmp.x*.5+.5)*w,y:(-tmp.y*.5+.5)*h,z:tmp.z}};
  if(S.mode==='scope'){TRIANGLE.forEach((q,i)=>{const d=starDir(q),p=put(new THREE.Vector3().copy(camera.position).addScaledVector(d,1000));if(p.z<1&&Math.hypot(p.x-w/2,p.y-h/2)<Math.min(h*.37,w*.43))list.push({t:q.name+(S.run.has(i)?'':''),x:p.x,y:p.y-14,c:'star'})})}
  for(const[id,q]of others){const p=put(new THREE.Vector3(q.x,q.y+2.15,q.z)),m2=mates.find(z=>z.id===id);if(p.z<1&&m2&&Math.hypot(q.x-body.x,q.z-body.z)<140)list.push({t:m2.name,x:p.x,y:p.y})}ui.names(list);
  // one arrow, to the nearest thing asked for
  const t=S.mode==='play'&&!S.won&&!S.rise&&s?S.run.targets(body).reduce<V3|null>((a,b)=>!a||Math.hypot(b.x-body.x,b.z-body.z)<Math.hypot(a.x-body.x,a.z-body.z)?b:a,null):null;
  if(!t||S.line>=0||S.ask){ui.arrow(null);return}const goal=way(t),dist=Math.hypot(t.x-body.x,t.y-body.y,t.z-body.z);if(dist<3.2){ui.arrow(null);return}const p=put(new THREE.Vector3(goal.x,goal.y+1.7,goal.z)),behind=p.z>1||tmp.z>1;let x=p.x,y=p.y;if(behind){x=w-x;y=h}const mx=46,my=84,offs2=behind||x<mx||x>w-mx||y<my||y>h-my;if(offs2){const cx=w/2,cy=h/2,dx=x-cx,dy=y-cy,q=Math.min((w/2-mx)/Math.max(1,Math.abs(dx)),(h/2-my)/Math.max(1,Math.abs(dy)));x=cx+dx*Math.min(1,q);y=cy+dy*Math.min(1,q)}ui.arrow(x,y,offs2?Math.atan2(y-h/2,x-w/2)+Math.PI/2:0,dist,offs2)};
 /** When the next thing is on another island, point to the bridge first. */
 const way=(t:V3):V3=>{const a=nearest(body.x,body.z).i,b=nearest(t.x,t.z).i;if(body.mode==='fly'||a===b||b!==a+1||a>10)return t;const I=ISLES[a],d=Math.hypot(ISLES[b].x-I.x,ISLES[b].z-I.z),ux=(ISLES[b].x-I.x)/d,uz=(ISLES[b].z-I.z)/d,r=I.r-1;const p={x:I.x+ux*r,y:I.y+.6,z:I.z+uz*r};return Math.hypot(p.x-body.x,p.z-body.z)<5?t:p};
 let shadowAt=0;
 const draw=()=>{if(!world||!sky)return;renderer.info.reset();const l=LEVELS[S.level];camera.updateMatrixWorld();const scope=S.mode==='scope';world.root.visible=!scope;if(stage)stage.root.visible=!scope;if(me)me.o.visible=me.o.visible&&!scope;
  world.update(S.mode==='title'?camera.position:tmp.set(body.x,body.y,body.z),land,l.near,l.trees,l.grass);sky.update(camera,S.t,scope?1.9:1);
  if(shade){const c=S.mode==='title'?ISLES[0]:body,g=62/shade*2*4;sun.target.position.set(Math.round(c.x/g)*g,Math.round(c.y/g)*g,Math.round(c.z/g)*g);sun.position.copy(sun.target.position).addScaledVector(SUN,210);if(manual||++shadowAt%(S.level>1?2:1)===0)renderer.shadowMap.needsUpdate=true}
  sky.sea(renderer,camera,l.sea);if(composer)composer.render();else renderer.render(scene,camera);words()};
 let raf=0,last=0,slow=0,count=0,settleT=0;
 const pace=new Pace(renderer.getContext()),frame=(now:number)=>{raf=requestAnimationFrame(frame);if(!pace.ready())return;const ms=last?now-last:16;last=now;if(document.hidden||resting)return;padHere();/* a slow picture is taken in short steps, so everyone walks at the same pace */const dt=Math.min(.25,ms/1000),parts=Math.max(1,Math.ceil(dt/.05));for(let i=0;i<parts;i++)step(dt/parts);draw();pace.drawn();
  if(save.settings.quality==='auto'&&S.mode!=='title'&&ms<400){if(share.tick(ms)){size();/* a resized canvas is empty: fill it before it is shown */draw()}slow+=ms;count++;settleT+=ms;if(count>=70){const a=slow/count;slow=count=0;if(a>25&&share.low&&S.level<3&&settleT>2500){S.level++;settleT=0;quality(true);draw()}}}};
 let resting=false;
 const api={S,body,save,land,world:()=>world,step:(dt:number)=>{step(dt)},draw,use:press,input,ui,renderer,camera,scene,get run(){return S.run},get mates(){return mates},setCompany,get company(){return company},
  rest(v:boolean){resting=v;if(v)down.clear();else last=0},setLevel(n:number){S.level=n;quality()},startJourney:begin,travel,starAt:(i:number)=>starDir(TRIANGLE[i]),
  stop(){if(S.stopped)return;keep();S.stopped=true;cancelAnimationFrame(raf);for(const f of offs)f();setCompany(null);void (sound?.ctx as AudioContext|undefined)?.close?.();ui.dispose();sky?.dispose();composer?.dispose();scene.traverse(o=>{const m=o as THREE.Mesh;m.geometry?.dispose?.()});renderer.dispose();canvas.remove()}};
 // ---- load
 try{quality();if(matchMedia('(pointer:coarse)').matches&&save.settings.quality==='auto'){S.level=2;quality()}
  world=await loadWorld(scene,options.shelf,p=>ui.progress(p));if(S.stopped)return api;sky=makeSky(renderer,world.models.moon,S.level<2);scene.add(sky.group);exposed(sky.group);scene.background=sky.background as THREE.CubeTexture;scene.environment=sky.env;(scene as THREE.Scene&{environmentIntensity:number}).environmentIntensity=1;
  stage=makeStage(scene,world.models);exposed(stage.root);me=traveller(world.models.hero);scene.add(me.o);world.hideSpans();world.settle();snap();if(!manual){renderer.shadowMap.needsUpdate=true;warmUp(scene,()=>{if(composer)composer.render();else renderer.render(scene,camera)})}ui.ready(S.open>0||S.run.mask>0||S.won)}catch(e){ui.failed(String((e as Error)?.message??e));throw e}
 if(!manual)raf=requestAnimationFrame(frame);
 return api;
}
