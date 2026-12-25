// Does the player in Living Earth stop when the key is let go? Reads the body itself every drawn frame (never the report,
// which comes ten times a second), so the numbers are metres really travelled after the key came up.
// Usage (after `npm run assets && npm run build`): node scripts/stop-check.mjs [--measure]
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const app=fileURLToPath(new URL('..',import.meta.url)),dist=join(app,'dist'),out=join(app,'test-results/controls');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const measure=process.argv.includes('--measure'),errors=[],found={};
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
/** Every frame: time, the body's place, the keys the game holds. Every key up: time and place at that moment. */
const watch=()=>{const L=window.__trail=[],b=()=>window.__kitTest?.rb.current?.translation();
 const raf=t=>{const p=b();if(p)L.push([performance.now(),p.x,p.z]);requestAnimationFrame(raf)};requestAnimationFrame(raf);
 window.__marks=[];for(const e of['keyup','blur','pointerup'])window.addEventListener(e,()=>{const p=b();if(p)window.__marks.push([performance.now(),p.x,p.z])},true)};
async function size(name,viewport,touch){
 const c=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errors.push(name+': '+e.message));
 await c.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));await p.addInitScript(watch);
 await p.goto(base+'/worlds/living-earth?kittest');await p.waitForFunction(()=>window.__lemuriaMenu&&document.querySelector('main.earth[data-playing]'),null,{timeout:60000});
 const intro=p.getByTestId('tale-intro');if(await intro.count()){await p.getByRole('option', {name: 'Skip the prologue'}).click();await intro.waitFor({state:'detached'})}
 await p.waitForFunction(()=>{const s=window.__livingEarth;return s?.arrived&&s.kit&&s.grounded&&!s.carried},null,{timeout:40000}).catch(()=>console.log(name+': the physics walker never took over; measuring the land walker'));
 const last=()=>p.evaluate(()=>{const m=window.__marks.at(-1),L=window.__trail.filter(q=>q[0]>=m[0]),e=L.at(-1);let path=0,q=m;for(const n of L){path+=Math.hypot(n[1]-q[1],n[2]-q[2]);q=n}const rest=L.find((n,i)=>L.slice(i).every(o=>Math.hypot(o[1]-e[1],o[2]-e[2])<.01));return{metres:+path.toFixed(3),ms:Math.round((rest??e)[0]-m[0]),carried:window.__livingEarth.carried,fps:Math.round(window.__livingEarth.fps),speed:window.__livingEarth.speed}});
 const say=(k,v)=>{found[name+' '+k]=v;console.log(name,k,JSON.stringify(v))};
 const turnBack=async()=>{// face the other way, so every run uses the same open ground
  if(touch)return;const y=viewport.height*.4;await p.mouse.move(150,y);await p.mouse.down();await p.mouse.move(150+357,y,{steps:4});await p.mouse.move(150+714,y,{steps:4});await p.mouse.up();await p.waitForTimeout(300)};
 if(touch){const s=await p.getByLabel('Move stick').boundingBox(),cdp=await c.newCDPSession(p),x=s.x+s.width/2,y=s.y+s.height/2,send=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:y-dy}]});
  await send('touchStart',0);await send('touchMove',s.height*.36);await p.waitForTimeout(1300);await send('touchEnd');await p.waitForTimeout(1200);say('stick let go',await last());
 }else{
  for(const [k,keys]of[['jog',['KeyW']],['sprint',['ShiftLeft','KeyW']],['jog again',['KeyW']]]){for(const q of keys)await p.keyboard.down(q);await p.waitForTimeout(1300);for(const q of [...keys].reverse()){await p.keyboard.up(q)}
   await p.evaluate(()=>{if(window.__marks.length>1&&window.__marks.at(-1)[0]-window.__marks.at(-2)[0]<60)window.__marks.pop()});await p.waitForTimeout(1200);say(k,await last());await turnBack()}
  // Shift let go while still walking: back to a jog.
  await p.keyboard.down('ShiftLeft');await p.keyboard.down('KeyW');await p.waitForTimeout(900);await p.keyboard.up('ShiftLeft');await p.waitForTimeout(700);
  const v=await p.evaluate(()=>{const L=window.__trail.slice(-12);return Math.hypot(L.at(-1)[1]-L[0][1],L.at(-1)[2]-L[0][2])/(L.at(-1)[0]-L[0][0])*1000});say('speed after Shift is let go',+v.toFixed(2));
  await p.keyboard.up('KeyW');await turnBack();
  // The key is held while something takes the focus: nobody walks on, not during it and not after it.
  const creep=async(k,take,back)=>{await p.keyboard.down('KeyW');await p.waitForTimeout(700);await take();await p.waitForTimeout(500);const a=await p.evaluate(()=>window.__trail.at(-1));await p.waitForTimeout(700);const b=await p.evaluate(()=>window.__trail.at(-1));await p.keyboard.up('KeyW');await back();await p.waitForTimeout(700);const d=await p.evaluate(()=>window.__trail.at(-1));say(k,{during:+Math.hypot(b[1]-a[1],b[2]-a[2]).toFixed(3),after:+Math.hypot(d[1]-b[1],d[2]-b[2]).toFixed(3)});await turnBack()};
  await creep('menu open',()=>p.evaluate(()=>window.__lemuriaMenu.show('map','places')),()=>p.evaluate(()=>window.__lemuriaMenu.show('hud')));
  await creep('window lost focus',()=>p.evaluate(()=>window.dispatchEvent(new Event('blur'))),()=>p.evaluate(()=>window.dispatchEvent(new Event('focus'))));
  await creep('typing in a field',()=>p.evaluate(()=>{const i=document.createElement('input');i.id='chat';document.body.append(i);i.focus()}),()=>p.evaluate(()=>document.querySelector('#chat').remove()));
 }
 await p.screenshot({path:join(out,'stop-'+name+'.png')});await c.close();
}
try{await size('computer',{width:1280,height:720},false);await size('phone',{width:390,height:844},true)}finally{await browser.close();server.close()}
writeFileSync(join(out,'stop.json'),JSON.stringify(found,null,1));
if(!measure){
 for(const[k,v]of Object.entries(found)){
  if(/jog|stick/.test(k)){assert.ok(v.speed<.05,k+': still moving');assert.ok(v.metres<=.25,`${k}: ${v.metres} m after letting go`)}
  if(/sprint/.test(k))assert.ok(v.metres<=.5,`${k}: ${v.metres} m after letting go`);
  if(/Shift/.test(k))assert.ok(v<5.5,k+': '+v+' m/s');
  if(v.during!==undefined)assert.ok(v.during<.05&&v.after<.05,`${k}: ${v.during} m during, ${v.after} m after`);
 }
 assert.deepEqual(errors,[]);console.log('ok: the player stops');
}
