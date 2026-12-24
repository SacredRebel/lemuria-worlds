// L63-07 browser acceptance: plays Living Earth in the built app with real keys, mouse, touch and a scripted gamepad.
// Ten parts, each with its own browser and save, three at a time (two on CI): village, garden, sanctuary, land, phone (390 px touch),
// gamepad, together (two tabs), genesis (homes on the land, a community project, film, library)
// lake (the recorded pond: wading, swimming, fish)
// and nature (the regenerative plots, the field lab, a storm; also at 390 px).
// Usage (after `npm run assets && npm run build`): node scripts/living-earth-check.mjs [part ...]
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {build} from 'esbuild';

const app=fileURLToPath(new URL('..',import.meta.url)),dist=join(app,'dist'),out=join(app,'test-results/browser');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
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
/** A new Detail setting restarts the scene; for a moment there is no telemetry. Wait for it, never read a gap as a position. */
const st=async p=>(await p.waitForFunction(()=>window.__livingEarth,null,{timeout:60000,polling:60})).jsonValue();
// Shared runners draw a few frames a second; waits stretch there and nothing else changes.
const slow=process.env.CI?3:1,desk=process.env.CI?{width:1024,height:600}:{width:1280,height:720};
const until=(p,f,arg,ms=20000)=>p.waitForFunction(f,arg,{timeout:ms*slow,polling:60});
/** Waits for the game itself to draw, so a held key is always seen. */
/** Like a player, only presses Use once the game offers it. */
const offered=(p,kind)=>until(p,k=>document.querySelector('[data-testid=earth-use]')?.dataset.kind===k,kind);
const frames=async(p,n=1)=>{const f=(await st(p)).frames;await until(p,k=>window.__livingEarth.frames>=k,f+n)};
const toast=async(p,re,ms=8000)=>{const text=()=>document.querySelector('[data-testid=earth-toast]')?.textContent??'';
 try{await until(p,s=>new RegExp(s,'i').test(document.querySelector('[data-testid=earth-toast]')?.textContent??''),re,ms)}
 catch{const s=await st(p);throw new Error(`waited for "${re}" but the message was "${await p.evaluate(text)}", offer "${await p.getByTestId('earth-use').textContent({timeout:500}).catch(()=>'none')}", at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}, ${s.fps.toFixed(1)} fps`)}};
const saved=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')??'null'));
const press=async(p,k)=>{await p.keyboard.press(k,{delay:70});await p.waitForTimeout(160)};
async function open(context,errors,tag){
 await context.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));const p=await context.newPage();p.setDefaultTimeout(30000*slow);
 p.on('pageerror',e=>errors.push(tag+' pageerror: '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon|DevTools|WebGL|GPU stall|context lost/i.test(m.text()))errors.push(tag+' console: '+m.text().slice(0,240))});return p;
}
/** This check plays the Genesis missions, so it puts the story's prologue away and follows them; scripts/tale-check.mjs plays the story. */
const genesis=async(p,wait=1500)=>{if(!await p.getByTestId('tale-intro').waitFor({timeout:wait}).then(()=>true,()=>false))return;await p.getByRole('button',{name:'Skip the prologue'}).click();await p.keyboard.press('KeyJ');const j=p.getByRole('dialog',{name:'Journal'});await j.locator('[data-mission=three-doors] summary').click();await j.locator('[data-mission=three-doors]').getByRole('button',{name:'Follow this mission'}).click();await p.keyboard.press('Escape');await j.waitFor({state:'hidden'})};
async function begin(p,name='Start Game'){await p.getByRole('button',{name,exact:true}).click({timeout:45000*slow});await p.waitForTimeout(400);await genesis(p,name==='Start Game'?20000*slow:1500);
 // The start card's tour lets go of the buildings it flew past just after the start: wait until those near the player have stayed a second.
 await until(p,()=>{const s=window.__livingEarth,n=s?.arrived&&s.view!=='flyover'?s.houses:0,w=window.__near??={n:0,at:0};if(n!==w.n){w.n=n;w.at=performance.now()}return n>=3&&performance.now()-w.at>1000},null,45000)}
