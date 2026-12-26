// Animals in Living Earth, as a player meets them: E Greet, E Ride, walk, trot, gallop, stop, E Get off. Read every drawn frame
// from the horse, the body and the camera, so a jump of the view or a slide after letting go shows as a number.
// Usage (after `npm run assets && npm run build`): node scripts/ride-check.mjs [computer|phone]
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app=fileURLToPath(new URL('..',import.meta.url)),dist=join(app,'dist'),out=join(app,'test-results/controls');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port,errors=[],found={},only=process.argv[2];
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
/** Every frame: time, body, horse, camera and where it looks. */
const watch=()=>{const L=window.__ride=[];const raf=()=>{const k=window.__kitTest,s=k?.sim.current;if(s?.pose){const b=s.walker.body,e=k.camera.position,q=k.camera.matrixWorld.elements,h=s.ride;L.push({t:performance.now(),x:b.x,y:b.y,z:b.z,ex:e.x,ey:e.y,ez:e.z,yaw:Math.atan2(-q[8],-q[10]),up:Math.asin(-q[9]),r:h?1:0,hx:h?.x,hz:h?.z,v:h?.v??0,k:h?.t??0})}requestAnimationFrame(raf)};requestAnimationFrame(raf)};
async function size(name,viewport,touch){
 const c=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errors.push(name+': '+e.message));
 await c.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));await p.addInitScript(watch);
 await p.goto(base+'/worlds/living-earth?kittest');await p.waitForFunction(()=>window.__lemuriaMenu&&document.querySelector('main.earth[data-playing]'),null,{timeout:60000});
 const intro=p.getByTestId('tale-intro');if(await intro.count()){await p.getByRole('option', {name: 'Skip the prologue'}).click();await intro.waitFor({state:'detached'})}
 await p.waitForFunction(()=>window.__livingEarth?.arrived&&window.__life?.state()==='ready',null,{timeout:90000});
 const say=(k,v)=>{found[name+' '+k]=v;console.log(name,k,JSON.stringify(v))},shot=k=>p.screenshot({path:join(out,`ride-${name}-${k}.png`)}),wait=ms=>p.waitForTimeout(ms);
 const beast=s=>p.evaluate(s=>window.__life.sample().find(a=>a.species===s),s);
 /** Stands the player two steps from the animal's left side, looking at it. */
 const meet=async s=>{if(!await beast(s))return false;await p.evaluate(([s,o])=>window.__life.put(s,o.x+6*['cow','goat','dog','donkey','horse'].indexOf(s),o.z),[s,spot]);await wait(150);const a=await beast(s);await p.evaluate(({a,d})=>{const s=window.__kitTest.sim.current,x=a.x+Math.cos(a.yaw)*d,z=a.z-Math.sin(a.yaw)*d,face=Math.atan2(a.x-x,a.z-z);s.yaw=face+Math.PI;s.pitch=-.12;s.goto={x,z,yaw:face};s.arrived=false},{a,d:s==='horse'||s==='cow'?1.7:1.3});
  await p.waitForFunction(()=>window.__livingEarth.arrived,null,{timeout:20000});return true};
 const press=async()=>touch?ui.use(p):p.keyboard.press('KeyE'),since=()=>p.evaluate(()=>window.__ride.length),from=i=>p.evaluate(i=>window.__ride.slice(i),i);
 /** The largest step of the camera from one frame to the next, against the body, per 60th of a second. */
 const calm=L=>{let move=0,turn=0;for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],k=Math.max(1,(b.t-a.t)/16.7);move=Math.max(move,Math.hypot(b.ex-a.ex-(b.x-a.x),b.ey-a.ey-(b.y-a.y),b.ez-a.ez-(b.z-a.z))/k);turn=Math.max(turn,Math.abs(Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))),Math.abs(b.up-a.up))}return{'camera m a frame':+move.toFixed(3),'turn degrees a frame':+(turn*57.3).toFixed(2)}};
 const fps=L=>Math.round((L.length-1)/(L.at(-1).t-L[0].t)*1000);

 /** Open ground near the start, clear of beds, sites and buildings. */
 const spot=await p.evaluate(()=>{const s=window.__kitTest.sim.current,b=s.walker.body;let best=null,most=-1;for(let a=0;a<6.28;a+=.4)for(const d of[10,20,30]){const x=b.x+Math.sin(a)*d,z=b.z+Math.cos(a)*d;let room=0;for(let q=0;q<6.28;q+=.4)for(let r=2;r<26;r+=3){if(!s.roam(x+Math.sin(q)*r,z+Math.cos(q)*r))break;room++}if(room>most){most=room;best={x,z}}}return best});
 for(const s of touch?['cow']:['dog','cow','goat','donkey']){let ok=false;if(!await beast(s))continue;// a light picture has fewer kinds
  for(let i=0;i<4&&!ok;i++){if(!await meet(s))break;ok=await ui.offered(p,new RegExp('Greet.*'+s),2500).then(()=>true,()=>false)}
  assert.ok(ok,s+': no Greet offered, only "'+await ui.offer(p)+'"');await press();await wait(3800);const a=await beast(s),b=await p.evaluate(()=>window.__livingEarth),off=Math.atan2(b.x-a.x,b.z-a.z)-a.yaw;
  say('greet '+s,{offer:await ui.offer(p),'degrees off the player':Math.round(Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))*57.3),clip:a.clip,state:a.state});if(s==='cow')await shot('greet')}

 // Forward is where the view looks, from behind and through the player's eyes.
 if(!touch)for(const v of[0,2]){await ui.view(p,v);await wait(900);const i=await since();await p.keyboard.down('KeyW');await wait(700);await p.keyboard.up('KeyW');await wait(300);const L=await from(i),a=L[0],b=L.at(-1),off=Math.atan2(b.x-a.x,b.z-a.z)-b.yaw;say('forward against the view, '+(v?'eyes':'behind'),{degrees:Math.round(Math.abs(Math.atan2(Math.sin(off),Math.cos(off)))*57.3)})}
 if(!touch){await ui.view(p,0);await wait(600)}
 let got=false;for(let i=0;i<5&&!got;i++){await meet('horse');got=await ui.offered(p,/Ride/,2500).then(()=>true,()=>false)}assert.ok(got,'no Ride offered, only "'+await ui.offer(p)+'"');await shot('before');
 const still=await since();await wait(900);const onFoot=fps(await from(still));let i=await since();await press();await wait(1100);say('getting on',{...calm(await from(i)),offer:await ui.offer(p)});await shot('saddle');
 const cdp=touch&&await c.newCDPSession(p);let hold,drop;
 if(touch){const s=await p.getByLabel('Move stick').boundingBox(),x=s.x+s.width/2,y=s.y+s.height/2,send=(type,dy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:y-dy}]});hold=async g=>{await send('touchStart',0);await send('touchMove',s.height*(g==='walk'?.17:g==='trot'?.36:.5))};drop=()=>send('touchEnd')}
 else{const extra={walk:'KeyV',gallop:'ShiftLeft'};let now;hold=async g=>{now=g;if(extra[g])await p.keyboard.down(extra[g]);await p.keyboard.down('KeyW')};drop=async()=>{await p.keyboard.up('KeyW');if(extra[now])await p.keyboard.up(extra[now])}}
 const flat=(await p.evaluate(()=>window.__life.hooves())).map(v=>+v.toFixed(3));
 // open ground first: look where there is most room
 await p.evaluate(()=>{const s=window.__kitTest.sim.current,b=s.walker.body;let best=0,yaw=0;for(let a=0;a<6.28;a+=.2){let d=0;while(d<70&&s.roam(b.x-Math.sin(a)*d,b.z-Math.cos(a)*d))d+=1;if(d>best){best=d;yaw=a}}s.yaw=yaw});await wait(400);
 for(const[g,ms]of[['walk',2500],['trot',2200],['gallop',2600]]){i=await since();await hold(g);await wait(ms);const clip=(await beast('horse')).clip;if(g!=='walk')await shot(g);const L=await from(i),e=L.at(-1);await drop();const j=await since();await wait(1500);const M=await from(j),z=M.at(-1);
  say(g,{'m/s':+e.v.toFixed(2),clip,...calm(L.slice(5)),fps:fps(L),'metres after letting go':+Math.hypot(z.hx-M[0].hx,z.hz-M[0].hz).toFixed(2),'still moving':+z.v.toFixed(2)})}
 say('frames a second on foot beside the horse',onFoot);
 if(!touch){// seen from the side, then turning round without touching the mouse: the view stays where the player put it
  await p.evaluate(()=>{const s=window.__kitTest.sim.current;s.yaw=s.ride.yaw+Math.PI/2+.35;s.pitch=-.05});await wait(900);await shot('side');await p.keyboard.down('KeyA');await wait(1500);await shot('side-trot');i=await since();await wait(500);await p.keyboard.up('KeyA');const L=await from(i);say('view turned by itself, degrees',+(Math.abs(L.at(-1).yaw-L[0].yaw)*57.3).toFixed(2));await wait(900)}
 // The menu opens in a gallop: the horse stands behind it and after it.
 if(!touch){await p.evaluate(()=>{const s=window.__kitTest.sim.current;s.yaw=s.ride.yaw+Math.PI});await p.keyboard.down('ShiftLeft');await p.keyboard.down('KeyW');await wait(900);await p.evaluate(()=>window.__lemuriaMenu.show('map','places'));await wait(300);const at=()=>p.evaluate(()=>{const r=window.__kitTest.sim.current.ride;return[r.x,r.z]}),a=await at();await wait(700);const b=await at();await p.keyboard.up('KeyW');await p.keyboard.up('ShiftLeft');await p.evaluate(()=>window.__lemuriaMenu.show('hud'));await wait(700);const d=await at();say('menu opened while riding',{'metres behind it':+Math.hypot(b[0]-a[0],b[1]-a[1]).toFixed(2),'metres after it':+Math.hypot(d[0]-b[0],d[1]-b[1]).toFixed(2)});
  await ui.view(p,2);await wait(900);await shot('eyes');await ui.view(p,0);await wait(600)}
 // On a slope: all it stands on is the ground.
 await p.evaluate(()=>{const s=window.__kitTest.sim.current,r=s.ride,g=window.__life.ground;let best=null,most=0;for(let a=0;a<6.28;a+=.15)for(let d=5;d<120;d+=5){const x=r.x+Math.sin(a)*d,z=r.z+Math.cos(a)*d;if(!s.roam(x,z)||!s.roam(x+1.5,z)||!s.roam(x-1.5,z)||!s.roam(x,z+1.5))continue;const e=Math.abs(g(x+1,z)-g(x-1,z))/2;if(e>most&&e<.45){most=e;best={x,z}}}window.__steep=most;if(best){r.x=best.x;r.z=best.z;r.yaw=Math.PI/2;s.yaw=Math.PI+.4}});
 await wait(1500);say('on a slope',{rise:+(await p.evaluate(()=>window.__steep)).toFixed(2),'hooves above the ground, m':(await p.evaluate(()=>window.__life.hooves())).map(v=>+v.toFixed(3)),'on the flat':flat});await shot('slope');
 const h=await p.evaluate(()=>{const r=window.__kitTest.sim.current.ride;return{x:r.x,z:r.z}});i=await since();await press();await p.waitForFunction(()=>!window.__kitTest.sim.current.ride,null,{timeout:6000});await wait(500);const e=(await from(i)).at(-1);say('getting off',{...calm(await from(i)),'metres from the horse':+Math.hypot(e.x-h.x,e.z-h.z).toFixed(2)});
 await wait(1500);const a=await beast('horse');say('the horse waits',{moved:+Math.hypot(a.x-h.x,a.z-h.z).toFixed(2),offer:await ui.offer(p)});await shot('off');
 await c.close();
}
try{if(only!=='phone')await size('computer',{width:1280,height:720},false);if(only!=='computer')await size('phone',{width:390,height:844},true)}finally{await browser.close();server.close()}
writeFileSync(join(out,'ride.json'),JSON.stringify(found,null,1));
for(const[k,v]of Object.entries(found)){
 if(/ (walk|trot|gallop)$/.test(k)){assert.ok(v['still moving']===0,k+': still moving');assert.ok(v['metres after letting go']<(/gallop/.test(k)?5:1.2),k+': '+v['metres after letting go']+' m after letting go')}
 if(v['camera m a frame']!==undefined){assert.ok(v['camera m a frame']<.35,k+': the camera jumped '+v['camera m a frame']+' m');assert.ok(v['turn degrees a frame']<3,k+': the view jerked '+v['turn degrees a frame']+' degrees')}
 if(/greet/.test(k))assert.ok(v['degrees off the player']<20,k+': it does not look at the player');
 if(/by itself/.test(k))assert.ok(v<1,k+': '+v);if(/menu/.test(k))assert.ok(v['metres behind it']<.05&&v['metres after it']<.05,k+': it ran on');if(/slope/.test(k))v['hooves above the ground, m'].forEach((h,i)=>assert.ok(Math.abs(h-v['on the flat'][i])<.12,`${k}: a hoof stands ${h} m off the ground`));if(/forward against/.test(k))assert.ok(v.degrees<6,k+': '+v.degrees+' degrees');if(/waits/.test(k))assert.ok(v.moved<.6,k+': it walked off');if(/getting off/.test(k))assert.ok(v['metres from the horse']<2,k);
}
assert.deepEqual(errors,[]);console.log('ok: animals can be greeted and the horse ridden');
