// Skysea browser check: plays the whole game from Start to the ending, then checks phones and the save.
// The player only turns, walks, rides and presses keys; it is never moved to a place, so every find is truly reachable.
// Usage: npm run build:skysea && npm run check:skysea   (screenshots: test-results/skysea)
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const app=fileURLToPath(new URL('..',import.meta.url)),out=app+'test-results/skysea/';mkdirSync(out,{recursive:true});
const page0=pathToFileURL(app+'dist-skysea/skysea.html').href;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const errors=[];
const open=async(o,manual=true)=>{const c=await browser.newContext({deviceScaleFactor:1,...o}),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});await p.goto(page0+(manual?'?manual':''));await p.waitForFunction(()=>document.getElementById('skysea').skysea,null,{timeout:45000});return p};

const playthrough=async()=>{
 const p=await open({viewport:{width:1280,height:800}});
 await p.getByRole('button',{name:'Start',exact:true}).click();
 const log=await p.evaluate(async()=>{
  const g=document.getElementById('skysea').skysea,{S,me,stag,world,save}=g,log=[],DT=1/30;
  const PL={spire:[0,-150],gate:[132,172]};
  const key=(t,code)=>document.body.dispatchEvent(new KeyboardEvent(t,{code,bubbles:true}));
  const tap=c=>{key('keydown',c);key('keyup',c)};let steps=0,step='start';
  const tick=async(n=1)=>{for(let i=0;i<n;i++){g.step(DT);if(!Number.isFinite(me.x+me.y+me.z))throw Error('position lost');if(++steps%400===0)await new Promise(r=>setTimeout(r,0))}};
  const turn=(x,z)=>{S.yaw=Math.atan2(x-me.x,z-me.z);S.look=2};
  /** Hold W towards a point; when blocked, step around like a person would. */
  const go=async(x,z,near,{run=true,most=70,y}={})=>{key('keydown','KeyW');if(run)key('keydown','ShiftLeft');let t=0,lx=me.x,lz=me.z,side=0,way=1;
   const ok=()=>Math.hypot(me.x-x,me.z-z)<=near&&(y===undefined||Math.abs(me.y-y)<1.2);
   while(!ok()&&t<most){turn(x,z);if(side>0){S.yaw+=way*1.3;side-=DT}await tick();t+=DT;if(Math.round(t/DT)%20===0){if(side<=0&&Math.hypot(me.x-lx,me.z-lz)<.5){side=.9;way=-way}lx=me.x;lz=me.z}}
   key('keyup','KeyW');key('keyup','ShiftLeft');await tick(12);if(!ok())throw Error(`${step}: could not reach ${x.toFixed(1)},${z.toFixed(1)}: at ${me.x.toFixed(1)},${me.y.toFixed(1)},${me.z.toFixed(1)} ${S.mode}`);return t};
  const use=async()=>{tap('KeyE');await tick(2)};
  const find=async id=>{const n=save.found.length;await use();if(save.found.length!==n+1||save.found.at(-1)!==id)throw Error(`${id}: me ${me.x.toFixed(1)},${me.y.toFixed(1)},${me.z.toFixed(1)} mark ${JSON.stringify(mark(id))} stag ${stag.pos.x.toFixed(1)},${stag.pos.z.toFixed(1)} ${S.mode} path ${JSON.stringify(world.shellPath.map(p=>p.map(Math.round)))}; found ${save.found.join()} with button "${document.querySelector('.sky-use').textContent}"`);log.push(`${id} at ${Math.round(S.time)} s`)};
  const ride=async()=>{if(S.mode==='ride')return;tap('KeyQ');let t=0;while(Math.hypot(stag.pos.x-me.x,stag.pos.z-me.z)>3&&t++<600)await tick();if(Math.hypot(stag.pos.x-me.x,stag.pos.z-me.z)>3)await go(stag.pos.x,stag.pos.z,2.6,{run:false,most:25});turn(stag.pos.x,stag.pos.z);for(let i=0;i<3&&S.mode!=='ride';i++)await use();if(S.mode!=='ride')throw Error('the stag did not come: '+Math.hypot(stag.pos.x-me.x,stag.pos.z-me.z).toFixed(1))};
  const off=async()=>{await tick(60);for(let i=0;i<2&&S.mode==='ride';i++)await use();if(S.mode!=='foot')throw Error('still riding')};
  const mark=id=>world.marks.find(m=>m.id===id);
  const visit=async(id,x,z)=>{const m=mark(id);step=id;await ride();const had=save.found.length;await go(x??m.x,z??m.z,x===undefined?9:3);await off();if(save.found.length>had){if(save.found.at(-1)!==id)throw Error(id+' gave '+save.found.at(-1));log.push(`${id} from the saddle at ${Math.round(S.time)} s`);return}if(x===undefined)await go(m.x,m.z,m.r-.4,{run:false,most:25});await find(id)};
  // On foot from the start, then the stag
  {const m=mark('stone');await go(m.x,m.z,2.2,{run:false,most:20});await find('stone')}
  await ride();
  // Prompt 3: a ten second test ride, leap included
  {const x=me.x,z=me.z;S.yaw=Math.PI;S.look=2;key('keydown','KeyW');await tick(90);const walk=stag.speed;key('keydown','ShiftLeft');await tick(120);const run=stag.speed;tap('Space');await tick(6);const up=stag.pos.y-g.land.height(stag.pos.x,stag.pos.z);await tick(84);key('keyup','KeyW');key('keyup','ShiftLeft');if(!(walk>3.5&&walk<5&&run>10&&up>.5))throw Error(`ride: walk ${walk} run ${run} leap ${up}`);log.push(`test ride: walk ${walk.toFixed(1)} m/s, gallop ${run.toFixed(1)} m/s, leap ${up.toFixed(1)} m, ${Math.hypot(me.x-x,me.z-z).toFixed(0)} m covered`)}
  // The Spire: in by the south door, up the ramp, over the first rope bridge, then to the top
  {const [sx,sz]=PL.spire;await go(sx,sz+17,4);await off();await go(sx,sz+13,1,{run:false});await go(sx,sz+8.6,1,{run:false});const base=me.y,at=(a,r)=>[sx+Math.sin(a)*r,sz+Math.cos(a)*r];
   const climb=async(from,to)=>{for(let a=from;a<to;a+=.3)await go(...at(a,8.7),.9,{run:true,most:12});await go(...at(to,8.7),.7,{run:false,most:12})};
   const pod=9/12*Math.PI*2;await climb(.3,pod);if(Math.abs(me.y-base-9)>1.4)throw Error('ramp height '+(me.y-base));await go(sx,sz,1.6,{run:false,most:14});await find('cups');await go(...at(pod,8.7),.7,{run:false,most:14});
   await climb(pod,6*Math.PI-.25);await go(...at(6*Math.PI-.02,8.2),1.2,{run:false,most:12});await go(mark('horn').x,mark('horn').z,2.2,{run:false,most:14});await find('horn');log.push(`top of the Spire: ${(me.y-base).toFixed(0)} m up`);
   for(let a=6*Math.PI-.05;a>0;a-=.35)await go(...at(a,8.7),1,{most:12});await go(sx,sz+20,2,{most:20})}
  // The Hollow Shell: ride to the mouth, then follow the curl in
  await visit('boat');
  {await ride();const c=world.shellPath;await go(c[0][0],c[0][1],4);await off();for(const [x,z] of c.slice(1))await go(x,z,1.8,{run:false,most:14});{const m=mark('pearl');await go(m.x,m.z,2.2,{run:false,most:14})}await find('pearl');for(const [x,z] of [...c].reverse())await go(x,z,2,{most:14})}
  await visit('pool');await visit('lamp');await visit('anchor');await visit('bell');await visit('swing');await visit('stag');
  // The Tide Gate: shut now; rest until the pearl is overhead
  {const [x,z]=PL.gate,m=mark('names');await ride();await go(x,z+9,3);await off();await go(x,z+3.2,1.2,{run:false,most:20});if(world.gate.open<.1){await use();if(save.found.includes('names'))throw Error('gate let the player through');log.push('gate shut before high tide');tap('KeyR');let n=0;while(S.rest&&n++<1200)await tick();await tick(150)}
   if(world.gate.open<.9)throw Error('gate did not open at high tide, tide '+S.tide);await go(m.x,m.z,m.r-1,{run:false,most:20});await find('names')}
  if(save.found.length!==12)throw Error('found '+save.found.length);
  let n=0;while(S.ending<0&&n++<400)await tick();const t0=S.time;while(S.ending>=0&&n++<1400)await tick();if(!save.ended)throw Error('no ending');log.push(`ending ran ${(S.time-t0).toFixed(1)} s, ended ${S.mode}; whole game ${Math.round(S.time/60)} min for a bot that knows the way`);
  return log;
 });
 for(const l of log)console.log('  '+l);
 assert.equal(await p.locator('.sky-count').getAttribute('aria-label'),'12 of 12 found');
 await p.reload();await p.waitForFunction(()=>document.getElementById('skysea').skysea);assert.equal(await p.evaluate(()=>document.getElementById('skysea').skysea.save.found.length),12);await p.getByRole('button',{name:'Ride on'}).click();
 await p.keyboard.press('p');await p.getByRole('dialog').waitFor();assert.equal(await p.locator('.sky-menu ol li').count(),12);await p.screenshot({path:out+'menu-desktop.png'});await p.keyboard.press('Escape');assert.equal(await p.locator('.sky-menu').count(),0);
 console.log('  saved, reloaded, menu opens and closes');await p.context().close();
};

