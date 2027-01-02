// L63-07 browser acceptance: plays Living Earth in the built app with real keys, mouse, touch and a scripted gamepad.
// Everything beside the hand is reached through the one game menu (menu-kit.mjs), by its rows and by the world's own keys.
// Twelve parts, each with its own browser and save, three at a time (two on CI): village, garden, sanctuary, land, ways (footpaths, bridge, lookout), phone (390 px touch),
// gamepad, together (two tabs), genesis (homes on the land, a community project, film, library)
// lake (the recorded pond: wading, swimming, fish)
// masterplan (the arrival gate on foot, the twenty districts in the menu, a gate to an explorer and back)
// and nature (the regenerative plots, the field lab, a storm; also at 390 px).
// Usage (after `npm run assets && npm run build`): node scripts/living-earth-check.mjs [part ...]
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import * as ui from './menu-kit.mjs';

const app=fileURLToPath(new URL('..',import.meta.url)),dist=join(app,'dist'),out=join(app,'test-results/browser');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port,world=JSON.parse(readFileSync(join(dist,'worlds/living-earth/world.json'),'utf8'));
const G=world.grounds.garden,S=world.grounds.sanctuary,building=id=>world.buildings.find(b=>b.id===id);
/** Building-local metres to world metres, the same turn three.js uses. */
const at=(id,x,z)=>{const b=building(id),c=Math.cos(b.yaw),s=Math.sin(b.yaw);return[b.x+x*c+z*s,b.z-x*s+z*c]};
// Indoors the player follows the same planned routes the residences use, so furniture and doors are respected.
const code=await build({stdin:{contents:"export {placeHouse} from './src/worlds/living-earth/world-walk';export {planRoute,readInteraction} from './src/worlds/residences/residence-walk';export {SPOTS} from './src/worlds/living-earth/nature/plots'",resolveDir:app,loader:'ts'},bundle:true,format:'esm',write:false});
const walks=await import('data:text/javascript;base64,'+Buffer.from(code.outputFiles[0].text).toString('base64'));
const route=(id,from,to)=>{const b=building(id),g=readFileSync(join(dist,'worlds',b.folder,b.model+'.glb')),h=walks.placeHouse(b,walks.readInteraction(JSON.parse(g.toString('utf8',20,20+g.readUInt32LE(12)))));const legs=walks.planRoute(h.world,from,to);assert.ok(legs,'no route in '+id);return legs.flatMap(l=>l.points)};
const follow=async(p,id,from,to)=>{const all=route(id,from,to);for(const[i,q]of all.entries())if(i===all.length-1||Math.hypot(q.x-(all[i-1]??from.p).x,q.z-(all[i-1]??from.p).z)>.3)await walk(p,at(id,q.x,q.z),i===all.length-1?.6:.45)};
/** A new Quality setting restarts the scene; for a moment there is no telemetry. Wait for it, never read a gap as a position. */
const st=async p=>(await p.waitForFunction(()=>window.__livingEarth,null,{timeout:60000,polling:60})).jsonValue();
// Shared runners draw a few frames a second; waits stretch there and nothing else changes.
const slow=process.env.CI?3:1,desk=process.env.CI?{width:1024,height:600}:{width:1280,height:720};
const until=(p,f,arg,ms=20000)=>p.waitForFunction(f,arg,{timeout:ms*slow,polling:60}).catch(e=>{throw Error(e.message.split('\n')[0]+' waiting for '+String(f).slice(0,160)+' '+(JSON.stringify(arg)??''))});
const SUN=960;// seconds in one day of the sun, as in climate.ts
/** Like a player, only presses Use once the game offers it. `ok`: and says that it would work here. */
const offered=(p,kind,ok=false,ms=20000)=>until(p,([k,ok])=>{const e=document.querySelector('main.earth')?.dataset;return e?.use===k&&(!ok||e.useOk==='yes')},[kind,ok],ms);
/** Waits for the game itself to draw, so a held key is always seen. */
const frames=async(p,n=1)=>{const f=(await st(p)).frames;await until(p,k=>window.__livingEarth.frames>=k,f+n)};
const toast=async(p,re,ms=8000)=>{const text=()=>document.querySelector('[data-testid=earth-toast]')?.textContent??'';
 try{await until(p,s=>new RegExp(s,'i').test(document.querySelector('[data-testid=earth-toast]')?.textContent??''),re,ms)}
 catch{const s=await st(p);throw new Error(`waited for "${re}" but the message was "${await p.evaluate(text)}", offer "${await ui.offer(p).catch(()=>'')||'none'}", at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}, ${s.fps.toFixed(1)} fps`)}};
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')??'null'));
/** A finished mission's card keeps every key until it is closed: put it away, as a player would. */
const card=p=>p.evaluate(()=>{const b=window.__lemuriaMenu?.root.querySelector('.won [data-on]');b?.click();return Boolean(b)});
const press=async(p,k)=>{await card(p);await p.keyboard.press(k,{delay:70});await p.waitForTimeout(160)};
/** A quick tap of a key that also does something when held (V: walk slowly, or change the view). Both halves are sent without waiting for a frame, so a slow computer cannot turn the tap into a hold. */
const tap=async(p,k)=>{await card(p);await Promise.all([p.keyboard.down(k),p.keyboard.up(k)]);await p.waitForTimeout(160)};
/** The menu has closed and the player stands on the land; `land` closes it. */
const closed=(p,ms=20000)=>until(p,()=>{const m=window.__lemuriaMenu;m.root.querySelector('.won [data-on]')?.click();return m.part==='hud'&&!m.over},null,ms);
const land=async p=>{await ui.show(p,'hud');await closed(p)};
const part=(p,at)=>until(p,at=>{const m=window.__lemuriaMenu;return m.part+(m.tab?'/'+m.tab:'')===at},at);
/** Turns one of the menu's settings with the arrows beside its word until it says this. */
const option=async(p,tab,name,to,way=1)=>{await ui.show(p,'settings',tab);await p.evaluate(([name,to,way])=>{const o=[...window.__lemuriaMenu.root.querySelectorAll('.opt')].find(e=>e.querySelector('label')?.firstChild?.textContent===name),now=()=>o.querySelector('.pick span').textContent;if(!o)throw Error('no setting called '+name);for(let i=0;i<8&&now()!==to;i++)o.querySelector(`[data-o$=":${way}"]`).click();if(now()!==to)throw Error(name+' says '+now()+', not '+to)},[name,to,way])};
const playing=(p,ms=45000)=>until(p,()=>Boolean(window.__lemuriaMenu&&document.querySelector('main.earth[data-playing]')),null,ms);
/** The prologue of a first game stands there from the moment it begins. */
const skip=async p=>{const b=p.getByTestId('tale-intro');if(!await b.count())return false;await p.getByRole('option',{name:'Skip the prologue'}).click();await b.waitFor({state:'detached'});return true};
async function open(context,errors,tag){
 await context.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));const p=await context.newPage();p.setDefaultTimeout(30000*slow);
 p.on('pageerror',e=>errors.push(tag+' pageerror: '+e.message));p.on('console',m=>{const from=m.location()?.url??'';/* a busy server somewhere else is not a fault of the game, which goes on without it */if(/^https?:/.test(from)&&!from.startsWith(base)&&/status of (429|5\d\d)/.test(m.text()))return console.log('note: '+m.text().slice(0,90)+' from '+from.slice(0,160));if(m.type()==='error'&&!/favicon|DevTools|WebGL|GPU stall|context lost/i.test(m.text()))errors.push(tag+' console: '+m.text().slice(0,240)+' '+from.slice(0,160))});return p;
}
/** This check plays the Genesis missions, so it puts the story's prologue away and follows them; scripts/tale-check.mjs plays the story. */
const genesis=async p=>{if(!await skip(p))return;const m=(await ui.open(p,'journey','done','genesis')).locator('[data-mission=three-doors]');await m.locator('summary').click();await m.getByRole('button',{name:'Follow this mission'}).click();await land(p);await until(p,()=>/Three open doors/.test(window.__lemuriaMenu.root.querySelector('.goal').textContent))};
/** The game begins by itself, on the land or where the player last stood. */
async function begin(p){await playing(p);await genesis(p);
 // Wait until the buildings near the player have stayed a second.
 await until(p,()=>{const s=window.__livingEarth,n=s?.arrived&&s.view!=='flyover'?s.houses:0,w=window.__near??={n:0,at:0};if(n!==w.n){w.n=n;w.at=performance.now()}return n>=3&&performance.now()-w.at>1000},null,45000)}
