// Do the smaller walking worlds feel like one game? Forward goes where the view looks, the view turns only by hand, and a
// key that is let go stops the body. The camera is read from what is really drawn, the body from the drawn character.
// Usage (after `npm run assets && npm run build`): node scripts/walk-check.mjs [world ...] [--phone] [--measure] [--dist=folder]
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const args=process.argv.slice(2),flag=n=>args.find(a=>a.startsWith('--'+n)),phone=!!flag('phone'),measure=!!flag('measure');
const app=fileURLToPath(new URL('..',import.meta.url)),dist=resolve(flag('dist')?.split('=')[1]??join(app,'dist')),out=join(app,'test-results/controls');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),deg=a=>+(Math.abs(wrap(a))*180/Math.PI).toFixed(1),sleep=ms=>new Promise(k=>setTimeout(k,ms));
/** Every frame: time, body x and z, camera heading (0 looks north), camera place. */
const watch=()=>{
 localStorage.setItem('lemuria-look-v1','feminine');const seen=new Map();
 // three.js tells its developer tools about every renderer: from there the camera of each picture can be read.
 window.__THREE_DEVTOOLS__=new EventTarget();window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:r})=>{if(!r.isWebGLRenderer&&!r.domElement)return;const draw=r.render;r.render=function(scene,camera){if(camera.isPerspectiveCamera&&!r.getRenderTarget?.())seen.set(r.domElement,camera);return draw.call(this,scene,camera)}});
 const L=window.__trail=[];const raf=()=>{const c=document.querySelector('canvas[data-rendered-x]'),m=c&&seen.get(c)?.matrixWorld.elements;
  if(m)L.push([performance.now(),+c.dataset.renderedX,+c.dataset.renderedZ,Math.atan2(m[8],m[10]),m[12],m[13],m[14]]);requestAnimationFrame(raf)};requestAnimationFrame(raf)};
