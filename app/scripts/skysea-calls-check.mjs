// Skysea calls, played in the built app: from Lemuria's village through a tide door, the call answered, and back out.
// Real keys and real clicks throughout; inside Skysea the clock is stepped so six missions take a minute, not an hour.
//   npm run build && node scripts/skysea-calls-check.mjs [doors|call-bell|together|phone ...]   (screenshots: test-results/skysea; FILM=1 keeps video there)
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {BOT} from './skysea-bot.mjs';
import * as ui from './menu-kit.mjs';
const app=fileURLToPath(new URL('..',import.meta.url)),dist=process.env.DIST??join(app,'dist'),out=join(app,'test-results/skysea');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port,errors=[];
const launch=()=>chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const context=async(b,o={})=>{const c=await b.newContext({...(process.env.FILM?{recordVideo:{dir:join(out,'film'),size:{width:960,height:600}}}:{}),viewport:{width:1100,height:680},deviceScaleFactor:1,...o});await c.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));await c.addInitScript(BOT);return c};
const page=async(c,tag)=>{const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon|WebGL|GPU stall|context lost/i.test(m.text()))errors.push(tag+': '+m.text().slice(0,240))});return p};
const until=(p,f,arg,ms=60000)=>p.waitForFunction(f,arg,{timeout:ms,polling:80});
/** The menu is closed and the player stands in the world. Looked at by the clock, so it also works on a tab that lies behind another. */
const closed=p=>until(p,()=>window.__lemuriaMenu?.part==='hud'&&!window.__lemuriaMenu.over);
/** Skysea runs, begun by itself, and the menu shows it. */
const ready=async p=>{await until(p,()=>[...document.querySelectorAll('div')].some(d=>d.skysea&&d.skysea.S.mode!=='title'&&(window.sky=d.skysea)));await closed(p);await until(p,()=>{const g=window.__lemuriaMenu.root.querySelector('.goal');return !g.hidden&&!/The sea is rising/.test(g.textContent)})};
/** A click on a button of the world that the menu's own buttons may lie over; `covered` says when they do. */
const click=l=>l.evaluate(e=>e.click());
/** The menu's buttons that lie over these. */
const covered=(p,sel)=>p.evaluate(s=>{const see=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'?r:null},name=e=>(e.getAttribute('aria-label')??e.textContent).trim().slice(0,30),top=[...window.__lemuriaMenu.root.querySelectorAll('#hud :is(.goal,.prompt,.extra button,.mini,.open,.cb,.thumbs button)')];
 return[...document.querySelectorAll(s)].flatMap(b=>{const a=see(b);return a?top.filter(e=>{const r=see(e);return r&&r.left<a.right-1&&r.right>a.left+1&&r.top<a.bottom-1&&r.bottom>a.top+1}).map(e=>`"${name(e)}" lies over "${name(b)}"`):[]})},sel);

/** Living Earth: real steering, the way a person does it. */
const st=p=>p.evaluate(()=>window.__livingEarth);
/** On a touch screen the first key only ends the thumb controls and is then let go of, so it is tapped once. */
async function walk(p,x,z,near,ms=90000){await p.keyboard.press('KeyW');const end=Date.now()+ms,v=p.viewportSize(),cx=v.width/2,cy=v.height*.42;let down=false;
 try{for(;;){const s=await st(p),d=Math.hypot(x-s.x,z-s.z);if(d<near)return s;if(Date.now()>end)throw Error(`did not reach ${x},${z}: at ${s.x.toFixed(1)},${s.z.toFixed(1)}`);
  const want=Math.atan2(s.x-x,s.z-z),off=Math.atan2(Math.sin(s.yaw-want),Math.cos(s.yaw-want));if(Math.abs(off)>.07){const px=Math.max(-cx*.8,Math.min(cx*.8,off/.0044));await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+px,cy);await p.mouse.up();await p.waitForTimeout(140)}
  if(!down){await p.keyboard.down('KeyW');down=true}await p.waitForTimeout(100)}}finally{if(down)await p.keyboard.up('KeyW')}}
/** The game begins by itself; a first one on the story's prologue, a sheet that holds the keys until it is put away. */
const start=async p=>{await until(p,()=>window.__lemuriaMenu&&document.querySelector('main.earth[data-playing]'));if(await p.getByTestId('tale-intro').count()){await p.getByRole('option', {name: 'Skip the prologue'}).click();await p.getByTestId('tale-intro').waitFor({state:'detached'})}await until(p,()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=3);await closed(p)};
const shot=(p,n)=>p.screenshot({path:join(out,n+'.png')});
const manual=p=>p.evaluate(()=>window.sky.manual());

