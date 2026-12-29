// Jump and Run by thumb in the lands walked from the game screen: the buttons stand there, the feet leave the ground and come back
// to it, running is faster than walking, and a stick that is let go stops the body. The feet are read from the figure that is drawn.
// Usage (after `npm run assets && npm run build`): node scripts/thumbs-check.mjs [village courtyard black-mountain]
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app=fileURLToPath(new URL('..',import.meta.url)),dist=join(app,'dist'),out=join(app,'test-results/browser');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.webp':'image/webp','.wasm':'application/wasm'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port,sleep=ms=>new Promise(k=>setTimeout(k,ms));
const worlds={village:'/sanctuary/village',courtyard:'/portal?depth=world','black-mountain':'/worlds/black-mountain'};
/** Every picture: time, body x and z, the lower foot above the zero of the land. */
const watch=()=>{
 localStorage.setItem('lemuria-look-v1','feminine');const seen=new Map();window.__THREE_DEVTOOLS__=new EventTarget();
 window.__THREE_DEVTOOLS__.addEventListener('observe',({detail:r})=>{if(!r.isWebGLRenderer&&!r.domElement)return;const draw=r.render;r.render=function(scene,camera){if(camera.isPerspectiveCamera&&!r.getRenderTarget?.())seen.set(r.domElement,scene);return draw.call(this,scene,camera)}});
 const L=window.__trail=[];const raf=()=>{const c=document.querySelector('canvas[data-rendered-x]'),scene=c&&seen.get(c);
  if(scene){const feet=[];scene.traverse(o=>{if(o.isBone&&/foot$/i.test(o.name))feet.push(o.matrixWorld.elements[13])});window.__feet=feet.length;if(feet.length)L.push({t:performance.now(),x:+c.dataset.renderedX,z:+c.dataset.renderedZ,foot:Math.min(...feet)})}
  requestAnimationFrame(raf)};requestAnimationFrame(raf)};
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),faults=[];
async function visit(name){
 const c=await browser.newContext({viewport:{width:390,height:664},hasTouch:true,isMobile:true,serviceWorkers:'block'}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await c.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));await p.addInitScript(watch);await p.goto(base+worlds[name]);
 await ui.ready(p);await ui.walking(p).catch(()=>ui.walk(p));await p.waitForFunction(()=>window.__trail.length>30,null,{timeout:120000});await sleep(2500);
 const say=(k,v)=>console.log(name,k,typeof v==='string'?v:JSON.stringify(v)),shot=k=>p.screenshot({path:join(out,`thumbs-${name}-${k}.png`)}),now=()=>p.evaluate(()=>window.__trail.length),from=i=>p.evaluate(i=>window.__trail.slice(i),i);
 await shot('stand');const thumbs=p.locator('.nm-menu .thumbs button:visible'),names=await thumbs.evaluateAll(l=>l.map(b=>b.dataset.thumb));say('buttons',names);
 assert.ok(names.includes('jump')&&names.includes('run'),name+': no Jump and Run for the thumb');
 const cdp=await c.newCDPSession(p),mid=b=>({x:b.x+b.width/2,y:b.y+b.height/2}),box=async id=>p.locator(`.nm-menu .thumbs [data-thumb=${id}]`).boundingBox(),ring=await p.getByLabel('Move stick',{exact:true}).boundingBox(),s=mid(ring);
 for(const id of['jump','run']){const b=await box(id),top=await p.evaluate(({x,y})=>{let e=document.elementFromPoint(x,y);while(e?.shadowRoot)e=e.shadowRoot.elementFromPoint(x,y);return e?.closest('[data-thumb]')?.dataset.thumb??e?.className??''},mid(b));
  assert.ok(b.width>=44&&b.height>=44&&b.x>=0&&b.x+b.width<=390&&b.y+b.height<=664,name+' '+id+': too small or off the screen');assert.equal(top,id,name+' '+id+': covered');assert.ok(b.x>=ring.x+ring.width||b.y+b.height<=ring.y,name+' '+id+': over the stick')}
 let stick=null;const send=(type,l)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:l});
 /** The left thumb: how far up the stick is pushed, 0 lets go. */
 const push=async far=>{if(!far){stick=null;return send('touchEnd',[])}if(!stick)await send('touchStart',[{...s,id:1}]);stick=name==='courtyard'?{x:s.x+ring.width*far,y:s.y,id:1}/* the temple stands in front of its start, the basin behind */:{x:s.x,y:s.y-ring.height*far,id:1};return send('touchMove',[stick])};
 /** The right thumb, while the left one stays where it is. */
 const tap=async id=>{const b={...mid(await box(id)),id:2};await send('touchStart',stick?[stick,b]:[b]);await sleep(70);await send('touchEnd',stick?[b]:[])};
 /** The best quarter of a second, m/s: brushing past a post is not slow walking. */
 const pace=L=>Math.max(0,...L.map((a,i)=>{const b=L.slice(i).find(q=>q.t-a.t>=250);return b?Math.hypot(b.x-a.x,b.z-a.z)/(b.t-a.t)*1000:0})),lit=()=>p.locator('.nm-menu .thumbs [data-thumb=run]').getAttribute('aria-pressed');
 /** The feet of someone standing here: the land is not flat everywhere. */
 const rest=async()=>{await sleep(900);const i=await now();await sleep(500);const L=await from(i);return{foot:Math.max(...L.map(q=>q.foot)),moved:Math.max(...L.map(q=>Math.hypot(q.x-L[0].x,q.z-L[0].z)))}};
 const ground=await rest();let i=await now();await tap('jump');await sleep(300);await shot('jump');await sleep(1000);let L=await from(i);const top=Math.max(...L.map(q=>q.foot))-ground.foot,after=await rest();
 say('jump, standing',{'highest, m':+top.toFixed(2),'feet before and after, m':[+ground.foot.toFixed(3),+after.foot.toFixed(3)],figures:await p.evaluate(()=>window.__feet/2)});
 assert.ok(top>.2,name+': the feet do not leave the ground');assert.ok(Math.abs(after.foot-ground.foot)<.03,name+': not back on the ground');
 await push(.2);await sleep(450);i=await now();await sleep(600);const walk=pace(await from(i));await tap('run');await sleep(350);assert.equal(await lit(),'true',name+': Run is not lit');i=await now();await sleep(900);const run=pace(await from(i));
 i=await now();await tap('jump');await sleep(700);L=await from(i);await push(0);const stop=await rest();await shot('stopped');await tap('run');await sleep(300);assert.equal(await lit(),'false',name+': Run stays lit');
 const high=Math.max(...L.map(q=>q.foot))-Math.min(ground.foot,stop.foot);
 say('walk, run, jump while running, stop',{'walk m/s':+walk.toFixed(2),'run m/s':+run.toFixed(2),'highest, m':+high.toFixed(2),'pace in the jump':+pace(L).toFixed(2),'moved after stopping, m':+stop.moved.toFixed(3),'feet, m':+stop.foot.toFixed(3)});
 assert.ok(walk>.3,name+': does not walk');assert.ok(run>walk*1.3,name+': Run is no faster');assert.ok(high>.2,name+': no jump while running');assert.ok(pace(L)>walk,name+': the jump stops the run');assert.ok(stop.moved<.02,name+': does not stop');
 assert.deepEqual(errors,[]);await c.close()}
const chosen=process.argv.slice(2);
for(const name of chosen.length?chosen:Object.keys(worlds))try{await visit(name);console.log(name,'ok')}catch(e){faults.push(name);console.log(name,'FAIL',e.message.split('\n')[0])}
await browser.close();server.close();if(faults.length)process.exitCode=1;
