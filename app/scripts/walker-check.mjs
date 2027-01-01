// Living Earth's walker at chosen frame rates. The page's clock is driven by the frames themselves, so every drawn frame
// counts as exactly 1/60, 1/30 or 1/8 of a second however slowly this machine draws, and the result is the same anywhere.
// At each rate the real keys must walk, sprint, jump, land, stop and crouch at the paces of src/movement/table.mjs, the same in every world;
// the walk at the pace of the body's own recorded walk, so that no foot slides (person.mjs, paces).
// Usage (after `npm run assets && npm run build`): node scripts/walker-check.mjs [fps ...]   (WALKER_DIST=<folder> for another build)
import {createServer} from 'node:http';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';
const dist=process.env.WALKER_DIST||fileURLToPath(new URL('../dist',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));
const rates=process.argv.slice(2).map(Number);if(!rates.length)rates.push(60,30,8);
let failed=0;
/** A first game opens on the story's prologue, a sheet over everything that also holds the keys. */
const noPrologue=async p=>{const intro=p.getByTestId('tale-intro');/* a new player always hears it, sooner or later */await intro.waitFor({timeout:120000});await p.getByRole('option',{name:'Skip the prologue'}).click();await intro.waitFor({state:'detached',timeout:60000})};
async function at(fps){
 const out=[],say=(ok,name,more)=>{if(!ok)failed=1;out.push((ok?'ok   ':'FAIL ')+fps+' fps: '+name+' ('+more+')')};
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await browser.newContext({viewport:{width:480,height:320},deviceScaleFactor:1});await c.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await c.addInitScript(fps=>{const raf=window.requestAnimationFrame.bind(window);let t=performance.now(),frame=-1;window.__setRate=v=>{fps=v};performance.now=()=>t;
   window.requestAnimationFrame=f=>raf(real=>{if(real!==frame){frame=real;t+=1000/fps}f(t)})},60);
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(90000);
  await p.goto('http://localhost:'+server.address().port+'/worlds/living-earth',{waitUntil:'domcontentloaded'});// the game begins by itself
  await p.waitForFunction(()=>window.__livingEarth?.arrived&&window.__livingEarth.kit,null,{timeout:90000});
  await noPrologue(p);
  const st=()=>p.evaluate(()=>{const s=window.__livingEarth;return{x:s.x,y:s.y,z:s.z,speed:s.speed,gait:s.gait,grounded:s.grounded,frames:s.frames,groundY:s.groundY}});
  /** Let the game run for this many of its own seconds, and return every state it reported on the way. */
  const run=s=>p.evaluate(({n})=>new Promise(done=>{const seen=[];let k=0;const f=()=>{const s=window.__livingEarth;seen.push({x:s.x,y:s.y,z:s.z,speed:s.speed,walks:s.walks,gait:s.gait,grounded:s.grounded,up:s.y-s.groundY});if(++k>=n)done(seen);else requestAnimationFrame(f)};requestAnimationFrame(f)}),{n:Math.ceil(s*fps)});
  await p.evaluate(v=>window.__setRate(v),fps);await run(4);
  const top=l=>Math.max(...l.map(q=>q.speed)),last=l=>l.at(-1);
  await p.keyboard.down('KeyS');let l=await run(1.5);say(last(l).gait==='walk'&&last(l).walks>1&&last(l).walks<1.8&&Math.abs(last(l).speed-last(l).walks)<.1,'walks',last(l).gait+' at '+last(l).speed.toFixed(2)+' m/s');
  await p.keyboard.down('ShiftLeft');l=await run(1.5);say(last(l).gait==='sprint'&&last(l).speed>6.7&&last(l).speed<7.1,'sprints',last(l).gait+' at '+last(l).speed.toFixed(1)+' m/s');
  await p.keyboard.down('Space');l=await run(2/fps);await p.keyboard.up('Space');l.push(...await run(1.6));const high=Math.max(...l.map(q=>q.up));say(l.some(q=>!q.grounded)&&last(l).grounded&&high>.6&&high<.95,'jumps and lands',high.toFixed(2)+' m up');
  await p.keyboard.up('ShiftLeft');await p.keyboard.up('KeyS');l=await run(1.5);say(last(l).speed<.1,'stops',last(l).speed.toFixed(2)+' m/s');
  await p.keyboard.press('KeyZ');await p.keyboard.down('KeyW');l=await run(1.5);/* crouching sits on Z: the menu keeps C for the camera */say(last(l).gait==='crouch'&&top(l)<3,'crouches',last(l).gait+' at '+last(l).speed.toFixed(1)+' m/s');await p.keyboard.up('KeyW');await p.keyboard.press('KeyZ');await run(.5);
  {// the device speeds up or slows down in the middle of a sprint: nobody jumps, slows down or leaves the ground
   await p.keyboard.down('ShiftLeft');await p.keyboard.down('KeyW');await run(2);const other=fps<30?60:12;await p.evaluate(v=>window.__setRate(v),other);fps=other;l=await run(2);await p.keyboard.up('KeyW');await p.keyboard.up('ShiftLeft');
   /* the game tells where it is ten times a second, so a step here is a tenth of a second and at most two pictures long */const steps=l.slice(1).map((q,i)=>Math.hypot(q.x-l[i].x,q.z-l[i].z)),jolt=Math.max(...steps),slowest=Math.min(...l.map(q=>q.speed)),off=Math.max(...l.map(q=>Math.abs(q.up)));say(slowest>5.5&&jolt<7.4*(.1+1/other)&&off<.5,'sprints on when the rate becomes this','never below '+slowest.toFixed(1)+' m/s, largest step '+jolt.toFixed(2)+' m, feet within '+off.toFixed(2)+' m of the ground')}
  say(!errors.length,'no page errors',errors[0]??'none');
 }catch(e){failed=1;out.push('FAIL '+fps+' fps: '+String(e.message).split('\n')[0])}finally{await browser.close()}
 console.log(out.join('\n'));
}
/** The lake at a full frame rate, from land into it: wade, slow down, float, come out running. */
async function lake(fps){
 const out=[],say=(ok,name,more)=>{if(!ok)failed=1;out.push((ok?'ok   ':'FAIL ')+fps+' fps, lake: '+name+' ('+more+')')},{level,bank}=JSON.parse(readFileSync(join(dist,'worlds/living-earth/world.json'),'utf8')).waters[0];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await browser.newContext({viewport:{width:480,height:320},deviceScaleFactor:1});await c.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
  await c.addInitScript(fps=>{const raf=window.requestAnimationFrame.bind(window);let t=performance.now(),frame=-1;performance.now=()=>t;window.requestAnimationFrame=f=>raf(real=>{if(real!==frame){frame=real;t+=1000/fps}f(t)})},fps);
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(120000);
  await p.goto('http://localhost:'+server.address().port+'/worlds/living-earth',{waitUntil:'domcontentloaded'});// the game begins by itself
  await p.waitForFunction(()=>window.__livingEarth?.arrived&&window.__livingEarth.kit,null,{timeout:120000});
  await noPrologue(p);
  await (await ui.open(p,'map','places','whole')).getByRole('button',{name:'Go to The Lake'}).first().click();await ui.walking(p);await p.waitForFunction(([x,z])=>{const s=window.__livingEarth;return s.arrived&&Math.hypot(s.x-x,s.z-z)<15&&window.__earthWater?.drawn},[bank.x,bank.z],{timeout:300000}).catch(async e=>{const s=await p.evaluate(()=>{const s=window.__livingEarth;return{x:s.x,z:s.z,arrived:s.arrived,frames:s.frames,water:window.__earthWater??null}});throw Error('the bank of the lake is not reached: '+JSON.stringify(s)+' '+e.message)});
  const run=s=>p.evaluate(({n})=>new Promise(done=>{const seen=[];let k=0;const f=()=>{const s=window.__livingEarth,w=window.__earthWater;seen.push({y:s.y,speed:s.speed,depth:w.depth,wading:w.wading});if(++k>=n)done(seen);else requestAnimationFrame(f)};requestAnimationFrame(f)}),{n:Math.ceil(s*fps)});
  let l=await run(3);say(l.at(-1).wading==='dry','stands on the bank',l.at(-1).wading);
  // Straight ahead stands the lookout, whose rail keeps a walker dry: along the shore first, then into the water.
  await p.keyboard.down('ShiftLeft');await p.keyboard.down('KeyA');await run(3.4);await p.keyboard.up('KeyA');await p.keyboard.down('KeyW');l=await run(22);
  // A few frames to slow down in, then nobody runs through water.
  const wet=l.filter((q,i)=>q.wading!=='dry'&&l[Math.max(0,i-20)].wading!=='dry');say(wet.length>60&&Math.max(...wet.map(q=>q.speed))<2.6,'no running in the water',wet.length+' wet frames, fastest '+Math.max(0,...wet.map(q=>q.speed)).toFixed(1)+' m/s');
  const deep=l.filter(q=>q.wading==='swim');say(deep.length>30&&Math.min(...deep.map(q=>q.y))>level-1.24-.15,'floats at the shoulders',deep.length?'lowest feet '+(level-Math.min(...deep.map(q=>q.y))).toFixed(2)+' m under':'never swam');
  await p.keyboard.up('KeyW');await p.keyboard.down('KeyS');l=await run(26);await p.keyboard.up('KeyS');await p.keyboard.up('ShiftLeft');say(l.at(-1).wading==='dry'&&l.at(-1).speed>4,'comes out and runs again',l.at(-1).wading+' at '+l.at(-1).speed.toFixed(1)+' m/s');
  say(!errors.length,'no page errors',errors[0]??'none');
 }catch(e){failed=1;out.push('FAIL '+fps+' fps, lake: '+String(e.message).split('\n')[0])}finally{await browser.close()}
 console.log(out.join('\n'));
}
// the lake by itself: beside two other games on one small machine, its water once took longer than five minutes to be drawn
await Promise.all(rates.map(at));if(rates.includes(60))await lake(60);server.close();process.exit(failed);