/** Steers with real mouse drags and walks with a real key until within `near` metres. */
async function walk(p,[x,z],near=.6,ms=40000){
 const end=Date.now()+ms*slow,v=p.viewportSize(),cx=v.width/2,cy=v.height*.42;let down=false,best=1e9,stuck=0;
 try{for(;;){const next=p.getByTestId('earth-next').getByRole('button').first();if(await next.count())await next.click().catch(()=>{});// a finished mission's card is put away, as a player would
  const intro=p.getByTestId('tale-intro');if(await intro.count()){if(down){await p.keyboard.up('KeyW');down=false}await p.getByRole('button',{name:'Skip the prologue'}).click().catch(()=>{})}// so is the prologue of a first game that starts from a link
  const s=await st(p),d=Math.hypot(x-s.x,z-s.z);if(d<Math.max(near,Math.min(.8,2.4/s.fps)))return s;// never finer than one frame of walking
  if(Date.now()>end)throw Error(`did not reach ${x.toFixed(1)}, ${z.toFixed(1)}: at ${s.x.toFixed(1)}, ${s.z.toFixed(1)} (${d.toFixed(1)} m away) in ${s.room??'the open'}`);
  const want=Math.atan2(s.x-x,s.z-z),off=Math.atan2(Math.sin(s.yaw-want),Math.cos(s.yaw-want)),px=Math.max(-cx*.8,Math.min(cx*.8,off/.0044));
  if(Math.abs(off)>.05){if(Math.abs(off)>.7&&down){await p.keyboard.up('KeyW');down=false}await p.mouse.move(cx,cy);await p.mouse.down();await p.mouse.move(cx+px,cy);await p.mouse.up();await p.waitForTimeout(110);await frames(p,2);if(d<1.6&&Math.abs(off)>.3)continue}
  if(Math.abs(off)<.7&&!down&&d>=1.6){await p.keyboard.down('KeyW');down=true}
  if(d<best-.05){best=d;stuck=0}else stuck++;
  if(d<1.6){// the last steps: walk slowly and let go on arrival, or once the distance stops closing
   if(down){await p.keyboard.up('KeyW');down=false}
   await p.keyboard.down('KeyZ');await p.keyboard.down('KeyW');
   await p.evaluate(()=>{window.__nearest=1e9});await p.waitForFunction(([x,z,r])=>{const s=window.__livingEarth,d=Math.hypot(x-s.x,z-s.z),n=window.__nearest;window.__nearest=Math.min(n,d);return d<r||d>n+.05},[x,z,near*.9],{timeout:1500*slow,polling:30}).catch(()=>{});
   await p.keyboard.up('KeyW');await p.keyboard.up('KeyZ');await p.waitForTimeout(110);await frames(p)}
  else await p.waitForTimeout(90)}}
 finally{if(down)await p.keyboard.up('KeyW')}
}
const travel=async(p,name)=>{await p.keyboard.press('KeyM');await p.getByRole('dialog',{name:'Map'}).getByRole('button',{name:'Go to '+name}).first().click();await p.getByRole('dialog').waitFor({state:'hidden'});/* on a slow frame the last report still says arrived, at the old place */await frames(p,2);await until(p,()=>window.__livingEarth.arrived);await p.waitForTimeout(350)};
const shot=(p,n)=>p.screenshot({path:join(out,'living-earth-'+n+'.png')});

