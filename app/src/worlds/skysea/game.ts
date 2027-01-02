// Skysea: the running game. Plain three.js and DOM, so the same code runs inside Lemuria Worlds and as a page of its own.
import * as THREE from 'three';
import {LEVELS as SAME,choose,chosen,usualKey} from '../../game/shared-settings';
import {CYCLE,EDGE,FINDS,FIRST_LIGHT,HIGH,Land,PLACES,SAVE_KEY,START,clamp,ease,freshSave,highTide,meadow,mix,readSave,wrap1,type FindId,type Footing,type Save} from './plan';
import {U} from './shape';
import {buildGrass,buildGround,buildPetals,buildReef,buildTrees} from './land';
import {buildJellies,buildShafts,buildSky,buildTerns,buildWhales} from './sky';
import {buildPrints,buildStag} from './stag';
import {buildPlaces} from './places';
import {createSound,type SoundScape} from './sound';
import {CALLS,Run,bitsOf,callOf,fullMask,isOpen,readRun,runOf,runTag,withoutRun,withRun,type Call,type CallId,type Event as CallEvent,type View} from './calls';
import {buildCallScene,HOME_DOOR,POSTS} from './callscene';
import {buildCrowd,walker} from './crowd';
import {asMade} from '../../avatar-pack/old-walker';
import {probe} from '../../avatar-pack/probe';
import {doing,watchAct} from '../../avatar-pack/doing';
import {mannerNow,paceTable,RobeActor} from '../../avatar-pack/robe-acts';
import {watchWay} from '../../avatar-pack/ways';
import {stooping} from '../../game/stoop';
import {runs} from '../../game/walk-thumb';
import {createMover,place as putMover,stepMover,TABLE,type Place as Floor} from '../../movement/index.mjs';
import {Day,type Task} from './days';
import type {Company,Mate,MateAct} from './company';
import {PixelShare} from '../../shared/spatial/pixel-share';import {warmUp} from '../../shared/spatial/warm-up';import {Pace} from '../../shared/spatial/pace';

export type Options={/** A step of a call is done. */stepped?:()=>void;/** Called when the player chooses to leave; without it there is no Leave button. */onLeave?:(answered:CallId|null)=>void;/** Go straight in to this call, without the title: the player came through a door. */call?:CallId|null;/** Another tab of this browser can join in. */tabs?:()=>Company;/** Why nobody else can be here yet, when that is so. */alone?:string;/** The page brings the walking stick of every world; a drag anywhere on the picture then looks around. */ownStick?:boolean;/** Tests and film: no clock, the caller steps the game. */manual?:boolean;accountProgress?:boolean;storage?:Pick<Storage,'getItem'|'setItem'>|null};
const EYE=1.62,GRAVITY=15,turnTo=(a:number,b:number,m:number)=>{const d=Math.atan2(Math.sin(b-a),Math.cos(b-a));return a+clamp(d,-m,m)};
const html=(s:string)=>{const t=document.createElement('template');t.innerHTML=s.trim();return t.content.firstElementChild as HTMLElement};
const deviceStore=()=>{try{return window.localStorage}catch{return null}};

