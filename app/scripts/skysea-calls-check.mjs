// Skysea calls, played in the built app: from Lemuria's village through a tide door, the call answered, and back out.
// Real keys and real clicks throughout; inside Skysea the clock is stepped so six missions take a minute, not an hour.
//   npm run build && node scripts/skysea-calls-check.mjs [doors|call-bell|together|phone ...]   (screenshots: test-results/skysea)
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {BOT} from './skysea-bot.mjs';
const app=fileURLToPath(new URL('..',import.meta.url)),dist=join(app,'dist'),out=join(app,'test-results/skysea');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port,errors=[];
const launch=()=>chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const context=async(b,o={})=>{const c=await b.newContext({viewport:{width:1100,height:680},deviceScaleFactor:1,...o});await c.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));await c.addInitScript(BOT);return c};
const page=async(c,tag)=>{const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>errors.push(tag+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon|WebGL|GPU stall|context lost/i.test(m.text()))errors.push(tag+': '+m.text().slice(0,240))});return p};
const until=(p,f,arg,ms=60000)=>p.waitForFunction(f,arg,{timeout:ms,polling:80});
const ready=p=>until(p,()=>[...document.querySelectorAll('div')].some(d=>d.skysea&&(window.sky=d.skysea)));

/** Living Earth: real steering, the way a person does it. */
const st=p=>p.evaluate(()=>window.__livingEarth);
async function walk(p,x,z,near,ms=90000){const end=Date.now()+ms,v=p.viewportSize(),cx=v.width/2,cy=v.height*.42;let down=false;
 try{for(;;){const s=await st(p),d=Math.hypot(x-s.x,z-s.z);if(d<near)return s;if(Date.now()>end)throw Error(`did not reach ${x},${z}: at ${s.x.toFixed(1)},${s.z.toFixed(1)}`);
  const want=Math.atan2(s.x-x,s.z-z),off=Math.atan2(Math.sin(s.yaw-want),Math.cos(s.yaw-want));if(Math.abs(off)>.07){const px=Math.max(-cx*.8,Math.min(cx*.8,off/.0044));await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+px,cy);await p.mouse.up();await p.waitForTimeout(140)}
  if(!down){await p.keyboard.down('KeyW');down=true}await p.waitForTimeout(100)}}finally{if(down)await p.keyboard.up('KeyW')}}
const start=async p=>{await p.getByRole('button',{name:'Start Game',exact:true}).click();await p.getByRole('button',{name:'Skip the prologue'}).click();await until(p,()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=3)};
const shot=(p,n)=>p.screenshot({path:join(out,n+'.png')});
const manual=p=>p.evaluate(()=>window.sky.manual());