const parts={
 async village(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'village');
  await step('start card: proposal label, avatar choice, one main button',async()=>{await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await p.getByRole('button',{name:'Start Game',exact:true}).waitFor({timeout:45000*slow});const t=await p.locator('.earth-start').innerText();assert.match(t,/not surveyed, georeferenced, acquired or entitled/);assert.match(t,/No purchase, token or wallet/);const f=p.getByRole('button',{name:'Ananya',exact:true});await f.click();await until(p,()=>[...document.querySelectorAll('.earth-start button')].some(b=>b.textContent==='Ananya'&&b.getAttribute('aria-pressed')==='true'));await shot(p,'desktop-start')});
  await step('start: real ground streams in, the buildings near by load',async()=>{await begin(p);const s=await st(p);assert.ok(s.houses>=3&&s.houses<world.buildings.length,'houses '+s.houses);assert.ok(s.grounded);assert.match(await p.getByTestId('earth-guide').textContent(),/Walk a few steps/);assert.match(await p.locator('.earth-guide').innerText(),/AI-written guidance/)});
  await step('jog, sprint, jump and crouch change the gait',async()=>{const a=await st(p);await p.keyboard.down('KeyS');await until(p,()=>window.__livingEarth.gait==='jog');await p.keyboard.down('ShiftLeft');await until(p,()=>window.__livingEarth.gait==='sprint'&&window.__livingEarth.speed>6);await p.keyboard.press('Space');await until(p,()=>!window.__livingEarth.grounded);await until(p,()=>window.__livingEarth.grounded);await p.keyboard.up('ShiftLeft');await p.keyboard.up('KeyS');await until(p,()=>window.__livingEarth.speed<.1);const b=await st(p);assert.ok(Math.hypot(b.x-a.x,b.z-a.z)>3);await press(p,'KeyC');await p.keyboard.down('KeyW');await until(p,()=>window.__livingEarth.gait==='crouch');await p.keyboard.up('KeyW');await press(p,'KeyC')});
  await step('walk through the Farm Stand door; room and mission recorded',async()=>{await walk(p,at('b029',2.6,11),1);await walk(p,at('b029',2.6,3.4),.5);await walk(p,at('b029',1.6,.4),.5);const s=await until(p,()=>window.__livingEarth.room);assert.ok(s);const w=await st(p);assert.equal(w.interior,true);assert.equal(w.shown,'first');await p.waitForTimeout(400);assert.ok((await saved(p)).progress['three-doors'].stand.length===1);assert.match(await p.getByTestId('earth-step').textContent(),/Visitor Centre/);await shot(p,'desktop-farm-stand')});
  await step('walls hold: pushing at the back wall stays inside',async()=>{await p.keyboard.down('KeyW');await p.waitForTimeout(900);await p.keyboard.up('KeyW');const s=await st(p);assert.ok(s.room);await walk(p,at('b029',2,.6),.6);await walk(p,at('b029',2,4),.8)});
  await step('climb the Shop Row stairs to the studios',async()=>{await travel(p,'Lemuria Village');await walk(p,at('b115',0,11),1.2);await walk(p,at('b115',0,3),.45);await shot(p,'desktop-shop-row');await follow(p,'b115',{level:0,p:{x:0,z:3}},{level:1,p:{x:0,z:1}});const s=await st(p);assert.equal(s.level,1);assert.ok(s.y>building('b115').pad+3.5,'height '+s.y);await p.waitForTimeout(300);assert.equal((await saved(p)).progress['upper-studios'].climb.length,1);await shot(p,'desktop-upstairs')});
  await step('a new Detail setting and a visit to another world keep the game going, people and animals included',async()=>{
   await travel(p,'Garden');await until(p,()=>window.__life?.state()==='ready',null,120000);const was=await st(p),grazing=errors.length;
   for(const d of['light','auto']){await p.getByRole('button',{name:'Settings',exact:true}).click();await p.getByRole('dialog',{name:'Settings'}).getByLabel('Detail').selectOption(d);await p.keyboard.press('Escape');
    await until(p,()=>window.__livingEarth?.arrived&&window.__livingEarth.frames>2,null,60000);const s=await st(p);assert.ok(Math.hypot(s.x-was.x,s.z-was.z)<3,'the player was moved');await until(p,()=>window.__life?.state()==='ready',null,120000)}
   // A menu over the land: the same walk goes on after Esc. Then the other world, from Map > Worlds.
   const here=await st(p),life=await p.evaluateHandle(()=>window.__life),bar=p.getByRole('navigation',{name:'Dashboard'});
   await bar.getByRole('link',{name:'Community',exact:true}).click();await p.getByRole('heading',{name:'Community',exact:true}).waitFor();await p.waitForTimeout(1200);await p.keyboard.press('Escape');await p.waitForURL(/living-earth/);await p.waitForTimeout(400);
   const back=await st(p);assert.ok(Math.hypot(back.x-here.x,back.z-here.z)<.1&&Math.abs(back.yaw-here.yaw)<.01,'the menu moved the player');assert.ok(await p.evaluate(l=>window.__life===l,life),'the world was started again');
   await bar.getByRole('link',{name:'Map',exact:true}).click();await p.getByRole('navigation',{name:'Map pages'}).getByRole('link',{name:'Worlds',exact:true}).click();await p.getByRole('link',{name:/^Skysea/}).click();await p.waitForURL(/skysea/);await until(p,()=>!window.__life);await p.waitForTimeout(500);assert.equal(errors.length,grazing,errors.at(-1))});
  await c.close();
 },
 async garden(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'garden');await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);
  await step('garden: compost, mulch, water, plant, rest, harvest, share',async()=>{
   await travel(p,'Garden');await offered(p,'station');await press(p,'KeyE');await toast(p,'Day 2');
   const bed=async(i,tools)=>{await walk(p,[G.x-6+4*i,G.z+(4.25)],.55);await walk(p,[G.x-6+4*i,G.z+3.9],.45);for(const[t,re]of tools){await p.getByRole('group',{name:'Garden tools'}).getByRole('button',{name:t,exact:true}).click();await offered(p,'bed');await press(p,'KeyE');await toast(p,re)}};
   const seed=v=>p.getByLabel('Seed').selectOption(v);
   await seed('clover');await bed(1,[['Compost','worked in'],['Mulch','Mulched'],['Water','Watered'],['Plant','Clover planted']]);
   await seed('beans');await bed(2,[['Compost','worked in'],['Mulch','Mulched'],['Water','Watered'],['Plant','Beans planted']]);
   await seed('yarrow');await bed(3,[['Compost','worked in'],['Mulch','Mulched'],['Water','Watered'],['Plant','Yarrow planted']]);await shot(p,'desktop-garden-planted');
   let s=await saved(p);assert.equal(s.progress['living-soil'].water.length,3);
   await walk(p,[G.x+.2,G.z+6.6],.7);const day=(await saved(p)).garden.day;const rest=async n=>{await offered(p,'station');for(let i=0;i<n;i++)await press(p,'KeyE')};await rest(2);for(const i of[1,2,3])await bed(i,[['Water','Watered']]);await walk(p,[G.x+.2,G.z+6.6],.7);await rest(3);await toast(p,'Day '+(day+5));await shot(p,'desktop-garden-grown');
   for(const i of[1,2,3])await bed(i,[['Harvest','harvested']]);await walk(p,[G.x+8.4,G.z+4],.6);await offered(p,'station');await press(p,'KeyE');await toast(p,'shared table|basket');await press(p,'KeyE');await p.waitForTimeout(300);await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));s=await saved(p);assert.equal(s.progress['first-harvest'].harvest.length,3);assert.equal(s.progress['shared-table'].share.length,2)});
  await c.close();
 },
 async sanctuary(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'sanctuary');await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);
  await step('sanctuary: place pieces, pick one back up, choose style and name',async()=>{
   await travel(p,'Your sanctuary');const fits=()=>document.querySelector('[data-testid=earth-use]')?.dataset.ok==='true';
   // Overshooting a mark turns the walker round, and by the gate that faces ground that must stay clear: step back and come in again, as a player would.
   const put=async(id,...path)=>{for(let n=1;;n++){for(const[x,z]of path)await walk(p,[S.x+x,S.z+z],.4);await p.locator('.earth-tools select').selectOption(id);if(await until(p,fits,undefined,n<4?1500:20000).then(()=>true,e=>{if(n>=4)throw e;return false}))break}await press(p,'KeyE');await toast(p,'placed')};
   await put('lantern',[0,8.6],[0,5.2]);await put('table',[-3,5],[-3,2.8]);await put('bench',[3,2.8],[3,1.4]);await put('tree',[0,1],[0,-.8]);await put('flowers',[3,-3],[3,-4.4]);await p.waitForTimeout(400);assert.equal(await p.getByTestId('earth-use').getAttribute('data-kind'),'remove');await press(p,'KeyE');await toast(p,'Back in your pack');await press(p,'KeyE');await toast(p,'placed');
   await press(p,'KeyI');const d=p.getByRole('dialog',{name:'Pack'});await d.getByLabel('Name').fill('Quiet Oak');await d.getByRole('button',{name:'Save name'}).click();await d.getByRole('group',{name:'Accent colour'}).getByRole('button').nth(1).click();await shot(p,'desktop-pack');await p.keyboard.press('Escape');await d.waitFor({state:'hidden'});const s=await saved(p);assert.equal(s.plot.items.length,5);assert.equal(s.plot.name,'Quiet Oak');assert.equal(s.progress['make-it-yours'].pieces.length,5);await shot(p,'desktop-sanctuary')});
  await step('reload: Continue Game returns to the same place, garden and sanctuary',async()=>{
   await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));const a=await saved(p);await p.reload({waitUntil:'domcontentloaded'});await begin(p,'Continue Game');const s=await st(p),b=await saved(p);assert.ok(Math.hypot(s.x-a.where.x,s.z-a.where.z)<1.5);assert.equal(b.plot.name,'Quiet Oak');assert.equal(b.plot.items.length,5);assert.deepEqual(b.progress,a.progress);assert.equal(b.garden.stores.harvest,a.garden.stores.harvest)});
  await step('a damaged save falls back to the one before it',async()=>{await p.goto(base+'/community');await p.evaluate(()=>localStorage.setItem('lemuria:living-earth:v1:guest','{broken'));await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await p.getByText('the one before it was restored').waitFor({timeout:30000});await p.getByRole('button',{name:'Continue Game',exact:true}).waitFor()});
  await c.close();
 },
 async land(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'land');await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);
  await step('views: far, first person, drone, flyover, photo camera',async()=>{
   for(const v of['far','first','drone','third']){await press(p,'KeyV');await until(p,v=>window.__livingEarth.shown===v,v)}await press(p,'KeyM');await p.getByRole('button',{name:'Fly over the land'}).click();await until(p,()=>window.__livingEarth.shown==='flyover');await p.waitForTimeout(1200);await shot(p,'desktop-flyover');await p.getByRole('button',{name:'Land and walk'}).click();
   await p.getByRole('button',{name:'Photo camera'}).click();await until(p,()=>window.__livingEarth.shown==='free');await press(p,'KeyE');await toast(p,'View framed');assert.equal((await saved(p)).progress['three-views'].photos.length,1);await p.getByRole('button',{name:'Photo camera'}).click();await until(p,()=>window.__livingEarth.shown==='third')});
  await step('cross open land on foot to a proposed area; it opens on the map',async()=>{await travel(p,'Lemuria Village');const a=world.areas.find(q=>q.id==='area-c');await p.keyboard.down('ShiftLeft');await walk(p,[-60,-26],6,30000);await Promise.all([toast(p,'proposed',60000),walk(p,[a.x,a.z],22,45000)]);await p.keyboard.up('ShiftLeft');assert.ok((await saved(p)).areas.includes('area-c'));await press(p,'KeyN');await toast(p,'Field note');await shot(p,'desktop-area');await p.keyboard.press('KeyM');await p.getByRole('dialog',{name:'Map'}).getByRole('button',{name:'Go to '+a.name}).waitFor();await shot(p,'desktop-map');await p.keyboard.press('Escape')});
  await step('journal, guide and settings: labelled, keyboard reachable, keys can change',async()=>{
   await press(p,'KeyJ');const j=p.getByRole('dialog',{name:'Journal'});assert.equal(await j.locator('[data-mission]').count(),25);await shot(p,'desktop-journal');await p.keyboard.press('Escape');await press(p,'KeyY');assert.match(await p.getByRole('dialog',{name:'Higher Self'}).innerText(),/AI-written guidance/);await p.keyboard.press('Escape');
   await p.getByRole('button',{name:'Settings'}).click();const d=p.getByRole('dialog',{name:'Settings'});await d.getByRole('button',{name:'Change key for Jump'}).click();await p.keyboard.press('KeyB');await d.getByRole('button',{name:'Change key for Jump'}).filter({hasText:'B'}).waitFor();await p.keyboard.press('Escape');await d.waitFor({state:'hidden'});await p.keyboard.press('KeyB');await until(p,()=>!window.__livingEarth.grounded)});
  await c.close();
 },
 async phone(browser,step,errors){
  const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1}),p=await open(c,errors,'phone'),cdp=await c.newCDPSession(p);
  const fits=async()=>{const bad=await p.evaluate(()=>[...document.querySelectorAll('.earth button,.earth select,.earth-quest,.earth-compass')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&!e.closest('.earth-tools,.earth-sheet')&&(r.left<-1||r.right>innerWidth+1||r.top<0||r.bottom>innerHeight+1)}).map(e=>e.textContent||e.getAttribute('aria-label')));assert.deepEqual(bad,[]);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))};
  await step('start card fits and starts',async()=>{await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await p.getByRole('button',{name:'Start Game',exact:true}).waitFor({timeout:45000*slow});await shot(p,'phone-start');await p.getByRole('button',{name:'Start Game',exact:true}).tap();await until(p,()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=3,null,45000);await fits();if(await p.getByTestId('tale-intro').waitFor({timeout:8000}).then(()=>true,()=>false))await p.getByRole('button',{name:'Skip the prologue'}).tap();await p.getByTestId('tale-intro').waitFor({state:'detached',timeout:20000});await shot(p,'phone-play')});
  await step('touch stick moves, rim sprints, a second finger looks',async()=>{
   const b=await p.getByLabel('Move').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2,a=await st(p),touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
   await touch('touchStart',[{x,y,id:1}]);await touch('touchMove',[{x,y:y+b.height*.22,id:1}]);await until(p,()=>window.__livingEarth.speed>.6);await touch('touchMove',[{x,y:y+b.height,id:1}]);await until(p,()=>window.__livingEarth.gait==='sprint');
   await touch('touchStart',[{x,y:y+b.height,id:1},{x:250,y:330,id:2}]);await touch('touchMove',[{x,y:y+b.height,id:1},{x:170,y:330,id:2}]);await until(p,w=>Math.abs(window.__livingEarth.yaw-w)>.2,a.yaw);await touch('touchEnd',[]);await until(p,()=>window.__livingEarth.speed<.1);const e=await st(p);assert.ok(Math.hypot(e.x-a.x,e.z-a.z)>1)});
  await step('touch buttons: jump, note, use',async()=>{await p.getByRole('button',{name:'Jump',exact:true}).tap();await until(p,()=>!window.__livingEarth.grounded);await until(p,()=>window.__livingEarth.grounded);await p.getByRole('button',{name:'Note',exact:true}).tap();await toast(p,'Field note');
   await p.getByRole('button',{name:/^Map/}).last().tap();const d=p.getByRole('dialog',{name:'Map'});await shot(p,'phone-map');await d.getByRole('button',{name:'Go to Garden'}).tap();await until(p,()=>window.__livingEarth.arrived);await p.getByTestId('earth-use').waitFor();await fits();await shot(p,'phone-garden');await p.getByTestId('earth-use').tap();await toast(p,'Day 2')});
  await step('sanctuary piece placed by touch',async()=>{await p.getByRole('button',{name:/^Map/}).last().tap();await p.getByRole('dialog',{name:'Map'}).getByRole('button',{name:/^Go to Your sanctuary/}).tap();await until(p,()=>window.__livingEarth.arrived);const b=await p.getByLabel('Move').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-b.height*.36}]});await until(p,z=>window.__livingEarth.z<z,S.z+5);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await until(p,()=>document.querySelector('[data-testid=earth-use]')?.dataset.ok==='true');await p.getByTestId('earth-use').tap();await toast(p,'placed');await fits();await shot(p,'phone-sanctuary')});
  await step('large text and reduced motion stay usable',async()=>{await p.getByRole('button',{name:'Settings'}).tap();const d=p.getByRole('dialog',{name:'Settings'});await d.getByLabel('Larger text').check();await d.getByLabel('Reduce motion').check();await shot(p,'phone-settings');await d.getByRole('button',{name:'Close settings'}).tap();await fits();assert.equal((await saved(p)).comfort.largeText,true)});
  await c.close();
 },
 async gamepad(browser,step,errors){
  const c=await browser.newContext({viewport:{width:960,height:600}});await c.addInitScript(()=>{const pad={id:'Scripted pad',index:0,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.__pad=pad;navigator.getGamepads=()=>[pad,null,null,null]});
  const p=await open(c,errors,'gamepad'),axes=(...a)=>p.evaluate(v=>{window.__pad.axes=v},a),button=async(i,ms=220)=>{await p.evaluate(k=>{window.__pad.buttons[k]={pressed:true,value:1}},i);await p.waitForTimeout(ms);await frames(p,2);await p.evaluate(k=>{window.__pad.buttons[k]={pressed:false,value:0}},i);await p.waitForTimeout(110);await frames(p,2)};
  await step('sticks move and look; triggers sprint and slow; A jumps',async()=>{await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);await axes(0,1,0,0);await until(p,()=>window.__livingEarth.gait==='jog');await p.evaluate(()=>{window.__pad.buttons[7]={pressed:true,value:1}});await until(p,()=>window.__livingEarth.gait==='sprint');await p.evaluate(()=>{window.__pad.buttons[7]={pressed:false,value:0}});const y=(await st(p)).yaw;await axes(0,0,.9,0);await until(p,w=>Math.abs(window.__livingEarth.yaw-w)>.4,y);await axes(0,0,0,0);await p.evaluate(()=>{window.__pad.buttons[0]={pressed:true,value:1}});await until(p,()=>!window.__livingEarth.grounded);await p.evaluate(()=>{window.__pad.buttons[0]={pressed:false,value:0}});await until(p,()=>window.__livingEarth.grounded)});
  await step('Y changes view, D-pad takes a note, Start opens and closes the journal',async()=>{await button(3);await until(p,()=>window.__livingEarth.shown==='far');await button(12);await toast(p,'Field note');await button(9);await p.getByRole('dialog',{name:'Journal'}).waitFor();const a=await st(p);await axes(0,-1,0,0);await p.waitForTimeout(500);await axes(0,0,0,0);const b=await st(p);assert.ok(Math.hypot(a.x-b.x,a.z-b.z)<.3,'a menu pauses movement');await button(9);await p.getByRole('dialog',{name:'Journal'}).waitFor({state:'hidden'})});
  await c.close();
 },
 async together(browser,step,errors){
  const c=await browser.newContext({viewport:{width:800,height:560}}),a=await open(c,errors,'tab A'),b=await open(c,errors,'tab B');
  const join=async p=>{await p.bringToFront();await p.getByRole('button',{name:'Play together'}).click();await p.getByRole('button',{name:'Start same-browser session'}).click()};
  await step('two tabs meet, and the online room stays closed and says so',async()=>{for(const p of[a,b]){await p.bringToFront();await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p,p===a?'Start Game':'Continue Game');await join(p)}await b.getByTestId('earth-peers').filter({hasText:'1 other traveller'}).waitFor({timeout:15000});assert.match(await b.getByRole('dialog',{name:'Play together'}).innerText(),/same-browser|this browser/i);await b.keyboard.press('Escape');assert.match(await b.getByTestId('earth-save').textContent(),/open in another tab/);assert.match(await a.getByTestId('earth-save').textContent(),/^Saved/);await b.locator('.earth-peer').first().waitFor({state:'attached',timeout:15000});await shot(b,'together')});
  await step('a shared bed tended in one tab grows in the other',async()=>{await travel(b,'Garden');await walk(b,[G.x-1,G.z+6.2],1);await walk(b,[G.x+1,G.z-7.6],.5);await until(b,()=>document.querySelector('[data-testid=earth-use]')?.dataset.kind==='shared');await press(b,'KeyE');await b.waitForTimeout(500);await shot(b,'together-garden');await a.bringToFront();await until(a,()=>window.__livingEarth.shared.some(Boolean),null,8000)});
  await step('both tabs stand under one sky',async()=>{const[x,y]=await Promise.all([a,b].map(p=>p.evaluate(()=>window.__earthNature())));assert.ok(Math.abs(((x.hour-y.hour+36)%24)-12)<.35,`hours ${x.hour} and ${y.hour}`)});
  await c.close();
 },
 async genesis(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'genesis');
  await step('library: a real model turns, and its link lands in front of the home',async()=>{
   await p.goto(base+'/worlds/library?building=residence-01-oak-court',{waitUntil:'domcontentloaded'});await p.locator('[data-testid=library-view][data-state=ready]').waitFor({timeout:45000*slow});await p.waitForTimeout(600);await shot(p,'desktop-library');
   await p.getByRole('link',{name:'See it on the land'}).click();await p.getByRole('button',{name:'Start Game',exact:true}).click({timeout:45000*slow});await until(p,()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=1,null,45000);const b=world.buildings.find(q=>q.model==='residence-01-oak-court'),s=await st(p);assert.ok(Math.hypot(s.x-b.x,s.z-b.z)<b.d/2+12);await p.waitForTimeout(1500);await shot(p,'desktop-founders')});
  await step('walk into the furnished Founders home from the open land',async()=>{const b=world.buildings.find(q=>q.model==='residence-01-oak-court'),g=readFileSync(join(dist,'worlds',b.folder,b.model+'.glb')),ix=walks.readInteraction(JSON.parse(g.toString('utf8',20,20+g.readUInt32LE(12)))),m=ix.markers,n=ix.doors.find(d=>d.interaction==='enter'),side=k=>({x:n.position[0]+n.normal[0]*k,z:n.position[2]+n.normal[1]*k}),way=(u,v)=>route(b.id,{level:0,p:u},{level:0,p:v});
   for(const[q,near]of[[{x:m.entry[0],z:m.entry[2]},.8],...way({x:m.entry[0],z:m.entry[2]},side(.8)).map(q=>[q,.45]),[side(-.8),.45],...way(side(-.8),{x:m.insideSpawn[0],z:m.insideSpawn[2]}).map(q=>[q,.5])])await walk(p,at(b.id,q.x,q.z),near);const s=await st(p);assert.ok(s.room,'no room');assert.equal(s.interior,true);await shot(p,'desktop-founders-inside');});
  await step('community: a choice is kept and a project gains a stage',async()=>{
   await travel(p,'Lemuria Village');await p.getByRole('button',{name:'Community'}).last().click();const d=p.getByRole('dialog',{name:'Community'});await d.getByText('Simulation').first().waitFor();await shot(p,'desktop-community');await d.locator('[data-choice=water-careful]').click();await p.waitForTimeout(300);assert.equal((await saved(p)).civic.choices.water,'careful');
   await d.getByRole('button',{name:/^Go/}).first().click();await until(p,()=>window.__livingEarth.arrived);await offered(p,'work');const a=(await saved(p)).civic;await press(p,'KeyE');await until(p,w=>JSON.stringify(JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).civic.works)!==w,JSON.stringify(a.works));await shot(p,'desktop-project')});
  await step('film: two keys, play to the end, one shot counted',async()=>{
   await p.getByRole('button',{name:'Film',exact:true}).click();const d=p.getByTestId('earth-cinema');await d.waitFor();await until(p,()=>window.__livingEarth.shown==='free');await d.getByLabel(/after/).fill('1');await d.getByRole('button',{name:'Set key'}).click();await p.keyboard.down('KeyS');await p.waitForTimeout(700);await p.keyboard.up('KeyS');await d.getByRole('button',{name:'Set key'}).click();await shot(p,'desktop-film');await d.getByRole('button',{name:'Play',exact:true}).click();await until(p,()=>window.__livingEarth.filmT>=1&&!window.__livingEarth.filmPlaying);await until(p,()=>JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).shots===1);await d.getByRole('button',{name:'Close film'}).click()});
  await step('a bad place link is ignored',async()=>{await p.goto(base+'/worlds/living-earth?place=%3Cscript%3E',{waitUntil:'domcontentloaded'});await p.getByRole('button',{name:'Continue Game',exact:true}).click({timeout:45000*slow});await until(p,()=>window.__livingEarth?.arrived,null,45000)});
  await c.close();
 },
 async lake(browser,step,errors){
  const c=await browser.newContext({viewport:desk}),p=await open(c,errors,'lake'),q=world.waters[0],water=()=>p.evaluate(()=>window.__earthWater);
  await step('travel to the lake: water, reeds and fish, seen from a dry bank',async()=>{
   await p.goto(base+'/worlds/living-earth',{waitUntil:'domcontentloaded'});await begin(p);await travel(p,q.name);await until(p,()=>window.__earthWater?.drawn&&window.__earthWater.fish>0,null,45000);const w=await water();assert.equal(w.depth,0);assert.equal(w.wading,'dry');assert.ok(w.nearest.y<q.level,'a fish above the water');await p.waitForTimeout(900);await shot(p,'desktop-lake')});
  await step('wade in, then swim at the surface; rings spread, no running or jumping',async()=>{
   await p.keyboard.down('KeyW');await p.keyboard.down('ShiftLeft');
   try{await until(p,()=>window.__earthWater.wading==='wade',null,40000);await frames(p,3);await p.waitForTimeout(400);/* a sprint takes about .2 s to slow */assert.ok((await st(p)).speed<2.6,'ran in the water');await shot(p,'desktop-lake-wade');await until(p,()=>window.__earthWater.wading==='swim',null,60000)}finally{await p.keyboard.up('ShiftLeft')}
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
   await p.getByRole('button',{name:'Field lab'}).last().click();const d=p.getByRole('dialog',{name:'Field lab'});await d.getByText('Simulation.').first().waitFor();assert.match(await d.innerText(),/No soil was sampled/);await shot(p,'desktop-lab');
   for(const id of['plots','water','energy','land']){await d.locator(`[data-tab=${id}]`).click();if(id!=='plots')assert.ok(await d.locator('.earth-assumed li[data-basis=assumed]').count()>0,'no assumptions in '+id);const chart=d.locator('.earth-chart,.earth-trends').first();if(await chart.count())await chart.scrollIntoViewIfNeeded();await shot(p,'desktop-lab-'+id)}
   await d.locator('[data-tab=water]').click();const t=await d.getByTestId('lab-water').innerText();await d.getByLabel('Mulch the beds').check();assert.notEqual(await d.getByTestId('lab-water').innerText(),t);await p.keyboard.press('Escape')});
  await step('a storm comes in and wets the ground; night has owls and bats',async()=>{
   await p.evaluate(()=>{window.__earthClimate={hour:14,rain:1,cloud:1,wind:.8}});await p.waitForTimeout(2600);await shot(p,'desktop-storm');await p.evaluate(()=>{window.__earthClimate={hour:22.5,rain:0,cloud:.1}});await p.waitForTimeout(2600);await shot(p,'desktop-night');await p.evaluate(()=>{delete window.__earthClimate})});
  await step('at 390 px the lab and the plot tools fit the screen',async()=>{
   await p.setViewportSize({width:390,height:844});await p.waitForTimeout(500);await shot(p,'phone-plots');const box=await tools().boundingBox();assert.ok(box.x>=0&&box.x+box.width<=391,'tools run off the screen');await p.evaluate(()=>document.querySelector('.earth-sheet')||[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Field lab'||b.getAttribute('aria-label')==='Field lab').click());
   const d=p.getByRole('dialog',{name:'Field lab'});await d.locator('[data-tab=water]').click();assert.ok(await d.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'the lab scrolls sideways');await shot(p,'phone-lab')});
  await c.close();
 },
};
const wanted=process.argv.slice(2).filter(a=>parts[a]),run=wanted.length?wanted:Object.keys(parts),results={};let failed=false;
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