/** Steers with real mouse drags and walks with a real key until within `near` metres. */
async function walk(p,[x,z],near=.6,ms=40000){
 const end=Date.now()+ms*slow,v=p.viewportSize(),cx=v.width/2,cy=v.height*.42;let down=false,fast=false,best=1e9,stuck=0;const dash=async on=>{if(on!==fast){fast=on;await p.keyboard[on?'down':'up']('ShiftLeft')}};/* a key alone walks at 1.2 m/s: over a long stretch the bot holds Shift, like a player */
 try{for(;;){if(await card(p)&&down){await p.keyboard.up('KeyW');down=false}// a finished mission's card is put away, as a player would
  const intro=p.getByTestId('tale-intro');if(await intro.count()){if(down){await p.keyboard.up('KeyW');down=false}await skip(p).catch(()=>{})}// so is the prologue of a first game that starts from a link
  const s=await st(p),d=Math.hypot(x-s.x,z-s.z);if(d<Math.max(near,Math.min(.8,2.4/s.fps))){if(!down)return s;/* crossed at a jog: stop, then see where that is */await p.keyboard.up('KeyW');down=false;await p.waitForTimeout(110);await frames(p,3);continue}// never finer than one frame of walking
  if(Date.now()>end)throw Error(`did not reach ${x.toFixed(1)}, ${z.toFixed(1)}: at ${s.x.toFixed(1)}, ${s.z.toFixed(1)} (${d.toFixed(1)} m away) in ${s.room??'the open'}`);
  const want=Math.atan2(s.x-x,s.z-z),off=Math.atan2(Math.sin(s.yaw-want),Math.cos(s.yaw-want)),px=Math.max(-cx*.8,Math.min(cx*.8,off/.0044));
  if(Math.abs(off)>.05){if(Math.abs(off)>.7&&down){await p.keyboard.up('KeyW');down=false}await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+px,cy);await p.mouse.up();await p.waitForTimeout(110);await frames(p,2);if(d<1.6&&Math.abs(off)>.3)continue}
  if(Math.abs(off)<.7&&!down&&d>=1.6){await p.keyboard.down('KeyW');down=true;
   /* On a busy computer this loop may look only once a second, and a jog covers three metres in that time: the page itself lets go close to the mark, or once past it. */
   await p.evaluate(([x,z])=>{clearInterval(window.__letGo);window.__let=false;let n=1e9;window.__letGo=setInterval(()=>{const s=window.__livingEarth,d=Math.hypot(x-s.x,z-s.z);n=Math.min(n,d);if(d<1.5||d>n+.6){clearInterval(window.__letGo);window.__let=true;window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))}},16)},[x,z])}
  else if(down&&await p.evaluate(()=>window.__let)){await p.keyboard.up('KeyW');down=false;await frames(p,2);continue}
  await dash(down&&d>6);if(d<best-.05){best=d;stuck=0}else stuck++;
  if(d<1.6){// the last steps: walk slowly and let go on arrival, or once the distance stops closing
   if(down){await p.keyboard.up('KeyW');down=false}
   await p.keyboard.down('KeyZ');await p.keyboard.down('KeyW');
   await p.evaluate(()=>{window.__nearest=1e9});await p.waitForFunction(([x,z,r])=>{const s=window.__livingEarth,d=Math.hypot(x-s.x,z-s.z),n=window.__nearest;window.__nearest=Math.min(n,d);if(!(d<r||d>n+.05))return false;/* a player lets go on arriving, not when a busy browser gets round to it */window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));return true},[x,z,near*.9],{timeout:1500*slow,polling:30}).catch(()=>{});
   await p.keyboard.up('KeyW');await p.keyboard.up('KeyZ');await p.waitForTimeout(110);await frames(p,2)}
  else await p.waitForTimeout(90)}}
 finally{await p.evaluate(()=>clearInterval(window.__letGo)).catch(()=>{});await dash(false);if(down)await p.keyboard.up('KeyW')}
}
const travel=async(p,name)=>{await (await ui.open(p,'map','places','whole')).getByRole('button',{name:'Go to '+name}).first().click();await closed(p);/* on a slow frame the last report still says arrived, at the old place */await frames(p,2);await until(p,()=>window.__livingEarth.arrived);await p.waitForTimeout(350)};
const shot=(p,n)=>p.screenshot({path:join(out,'living-earth-'+n+'.png')});