const jobs={
 async doors(b){
  const c=await context(b),p=await page(c,'doors'),over=[];await p.goto(base+'/worlds/living-earth');await start(p);await walk(p,-4,-24,3.4);await p.getByTestId('tide-card').waitFor();await p.waitForTimeout(500);await shot(p,'door-desktop');
  assert.match(await p.getByTestId('tide-card').innerText(),/Light the way home/);over.push(...await covered(p,'.earth-tide button'));await click(p.getByRole('button',{name:'Not now'}));await p.getByTestId('tide-card').waitFor({state:'hidden'});await ui.offered(p,/Enter Skysea/);
  await p.keyboard.press('KeyE',{delay:80});await p.waitForURL('**/worlds/skysea?call=lamps');await ready(p);assert.equal(await p.evaluate(()=>window.sky.run?.call.id),'lamps','nothing may stand between the door and the call');assert.match(await ui.goal(p),/^Light the way home/);await p.waitForTimeout(1500);await shot(p,'call-desktop');
  await manual(p);console.log('  '+await p.evaluate(()=>window.answerCall('lamps')));await p.locator('.sky-card').waitFor();await p.waitForTimeout(600);await shot(p,'answered-desktop');assert.match(await p.locator('.sky-card').innerText(),/Back to Lemuria/);over.push(...await covered(p,'.sky-card button'));await p.keyboard.press('Enter');
  await p.waitForURL('**/worlds/living-earth');await until(p,()=>window.__livingEarth?.arrived);await until(p,()=>/Answered: Light the way home/.test(document.querySelector('[data-testid=earth-toast]')?.textContent??''));const s=await st(p);assert.ok(Math.hypot(s.x+4,s.z+24)<11,`came out at ${s.x},${s.z}`);await shot(p,'back-desktop');
  await closed(p);await ui.open(p,'journey','done','genesis');await p.getByTestId('tide-journal').waitFor();assert.equal(await p.locator('[data-testid=tide-journal] li[data-state=answered]').count(),1);await p.locator('[data-testid=tide-journal]').scrollIntoViewIfNeeded();await shot(p,'journal-desktop');
  await p.getByRole('button',{name:/Show the way to Answer the bell/}).click();await closed(p);
  await ui.open(p,'map','places','whole');await p.locator('.earth-pin[data-kind=goal][title="Next: Tide door: Answer the bell"]').waitFor();await shot(p,'way-desktop');await ui.walk(p);
  // A reload keeps it, and does not send the player through the return again.
  await p.waitForTimeout(5600);const was=await st(p);await p.reload();await start(p);assert.equal(await p.locator('.earth-start').count(),0);const now=await st(p);assert.ok(Math.hypot(now.x-was.x,now.z-was.z)<2.5,`went on at ${now.x},${now.z}, not ${was.x},${was.z}`);assert.doesNotMatch(await p.getByTestId('earth-toast').innerText(),/Back in Lemuria/);
  await ui.open(p,'journey','done','genesis');assert.equal(await p.locator('[data-testid=tide-journal] li[data-state=answered]').count(),1);assert.deepEqual(over,[],'buttons that a hand cannot reach');await c.close();
 },
 ...Object.fromEntries(['lamps','bell','meadow','gallop','herd','gate','shell','dawn'].map(id=>['call-'+id,async b=>{
  const c=await context(b);if(id==='gate'||id==='dawn')await c.addInitScript(()=>localStorage.getItem('lemuria:skysea:v1')||localStorage.setItem('lemuria:skysea:v1','{"found":[],"ended":false,"calls":["lamps","bell","herd","meadow","gallop","shell"]}'));
  const p=await page(c,id);await p.goto(base+'/worlds/skysea?call='+id);await ready(p);assert.equal(await p.evaluate(()=>window.sky.run?.call.id),id);await manual(p);console.log('  '+await p.evaluate(i=>window.answerCall(i),id));await p.evaluate(()=>window.sky.draw());await shot(p,'end-'+id);await c.close()}])),
 async together(b){
  const c=await context(b,{viewport:{width:900,height:560}}),p=await page(c,'one'),q=await page(c,'two');
  for(const x of[p,q]){await x.bringToFront();await x.goto(base+'/worlds/skysea');await ready(x);await ui.show(x,'journey','people','sky-together');await ui.press(x,'Share with another tab');await closed(x)}
  for(const x of[p,q])await until(x,()=>window.sky.mates.now.length===1);
  await p.bringToFront();await ui.show(p,'journey','people','sky-together');assert.match(await ui.reading(p),/One other tab is here/);await ui.show(p,'journey','missions','call-bell');await ui.press(p,'Answer it');await closed(p);assert.equal(await p.evaluate(()=>window.sky.run?.call.id),'bell');await q.bringToFront();await until(q,()=>window.sky.mates.now[0].run?.startsWith('bell'));
  // The second traveller sees the first and is asked to help.
  await q.evaluate(async()=>{const b=await window.bot('two',{real:true}),m=()=>window.sky.mates.now[0];await b.go(m().x,m().z,6,{run:false});await b.tick(8);await b.use(/^E?Help .*Answer the bell/)});await until(q,()=>window.sky.run?.call.id==='bell');await q.waitForTimeout(400);await shot(q,'together-desktop');
  await Promise.all([p.evaluate(async()=>{const b=await window.bot('one',{real:true}),s=b.step();await b.near(s.spots[0],3.6);if(b.step()===s)await b.use(/Ring/)}),until(q,()=>window.sky.run.index>=1,null,240000)]);
  console.log('  the bell one player rang counted for both');
  await ui.show(q,'journey','people','sky-together');await ui.press(q,'Stop sharing');await closed(q);await until(p,()=>window.sky.mates.now.length===0);await c.close();
 },
 async phone(b){
  const c=await context(b,{viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await page(c,'phone'),over=[];await p.goto(base+'/worlds/living-earth');await start(p);await walk(p,-4,-24,3.4);await p.getByTestId('tide-card').waitFor();await p.waitForTimeout(400);await shot(p,'door-390');
  const fits=async(sel,w)=>{const bad=await p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect(),y=getComputedStyle(e);return r.width&&y.visibility!=='hidden'&&(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1)}).map(e=>e.className+' '+e.textContent.slice(0,30)),sel);assert.deepEqual(bad,[],w)};
  const clear=async(a,sel)=>{const hit=await p.evaluate(([a,s])=>{const A=document.querySelector(a).getBoundingClientRect();return[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect();return r.width&&getComputedStyle(e).visibility!=='hidden'&&r.left<A.right-1&&r.right>A.left+1&&r.top<A.bottom-1&&r.bottom>A.top+1}).map(e=>e.className+' '+(e.getAttribute('aria-label')??e.textContent.slice(0,24)))},[a,sel]);assert.deepEqual(hit,[],a+' is covered')};
  await fits('.earth-tide,.earth-tide button','door card');await clear('.earth-tide','.earth-touch>*,.earth-toast');over.push(...await covered(p,'.earth-tide button'));
  await click(p.getByRole('button',{name:'Enter the mission'}));await p.waitForURL('**/worlds/skysea?call=lamps');await ready(p);await p.waitForTimeout(1200);assert.match(await ui.goal(p),/^Light the way home/);
  /** What stays on the screen while walking stands on it whole; in the open menu the list is a strip to swipe, and the chosen row and all that is read about it fit. */
  const menuFits=async w=>{const bad=await p.evaluate(()=>{const m=window.__lemuriaMenu,hud=m.part==='hud';return[...m.root.querySelectorAll(hud?'#hud :is(.goal,.compass,.prompt,.extra button,.mini,.open,.cb,.thumbs button)':'main .row[aria-selected=true],#detail :is(.steps li,.btn,h2,p)')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'&&(r.left<-1||r.right>innerWidth+1||hud&&(r.top<-1||r.bottom>innerHeight+1))}).map(e=>e.textContent.trim().slice(0,30)||e.className)});assert.deepEqual(bad,[],w);assert.ok(await p.evaluate(()=>{const s=window.__lemuriaMenu.root.querySelector('main .s');return document.documentElement.scrollWidth<=innerWidth&&(!s||s.scrollWidth<=s.clientWidth+1)}),w+' scrolls sideways')};
  await fits('.skysea button,.sky-hint,.sky-words','call');await menuFits('walking');await shot(p,'call-390');
  await ui.show(p,'journey','missions','call-lamps');const calls=(await ui.rows(p)).filter(r=>r.id.startsWith('call-'));assert.equal(calls.length,8);assert.match(calls.find(r=>r.id==='call-lamps').text,/Light the way home.*You are answering this now/);await menuFits('calls');await shot(p,'calls-menu-390');
  await ui.show(p,'journey','done','today');assert.ok((await ui.rows(p)).some(r=>r.id==='today'));assert.equal(await p.locator('.nm-menu .steps li').count(),3,'three small things today');await menuFits('today');await shot(p,'today-390');
  // Out again by the menu, the only way on foot besides the door home.
  await ui.show(p,'worlds',undefined,'living-earth');await ui.press(p,'Walk through');await p.waitForURL('**/worlds/living-earth');await start(p);const s=await st(p);assert.ok(Math.hypot(s.x+4,s.z+24)<11,`came back at ${s.x},${s.z}`);assert.deepEqual(over,[],'buttons that a finger cannot reach');await c.close();
 }};
let failed=0;const want=process.argv.slice(2);for(const[k,f]of Object.entries(jobs))if(!want.length||want.includes(k)){const t=Date.now(),b=await launch();try{await f(b);console.log(`PASS ${k} (${Math.round((Date.now()-t)/1000)} s)`)}catch(e){failed++;console.log(`FAIL ${k}: ${e.message}`)}finally{await b.close()}}
server.close();if(errors.length){failed++;console.log('Page errors:\n'+[...new Set(errors)].join('\n'))}process.exit(failed?1:0);