const worlds={
 village:{path:'/sanctuary',stick:'Move stick'},
 'village from above':{path:'/sanctuary',view:2,stick:null,back:360},
 courtyard:{path:'/portal?depth=world',pad:'.world-hud-movement button'},
 'seven worlds':{path:'/worlds?world=living-gardens',pad:'.gallery-pad button'},
 'future earth':{path:'/worlds/future-earth?region=europe',pad:'.world-hud-movement button'},
 builder:{path:'/world-builder?template=garden&mode=walk',menu:false,focus:'[aria-label="World movement area"]',pad:'.draft-pad button',turn:300,back:0},
};
const chosen=args.filter(a=>!a.startsWith('--')),faults=[],errors=[];
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
async function visit(name,w){
 const viewport=phone?{width:390,height:844}:{width:1280,height:720},c=await browser.newContext({viewport,hasTouch:phone,isMobile:phone,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errors.push(name+': '+e.message));
 await c.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));await p.addInitScript(watch);await p.goto(base+w.path);
 if(w.menu!==false){await ui.ready(p);await ui.walking(p).catch(()=>ui.walk(p))}await w.open?.(p);
 await p.waitForFunction(()=>window.__trail.length>30,null,{timeout:60000});await sleep(1000);
 // Loading hitches are not what is measured here: wait for a calm second.
 await p.waitForFunction(()=>{const L=window.__trail.slice(-60);return L.length===60&&L.at(-1)[0]-L[0][0]<1300&&L.every((q,i)=>!i||q[0]-L[i-1][0]<50)},null,{timeout:15000}).catch(()=>console.log(name+': the picture never got calm'));if(w.view!==undefined){await ui.view(p,w.view);await sleep(1500)}
 if(w.focus){await p.locator(w.focus).evaluate(e=>{e.scrollIntoView({block:'center'});e.focus({preventScroll:true})})}
 const now=()=>p.evaluate(()=>performance.now()),cdp=await c.newCDPSession(p),box=await p.locator('canvas[data-rendered-x]').first().boundingBox(),mid={x:box.x+box.width/2,y:Math.max(box.y,0)+Math.min(box.height,viewport.height)*.35};
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
 const hold=async(ms,fast)=>{
  if(!phone){if(fast)await p.keyboard.down('Shift');await p.keyboard.down('w');await sleep(ms);const t=await now();await p.keyboard.up('w');if(fast)await p.keyboard.up('Shift');return t}
  const b=await(w.pad?p.locator(w.pad).first():p.getByRole('group',{name:w.stick})).boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;await touch('touchStart',x,y);if(w.stick)await touch('touchMove',x,y-b.height*.45);await sleep(ms);const t=await now();await touch('touchEnd');return t};
 const drag=async dx=>{if(phone){await touch('touchStart',mid.x,mid.y);for(const k of[.25,.5,.75,1])await touch('touchMove',mid.x+dx*k,mid.y);await touch('touchEnd')}else{await p.mouse.move(mid.x,mid.y);await p.mouse.down();await p.mouse.move(mid.x+dx,mid.y,{steps:8});await p.mouse.up()}await sleep(700)};
 const go=async(ms,fast)=>{const t0=await now(),t1=await hold(ms,fast);await sleep(1100);return p.evaluate(([t0,t1])=>{
  const w=a=>Math.atan2(Math.sin(a),Math.cos(a)),L=window.__trail.filter(q=>q[0]>=t0),up=L.findIndex(q=>q[0]>=t1),a=L[0],b=L[up],e=L.at(-1);let turned=0,cam=0,late=0;
  for(let i=1;i<L.length;i++){turned=Math.max(turned,Math.abs(w(L[i][3]-a[3])));const dt=L[i][0]-L[i-1][0];if(dt<40)cam=Math.max(cam,Math.hypot(L[i][4]-L[i-1][4],L[i][5]-L[i-1][5],L[i][6]-L[i-1][6]))}
  const rest=L.slice(up).findIndex(q=>Math.hypot(q[1]-e[1],q[2]-e[2])<.01),far=Math.hypot(b[1]-a[1],b[2]-a[2]),begun=L.findIndex(q=>Math.hypot(q[1]-a[1],q[2]-a[2])>.02),c=L[Math.max(0,up-30)],steps=L.slice(1).map((q,i)=>q[0]-L[i][0]).sort((x,y)=>x-y);
  return{far,dir:Math.atan2(a[1]-b[1],a[2]-b[2]),yaw:a[3],turned,cam,after:Math.hypot(e[1]-b[1],e[2]-b[2]),afterMs:L[up+Math.max(0,rest)][0]-t1,begun:begun<0?null:L[begun][0]-t0,speed:Math.hypot(b[1]-c[1],b[2]-c[2])/(b[0]-c[0])*1000,frame:steps[steps.length>>1],slow:steps[Math.floor(steps.length*.95)]}},[t0,t1])};
 const tell=(k,r)=>{const o={'forward off the view °':r.far>.15?deg(r.dir-r.yaw):'did not walk','view turned by itself °':deg(r.turned),'m/s':+r.speed.toFixed(2),'after letting go m':+r.after.toFixed(2),ms:Math.round(r.afterMs),'starts after ms':r.begun&&Math.round(r.begun),'camera m/frame':+r.cam.toFixed(3),'frame ms':+r.frame.toFixed(1),'slowest 5% ms':+r.slow.toFixed(1)};console.log(name,k,JSON.stringify(o));
  if(!(o['forward off the view °']<=(phone&&w.stick?6:3)))faults.push(`${name} ${k}: forward ${o['forward off the view °']}`);if(deg(r.turned)>1)faults.push(`${name} ${k}: the view turned ${deg(r.turned)}° by itself`);if(r.after>(k==='run'?.4:phone?.25:.2))faults.push(`${name} ${k}: ${o['after letting go m']} m after letting go`)};
 tell('walk',await go(700));const y0=await p.evaluate(()=>window.__trail.at(-1)[3]);{const by=w.turn??-300;if(phone){await drag(by/2);await drag(by/2)}else await drag(by)}const y1=await p.evaluate(()=>window.__trail.at(-1)[3]);
 console.log(name,'a drag turns the view',deg(y1-y0)+'°');if(deg(y1-y0)<10)faults.push(name+': a drag does not turn the view');
 tell('walk after looking left or right',await go(700));
 if(!phone){await drag(w.back??640);tell('run',await go(900,true))}// back over the ground just walked
 await p.screenshot({path:join(out,'walk-'+name.replaceAll(' ','-')+(phone?'-phone':'')+'.png')});await c.close();
}
try{for(const[name,w]of Object.entries(worlds)){if(chosen.length&&!chosen.includes(name)||phone&&!w.pad&&!w.stick)continue;await visit(name,w).catch(e=>faults.push(name+': '+e.message.split('\n')[0]))}}finally{await browser.close();server.close()}
faults.push(...errors);if(faults.length){console.log(faults.map(f=>'fault: '+f).join('\n'));if(!measure)process.exitCode=1}else console.log('ok: '+(phone?'by touch':'by keys and mouse')+', forward is where the view looks and the player stops');