const jobs={
 async doors(b){
  const c=await context(b),p=await page(c,'doors');await p.goto(base+'/worlds/living-earth');await start(p);await walk(p,-4,-24,3.4);await p.getByTestId('tide-card').waitFor();await p.waitForTimeout(500);await shot(p,'door-desktop');
  assert.match(await p.getByTestId('tide-card').innerText(),/Light the way home/);await p.getByRole('button',{name:'Not now'}).click();await p.getByTestId('tide-card').waitFor({state:'hidden'});assert.match(await p.getByTestId('earth-use').innerText(),/Enter Skysea/);
  await p.keyboard.press('KeyE',{delay:80});await p.waitForURL('**/worlds/skysea?call=lamps');await ready(p);assert.equal(await p.locator('.sky-title').count(),0,'the title must not stand between the door and the call');assert.equal(await p.evaluate(()=>window.sky.run.call.id),'lamps');await p.waitForTimeout(1500);await shot(p,'call-desktop');
  await manual(p);console.log('  '+await p.evaluate(()=>window.answerCall('lamps')));await p.locator('.sky-card').waitFor();await shot(p,'answered-desktop');await p.getByRole('button',{name:/Back to Lemuria/}).click();
  await p.waitForURL('**/worlds/living-earth');await until(p,()=>window.__livingEarth?.arrived);await until(p,()=>/Answered: Light the way home/.test(document.querySelector('[data-testid=earth-toast]')?.textContent??''));const s=await st(p);assert.ok(Math.hypot(s.x+4,s.z+24)<11,`came out at ${s.x},${s.z}`);await shot(p,'back-desktop');
  await p.keyboard.press('KeyJ');await p.getByTestId('tide-journal').waitFor();assert.equal(await p.locator('[data-testid=tide-journal] li[data-state=answered]').count(),1);await p.locator('[data-testid=tide-journal]').scrollIntoViewIfNeeded();await shot(p,'journal-desktop');
  await p.getByRole('button',{name:/Show the way to Answer the bell/}).click();await p.getByText('Tide door: Answer the bell').first().waitFor();
  // A reload keeps it, and does not send the player through the return again.
  await p.reload();await p.getByRole('button',{name:'Continue Game',exact:true}).waitFor();await c.close();
 },
 ...Object.fromEntries(['lamps','bell','meadow','gallop','herd','gate','shell','dawn'].map(id=>['call-'+id,async b=>{
  const c=await context(b);if(id==='gate'||id==='dawn')await c.addInitScript(()=>localStorage.getItem('lemuria:skysea:v1')||localStorage.setItem('lemuria:skysea:v1','{"found":[],"ended":false,"calls":["lamps","bell","herd","meadow","gallop","shell"]}'));
  const p=await page(c,id);await p.goto(base+'/worlds/skysea?call='+id);await ready(p);await manual(p);console.log('  '+await p.evaluate(i=>window.answerCall(i),id));await p.evaluate(()=>window.sky.draw());await shot(p,'end-'+id);await c.close()}])),
 async together(b){
  const c=await context(b,{viewport:{width:900,height:560}}),p=await page(c,'one'),q=await page(c,'two');
  for(const x of[p,q]){await x.goto(base+'/worlds/skysea');await ready(x);await x.getByRole('button',{name:'Start',exact:true}).click();await x.keyboard.press('p');await x.getByRole('button',{name:'Share with another tab'}).click()}
  for(const x of[p,q])await until(x,()=>window.sky.mates.now.length===1);
  await p.evaluate(()=>window.sky.take('bell'));await until(q,()=>window.sky.mates.now[0].run?.startsWith('bell'));
  // The second traveller sees the first and is asked to help.
  await q.evaluate(async()=>{const b=await window.bot('two',{real:true}),m=()=>window.sky.mates.now[0];await b.go(m().x,m().z,6,{run:false});await b.tick(8);await b.use(/^E?Help .*Answer the bell/)});await until(q,()=>window.sky.run?.call.id==='bell');await q.waitForTimeout(400);await shot(q,'together-desktop');
  await Promise.all([p.evaluate(async()=>{const b=await window.bot('one',{real:true}),s=b.step();await b.near(s.spots[0],3.6);if(b.step()===s)await b.use(/Ring/)}),until(q,()=>window.sky.run.index>=1,null,240000)]);
  console.log('  the bell one player rang counted for both');
  await q.evaluate(()=>window.sky.setCompany(null));await until(p,()=>window.sky.mates.now.length===0);await c.close();
 },
 async phone(b){
  const c=await context(b,{viewport:{width:390,height:844},hasTouch:true,isMobile:true}),p=await page(c,'phone');await p.goto(base+'/worlds/living-earth');await start(p);await walk(p,-4,-24,3.4);await p.getByTestId('tide-card').waitFor();await p.waitForTimeout(400);await shot(p,'door-390');
  const fits=async(sel,w)=>{const bad=await p.evaluate(s=>[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect(),y=getComputedStyle(e);return r.width&&y.visibility!=='hidden'&&(r.left<-1||r.right>innerWidth+1||r.top<-1||r.bottom>innerHeight+1)}).map(e=>e.className+' '+e.textContent.slice(0,30)),sel);assert.deepEqual(bad,[],w)};
  const clear=async(a,sel)=>{const hit=await p.evaluate(([a,s])=>{const A=document.querySelector(a).getBoundingClientRect();return[...document.querySelectorAll(s)].filter(e=>{const r=e.getBoundingClientRect();return r.width&&getComputedStyle(e).visibility!=='hidden'&&r.left<A.right-1&&r.right>A.left+1&&r.top<A.bottom-1&&r.bottom>A.top+1}).map(e=>e.className+' '+(e.getAttribute('aria-label')??e.textContent.slice(0,24)))},[a,sel]);assert.deepEqual(hit,[],a+' is covered')};
  await fits('.earth-tide,.earth-tide button','door card');await clear('.earth-tide','.earth-bottom button,.earth-stick,.earth-side button,.earth-pad button,.earth-toast');
  await p.getByRole('button',{name:'Enter the mission'}).tap();await ready(p);await p.waitForTimeout(1200);await fits('.sky-call,.sky-top button,.sky-touch button','call');await clear('.sky-call','.sky-top button,.sky-count');await shot(p,'call-390');
  await p.locator('[data-do=menu]').tap();await p.getByRole('dialog').waitFor();await shot(p,'calls-menu-390');
  // The menu scrolls, so each part is brought into view the way a finger would, then measured.
  for(const w of['.sky-calls:not(.sky-today) li:last-child','.sky-today li:last-child','.sky-menu [data-m=leave]']){await p.locator(w).scrollIntoViewIfNeeded();await fits(w+','+w+' *',w)}assert.equal(await p.evaluate(()=>{const m=document.querySelector('.sky-menu .sky-calls').parentElement;return m.scrollWidth>m.clientWidth+1}),false,'menu scrolls sideways');await p.locator('.sky-today').scrollIntoViewIfNeeded();await shot(p,'today-390');await c.close();
 }};
let failed=0;const want=process.argv.slice(2);for(const[k,f]of Object.entries(jobs))if(!want.length||want.includes(k)){const t=Date.now(),b=await launch();try{await f(b);console.log(`PASS ${k} (${Math.round((Date.now()-t)/1000)} s)`)}catch(e){failed++;console.log(`FAIL ${k}: ${e.message}`)}finally{await b.close()}}
server.close();if(errors.length){failed++;console.log('Page errors:\n'+[...new Set(errors)].join('\n'))}process.exit(failed?1:0);