/** Real clock and real fingers, at phone size. */
const phone=async(tag,viewport)=>{
 const p=await open({viewport,hasTouch:true,isMobile:true},false),state=()=>p.evaluate(()=>{const g=document.getElementById('skysea').skysea;return{x:g.me.x,z:g.me.z,yaw:g.S.yaw,mode:g.S.mode,frames:g.renderer.info.render.frame,tris:g.renderer.info.render.triangles,calls:g.renderer.info.render.calls}});
 await p.screenshot({path:`${out}${tag}-title.png`});const fits=async w=>{const bad=await p.evaluate(()=>[...document.querySelectorAll('#skysea button,#skysea h1,#skysea p,#skysea input')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width&&s.visibility!=='hidden'&&(r.left<-1||r.right>innerWidth+1||(!e.closest('.sky-menu')&&(r.top<-1||r.bottom>innerHeight+1)))}).map(e=>e.className+e.textContent.slice(0,20)));assert.deepEqual(bad,[],tag+' '+w+' off screen')};
 await fits('title');await p.getByRole('button',{name:'Start',exact:true}).tap();await p.waitForTimeout(500);const a=await state(),cdp=await p.context().newCDPSession(p),{width:w,height:h}=viewport,x=w*.2,y=h*.6;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-50,id:1}]});await p.waitForTimeout(3500);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:y-50,id:1},{x:w*.6,y:h*.4,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-50,id:1},{x:w*.8,y:h*.4,id:2}]});await p.waitForTimeout(400);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const b=await state();assert.ok(Math.hypot(b.x-a.x,b.z-a.z)>.5,`${tag} did not walk`);assert.ok(Math.abs(b.yaw-a.yaw)>.1,`${tag} did not turn`);await fits('walking');await p.screenshot({path:`${out}${tag}-walk.png`});
 await p.locator('[data-do=menu]').tap();await p.getByRole('dialog').waitFor();await fits('menu');await p.screenshot({path:`${out}${tag}-menu.png`});await p.getByRole('button',{name:'Go on'}).tap();assert.equal(await p.locator('.sky-menu').count(),0);
 console.log(`  ${tag}: walk, look, menu; ${b.calls} draw calls, ${b.tris} triangles`);await p.context().close();
};
const jobs={play:playthrough,portrait:()=>phone('phone-390',{width:390,height:844}),landscape:()=>phone('phone-landscape',{width:844,height:390})},want=process.argv.slice(2);
let failed=0;for(const [k,f] of Object.entries(jobs))if(!want.length||want.includes(k)){const t=Date.now();try{await f();console.log(`PASS ${k} (${((Date.now()-t)/1000).toFixed(0)} s)`)}catch(e){failed++;console.log(`FAIL ${k}: ${e.message}`)}}
await browser.close();if(errors.length){failed++;console.log('Page errors:\n'+[...new Set(errors)].join('\n'))}process.exit(failed?1:0);