const parts={
 /** The masterplan (masterplan/): through the arrival gate on foot, the districts in the menu, and a gate to an explorer and back. */
 async masterplan(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'masterplan'),m=world.masterplan,place=id=>m.places.find(q=>q.id===id),local=(q,x,z)=>[q.x+x*Math.cos(q.yaw)+z*Math.sin(q.yaw),q.z-x*Math.sin(q.yaw)+z*Math.cos(q.yaw)];
  const go=async name=>{const d=await ui.open(p,'map','places','plan');await d.getByRole('button',{name:'Go to '+name,exact:true}).click();await closed(p);await frames(p,2);await until(p,()=>window.__livingEarth.arrived);await p.waitForTimeout(350)};
  await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);
  await step('the menu names twenty districts, what each one is, and that nothing is approved',async()=>{const d=await ui.open(p,'map','places','plan');assert.equal(await d.getByTestId('earth-districts').locator('li').count(),20);const t=await d.innerText();assert.match(t,/Nothing is approved/);assert.match(t,/3,380 acres/);await d.getByRole('button',{name:'Recorded geography'}).click();assert.equal(await d.getByTestId('earth-districts').locator('li').count(),1);assert.ok(await d.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'the plan scrolls sideways');await d.getByRole('button',{name:'All',exact:true}).click();await shot(p,'desktop-plan')});
  await step('through the arrival gate and along the avenue; its tower stops a walker',async()=>{const g=place('gateway');await go('Arrival Gateway');await walk(p,local(g,0,8),1);await shot(p,'desktop-gateway');await walk(p,local(g,0,0),.8);await walk(p,local(g,0,-9),1);const q=world.ways.paths.find(r=>r.id==='arrival-avenue').points;for(const i of[4,12,20,28])if(q[i*4]!==undefined)await walk(p,[q[i*4],q[i*4+1]],2);
   await go('Arrival Gateway');await walk(p,local(g,6.1,6),.9);await walk(p,local(g,6.1,-6),.6,3000).then(()=>{throw Error('walked through the tower')},e=>{if(/walked through/.test(e.message))throw e});const s=await st(p),d=Math.hypot(s.x-local(g,6.1,0)[0],s.z-local(g,6.1,0)[1]);assert.ok(d>2,'stands '+d.toFixed(1)+' m from the middle of the tower')});
  await step('the great ring opens an explorer, and the way back leads to the same spot',async()=>{const g=place('portal');await go('Grand Portal Sanctuary');await walk(p,local(g,0,4),1);await walk(p,local(g,0,-4),.8);await offered(p,'explore');await shot(p,'desktop-portal');const s=await st(p);await press(p,'KeyE');await p.waitForURL(u=>u.pathname===m.explorers.find(e=>e.id===m.portals[0]).path,{timeout:60000});await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await playing(p);await until(p,()=>window.__livingEarth?.arrived,null,60000);const b=await st(p);assert.ok(Math.hypot(b.x-s.x,b.z-s.z)<2)});
  await c.close();
  const f=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}),q=await open(f,errors,'masterplan-phone');
  await step('the plan fits a phone',async()=>{await q.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await playing(q);const d=await ui.open(q,'map','places','plan');assert.equal(await d.getByTestId('earth-districts').locator('li').count(),20);assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.ok(await d.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'the plan scrolls sideways');await shot(q,'phone-plan')});
  await f.close();
 },
 /** The proposed footpaths (ways.ts): on foot over a real bridge and out on the lake lookout, held by its rail. */
 async ways(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'ways'),trail=world.ways.paths.find(q=>q.id==='lake-trail').points,b=world.ways.bridges.map(b=>({...b,q:world.ways.paths[b.path].points})),pt=(q,i)=>q.slice(i*4,i*4+3);
  await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);
  await step('out on the lake lookout, over the water, and its rail holds',async()=>{const l=b.find(q=>q.closed),[ax,az]=pt(l.q,l.from),[x,z,y]=pt(l.q,l.to),n=Math.hypot(x-ax,z-az),u=(x-ax)/n,v=(z-az)/n;await travel(p,'The Lake');await walk(p,[ax-u,az-v],.8);const s=await walk(p,[x-u*2.2,z-v*2.2],.8);assert.ok(Math.abs(s.y-y)<.2,'stands at '+s.y.toFixed(2)+', the boards are at '+y);await shot(p,'desktop-lookout');
   await p.keyboard.down('KeyW');await p.waitForTimeout(2600*slow);await p.keyboard.up('KeyW');await frames(p,2);const e=await st(p),out=(e.x-ax)*u+(e.z-az)*v;assert.ok(out<n+.1&&Math.abs(e.y-y)<.25,'went '+out.toFixed(1)+' m along a deck of '+n.toFixed(1)+' m, at height '+e.y.toFixed(2))});
  await step('over the bridge on the way to the village, dry and level',async()=>{const l=b.find(q=>!q.closed&&Math.hypot(q.q[q.from*4],q.q[q.from*4+1])<350),q=trail,from=l.from-5;
   await p.goto(base+'/community');await p.evaluate(([x,z])=>{const k='lemuria:living-earth:v1:guest',s=JSON.parse(localStorage.getItem(k));s.where={x,z,yaw:0};localStorage.setItem(k,JSON.stringify(s))},pt(q,from));await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await playing(p);await until(p,()=>window.__livingEarth?.arrived,null,60000);await p.waitForTimeout(800);
   let low=1e9;for(let i=l.from;i<=l.to+2;i++){const[x,z,y]=pt(q,i),s=await walk(p,[x,z],.8);if(i>l.from&&i<l.to)low=Math.min(low,s.y-y);if(i===l.from+2)await shot(p,'desktop-bridge')}assert.ok(low>-.25,'sank '+(-low).toFixed(2)+' m into the bridge')});
  await c.close();
 },
 async village(browser,step,errors){
  const c=await browser.newContext({viewport:desk});await ui.openDoors(c);const p=await open(c,errors,'village');
  await step('the game begins at once: no card in between, the prologue first',async()=>{await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await playing(p);assert.equal(await p.locator('.earth-start').count(),0);await p.getByTestId('tale-intro').waitFor();await shot(p,'desktop-start')});
  await step('start: real ground streams in, the buildings near by load; the first tip, and who wrote it',async()=>{await begin(p);const s=await st(p);assert.ok(s.houses>=3&&s.houses<world.buildings.length,'houses '+s.houses);assert.ok(s.grounded);await until(p,()=>/Walk a few steps/.test(window.__lemuriaMenu.root.querySelector('.say')?.textContent??''));assert.match(await (await ui.open(p,'map','study','higher')).innerText(),/AI-written guidance/)});
  await step('the menu says what the land is: a proposal, not built',async()=>{assert.match(await (await ui.open(p,'map','places','whole')).innerText(),/not surveyed, georeferenced, acquired or entitled/);assert.match(await p.evaluate(()=>window.__lemuriaMenu.root.querySelector('#chip').textContent),/Not built, not entitled/)});
  await step('the character is chosen in the menu and kept',async()=>{const dressed=()=>until(p,()=>!/Getting dressed/.test(window.__lemuriaMenu.root.querySelector('.list')?.textContent??'Getting dressed'),null,60000);await ui.show(p,'character','look');await dressed();await ui.pick(p,'ananya');await until(p,()=>localStorage.getItem('lemuria-look-v1')==='ananya');await dressed();await shot(p,'desktop-character');await land(p)});
  await step('walk, sprint, jump and crouch change the gait',async()=>{const a=await st(p);await p.keyboard.down('KeyS');await until(p,()=>window.__livingEarth.gait==='walk'&&window.__livingEarth.walks>1&&window.__livingEarth.walks<1.8&&Math.abs(window.__livingEarth.speed-window.__livingEarth.walks)<.1);await p.keyboard.down('ShiftLeft');await until(p,()=>window.__livingEarth.gait==='sprint'&&window.__livingEarth.speed>6);await p.keyboard.press('Space');await until(p,()=>!window.__livingEarth.grounded);await until(p,()=>window.__livingEarth.grounded);await p.keyboard.up('ShiftLeft');await p.keyboard.up('KeyS');await until(p,()=>window.__livingEarth.speed<.1);const b=await st(p);assert.ok(Math.hypot(b.x-a.x,b.z-a.z)>3);/* the menu keeps C for the camera: crouching sits on Z */await tap(p,'KeyZ');await p.keyboard.down('KeyW');await until(p,()=>window.__livingEarth.gait==='crouch');await p.keyboard.up('KeyW');await tap(p,'KeyZ')});
  await step('walk through the Farm Stand door; room and mission recorded',async()=>{await walk(p,at('b029',2.6,11),1);await walk(p,at('b029',2.6,3.4),.5);await walk(p,at('b029',1.6,.4),.5);const s=await until(p,()=>window.__livingEarth.room);assert.ok(s);const w=await st(p);assert.equal(w.interior,true);assert.equal(w.shown,'first');await p.waitForTimeout(400);assert.ok((await saved(p)).progress['three-doors'].stand.length===1);await until(p,()=>/Visitor Centre/i.test(window.__lemuriaMenu.root.querySelector('.goal').textContent));await shot(p,'desktop-farm-stand')});
  await step('walls hold: pushing at the back wall stays inside',async()=>{await p.keyboard.down('KeyW');await p.waitForTimeout(900);await p.keyboard.up('KeyW');const s=await st(p);assert.ok(s.room);await walk(p,at('b029',2,.6),.6);await walk(p,at('b029',2,4),.8)});
  await step('climb the Shop Row stairs to the studios',async()=>{await travel(p,'Lemuria Village');await walk(p,at('b115',0,11),1.2);await walk(p,at('b115',0,3),.45);await shot(p,'desktop-shop-row');await follow(p,'b115',{level:0,p:{x:0,z:3}},{level:1,p:{x:0,z:1}});const s=await st(p);assert.equal(s.level,1);assert.ok(s.y>building('b115').pad+3.5,'height '+s.y);await p.waitForTimeout(300);assert.equal((await saved(p)).progress['upper-studios'].climb.length,1);await shot(p,'desktop-upstairs')});
  await step('a new Quality setting and a visit to another world keep the game going, people and animals included',async()=>{
   await travel(p,'Garden');await until(p,()=>window.__life?.state()==='ready',null,120000);const was=await st(p),grazing=errors.length;
   for(const[to,way]of[['Low',1],['Automatic',-1]]){await option(p,'graphics','Quality',to,way);await p.keyboard.press('Escape');await closed(p);
    await until(p,()=>window.__livingEarth?.arrived&&window.__livingEarth.frames>2,null,60000);const s=await st(p);assert.ok(Math.hypot(s.x-was.x,s.z-was.z)<3,'the player was moved');await until(p,()=>window.__life?.state()==='ready',null,120000)}
   // A page of the menu over the land: the same walk goes on after Esc. Then the other world, through its portal.
   const here=await st(p),life=await p.evaluateHandle(()=>window.__life);
   await (await ui.open(p,'journey','people','community')).getByText('Solo exploration never needs any of this').waitFor();await p.waitForTimeout(1200);await p.keyboard.press('Escape');await closed(p);assert.equal(new URL(p.url()).pathname,'/worlds/living-earth');await p.waitForTimeout(400);
   const back=await st(p);assert.ok(Math.hypot(back.x-here.x,back.z-here.z)<.1&&Math.abs(back.yaw-here.yaw)<.01,'the menu moved the player');assert.ok(await p.evaluate(l=>window.__life===l,life),'the world was started again');
   await ui.show(p,'worlds',undefined,'skysea');await ui.press(p,'Walk through');await p.waitForURL(/skysea/);await until(p,()=>!window.__life);await p.waitForTimeout(500);assert.equal(errors.length,grazing,errors.at(-1))});
  await c.close();
 },
 async garden(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'garden');await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);
  await step('garden: compost, mulch, water, plant, rest, harvest, share',async()=>{
   await travel(p,'Garden');await offered(p,'station');await press(p,'KeyE');await toast(p,'Day 2');
   const bed=async(i,tools)=>{await walk(p,[G.x-6+4*i,G.z+(4.25)],.55);await walk(p,[G.x-6+4*i,G.z+3.9],.45);for(const[t,re]of tools){/* the card of a finished mission may open at any moment: close it and choose again */const pick=p.getByRole('group',{name:'Garden tools'}).getByRole('button',{name:t,exact:true});for(let n=0;;n++){await card(p);try{await pick.click({timeout:12000});break}catch(e){if(n>4)throw e}}await offered(p,'bed');await press(p,'KeyE');await toast(p,re)}};
   const seed=v=>p.getByRole('combobox',{name:/^Seed/}).selectOption(v);
   await seed('clover');await bed(1,[['Compost','worked in'],['Mulch','Mulched'],['Water','Watered'],['Plant','Clover planted']]);
   await seed('beans');await bed(2,[['Compost','worked in'],['Mulch','Mulched'],['Water','Watered'],['Plant','Beans planted']]);
   await seed('yarrow');await bed(3,[['Compost','worked in'],['Mulch','Mulched'],['Water','Watered'],['Plant','Yarrow planted']]);await shot(p,'desktop-garden-planted');
   let s=await saved(p);assert.equal(s.progress['living-soil'].water.length,3);
   /* up to the bench from the beds, no nearer than needed: on slow frames a last step could end behind it */const bench=async()=>{await walk(p,[G.x+.2,G.z+5.2],.8);/* the bench offers its rest from 2.3 m */await walk(p,[G.x+.2,G.z+6.6],.8)};await bench();const rest=async n=>{for(let i=0;i<n;i++){await offered(p,'station');const d=(await saved(p)).garden.day;await press(p,'KeyE');/* the garden's own clock may bring a morning too, so the message names the day after this rest */await toast(p,'Day ('+(d+1)+'|'+(d+2)+')');/* the message goes again after a while, the save may come later */await until(p,d=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).garden.day>d,d)}};await rest(2);for(const i of[1,2,3])await bed(i,[['Water','Watered']]);await bench();await rest(3);await shot(p,'desktop-garden-grown');
   for(const i of[1,2,3])await bed(i,[['Harvest','harvested']]);await walk(p,[G.x+8.4,G.z+4],.6);await offered(p,'station');await press(p,'KeyE');await toast(p,'shared table|basket');await press(p,'KeyE');await p.waitForTimeout(300);await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));s=await saved(p);assert.equal(s.progress['first-harvest'].harvest.length,3);assert.equal(s.progress['shared-table'].share.length,2)});
  await c.close();
 },
 // Explicit opt-in recording; never attach real accounts or publish a video automatically.
 async seed(browser,step,errors){
  const c=await browser.newContext({viewport:desk,recordVideo:{dir:join(out,'seed-of-tomorrow'),size:desk}}),p=await open(c,errors,'seed');
  try{
   await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);
   await step('follow The Seed of Tomorrow, survey, prepare, plant and observe',async()=>{
    const row=(await ui.open(p,'journey','done','genesis')).locator('[data-mission=seed-of-tomorrow]');await row.locator('summary').click();await row.getByRole('button',{name:'Follow this mission'}).click();await land(p);
    await travel(p,'Garden');
    await walk(p,[G.x-2,G.z+4.25],.55);await walk(p,[G.x-2,G.z+3.9],.45);
    const has=key=>until(p,k=>Boolean(JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')??'{}').progress?.['seed-of-tomorrow']?.[k]?.length),key);
    await press(p,'KeyN');await has('survey');const first=(await saved(p)).progress['seed-of-tomorrow'].survey[0];assert.equal(first,'bed-5');
    await p.getByRole('combobox',{name:/^Seed/}).selectOption('sage');
    for(const [tool,key]of[['Compost','compost'],['Mulch','mulch'],['Water','water'],['Plant','plant']]){
     await card(p);await p.getByRole('group',{name:'Garden tools'}).getByRole('button',{name:tool,exact:true}).click();await offered(p,'bed',true);await press(p,'KeyE');await has(key);
    }
    await shot(p,'seed-of-tomorrow-planted');await walk(p,[G.x+.2,G.z+6.6],.7);await offered(p,'station');const day=(await saved(p)).garden.day;await press(p,'KeyE');
    await until(p,d=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).garden.day>d,day);
    await walk(p,[G.x-2,G.z+4.25],.55);await walk(p,[G.x-2,G.z+3.9],.45);await press(p,'KeyN');await has('observe');await shot(p,'seed-of-tomorrow-grown');
    const save=await saved(p);assert.equal(save.garden.beds[5].crop,'sage');assert.ok(save.garden.beds[5].growth>0);assert.deepEqual(Object.values(save.progress['seed-of-tomorrow']),Array(6).fill(['bed-5']));
    await card(p);const journal=(await ui.open(p,'journey','done','genesis')).locator('[data-mission=seed-of-tomorrow]');assert.ok(await journal.getAttribute('data-done'));await shot(p,'seed-of-tomorrow-summary-desktop');await p.setViewportSize({width:390,height:844});await shot(p,'seed-of-tomorrow-summary-phone');
   });
  }finally{await c.close()}
 },
 async sanctuary(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'sanctuary');await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);
  await step('sanctuary: place pieces, pick one back up, choose style and name',async()=>{
   await travel(p,'Your sanctuary');
   // Overshooting a mark turns the walker round, and by the gate that faces ground that must stay clear: step back and come in again, as a player would.
   const put=async(id,...path)=>{for(let n=1;;n++){for(const[x,z]of path)await walk(p,[S.x+x,S.z+z],.4);await p.locator('.earth-tools select').selectOption(id);if(await offered(p,'place',true,n<4?1500:20000).then(()=>true,e=>{if(n>=4)throw e;return false}))break}await press(p,'KeyE');await toast(p,'placed')};
   await put('lantern',[0,8.6],[0,5.2]);await put('table',[-3,5],[-3,2.8]);await put('bench',[3,2.8],[3,1.4]);await put('tree',[0,1],[0,-.8]);await put('flowers',[3,-3],[3,-4.4]);await offered(p,'remove');await press(p,'KeyE');await toast(p,'Back in your pack');await press(p,'KeyE');await toast(p,'placed');
   await press(p,'KeyI');await part(p,'character/pack');const d=await ui.open(p,'character','pack','pieces');await d.getByLabel('Name').fill('Quiet Oak');await d.getByRole('button',{name:'Save name'}).click();await d.getByRole('group',{name:'Accent colour'}).getByRole('button').nth(1).click();await shot(p,'desktop-pack');await p.keyboard.press('Escape');await closed(p);await until(p,()=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).plot.name==='Quiet Oak');const s=await saved(p);assert.notEqual(s.plot.accent,'terracotta');assert.equal(s.plot.items.length,5);assert.equal(s.plot.name,'Quiet Oak');assert.equal(s.progress['make-it-yours'].pieces.length,5);await shot(p,'desktop-sanctuary')});
  await step('a reload returns at once to the same place, garden and sanctuary',async()=>{
   await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));const a=await saved(p);await p.reload({waitUntil:'domcontentloaded'});await begin(p);assert.equal(await p.getByTestId('tale-intro').count(),0);const s=await st(p),b=await saved(p);assert.ok(Math.hypot(s.x-a.where.x,s.z-a.where.z)<1.5);assert.equal(b.plot.name,'Quiet Oak');assert.equal(b.plot.items.length,5);assert.deepEqual(b.progress,a.progress);assert.equal(b.garden.stores.harvest,a.garden.stores.harvest)});
  await step('a damaged save falls back to the one before it, and says so before the game goes on',async()=>{await p.goto(base+'/community');await p.evaluate(()=>localStorage.setItem('lemuria:living-earth:v1:guest','{broken'));await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await p.getByText('the one before it was restored').waitFor({timeout:30000});await p.getByRole('button',{name:'Continue Game',exact:true}).click();await playing(p);assert.equal(await p.locator('.earth-start').count(),0)});
  await c.close();
 },
 async land(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'land');await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);
  await step('views: far, first person, drone, flyover, free camera',async()=>{
   for(const v of['far','first','drone','third']){await tap(p,'KeyV');await until(p,v=>window.__livingEarth.shown===v,v)}await press(p,'KeyC');await until(p,()=>window.__livingEarth.shown==='far');await ui.view(p,0);await until(p,()=>window.__livingEarth.shown==='third');
   await ui.show(p,'map','travel','fly');await ui.press(p,'Set off');await closed(p);await until(p,()=>window.__livingEarth.shown==='flyover');await p.waitForTimeout(1200);await shot(p,'desktop-flyover');await ui.offered(p,/Land and walk/);await ui.use(p);await until(p,()=>window.__livingEarth.shown==='third');
   await ui.view(p,4);await until(p,()=>window.__livingEarth.shown==='free');await ui.extra(p,'Save picture').waitFor();await offered(p,'photo');await press(p,'KeyE');await toast(p,'View framed');assert.equal((await saved(p)).progress['three-views'].photos.length,1);await ui.view(p,0);await until(p,()=>window.__livingEarth.shown==='third')});
  await step('cross open land on foot to a proposed area; it opens on the map',async()=>{await travel(p,'Lemuria Village');const a=world.areas.find(q=>q.id==='area-c');await p.keyboard.down('ShiftLeft');await walk(p,[-60,-26],6,30000);await Promise.all([toast(p,'proposed',60000),walk(p,[a.x,a.z],22,45000)]);await p.keyboard.up('ShiftLeft');assert.ok((await saved(p)).areas.includes('area-c'));await press(p,'KeyN');await toast(p,'Field note');await shot(p,'desktop-area');await press(p,'KeyM');await part(p,'map/places');await (await ui.open(p,'map','places','whole')).getByRole('button',{name:'Go to '+a.name}).waitFor();await shot(p,'desktop-map');await p.keyboard.press('Escape');await closed(p)});
  await step('the keys J and Y open the journey and the guide; the field journal holds every mission',async()=>{
   await press(p,'KeyJ');await part(p,'journey/story');await shot(p,'desktop-journey');assert.equal(await (await ui.open(p,'journey','done','genesis')).locator('[data-mission]').count(),26);await shot(p,'desktop-journal');await p.keyboard.press('Escape');await closed(p);
   await press(p,'KeyY');await part(p,'map/study');await until(p,()=>window.__lemuriaMenu.chosen==='higher');await ui.page(p).first().waitFor();assert.match(await ui.reading(p),/AI-written guidance/);await p.keyboard.press('Escape');await closed(p)});
  await step('a key can be changed in the save page of the settings',async()=>{
   const d=await ui.open(p,'settings','account','save'),jump=d.getByRole('button',{name:'Change key for Jump'});await jump.click();await jump.filter({hasText:'Press a key'}).waitFor();await p.keyboard.press('KeyB');await jump.filter({hasText:/^B$/}).waitFor();await land(p);/* the menu is gone a frame before the game takes keys again */await frames(p,3);/* a jump can begin and end between two looks on a slow computer, so the game's own count of jumps is read */const n=(await st(p)).jumped;await p.keyboard.press('KeyB',{delay:70});await until(p,n=>window.__livingEarth.jumped>n,n)});
  await c.close();
 },
 async phone(browser,step,errors){
  const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}),p=await open(c,errors,'phone'),cdp=await c.newCDPSession(p);
  /** Nothing of the game or of the menu's walking parts runs off the screen, and the hand's button leaves the stick and the thumbs free. */
  const fits=async()=>{const bad=await p.evaluate(()=>{const root=window.__lemuriaMenu.root,name=e=>(e.textContent||e.getAttribute('aria-label')||e.className).trim().slice(0,60),seen=e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'?r:null},all=[...document.querySelectorAll('.earth button,.earth select'),...root.querySelectorAll('#hud :is(.goal,.compass,.prompt,.extra button,.mini,.open,.cb,.thumbs button)')],
    off=all.filter(e=>{const r=seen(e);return r&&!e.closest('.earth-tools,.earth-sheet')&&(r.left<-1||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1)}).map(e=>'off the screen: '+name(e)),hand=seen(root.querySelector('.prompt')),under=hand?[...document.querySelectorAll('.earth-touch .walk-ring'),...root.querySelectorAll('.thumbs button')].filter(e=>{const r=seen(e);return r&&r.left<hand.right-1&&r.right>hand.left+1&&r.top<hand.bottom-1&&r.bottom>hand.top+1}).map(e=>'the hand button lies over '+name(e)):[];return[...off,...under]});assert.deepEqual(bad,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))};
  const hand=p.locator('.nm-menu .prompt');
  await step('the game begins by touch and fits',async()=>{await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await playing(p);await p.getByTestId('tale-intro').waitFor();await shot(p,'phone-start');await p.getByRole('option',{name:'Skip the prologue'}).tap();await p.getByTestId('tale-intro').waitFor({state:'detached',timeout:20000});await until(p,()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=3,null,45000);await fits();await shot(p,'phone-play')});
  await step('touch stick moves, the rim runs, a second finger looks',async()=>{
   const b=await p.getByLabel('Move stick').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2,a=await st(p),touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
   await touch('touchStart',[{x,y,id:1}]);await touch('touchMove',[{x,y:y+b.height*.22,id:1}]);await until(p,()=>window.__livingEarth.speed>.6);await touch('touchMove',[{x,y:y+b.height,id:1}]);await until(p,()=>window.__livingEarth.gait==='jog');
   await touch('touchStart',[{x,y:y+b.height,id:1},{x:250,y:330,id:2}]);await touch('touchMove',[{x,y:y+b.height,id:1},{x:170,y:330,id:2}]);await until(p,w=>Math.abs(window.__livingEarth.yaw-w)>.2,a.yaw);await touch('touchEnd',[]);await until(p,()=>window.__livingEarth.speed<.1);const e=await st(p);assert.ok(Math.hypot(e.x-a.x,e.z-a.z)>1)});
  await step('by touch: jump, a field note, the map, use',async()=>{await p.locator('.nm-menu .thumbs [data-thumb=jump]').tap();await until(p,()=>!window.__livingEarth.grounded);await until(p,()=>window.__livingEarth.grounded);await ui.show(p,'map','study','note');await ui.press(p,'Take a note here');await closed(p);await toast(p,'Field note');
   const d=await ui.open(p,'map','places','whole');await shot(p,'phone-map');await d.getByRole('button',{name:'Go to Garden'}).first().tap();await closed(p);await frames(p,2);await until(p,()=>window.__livingEarth.arrived);await offered(p,'station');await hand.waitFor();await shot(p,'phone-garden');await fits();await hand.tap();await toast(p,'Day 2')});
  await step('sanctuary piece placed by touch',async()=>{await (await ui.open(p,'map','places','whole')).getByRole('button',{name:/^Go to Your sanctuary/}).first().tap();await closed(p);await frames(p,2);await until(p,()=>window.__livingEarth.arrived);const b=await p.getByLabel('Move stick').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-b.height*.36}]});await until(p,z=>window.__livingEarth.z<z,S.z+5);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await offered(p,'place',true);await hand.tap();await toast(p,'placed');await fits();await shot(p,'phone-sanctuary')});
  await step('large text and reduced motion stay usable',async()=>{await option(p,'comfort','Larger words on the land','On');await option(p,'comfort','Calm camera','On');await shot(p,'phone-settings');await land(p);await p.locator('main.earth[data-large]').waitFor();await fits();await until(p,()=>{const c=JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).comfort;return c.largeText&&c.reduced})});
  await c.close();
 },
 async gamepad(browser,step,errors){
  const c=await browser.newContext({viewport:{width:960,height:600}});await c.addInitScript(()=>{const pad={id:'Scripted pad',index:0,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.__pad=pad;navigator.getGamepads=()=>[pad,null,null,null]});
  const p=await open(c,errors,'gamepad'),axes=(...a)=>p.evaluate(v=>{window.__pad.axes=v},a);
  /** Long enough for the menu, which looks for a pad sixteen times a second, and for two pictures of the land, unless the menu is open over it. */
  const seen=async()=>{await p.waitForTimeout(220);const f=(await st(p)).frames;await until(p,k=>window.__livingEarth.frames>=k||window.__lemuriaMenu.open,f+2)},button=async i=>{await p.evaluate(k=>{window.__pad.buttons[k]={pressed:true,value:1}},i);await seen();await p.evaluate(k=>{window.__pad.buttons[k]={pressed:false,value:0}},i);await seen()},opened=()=>until(p,()=>window.__lemuriaMenu.open);
  await step('sticks move and look; triggers sprint and slow; A jumps',async()=>{await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);await axes(0,1,0,0);await until(p,()=>window.__livingEarth.gait==='jog');await p.evaluate(()=>{window.__pad.buttons[7]={pressed:true,value:1}});await until(p,()=>window.__livingEarth.gait==='sprint');await p.evaluate(()=>{window.__pad.buttons[7]={pressed:false,value:0}});const y=(await st(p)).yaw;await axes(0,0,.9,0);await until(p,w=>Math.abs(window.__livingEarth.yaw-w)>.4,y);await axes(0,0,0,0);await p.evaluate(()=>{window.__pad.buttons[0]={pressed:true,value:1}});await until(p,()=>!window.__livingEarth.grounded);await p.evaluate(()=>{window.__pad.buttons[0]={pressed:false,value:0}});await until(p,()=>window.__livingEarth.grounded)});
  await step('Y changes view, D-pad takes a note, Start opens the menu and B goes back',async()=>{await button(3);await until(p,()=>window.__livingEarth.shown==='far');await Promise.all([toast(p,'Field note',30000),button(12)]);/* watched for from the press on: the line may be gone again before a slow machine has let go of the button */await button(9);await p.waitForTimeout(500);await opened();const a=await st(p);await axes(0,-1,0,0);await p.waitForTimeout(500);await axes(0,0,0,0);const b=await st(p);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.3,'a menu pauses movement');await button(1);await closed(p)});
  await step('Start closes the menu too, and it stays closed',async()=>{await button(9);await p.waitForTimeout(500);await opened();await button(9);await p.waitForTimeout(700);assert.equal(await ui.at(p),'hud')});
  await step('a step done is lit up round the player, and the light goes out again',async()=>{await until(p,()=>window.__light?.ready||window.__light?.failed);const f=(await p.evaluate(()=>window.__light)).failed;assert.equal(f,null);/* the field note before may have lit one already */const n=await p.evaluate(()=>{const e=window.__livingEarth,n=window.__light.played;window.__light.show(e.x,e.y,e.z,false);return n});await until(p,n=>window.__light.played>n&&window.__light.alive>0,n);await shot(p,'gamepad-light');await until(p,()=>window.__light.alive===0,null,60000)});
  await c.close();
 },
 async together(browser,step,errors){
  const c=await browser.newContext({viewport:{width:800,height:560}}),a=await open(c,errors,'tab A'),b=await open(c,errors,'tab B');
  const join=async p=>{await p.bringToFront();await (await ui.open(p,'journey','people','together')).getByRole('button',{name:'Start same-browser session'}).click()};
  await step('two tabs meet, and the online room stays closed and says so',async()=>{for(const p of[a,b]){await p.bringToFront();await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);await join(p)}/* the open page keeps up by itself with who comes */await b.getByTestId('earth-peers').filter({hasText:'1 other traveller'}).waitFor({timeout:15000});assert.match(await ui.page(b).first().innerText(),/same-browser|this browser/i);await b.keyboard.press('Escape');await closed(b);assert.match(await b.getByTestId('earth-save').textContent(),/open in another tab/);assert.match(await a.getByTestId('earth-save').textContent(),/^Saved/);await b.locator('.earth-peer').first().waitFor({state:'attached',timeout:15000});await shot(b,'together')});
  await step('a shared bed tended in one tab grows in the other',async()=>{await travel(b,'Garden');await walk(b,[G.x-1,G.z+6.2],1);await walk(b,[G.x+1,G.z-7.6],.5);await offered(b,'shared');await press(b,'KeyE');await b.waitForTimeout(500);await shot(b,'together-garden');await a.bringToFront();await land(a);await until(a,()=>window.__livingEarth.shared.some(Boolean),null,8000)});
  await step('both tabs stand under one sky',async()=>{
   // Only the tab in front draws, so each is asked as soon as it has drawn again, and the time between the two questions is taken off (a day of the sun lasts SUN seconds).
   // The sky glides to the shared hour, so an answer counts once it moves no faster than the sun does.
   const ask=async p=>{await p.bringToFront();const hour=()=>p.evaluate(()=>window.__earthNature().hour);let last=await hour();for(let i=0;i<60;i++){await p.waitForTimeout(1500);const h=await hour(),d=((h-last)%24+36)%24-12;if(h!==last&&Math.abs(d)<.07)return{hour:h,at:Date.now()/1000};last=h}throw Error('the sky never came to rest')};
   const x=await ask(a),y=await ask(b),passed=(y.at-x.at)/SUN*24;assert.ok(Math.abs(((x.hour+passed-y.hour)%24+36)%24-12)<.5,`hours ${x.hour} and ${y.hour}, ${passed.toFixed(2)} hours apart`)});
  await c.close();
 },
 async genesis(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'genesis');
  await step('library: a real model turns, and its link lands in front of the home',async()=>{
   await p.goto(base+'/worlds/library?building=residence-01-oak-court',{waitUntil:'domcontentloaded'});await p.locator('[data-testid=library-view][data-state=ready]').waitFor({timeout:45000*slow});await p.waitForTimeout(600);await shot(p,'desktop-library');
   await p.getByRole('link',{name:'See it on the land'}).click();await playing(p);await skip(p);await until(p,()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=1,null,45000);const b=world.buildings.find(q=>q.model==='residence-01-oak-court'),s=await st(p);assert.ok(Math.hypot(s.x-b.x,s.z-b.z)<b.d/2+12);await p.waitForTimeout(1500);await shot(p,'desktop-founders')});
  await step('walk into the furnished Founders home from the open land',async()=>{const b=world.buildings.find(q=>q.model==='residence-01-oak-court'),g=readFileSync(join(dist,'worlds',b.folder,b.model+'.glb')),ix=walks.readInteraction(JSON.parse(g.toString('utf8',20,20+g.readUInt32LE(12)))),m=ix.markers,n=ix.doors.find(d=>d.interaction==='enter'),side=k=>({x:n.position[0]+n.normal[0]*k,z:n.position[2]+n.normal[1]*k}),way=(u,v)=>route(b.id,{level:0,p:u},{level:0,p:v});
   for(const[q,near]of[[{x:m.entry[0],z:m.entry[2]},.8],...way({x:m.entry[0],z:m.entry[2]},side(.8)).map(q=>[q,.45]),[side(-.8),.45],...way(side(-.8),{x:m.insideSpawn[0],z:m.insideSpawn[2]}).map(q=>[q,.5])])await walk(p,at(b.id,q.x,q.z),near);const s=await st(p);assert.ok(s.room,'no room');assert.equal(s.interior,true);await shot(p,'desktop-founders-inside');});
  await step('community: a choice is kept and a project gains a stage',async()=>{
   await travel(p,'Lemuria Village');const d=await ui.open(p,'journey','people','works');await d.getByText('Simulation').first().waitFor();await shot(p,'desktop-community');await d.locator('[data-choice=water-careful]').click();await until(p,()=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).civic.choices.water==='careful');await d.locator('[data-choice=water-careful][aria-pressed=true]').waitFor();
   await d.getByRole('button',{name:/^Go/}).first().click();await closed(p);await frames(p,2);await until(p,()=>window.__livingEarth.arrived);await offered(p,'work');const a=(await saved(p)).civic;await press(p,'KeyE');await until(p,w=>JSON.stringify(JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).civic.works)!==w,JSON.stringify(a.works));await shot(p,'desktop-project')});
  await step('film: two keys, play to the end, one shot counted',async()=>{
   await ui.show(p,'map','travel','film');await ui.press(p,'Open the film desk');await closed(p);const d=p.getByTestId('earth-cinema');await d.waitFor();await until(p,()=>window.__livingEarth.shown==='free');await d.getByLabel(/after/).fill('1');await d.getByRole('button',{name:'Set key'}).click();await p.keyboard.down('KeyS');await p.waitForTimeout(700);await p.keyboard.up('KeyS');await d.getByRole('button',{name:'Set key'}).click();await shot(p,'desktop-film');await d.getByRole('button',{name:'Play',exact:true}).click();await until(p,()=>window.__livingEarth.filmT>=1&&!window.__livingEarth.filmPlaying);await until(p,()=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).shots===1);await d.getByRole('button',{name:'Close film'}).click()});
  await step('a bad place link is ignored',async()=>{await p.goto(base+'/worlds/living-earth?place=%3Cscript%3E',{waitUntil:'domcontentloaded'});await playing(p);await until(p,()=>window.__livingEarth?.arrived,null,45000)});
  await c.close();
 },
 async lake(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'lake'),q=world.waters[0],water=()=>p.evaluate(()=>window.__earthWater);
  await step('travel to the lake: water, reeds and fish, seen from a dry bank',async()=>{
   await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);await travel(p,q.name);await until(p,()=>window.__earthWater?.drawn&&window.__earthWater.fish>0,null,45000);const w=await water();assert.equal(w.depth,0);assert.equal(w.wading,'dry');assert.ok(w.nearest.y<q.level,'a fish above the water');await p.waitForTimeout(900);await shot(p,'desktop-lake')});
  await step('wade in, then swim at the surface; rings spread, no running or jumping',async()=>{
   // Straight ahead stands the lookout, and its rail keeps a walker dry: go 16 m along the shore, then turn to the middle of the water.
   const n=q.ring.length/2,mid=[0,1].map(k=>q.ring.reduce((t,v,i)=>i%2===k?t+v/n:t,0)),l=Math.hypot(mid[0]-q.bank.x,mid[1]-q.bank.z),u=[(mid[0]-q.bank.x)/l,(mid[1]-q.bank.z)/l],side=[q.bank.x+u[1]*16,q.bank.z-u[0]*16];
   // A finished mission's card lets go of every held key: put it away, come back to the shore and set off again.
   for(let n=1;;n++){await walk(p,side,1);await walk(p,[side[0]+u[0]*4.5,side[1]+u[1]*4.5],1);await card(p);await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft');if(await until(p,()=>window.__earthWater.wading==='wade',null,13000).then(()=>true,e=>{if(n===3)throw e;return false}))break;await p.keyboard.up('KeyW');await p.keyboard.up('ShiftLeft');await card(p)}
   try{await frames(p,3);await p.waitForTimeout(400);/* a sprint takes about .2 s to slow */assert.ok((await st(p)).speed<2.6,'ran in the water');await shot(p,'desktop-lake-wade');await until(p,()=>window.__earthWater.wading==='swim',null,60000)}finally{await p.keyboard.up('ShiftLeft')}
   await until(p,()=>window.__earthWater.rings>0);await p.keyboard.press('Space');await frames(p,4);const s=await st(p);await p.keyboard.up('KeyW');assert.equal(s.grounded,true,'jumped out of depth');assert.ok(Math.abs(s.y-(q.level-1.24))<.12,'floats at '+(s.y-q.level).toFixed(2));await shot(p,'desktop-lake-swim')});
  await step('swim back and stand on dry ground',async()=>{await walk(p,[q.bank.x,q.bank.z],1.4,60000);await until(p,()=>window.__earthWater.wading==='dry');assert.ok((await st(p)).y>q.level)});
  await step('dusk over the lake',async()=>{await p.evaluate(()=>{window.__earthClimate={hour:18.1,rain:0}});await p.waitForTimeout(2600);await shot(p,'desktop-lake-dusk');await p.evaluate(()=>{delete window.__earthClimate})});
  await c.close();
 },
 async nature(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'nature'),F=id=>world.farm.find(q=>q.id===id),farm=async()=>(await saved(p)).farm,tools=()=>p.getByTestId('earth-plot-tools');
  /** Stands the length of an arm from a place in a plot, facing it. */
  const reach=async(id,x,z)=>{const f=F(id);await walk(p,[f.x+x,f.z+z+3.4],1.2,60000);await walk(p,[f.x+x,f.z+z+1],.6);await offered(p,'plot')};
  await step('travel to the contour field: plot tools, tank and the word simulation',async()=>{
   await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);await travel(p,'Contour field');await tools().waitFor();assert.match(await p.locator('.earth-place').innerText(),/tank \d+ .*simulation/i);await p.waitForTimeout(900);await shot(p,'desktop-plots')});
  await step('mulch, water and plant with the Use key, and it is saved',async()=>{
   // The first free place of the restoration ground, cleared by hand and planted with sagebrush.
   await travel(p,'Restoration ground');const before=await farm(),k=before.p.map((q,i)=>i).filter(i=>i>=32&&before.p[i][0]<0).sort((a,b)=>walks.SPOTS.restore[b-32].z-walks.SPOTS.restore[a-32].z)[0],spot=walks.SPOTS.restore[k-32];await reach('restore',spot.x,spot.z);
   for(let i=0;i<3&&(await farm()).p[k][4]>.3;i++){await tools().getByRole('button',{name:'Pull weeds'}).click();await press(p,'KeyE');await p.waitForTimeout(200)}
   await tools().getByRole('button',{name:'Plant',exact:true}).click();await press(p,'KeyE');await until(p,k=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).farm.p[k][0]>=0,k);
   await tools().getByRole('button',{name:'Water',exact:true}).click();await press(p,'KeyE');await until(p,t=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).farm.tank===t,before.tank-1);await shot(p,'desktop-restore')});
  await step('field lab: the ground read, models with their assumptions, tables',async()=>{
   const d=await ui.open(p,'map','study','lab');await d.getByText('Simulation.').first().waitFor();assert.match(await d.innerText(),/No soil was sampled/);await shot(p,'desktop-lab');
   for(const id of['plots','water','energy','land']){await d.locator(`[data-tab=${id}]`).click();if(id!=='plots')assert.ok(await d.locator('.earth-assumed li[data-basis=assumed]').count()>0,'no assumptions in '+id);const chart=d.locator('.earth-chart,.earth-trends').first();if(await chart.count())await chart.scrollIntoViewIfNeeded();await shot(p,'desktop-lab-'+id)}
   await d.locator('[data-tab=water]').click();const t=await d.getByTestId('lab-water').innerText();await d.getByLabel('Mulch the beds').check();assert.notEqual(await d.getByTestId('lab-water').innerText(),t);await p.keyboard.press('Escape');await closed(p)});
  await step('a storm comes in and wets the ground; night has owls and bats',async()=>{
   await p.evaluate(()=>{window.__earthClimate={hour:14,rain:1,cloud:1,wind:.8}});await p.waitForTimeout(2600);await shot(p,'desktop-storm');await p.evaluate(()=>{window.__earthClimate={hour:22.5,rain:0,cloud:.1}});await p.waitForTimeout(2600);await shot(p,'desktop-night');await p.evaluate(()=>{delete window.__earthClimate})});
  await step('at 390 px the lab and the plot tools fit the screen',async()=>{
   await p.setViewportSize({width:390,height:844});await p.waitForTimeout(500);await shot(p,'phone-plots');const box=await tools().boundingBox();assert.ok(box.x>=0&&box.x+box.width<=391,'tools run off the screen');
   const d=await ui.open(p,'map','study','lab');await d.locator('[data-tab=water]').click();assert.ok(await d.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'the lab scrolls sideways');await shot(p,'phone-lab')});
  await c.close();
 },
};
const wanted=process.argv.slice(2).filter(a=>parts[a]),run=wanted.length?wanted:Object.keys(parts).filter(n=>n!=='seed'),results={};let failed=false;
// Two tabs draw two lands at once: on GitHub's four software-drawn cores they need the machine to themselves, so that part goes last.
const alone=process.env.CI&&run.includes('together'),queue=run.filter(n=>!alone||n!=='together');await Promise.all((process.env.CI?[1,2]:[1,2,3]).map(async()=>{for(let name=queue.shift();name;name=queue.shift())await play(name)}));if(alone)await play('together');
async function play(name){
 const errors=[],steps=[],t0=Date.now(),browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const step=async(label,f)=>{const t=Date.now();try{await f();steps.push(label);console.log(`ok   ${name}: ${label} (${((Date.now()-t)/1000).toFixed(1)} s)`)}catch(e){errors.push(label+': '+e.message.split('\n')[0]);for(const c of browser.contexts())for(const[i,q]of c.pages().entries())await q.screenshot({path:join(out,`living-earth-FAIL-${name}-${i}.png`)}).catch(()=>{});throw e}};
 try{await parts[name](browser,step,errors)}catch(e){console.log(`FAIL ${name}: ${e.message.split('\n')[0]}`)}finally{await browser.close()}
 for(const e of errors)console.log((process.env.GITHUB_ACTIONS?'::error title=Living Earth::':'  ')+name+': '+e);results[name]={steps,errors,seconds:Math.round((Date.now()-t0)/1000)};if(errors.length)failed=true;
}
server.close();writeFileSync(join(out,'living-earth.json'),JSON.stringify(results,null,1));
if(failed)process.exitCode=1;else console.log('Living Earth acceptance passed: '+run.join(', '));