export type Skysea=Awaited<ReturnType<typeof startSkysea>>;
export async function startSkysea(root:HTMLElement,options:Options={}){
 const store=options.storage===undefined?deviceStore():options.storage,coarse=matchMedia('(pointer:coarse)').matches,calmOS=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let save:Save=freshSave();try{save=readSave(store?.getItem(SAVE_KEY)??null)}catch{/* storage refused: play without saving */}
 const keep=()=>{try{store?.setItem(SAVE_KEY,JSON.stringify(save))}catch{/* same */}};
 root.classList.add('skysea');root.classList.toggle('coarse',coarse);
 const canvas=html('<canvas tabindex="0" aria-label="Skysea, a world to walk and ride through"></canvas>') as HTMLCanvasElement,load=html('<div class="sky-load" role="status"><span>The tide is coming in</span><b><i style="width:4%"></i></b></div>');
 root.append(canvas,load);
 let dead=false;const bar=load.querySelector('i')!,breathe=async(p:number)=>{bar.style.width=p+'%';if(!options.manual)await new Promise(r=>setTimeout(r,0))};
 let renderer:THREE.WebGLRenderer;
 try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch{load.innerHTML='<span>This world needs WebGL 2, which this browser does not offer.</span>';throw Error('WebGL is not available')}
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const mates:{now:Mate[]}={now:[]};const scene=new THREE.Scene(),fog=new THREE.FogExp2('#f0c9a6',.0047);scene.fog=fog;const camera=new THREE.PerspectiveCamera(66,1,.1,1000);
 const hemi=new THREE.HemisphereLight('#fff','#fff',1),sun=new THREE.DirectionalLight('#fff',2);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.0006;sun.shadow.normalBias=.06;const sc=sun.shadow.camera;sc.left=sc.bottom=-46;sc.right=sc.top=46;sc.near=1;sc.far=260;scene.add(hemi,sun,sun.target);
 await breathe(10);const land=new Land();await breathe(22);scene.add(buildGround(land));await breathe(36);
 const trees=buildTrees(land);scene.add(trees.group);await breathe(50);const grass=buildGrass(land,coarse?8000:15000),petals=buildPetals(land,coarse?300:520);const reef=buildReef(land);scene.add(grass.mesh,petals.mesh,reef.group);await breathe(60);
 const sky=buildSky(),shafts=buildShafts(land),whales=buildWhales(),jellies=buildJellies(land),terns=buildTerns(land);scene.add(sky.dome,shafts.mesh,whales.group,jellies.mesh,terns.mesh);await breathe(74);
 const world=buildPlaces(land,trees.trees);scene.add(world.group);await breathe(90);
 const stag=buildStag(),prints=buildPrints(land);stag.pos.set(START.x+4,0,START.z-6);stag.pos.y=land.height(stag.pos.x,stag.pos.z);stag.yaw=-2.6;scene.add(stag.root,prints.mesh);const callScene=buildCallScene(scene,land,world.spireY+36);
 // ---- State
 const me={x:START.x,y:land.height(START.x,START.z),z:START.z,vy:0,grounded:true,speed:0,stride:0};
 const S={mode:'title' as 'title'|'foot'|'ride',time:0,tide:FIRST_LIGHT,yaw:Math.PI,pitch:.04,look:0,rest:false,far:7.4,first:false,calling:0,words:0,hint:0,ending:-1,dark:0,meadow:0,wasHigh:false,learned:{move:false,ride:false,run:false},turn:0,/** Which way the player on foot walks and stands (turn belongs to the stag). */facing:Math.PI,whale:20,frames:0,slow:0,level:0,shake:0,shown:''};
 Object.assign(save.settings,chosen(save.settings,SAME.skysea));
 let resting=false,near=3.4;const keys=new Set<string>(),input={x:0,z:0,push:false,run:false,jump:false};let sound:SoundScape|null=null;
 // ---- Interface
 const ui=html(`<div style="position:absolute;inset:0;pointer-events:none">
 <div class="sky-mates" aria-hidden="true"></div> <div class="sky-bars"></div><div class="sky-veil"></div><div class="sky-touch"${coarse?'':' hidden'}><div class="sky-stick" hidden><i></i></div></div>
 <section class="sky-card" hidden></section><div class="sky-fps" hidden></div><p class="sky-hint" role="status"></p><p class="sky-words" role="status"></p></div>`);
 const $=<T extends HTMLElement=HTMLElement>(q:string)=>ui.querySelector(q) as T,wordsEl=$('.sky-words'),hintEl=$('.sky-hint'),fpsEl=$('.sky-fps'),bars=$('.sky-bars'),veil=$('.sky-veil'),stickEl=$('.sky-stick');
 // The player's own walk: the kit's in the way they chose, or the one this world was made with. Everybody else keeps theirs.
 let onKit=!asMade(),self=walker('#2f7f80',onKit),low=0;const robed=new RobeActor();self.root.visible=false;scene.add(self.root);
 const sides=()=>{if(onKit===!asMade())return;onKit=!asMade();const was=self.root;self=walker('#2f7f80',onKit);self.root.visible=was.visible;self.root.position.copy(was.position);self.root.rotation.copy(was.rotation);scene.remove(was);was.traverse(o=>(o as THREE.Mesh).geometry?.dispose?.());scene.add(self.root)},ears=[watchWay(sides),watchAct(sides)],unwatch=()=>ears.forEach(f=>f()); // the player on foot, seen from behind: the body everyone else has here, in the rider's own cloak
 root.append(ui);const crowd=buildCrowd(scene,land,$('.sky-mates')),cardEl=$('.sky-card');
 const say=(t:string,s=6.5)=>{wordsEl.textContent=t;wordsEl.classList.add('on');S.words=s},hint=(t:string,s=5)=>{hintEl.textContent=t;hintEl.classList.add('on');S.hint=s};
 const calm=()=>save.settings.calm||calmOS;
 // ---- Calls: missions, answered alone or with whoever else is here
 let run:Run|null=null,linger=0,company:Company|null=null,answered:CallId|null=null,cardFor=0;
 const active=()=>run&&!run.done?run:null;
 const leave=()=>{keep();options.onLeave?.(answered)};
 const day=new Day(save.day);
 const didToday=(l:readonly Task[])=>{if(!l.length)return;save.day=day.log;keep();sound?.found(5);const left=day.list(mates.now.length>0).filter(t=>!t.done).length;hint(`Today: ${l[0].text}. Done.${left?'':' That is all of today’s.'}`,5)};
 const setCompany=(c:Company|null)=>{if(company!==c)company?.close();company=c;mates.now=[];if(!c)crowd.clear()};
 const take=(c:Call,mask=0)=>{if(S.mode==='title'||S.ending>=0)return;run=new Run(c,mask|runOf(save.runs,c.id));save.runs=withRun(save.runs,run);keep();linger=0;hideCard();S.rest=false;say(c.title,3.6);sound?.whale(.2,1.1)};
 const hideCard=()=>{cardEl.hidden=true;cardFor=0};
 const finish=(r:Run)=>{const c=r.call,first=!save.calls.includes(c.id);answered=c.id;linger=12;save.runs=withoutRun(save.runs,c.id);keep();didToday(day.note('call',mates.now.length>0));if(first){save.calls=CALLS.map(q=>q.id).filter(id=>id===c.id||save.calls.includes(id));keep();callScene.setPosts(save.calls)}
  say(c.learned,8);sound?.found(9);setTimeout(()=>!dead&&sound?.whale(.4,.8),1400);const next=CALLS.find(q=>!save.calls.includes(q.id)&&isOpen(q,save.calls));
  cardFor=30;cardEl.innerHTML=`<p><b>Answered: ${c.title}</b><br>${next?'Next: '+next.title+'.':save.calls.length===CALLS.length?'Every call is answered.':''}</p>${options.onLeave?`<button class="go" type="button" data-do="home">${coarse?'':'<kbd>Enter</kbd>'}Back to Lemuria</button>`:''}${next?`<button type="button" data-do="next" data-next="${next.id}">${coarse?'':'<kbd>N</kbd>'}Answer it now</button>`:''}<button type="button" data-do="stay">Stay here</button>`;cardEl.hidden=false};
 const HEARD:Partial<Record<CallEvent,()=>void>>={out:()=>hint('The flame went out. Take it again from any lit bowl, and go gently.',5),scatter:()=>hint('Too fast. They have lost you: go back and call again.',5),late:()=>hint('The rings have faded. Begin again from the first.',5),ring:()=>sound?.bell(.1,392+40*(run?.ring??0)),follow:()=>{hint('It follows you. Go gently.',4);company?.gesture('heart')},flame:()=>{hint('Hold it steady: no galloping.',4);sound?.bell(.08,660)}};
 const heard=(list:readonly CallEvent[])=>{const r=run;if(!r)return;for(const e of list){HEARD[e]?.();if(e==='mark'){const s=r.step;sound?.found(1+r.count.done%8);if(s&&bitsOf(s)>1&&r.count.done)hint(`${r.count.done} of ${r.count.of}`,2.5)}else if(e==='done')finish(r);if(e==='step'||e==='done')options.stepped?.()}if(!r.done&&list.some(e=>e==='mark'||e==='step')){save.runs=withRun(save.runs,r);keep()}};
 const textOf=(r:Run)=>{const s=r.step;return s?(s.shared&&mates.now.some(m=>readRun(m.run)?.call===r.call)?s.shared:s.text):''};
 const view=():View=>({me:{id:'me',x:me.x,y:me.y,z:me.z,speed:S.mode==='ride'?stag.speed:me.speed,riding:S.mode==='ride'},stag:S.mode==='foot'&&stag.speed<.5?stag.pos:null,others:mates.now.map(m=>({id:m.id,x:m.x,y:m.y,z:m.z,speed:m.speed,riding:m.act==='sit',act:m.act,run:m.run})),top:world.spireY+36});
 /** Says where this player is. Runs even while the game rests behind the menu, so nobody seems to vanish. */
 const tell=()=>{if(!company||S.mode==='title')return;const ride=S.mode==='ride',v=ride?stag.speed:me.speed,act:MateAct=ride?'sit':!me.grounded?'air':v>4?'run':v>.3?'walk':'idle';company.move({x:me.x,y:me.y,z:me.z,yaw:ride?stag.yaw:me.speed>.3?S.facing:S.yaw,speed:Math.min(20,v),act,run:run?runTag(run.call.id,run.mask):null});mates.now=company.mates()};
 // ---- Detail: starts from the device and steps down if frames are slow.
 const LEVELS=[{px:1.75,shadow:1536,grass:1,near:62},{px:1.35,shadow:1024,grass:.7,near:48},{px:1,shadow:1024,grass:.45,near:36},{px:.8,shadow:0,grass:.25,near:26}];
 const share=new PixelShare(root.clientWidth,root.clientHeight,Math.min(devicePixelRatio||1,LEVELS[S.level].px)),sharper=()=>{const px=Math.min(devicePixelRatio||1,LEVELS[S.level].px)*share.k;renderer.setPixelRatio(px);world.haloU.uScale.value=view2.h*px*.6};
 const detail=(walking=false)=>{const q=save.settings.quality;if(q==='light')S.level=3;else if(q==='full')S.level=0;const l=LEVELS[S.level];renderer.setPixelRatio(options.manual?(root.dataset.px?+root.dataset.px:1):Math.min(devicePixelRatio||1,l.px)*(q==='auto'?share.k:1));/* while walking shadows only get coarser: switching them off builds every material anew, a stop of seconds */const shade=walking&&sun.castShadow?Math.max(1024,l.shadow):walking?0:l.shadow,on=shade>0;if(sun.castShadow!==on)sun.castShadow=on;if(on&&sun.shadow.mapSize.x!==shade){sun.shadow.mapSize.set(shade,shade);sun.shadow.map?.dispose();sun.shadow.map=null}grass.geometry.instanceCount=Math.floor(grass.most*l.grass);petals.geometry.instanceCount=Math.floor(petals.most*(.5+.5*l.grass));size()};
 const view2={w:1,h:1};const size=()=>{const w=Math.max(1,root.clientWidth),h=Math.max(1,root.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?74:64;camera.updateProjectionMatrix();view2.w=w;view2.h=h;world.haloU.uScale.value=h*renderer.getPixelRatio()*.6};
 if(coarse)S.level=1;detail();fpsEl.hidden=!save.settings.fps;const watch=new ResizeObserver(size);watch.observe(root);

 // ---- What the player can do
 const nearest=()=>{let best:{id:FindId;d:number;isNew:boolean}|null=null;for(const m of world.marks){const d=Math.hypot(m.x-me.x,m.z-me.z);if(d>m.r+(S.mode==='ride'?.8:0)||Math.abs(m.y-me.y-1)>2.6)continue;if(m.id==='names'&&world.gate.open<.5&&!world.gate.inside)continue;const isNew=!save.found.includes(m.id);if(!best||(isNew&&!best.isNew)||(isNew===best.isNew&&d<best.d))best={id:m.id,d,isNew}}return best};
 const byStag=()=>Math.hypot(stag.pos.x-me.x,stag.pos.z-me.z)<3.4&&Math.abs(stag.pos.y-me.y)<2;
 const atGate=()=>world.gate.open<.2&&!world.gate.inside&&Math.hypot(me.x-PLACES.gate.x,me.z-PLACES.gate.z-1.5)<4.2;
  /** The door home, the call posts, and people who could use a hand. */
 const doorway=():{label:string;run:()=>void}|null=>{const at=(p:{x:number;z:number},r:number)=>Math.hypot(p.x-me.x,p.z-me.z)<r;
  if(options.onLeave&&at(HOME_DOOR,2.7))return{label:'Go through to Lemuria',run:leave};
  if(active())return null;
  for(const m of mates.now){const q=readRun(m.run);if(q&&q.mask!==fullMask(q.call)&&at(m,9))return{label:`Help ${m.name}: ${q.call.title}`,run:()=>take(q.call,q.mask)}}
  const p=POSTS.find(q=>at(q,1.9)),c=p&&callOf(p.id);if(!c)return null;return isOpen(c,save.calls)?{label:'Answer: '+c.title,run:()=>take(c)}:{label:'Listen',run:()=>say(`This one waits until you have answered ${c.after} others.`,4)}};
 const choice=():{label:string;run:()=>void}|null=>{
  if(S.mode==='title'||S.ending>=0)return null;const offer=active()?.offer(view());if(offer)return{label:offer.label,run:()=>{const r=active(),i=r?.index,at=nearest()?.id;heard(offer.use());if(r&&i===0&&at==='bell'){world.react('bell');sound?.bell()}}};const f=nearest();
  if(f?.isNew)return{label:FINDS.find(e=>e.id===f.id)!.verb,run:()=>find(f.id)};
  const by=doorway();if(by&&S.mode==='foot')return by;
  if(S.mode==='ride')return by??(stag.speed<9?{label:'Get off',run:dismount}:null);
  if(byStag())return{label:'Ride the stag',run:mount};
  if(atGate())return{label:'Try the door',run:()=>{say('Shut. The ring on the door is the ring in the sky.',5);sound?.step('stone',1,false)}};
  return f?{label:FINDS.find(e=>e.id===f.id)!.verb,run:()=>find(f.id)}:null;
 };
 const find=(id:FindId)=>{const f=FINDS.find(e=>e.id===id)!,isNew=!save.found.includes(id);say(f.text);world.react(id);if(id==='bell'){sound?.bell();setTimeout(()=>!dead&&sound?.whale(.34,.8),3200)}if(id==='horn')sound?.whale(.4,.7);
  if(isNew){save.found.push(id);keep();sound?.found(save.found.length);if(save.found.length===FINDS.length&&!save.ended)S.ending=-6.5}};
 const mount=()=>{S.mode='ride';S.rest=false;S.calling=0;S.learned.ride=true;S.yaw=stag.yaw;S.pitch=.1;stag.who.visible=true;sound?.step('sand',.7,true);hint(coarse?'Push the left side to ride. Run makes him gallop.':'W to ride, Shift to gallop, Space to leap, E to get off',6)};
 const dismount=()=>{S.hint=Math.min(S.hint,.01);/* how to ride is over with the ride */S.mode='foot';S.facing=S.yaw;stag.who.visible=false;const sx=Math.cos(stag.yaw),sz=-Math.sin(stag.yaw);/* a few steps beside and behind him, so both stand in the picture */me.x=stag.pos.x+sx*2.5-Math.sin(S.yaw)*1.7;me.z=stag.pos.z+sz*2.5-Math.cos(S.yaw)*1.7;me.y=stag.pos.y;me.vy=0;me.speed=0;S.pitch=0;push(me,.35);me.y=Math.max(me.y,world.floor(me.x,me.z,me.y+1))};
 const call=()=>{if(S.mode!=='foot')return;sound?.whistle();didToday(day.note({whistle:Math.hypot(stag.pos.x-me.x,stag.pos.z-me.z)},mates.now.length>0));if(Math.hypot(stag.pos.x-me.x,stag.pos.z-me.z)<4){hint('He is right here.',2);return}S.calling=14;if(world.inSpire(me)||S.dark>0||world.gate.inside)hint('He will wait for you outside.',3)};
 const rest=()=>{if(S.mode==='title'||S.ending>=0)return;S.rest=!S.rest;hint(S.rest?'Resting. The light moves on. Move to stop.':'Awake.',S.rest?4:1.5)};
 const act=(name:string)=>{if(name==='start')begin();else if(S.mode==='title'||S.ending>=0)return;else if(name==='use')choice()?.run();else if(name==='call')call();else if(name==='rest')rest();else if(name==='jump')input.jump=true;else if(name==='run')input.run=!input.run;else if(name==='view')S.first=!S.first;else if(name==='home'){if(!cardEl.hidden&&options.onLeave)leave()}else if(name==='next'){const c=cardEl.hidden?null:callOf((cardEl.querySelector('[data-next]') as HTMLElement|null)?.dataset.next);if(c)take(c)}else if(name==='stay')hideCard()};
 const begin=()=>{
  if(S.mode!=='title')return;S.mode='foot';S.facing=S.yaw;
  stag.who.visible=false;stag.pos.set(START.x+4,0,START.z-7);stag.pos.y=land.height(stag.pos.x,stag.pos.z);stag.yaw=-2.2;stag.speed=0;S.yaw=Math.PI;S.pitch=.05;S.tide=FIRST_LIGHT;
  if(!sound){try{const A=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(A)sound=createSound(new A(),save.settings.volume)}catch{sound=null}}
  if(sound)void (sound.ctx as AudioContext).resume?.();canvas.focus({preventScroll:true});hint(coarse?'Left side to walk, right side to look':'W A S D to walk, Shift to run. Click, and the mouse looks',6);
  // The call that was being answered goes on where it stopped; coming through a tide door brings its own.
  if(!options.call){const r=readRun(save.runs.at(-1));if(r&&isOpen(r.call,save.calls))take(r.call)}
 };
 /** Behind a moment of white, rider and stag are brought together outside, wherever the last find was. */
 const finale=()=>{S.ending=0;S.rest=false;S.first=false;S.dark=0;const at=world.inSpire(me)||me.y>world.spireY+20?[0,PLACES.spire.z+34]:world.dark(me)>0?[PLACES.shell.x+30,PLACES.shell.z+42]:world.gate.inside?[PLACES.gate.x,PLACES.gate.z+30]:[me.x,me.z];
  stag.pos.set(at[0],0,at[1]);push(stag.pos,1.2);stag.pos.y=land.height(stag.pos.x,stag.pos.z);S.mode='ride';stag.who.visible=true;stag.speed=0;stag.yaw=S.yaw=Math.atan2(-stag.pos.x,-stag.pos.z);S.pitch=.1;me.x=stag.pos.x;me.y=stag.pos.y;me.z=stag.pos.z;eye.set(1e4,0,0);company?.leapt();hideCard();wordsEl.classList.remove('on');bars.classList.add('on');veil.classList.remove('on');sound?.ending()};
 // ---- Keyboard, mouse, touch, gamepad
 const off:(()=>void)[]=[],on=<K extends string>(t:EventTarget,k:K,f:(e:never)=>void,o?:AddEventListenerOptions)=>{const h=f as unknown as EventListener;t.addEventListener(k,h,o);off.push(()=>t.removeEventListener(k,h,o))};
 const TAP:Record<string,string>={KeyE:'use',KeyQ:'call',KeyR:'rest',Space:'jump',KeyV:'view',Enter:'home',KeyN:'next'};
 on(window,'keydown',(e:KeyboardEvent)=>{if(resting||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target as HTMLElement;if(t?.closest?.('input,select,textarea'))return;if(S.mode==='title'||(t!==document.body&&!root.contains(t)))return;const code=usualKey(e.code);
  if(/^(Key[WASD]|Arrow|Shift)/.test(code)){keys.add(code);if(code.startsWith('Arrow'))e.preventDefault()}else if(TAP[code]&&!e.repeat){if((code==='Enter'||code==='KeyN')&&cardEl.hidden)return;if(!((code==='Space'||code==='Enter')&&t.tagName==='BUTTON')){e.preventDefault();act(TAP[code])}}},{capture:true});
 on(window,'keyup',(e:KeyboardEvent)=>keys.delete(usualKey(e.code)));on(window,'blur',()=>keys.clear());on(root,'click',(e:MouseEvent)=>{const b=(e.target as HTMLElement).closest?.('[data-do]') as HTMLElement|null;if(b){act(b.dataset.do!);canvas.focus({preventScroll:true})}});on(root,'contextmenu',(e:Event)=>e.preventDefault());
 const look=(dx:number,dy:number,k:number)=>{const s=save.settings;S.yaw-=dx*k*s.look;S.pitch=clamp(S.pitch-dy*k*s.look*(s.invert?-1:1),-1.25,1.3);S.look=1.6};
 type Touch={id:number;x:number;y:number;px:number;py:number;stick:boolean};const touches=new Map<number,Touch>();
 on(canvas,'pointerdown',(e:PointerEvent)=>{if(S.mode==='title')return;canvas.focus({preventScroll:true});const b=canvas.getBoundingClientRect(),stick=options.ownStick!==false&&e.pointerType!=='mouse'&&e.clientX-b.left<b.width*.45&&![...touches.values()].some(t=>t.stick);touches.set(e.pointerId,{id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,stick});try{canvas.setPointerCapture(e.pointerId)}catch{/* synthetic pointer */}
  if(stick){stickEl.hidden=false;stickEl.style.left=e.clientX-b.left+'px';stickEl.style.top=e.clientY-b.top+'px'}else if(e.pointerType==='mouse'&&!document.pointerLockElement){try{const p=canvas.requestPointerLock?.() as unknown as Promise<void>|undefined;p?.catch?.(()=>{})}catch{/* dragging still works */}}});
 on(canvas,'pointermove',(e:PointerEvent)=>{if(document.pointerLockElement===canvas){look(e.movementX,e.movementY,.0022);return}const t=touches.get(e.pointerId);if(!t)return;if(t.stick){const dx=e.clientX-t.x,dy=e.clientY-t.y,l=Math.hypot(dx,dy),m=Math.min(l,52)/(l||1);input.x=dx*m/52;input.z=dy*m/52;(stickEl.firstElementChild as HTMLElement).style.transform=`translate(${dx*m}px,${dy*m}px)`}else{look(e.clientX-t.px,e.clientY-t.py,e.pointerType==='mouse'?.0034:.0056);t.px=e.clientX;t.py=e.clientY}});
 const lift=(e:PointerEvent)=>{const t=touches.get(e.pointerId);touches.delete(e.pointerId);if(t?.stick){input.x=input.z=0;stickEl.hidden=true;(stickEl.firstElementChild as HTMLElement).style.transform=''}};on(canvas,'pointerup',lift);on(canvas,'pointercancel',lift);
 on(canvas,'wheel',(e:WheelEvent)=>{e.preventDefault();if(S.mode==='ride')S.far=clamp(S.far+Math.sign(e.deltaY)*.6,4.4,13);else near=clamp(near+Math.sign(e.deltaY)*.4,2.2,7)},{passive:false});
 let padBefore=0;const pad=(dt:number)=>{const p=navigator.getGamepads?.().find(g=>g?.connected&&g.mapping==='standard');if(!p)return{x:0,z:0,run:false};const dz=(v:number)=>Math.abs(v)<.16?0:v;look(dz(p.axes[2])*dt,dz(p.axes[3])*dt,2.4);if(!dz(p.axes[2])&&!dz(p.axes[3]))S.look=Math.min(S.look,1.6);let held=0;for(const[i,a]of[[0,'jump'],[2,'use'],[3,'view'],[8,'rest'],[12,'call']] as [number,string][])if(p.buttons[i]?.pressed){held|=1<<i;if(!(padBefore&1<<i)){if(S.mode==='title')begin();else act(a)}}padBefore=held;return{x:dz(p.axes[0]),z:dz(p.axes[1]),run:Boolean(p.buttons[7]?.pressed||p.buttons[10]?.pressed)}};
 on(document,'visibilitychange',()=>{const c=sound?.ctx as AudioContext|undefined;if(document.hidden){keys.clear();void c?.suspend?.()}else void c?.resume?.()});
 on(canvas,'webglcontextlost',(e:Event)=>{e.preventDefault();hint('The picture was lost. Reload to go on; what you found is kept.',60)});

 // ---- Bodies against walls, posts, places and the edge of the land
 const push=(p:{x:number;y:number;z:number},rad:number)=>{for(const c of world.posts){const dx=p.x-c.x,dz=p.z-c.z,m=c.r+rad;if(Math.abs(dx)>m||Math.abs(dz)>m||p.y>c.hi||p.y<c.lo)continue;const d=Math.hypot(dx,dz);if(d<m){const k=m/(d||.01);p.x=c.x+(d?dx:.01)*k;p.z=c.z+dz*k}}world.walls(p,rad);const e=Math.hypot(p.x,p.z);if(e>EDGE-4){p.x*=(EDGE-4)/e;p.z*=(EDGE-4)/e;return true}return false};
 let edgeSaid=0;const edge=()=>{if(S.time-edgeSaid>14&&S.mode!=='title'){edgeSaid=S.time;hint('The land ends here. The mist goes on.',4)}};
 /** On foot: one walker for every world of Lemuria. A key or a gentle push walks, a full push runs, Shift or Run sprints. */
 const mover=createMover();const floorUnder:Floor={ground:(x,z,y)=>world.floor(x,z,y),move:(from,by)=>{const p={x:from.x+by.x,y:from.y,z:from.z+by.z};if(push(p,.35))edge();if(S.calling<=0){const dx=p.x-stag.pos.x,dz=p.z-stag.pos.z,d=Math.hypot(dx,dz);if(d<1.05&&Math.abs(p.y-stag.pos.y)<1.5){p.x=stag.pos.x+dx/(d||1)*1.05;p.z=stag.pos.z+dz/(d||1)*1.05}}return{x:p.x-from.x,z:p.z-from.z}}};
 const afoot=(dt:number,w:{x:number;z:number;l:number;fast:boolean},h:number)=>{if(Math.abs(mover.x-me.x)+Math.abs(mover.z-me.z)+Math.abs(mover.y-me.y)>1e-4)putMover(mover,me.x,me.y,me.z,S.facing);mover.table=paceTable(mannerNow(true));const full=runs(input)||input.push,stroll=w.fast||full||stooping()?0:3.3*Math.min(1,w.l*1.2)/* this land is wide: its first walking pace */,pool=ground(me.x,me.z)==='water'&&me.y<world.poolY,go=w.l>.05?w.l:0;stepMover(mover,{x:Math.sin(h)*go,z:Math.cos(h)*go,run:full,sprint:w.fast,jump:input.jump,crouch:stooping(),...(pool&&go?{pace:(w.fast||full?TABLE.run:TABLE.walk)*.6}:stroll&&go?{pace:stroll}:{})},floorUnder,dt);const was=me.grounded;me.x=mover.x;me.y=mover.y;me.z=mover.z;me.vy=mover.mode==='air'?mover.vy:0;me.speed=mover.speed;me.grounded=mover.mode!=='air';S.facing=mover.yaw;if(!was&&me.grounded)sound?.step(world.footing(me,meadow(me.x,me.z)) as Footing,.9,false)};
 const wish=(dt:number)=>{const g=pad(dt);let x=input.x+g.x,z=input.z+g.z;if(keys.has('KeyW')||keys.has('ArrowUp'))z-=1;if(keys.has('KeyS')||keys.has('ArrowDown'))z+=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))x-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))x+=1;const l=Math.hypot(x,z);if(l>1){x/=l;z/=l}const fast=input.run||g.run||keys.has('ShiftLeft')||keys.has('ShiftRight');return{x,z,l:Math.min(1,l),run:fast||input.push,fast}};
 const hoofSteps=()=>{for(const s of stag.steps){const f=ground(s.x,s.z);if(f==='sand'||f==='grass')prints.add(s.x,s.z,s.yaw,S.time);if(S.mode!=='title'){const d=Math.hypot(s.x-me.x,s.z-me.z);if(d<40)sound?.step(f,(.4+.55*s.run)*(1-d/45),true)}}};
 const ground=(x:number,z:number):Footing=>world.footing({x,y:land.height(x,z),z},meadow(x,z)) as Footing;
 /** Moves the stag towards a heading at a speed, whoever is asking: the rider, a whistle, or the title screen. */
 const drive=(dt:number,heading:number|null,want:number)=>{const before=stag.yaw;if(heading!==null)stag.yaw=turnTo(stag.yaw,heading,dt*mix(7,3.6,clamp(stag.speed/12)));const turn=Math.atan2(Math.sin(stag.yaw-before),Math.cos(stag.yaw-before))/Math.max(dt,.001);S.turn+=(turn-S.turn)*(1-Math.exp(-dt*6));
  const wet=ground(stag.pos.x,stag.pos.z)==='water'?.5:1;stag.speed+=clamp(want*wet-stag.speed,-dt*22,dt*26);if(stag.speed<.02)stag.speed=0;const px=stag.pos.x,pz=stag.pos.z;stag.pos.x+=Math.sin(stag.yaw)*stag.speed*dt;stag.pos.z+=Math.cos(stag.yaw)*stag.speed*dt;if(push(stag.pos,.75)&&S.mode==='ride')edge();
  const went=Math.hypot(stag.pos.x-px,stag.pos.z-pz)/Math.max(dt,.001);if(went<stag.speed*.55)stag.speed=Math.max(went,stag.speed-dt*24);
  const h=land.height(stag.pos.x,stag.pos.z);if(stag.air>0){stag.vy-=GRAVITY*dt;stag.pos.y+=stag.vy*dt;stag.air+=dt;if(stag.pos.y<=h){stag.pos.y=h;stag.air=0;S.shake=.5;if(S.mode==='ride')sound?.step(ground(stag.pos.x,stag.pos.z),1.3,true)}}else stag.pos.y+=(h-stag.pos.y)*(1-Math.exp(-dt*22))};
 const v=new THREE.Vector3(),aim=new THREE.Vector3(),dir=new THREE.Vector3(),eye=new THREE.Vector3(0,20,60);
 /** ahead: how much the rider asks to go forward (0…1). Sideways or back the camera stays: the stag turns to where it looks, so following him then would turn both round and round. */
 const follow=(dt:number,ahead:number)=>{ // camera behind the rider: the ears and the way ahead
  const f=ease(5,12,stag.speed),k=calm()?0:1;if(S.look<=0&&stag.speed>1){S.yaw=turnTo(S.yaw,stag.yaw,dt*ahead**3*(.5+Math.abs(Math.atan2(Math.sin(stag.yaw-S.yaw),Math.cos(stag.yaw-S.yaw)))*1.3));if(coarse)S.pitch+=(.06-S.pitch)*(1-Math.exp(-dt*.8))}
  const cy=Math.cos(S.pitch),sy=Math.sin(S.pitch);dir.set(Math.sin(S.yaw)*cy,sy,Math.cos(S.yaw)*cy);
  if(S.first){eye.set(stag.pos.x+Math.sin(stag.yaw)*.06,stag.pos.y+2.62+stag.torso.position.y*k,stag.pos.z+Math.cos(stag.yaw)*.06);camera.position.copy(eye);aim.copy(eye).add(dir);stag.who.visible=false;return}
  stag.who.visible=true;v.set(stag.pos.x,stag.pos.y+2.35,stag.pos.z);const d=S.far+f*1.5*k;aim.copy(v).addScaledVector(dir,-d);aim.x+=Math.cos(S.yaw)*-.75;aim.z-=Math.sin(S.yaw)*-.75;aim.y+=.55;
  for(let i=1;i<=6;i++){const t=i/6,x=mix(v.x,aim.x,t),z=mix(v.z,aim.z,t),h=land.height(x,z)+.45,y=mix(v.y,aim.y,t);if(y<h)aim.y+=(h-y)/t}
  const sd=Math.hypot(aim.x-PLACES.spire.x,aim.z-PLACES.spire.z);if(sd<15.5){aim.x=PLACES.spire.x+(aim.x-PLACES.spire.x)*15.5/sd;aim.z=PLACES.spire.z+(aim.z-PLACES.spire.z)*15.5/sd}
  eye.lerp(aim,eye.distanceToSquared(aim)>900?1:1-Math.exp(-dt*20));camera.position.copy(eye);if(k)camera.position.y+=stag.torso.position.y*.12;aim.copy(v).addScaledVector(dir,9)};
 /** On foot, seen from behind. The camera comes nearer rather than go through a wall, a post or the ground. */
 let reach=near;const over={x:0,y:0,z:0};
 const behind=(dt:number)=>{const shown=reach>.9,cy=Math.cos(S.pitch);dir.set(Math.sin(S.yaw)*cy,Math.sin(S.pitch),Math.cos(S.yaw)*cy);v.set(me.x,me.y+1.5,me.z);let d=.5;
  for(;d<near;d+=.3){over.x=aim.x=v.x-dir.x*(d+.3);over.z=aim.z=v.z-dir.z*(d+.3);over.y=v.y-dir.y*(d+.3)+.25;push(over,.25);if(Math.hypot(over.x-aim.x,over.z-aim.z)>.02||world.floor(aim.x,aim.z,me.y+1)>over.y-.3)break}
  d=Math.min(d,near);reach=d<reach-.35?d:reach+(d-reach)*(1-Math.exp(-dt*4));camera.position.copy(v).addScaledVector(dir,-reach);camera.position.y+=.25;aim.copy(v).addScaledVector(dir,8);
  self.root.visible=reach>.9;self.root.position.set(me.x,me.y,me.z);if(!shown||onKit)self.root.rotation.y=S.facing;self.root.rotation.y=turnTo(self.root.rotation.y,S.facing,dt*10);if('robe'in self)self.robe.manner=mannerNow(true);self.pose(dt,me.speed,'',{air:!me.grounded,sit:robed.sit,breath:robed.breath,bow:robed.bow,crouch:low,ground:(x,z)=>{const f=world.floor(x,z,me.y);return Math.abs(f-me.y)<.6?f:me.y}})};
 const step=(dt:number)=>{
  S.time+=dt;const T=S.time;let speed=0;S.look-=dt;self.root.visible=false;
  if(S.mode==='title'){ // The title is a test ride: he canters a wide loop while the light comes up.
   const t=T*.085+.9,wx=Math.sin(t)*46+6,wz=Math.cos(t)*34+4,ahead=Math.atan2(Math.sin(t+.35)*46+6-stag.pos.x,Math.cos(t+.35)*34+4-stag.pos.z);if(T<dt*1.5){stag.pos.x=wx;stag.pos.z=wz;stag.pos.y=land.height(wx,wz);stag.yaw=ahead;stag.speed=7}drive(dt,ahead,8.4);stag.who.visible=true;S.tide=.2;me.x=stag.pos.x;me.z=stag.pos.z;me.y=stag.pos.y;speed=8;
   const side=stag.yaw+2.35+.35*Math.sin(T*.11),d=root.clientWidth<root.clientHeight?9.5:6.8;aim.set(stag.pos.x+Math.sin(side)*d,0,stag.pos.z+Math.cos(side)*d);aim.y=Math.max(land.height(aim.x,aim.z)+1.15,stag.pos.y+1.05);eye.lerp(aim,T<dt*1.5?1:1-Math.exp(-dt*4));eye.y=Math.max(eye.y,land.height(eye.x,eye.z)+.8);camera.position.copy(eye);aim.set(stag.pos.x+Math.sin(stag.yaw)*1.5,stag.pos.y+(root.clientWidth<root.clientHeight?1.2:2.5),stag.pos.z+Math.cos(stag.yaw)*1.5);
  }else if(S.ending>=0){S.ending+=dt;drive(dt,null,0);speed=0;const e=S.ending,t=ease(0,20,e),a=stag.yaw+Math.PI+.75-e*.045,d=mix(5.2,15,t);aim.set(me.x+Math.sin(a)*d,me.y+mix(1.2,3.4,t),me.z+Math.cos(a)*d);aim.y=Math.max(aim.y,land.height(aim.x,aim.z)+1.1);eye.lerp(aim,eye.distanceToSquared(aim)>900?1:1-Math.exp(-dt*3));camera.position.copy(eye);const far=ease(0,5,e)*14;aim.set(me.x+Math.sin(stag.yaw)*far,me.y+mix(2.4,13,ease(.5,7,e)*(1-ease(16,20,e)*.55)),me.z+Math.cos(stag.yaw)*far);stag.look=.3*Math.sin(e*.3);
   const at=(s:number)=>e>=s&&e-dt<s;if(at(1.5))say('You found everything the sea left behind.',6);if(at(9))say('It has been looking for you, too.',6);if(at(16.2))say('Skysea',4.4);if(at(3)||at(8)||at(12.5))sound?.whale(.4,.75);
   if(e>=20.5){S.ending=-1;save.ended=true;keep();bars.classList.remove('on');eye.copy(camera.position);hint('The land is yours to wander.',5)}
  }else{
   const w=wish(dt),busy=w.l>.05||input.jump;if(busy&&S.rest){S.rest=false;hintEl.classList.remove('on')}
   if(S.mode==='ride'){
    const h=w.l>.05?S.yaw+Math.atan2(-w.x,-w.z):null,back=w.z>.6&&Math.abs(w.x)<.5&&stag.speed<1.5;if(input.jump&&stag.air===0){stag.vy=6.6;stag.air=.001;sound?.step(ground(stag.pos.x,stag.pos.z),1,true)}
    drive(dt,h,back?1.6*w.l:w.l*(w.run?Math.min(12.8,company?.pace??20):4.4));if(w.run&&stag.speed>8)S.learned.run=true;me.x=stag.pos.x;me.y=stag.pos.y;me.z=stag.pos.z;speed=stag.speed;follow(dt,clamp(-w.z));
   }else{
    const h=S.yaw+Math.atan2(-w.x,-w.z),max=w.l*(w.run?6.4:3.3)*(ground(me.x,me.z)==='water'&&me.y<world.poolY?.6:1);if(!onKit)me.speed+=clamp((w.l>.05?max:0)-me.speed,-dt*26,dt*18);const mv=w.l>.05?h:S.facing;if(onKit)afoot(dt,w,h);else{if(w.l>.05)S.facing=h;me.x+=Math.sin(mv)*me.speed*dt;me.z+=Math.cos(mv)*me.speed*dt;if(push(me,.35))edge()}
    if(S.calling<=0&&!onKit){const dx=me.x-stag.pos.x,dz=me.z-stag.pos.z,d=Math.hypot(dx,dz);if(d<1.05&&Math.abs(me.y-stag.pos.y)<1.5){me.x=stag.pos.x+dx/(d||1)*1.05;me.z=stag.pos.z+dz/(d||1)*1.05}}
    if(!onKit){const f=world.floor(me.x,me.z,me.y);if(input.jump&&me.grounded){me.vy=5;me.grounded=false}
    if(me.grounded&&f>=me.y-.55)me.y+=(f-me.y)*(1-Math.exp(-dt*18));else{me.grounded=false;me.vy-=GRAVITY*dt;me.y+=me.vy*dt;if(me.y<=f){me.y=f;me.vy=0;me.grounded=true;sound?.step(world.footing(me,meadow(me.x,me.z)) as Footing,.9,false)}}}
    if(!onKit){mover.mode='ground';mover.want=w.l;mover.speed=me.speed}robed.step(mover,dt,me.grounded);low+=((stooping()?1:0)-low)*(1-Math.exp(-dt*10));probe({x:me.x,y:me.y,z:me.z,yaw:S.facing,speed:me.speed},doing()?.act.id??(me.grounded?me.speed>.1?'walk':'idle':'jump'));
    speed=me.speed;me.stride+=me.speed*dt;if(me.grounded&&me.stride>(onKit?me.speed<2.6?.72:me.speed<5?1.15:1.75:w.run?1.55:1.05)){me.stride=0;sound?.step(world.footing(me,meadow(me.x,me.z)) as Footing,.42+me.speed*.05,false)}
    // The stag, left alone or called
    if(S.calling>0){S.calling-=dt;const dx=me.x-stag.pos.x,dz=me.z-stag.pos.z,d=Math.hypot(dx,dz);if(d>130){const a=S.yaw+2.6;stag.pos.x=me.x+Math.sin(a)*55;stag.pos.z=me.z+Math.cos(a)*55;push(stag.pos,.75);stag.pos.y=land.height(stag.pos.x,stag.pos.z)}if(d<3.2){S.calling=0;drive(dt,null,0)}else drive(dt,Math.atan2(dx,dz),d>18?12:d>7?6:3)}else drive(dt,null,0);
    if(!S.first)behind(dt);else{const cy=Math.cos(S.pitch),bob=calm()?0:Math.sin(me.stride*(w.run?4.05:6))*.03*clamp(me.speed/3);eye.set(me.x,me.y+EYE+bob-low*.4-robed.sit*.75,me.z);camera.position.lerp(eye,camera.position.distanceToSquared(eye)>2?1-Math.exp(-dt*9):1);aim.copy(camera.position);aim.x+=Math.sin(S.yaw)*cy;aim.y+=Math.sin(S.pitch);aim.z+=Math.cos(S.yaw)*cy}
   }
   input.jump=false;
   if(S.rest){const was=S.tide;S.tide=wrap1(S.tide+dt*18/CYCLE);if(was<HIGH-.02&&S.tide>=HIGH-.02&&S.tide<HIGH+.1){S.rest=false;hint('High tide.',4)}}
   if(S.ending<-1){S.ending+=dt;if(S.ending>-2.2)veil.classList.add('on');if(S.ending>-1)finale()}
  }
  tell();
  if(S.mode!=='title'&&S.ending<0){const r=active(),v=view(),ev:CallEvent[]=[];if(r){for(const m of mates.now){const q=readRun(m.run);if(q?.call===r.call)r.join(q.mask,ev)}if(!r.done)ev.push(...r.tick(dt,v));heard(ev)}else if(run&&(linger-=dt)<0)run=null;if(cardFor>0&&(cardFor-=dt)<=0)hideCard()}
  if(S.mode!=='title'&&S.ending<0)S.tide=wrap1(S.tide+dt/CYCLE);
  const ends=S.ending>=0?ease(1,8,S.ending)*(1-ease(17,20.5,S.ending)):0,now=sky.set(S.ending>=0?mix(S.tide,HIGH,ease(0,4,S.ending)*(1-ease(18,20.5,S.ending))):S.tide,ends),high=highTide(S.tide)&&S.mode!=='title';
  if(S.mode!=='title'&&S.ending<0)didToday(day.tick(dt,{x:me.x,z:me.z,riding:S.mode==='ride',speed:S.mode==='ride'?stag.speed:me.speed,ground:S.mode==='ride'?stag.air<=0:me.grounded,high,resting:S.rest,top:me.y>world.spireY+33&&world.inSpire(me),names:world.gate.inside,mates:mates.now}));
  if(high&&!S.wasHigh){sound?.bell(.2,196);if(S.ending<0&&!S.rest)hint('High tide. Something has opened.',5)}S.wasHigh=high;
  if(S.shake>0)S.shake=Math.max(0,S.shake-dt*2);
  camera.up.set(0,1,0);camera.lookAt(aim);if(S.mode==='ride'&&!calm())camera.rotateZ(clamp(S.turn*stag.speed*.0016,-.03,.03));if(S.shake&&!calm())camera.position.y-=S.shake*.12*Math.sin(S.shake*9);
  stag.look=S.mode==='foot'&&Math.hypot(stag.pos.x-me.x,stag.pos.z-me.z)<18?clamp(Math.atan2(Math.sin(Math.atan2(me.x-stag.pos.x,me.z-stag.pos.z)-stag.yaw),Math.cos(Math.atan2(me.x-stag.pos.x,me.z-stag.pos.z)-stag.yaw)),-1.2,1.2):0;
  stag.pose(dt,T,land,S.mode==='foot'?0:S.turn,S.mode==='foot'&&S.calling<=0&&Math.hypot(stag.pos.x-me.x,stag.pos.z-me.z)>7);hoofSteps();
  // Light, air and everything that moves by itself
  U.time.value=T;U.wind.value=.8+.5*Math.sin(T*.23)*Math.sin(T*.11);U.cam.value.copy(camera.position);
  const dk=world.dark(S.mode==='ride'&&S.ending<0?camera.position:me),hall=world.inSpire(me)&&S.mode==='foot'&&S.ending<0?1:0;S.dark+=(Math.max(dk,hall*.55,world.gate.inside&&S.mode==='foot'?.5:0)-S.dark)*(1-Math.exp(-dt*2.5));const lightK=1-S.dark;
  hemi.color.copy(now.top);hemi.groundColor.copy(now.low);hemi.intensity=now.hemI*(1-.78*S.dark);sun.color.copy(now.sun);sun.intensity=now.sunI*(1-S.dark*.9);U.water.value=now.water*(world.gate.inside&&S.ending<0?0:1-S.dark);
  fog.color.copy(now.hor).lerp(now.mid,.25).multiplyScalar(1-.85*S.dark);fog.density=mix(.0047,.016,S.dark)*(hall?.5:1);
  const cx=S.mode==='foot'?me.x:stag.pos.x,cz=S.mode==='foot'?me.z:stag.pos.z,snap=92/(sun.shadow.mapSize.x||1024)*4;sun.target.position.set(Math.round(cx/snap)*snap,Math.round(me.y),Math.round(cz/snap)*snap);sun.position.copy(sun.target.position).addScaledVector(v.set(now.dir.x,Math.max(.22,now.dir.y),now.dir.z).normalize(),130);
  grass.uniforms.uLight.value.copy(now.sun).multiplyScalar(now.sunI*.3*lightK);grass.uniforms.uShade.value.copy(now.top).multiplyScalar(now.hemI*.24*(1-.8*S.dark));grass.uniforms.uFeet.value.set(cx,0,cz);petals.uniforms.uLight.value.copy(now.top).multiplyScalar(now.hemI*.35);petals.uniforms.uLight.value.lerp(now.sun,.4).multiplyScalar(1.1*(1-S.dark*.7));petals.mesh.visible=S.dark<.35;
  if(ends>0)petals.uniforms.uRise.value=ends*S.ending;else petals.uniforms.uRise.value=0;
  shafts.uniforms.uSun.value.copy(now.sun);shafts.uniforms.uAmount.value=(now.water*.9+ends*.25)*(1-ease(.82,.88,wrap1(S.tide)))*lightK;jellies.uniforms.uNight.value=Math.max(now.night,ends);
  v.set(me.x,me.y,me.z);if(S.ending>=0){v.x+=Math.sin(stag.yaw)*46;v.z+=Math.cos(stag.yaw)*46}whales.update(dt,T,ends,v);if(terns.update(dt,T,v.set(me.x,me.y,me.z))&&S.mode!=='title')sound?.wings();
  camera.getWorldDirection(dir);if(trees.update(camera.position,dir,LEVELS[S.level].near))reef.update(camera.position.x,camera.position.z);world.tick(dt,T,{high,night:now.night,me});world.light(dt,T,me,Math.max(now.night,S.dark),S.level>2?1:3);
  callScene.update(dt,T,S.mode==='title'?null:active(),{x:me.x,y:me.y,z:me.z,yaw:S.mode==='ride'?stag.yaw:S.yaw,riding:S.mode==='ride'});crowd.strays(active()?.step?.kind==='lead'||run?.call.id==='herd'&&run.strays.length?run!.strays:[],dt,T);
  if(sound&&S.mode!=='title'){sound.air(T,speed,Math.hypot(me.x-PLACES.spire.x,me.z-PLACES.spire.z),Math.max(S.dark,hall*.6),clamp((me.y-10)/35));if((S.whale-=dt)<0){S.whale=26+Math.random()*34;sound.whale(.13,.7+Math.random()*.5)}}
  // Words and buttons
  if(S.words>0&&(S.words-=dt)<=0)wordsEl.classList.remove('on');if(S.hint>0&&(S.hint-=dt)<=0)hintEl.classList.remove('on');
  const c=choice(),label=c?.label??'';S.shown=label;
 };
 /** Put down somewhere without walking there: beside a friend, or where a shared world last saw this player. */
 const arrive=(x:number,z:number)=>{if(S.ending>=0)return;if(S.mode==='title')begin();S.mode='foot';S.facing=S.yaw;stag.who.visible=false;me.x=x;me.z=z;me.y=land.height(x,z);me.vy=me.speed=0;push(me,.35);me.y=world.floor(me.x,me.z,me.y+1);stag.pos.set(me.x+3,0,me.z+2.4);push(stag.pos,.75);stag.pos.y=land.height(stag.pos.x,stag.pos.z);stag.speed=0;eye.set(me.x,me.y+EYE,me.z);camera.position.copy(eye);company?.leapt()};
 const draw=()=>{if(mates.now.length||crowd.all.size)camera.updateMatrixWorld();crowd.update(mates.now,me,camera,view2.w,view2.h,frame,S.time);renderer.render(scene,camera)};let frame=.016;
 // Steps stay short enough for walls and slopes, but a slow frame takes several: friends in one world walk at one speed
 // whatever their machines draw, down to four pictures a second.
 let last=0,raf=0,acc=0,n=0;const pace=new Pace(renderer.getContext()),loop=(t:number)=>{if(dead)return;raf=requestAnimationFrame(loop);if(!pace.ready())return;const real=t-last;last=t;frame=Math.min(.25,real/1000||.016);for(let n=Math.ceil(frame/.05),i=n;i>0;i--)step(frame/n);draw();pace.drawn();
  if(save.settings.quality==='auto'&&!document.hidden&&share.tick(real)){sharper();draw()}acc+=real;if(++n>=45){const ms=acc/n;S.frames=1000/ms;if(save.settings.fps)fpsEl.textContent=`${Math.round(S.frames)} fps`;if(save.settings.quality==='auto'&&!document.hidden&&real<400){S.slow=ms>21&&share.low?S.slow+1:0;if(S.slow>=3&&S.level<3){S.level++;S.slow=0;detail(true);/* a resized canvas is empty: fill it before it is shown */draw()}}acc=n=0}};
 step(.016);trees.update(camera.position,dir,62,true);reef.update(camera.position.x,camera.position.z);renderer.compile(scene,camera);await breathe(100);warmUp(scene,draw);load.classList.add('off');setTimeout(()=>load.remove(),1000);if(!options.manual&&!dead)raf=requestAnimationFrame(t=>{last=t;loop(t)});
 if(options.call){const c=callOf(options.call);begin();if(c&&isOpen(c,save.calls))take(c)}
 callScene.setPosts(save.calls);
 /** What the one game menu shows of this world (Skysea.tsx): the calls, the finds, today's small things, who is here and the settings. */
 const refreshProgress=()=>{if(!options.accountProgress)return;try{const other=readSave(store?.getItem(SAVE_KEY)??null);save.found=FINDS.map(f=>f.id).filter(id=>save.found.includes(id)||other.found.includes(id));save.calls=CALLS.map(c=>c.id).filter(id=>save.calls.includes(id)||other.calls.includes(id));save.ended=(save.ended||other.ended)&&save.found.length===FINDS.length;callScene.setPosts(save.calls)}catch{/* local play remains available */}};
 const desk={card:()=>!cardEl.hidden,leave:options.onLeave?leave:undefined,finds:()=>FINDS.map(f=>({id:f.id,text:f.text,got:save.found.includes(f.id)})),calls:()=>CALLS.map(c=>({id:c.id,title:c.title,why:c.why,steps:c.steps.map(s=>s.text),learned:c.learned,after:c.after??0,done:save.calls.includes(c.id),open:isOpen(c,save.calls),now:active()?.call===c})),
  today:()=>day.list(mates.now.length>0),share:options.tabs?{on:()=>company?.kind==='tabs',set:(on:boolean)=>{setCompany(on?options.tabs!():null);hint(on?'Open Skysea in another tab of this browser and you will see each other.':'You are on your own again.',7)}}:null,/** Who is here, in a line. */here:()=>{const n=mates.now.length;return company?.kind==='live'?(n?`${n===1?'One other traveller is':n+' other travellers are'} here in your shared world.`:'You are in a shared world. Nobody else has come through to Skysea yet.'):company?(n?`${n===1?'One other tab is':n+' other tabs are'} here.`:'Waiting for another tab of this browser.'):'You are alone here. '+(options.alone??'')},setDown:()=>{run=null;hint('The call can wait. Its lantern stands by the door.')},offer:()=>S.ending>=0?'':S.shown,
  goal:()=>{const r=active();if(!r||S.ending>=0)return null;const to=r.targets().map(p=>({x:p.x,z:p.z,d:Math.hypot(p.x-me.x,p.z-me.z)})).sort((a,b)=>a.d-b.d)[0]??null;return{name:r.call.title,text:textOf(r),done:r.count.done,of:r.count.of,to}},
  tune:(p:Partial<typeof save.settings>,told=true)=>{Object.assign(save.settings,p);if(told)choose(p,SAME.skysea);fpsEl.hidden=!save.settings.fps;sound?.volume(save.settings.volume);detail();keep()},
  forget:()=>{if(options.accountProgress)return;save.found=[];save.ended=false;save.calls=[];save.runs=[];run=null;callScene.setPosts([]);keep();hint('The world is new again.')}};
 return{/** The thumb on the walking stick: -1…1 each way, and whether it is pulled right out. */walk(x:number,z:number,run:boolean){input.x=x;input.z=z;input.push=run},running:()=>input.run,desk,S,me,stag,world,save,day,refreshProgress,arrive,take:(id:CallId)=>{const c=callOf(id);if(c)take(c)},/** A menu is open over the game: hold everything still, and go on from the same moment after. */rest(on:boolean){if(on===resting||dead)return;resting=on;cancelAnimationFrame(raf);const a=sound?.ctx as AudioContext|undefined;if(on){keys.clear();if(document.pointerLockElement===canvas)document.exitPointerLock();void a?.suspend?.()}else{const set=chosen(save.settings,SAME.skysea);if(Object.keys(set).length)desk.tune(set as Partial<Save['settings']>,false);last=performance.now();raf=requestAnimationFrame(loop);void a?.resume?.()}},/** For checks: stop the clock and let step() be called by hand. */manual(){cancelAnimationFrame(raf)},crowd,mates,setCompany,get run(){return run},get company(){return company},camera,renderer,land,prints,terns,whales,keys,input,scene,act,find,step,draw,detail,
  stop(){if(dead)return;dead=true;unwatch();cancelAnimationFrame(raf);keep();setCompany(null);watch.disconnect();for(const f of off)f();if(document.pointerLockElement===canvas)document.exitPointerLock();void (sound?.ctx as AudioContext|undefined)?.close?.();scene.traverse(o=>{const m=o as THREE.Mesh;m.geometry?.dispose?.();for(const x of([] as THREE.Material[]).concat(m.material??[]))x.dispose()});renderer.dispose();root.replaceChildren();root.classList.remove('skysea','coarse')}};
}
