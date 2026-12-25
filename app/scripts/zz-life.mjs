// Probe for kit/Life.tsx and kit/Sound.tsx: villagers and animals on the navmesh (feet vs ground), and the sound engine.
import {createServer} from 'node:http';import {existsSync,readFileSync,statSync} from 'node:fs';import {extname,join,normalize,sep} from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';import * as ui from './menu-kit.mjs';
const dist=join(fileURLToPath(new URL('..',import.meta.url)),'dist'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.ogg':'audio/ogg'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const p=await (await browser.newContext({viewport:{width:1280,height:720}})).newPage();
p.on('pageerror',e=>console.log('pageerror',e.message));p.on('console',m=>{if(/Life|Sound|navmesh/.test(m.text()))console.log('console',m.type(),m.text())});
p.on('response',r=>{if(/\/assets\/(life|sound)\//.test(r.url()))console.log('asset',r.status(),r.url().replace(base,''))});
await p.goto(base+'/worlds/living-earth'+(process.env.Q??''));
await ui.ready(p);await p.locator('main.earth[data-playing]').waitFor({state:'attached',timeout:90000});
// A first game begins by itself, on the story's prologue: a sheet that holds the keys.
if(await p.getByTestId('tale-intro').count())await p.getByRole('option', {name: 'Skip the prologue'}).click();
await p.waitForFunction(()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=10,null,{timeout:120000});
console.log('player',await p.evaluate(()=>({x:window.__livingEarth.x,z:window.__livingEarth.z})));
await p.waitForFunction(()=>window.__life?.state()==='ready'||window.__life?.state()==='failed',null,{timeout:240000});
console.log('life',await p.evaluate(()=>({state:window.__life.state(),nav:window.__life.nav()})));
{const f=()=>p.evaluate(()=>window.__livingEarth.frames),a=await f(),t=Date.now();await p.waitForTimeout(4000);console.log('frame ms near the village (life on)',((Date.now()-t)/Math.max(1,(await f())-a)).toFixed(1))}
// Floating check: every body's feet against the terrain, sampled over 20 s
let worst=0,n=0;const lo={};const seen=new Set();
for(let i=0;i<40;i++){const s=await p.evaluate(()=>window.__life.sample());for(const a of s){if(!a.visible)continue;worst=Math.max(worst,Math.abs(a.y-a.ground));{const f=a.feet-a.ground,k=a.kind;(lo[k]??=[]).push(f)}n++;seen.add(a.kind+':'+a.state+':'+a.clip)}await p.waitForTimeout(500)}
console.log('root vs ground: worst',worst.toFixed(4),'m; lowest foot bone above ground (min/median/max):',JSON.stringify(Object.fromEntries(Object.entries(lo).map(([k,v])=>{v.sort((a,b)=>a-b);return[k,[v[0],v[v.length>>1],v[v.length-1]].map(x=>+x.toFixed(3))]}))),'over',n,'samples; states',[...seen].join(' | '));
console.log('agents',JSON.stringify(await p.evaluate(()=>window.__life.sample().map(a=>({k:a.kind,x:+a.x.toFixed(1),z:+a.z.toFixed(1),s:a.state,c:a.clip})))));
// Sound: a gesture starts it; then emit the walker's events from the page (the feel branch wires the walker)
await p.mouse.click(640,360);await p.waitForTimeout(2500);
const before=await p.evaluate(()=>({state:window.__lifeSound?.state(),buffers:window.__lifeSound?.buffers(),played:{...window.__lifeSound?.played}}));console.log('sound',JSON.stringify(before));
await p.evaluate(async()=>{const S=window.__lifeSound,w=window.__livingEarth,sl=ms=>new Promise(r=>setTimeout(r,ms));
 for(let i=0;i<8;i++){S.emit({type:'step',x:w.x,y:w.y,z:w.z,speed:4.4,foot:i%2});await sl(380)}
 for(let i=0;i<4;i++){S.emit({type:'step',x:0,y:0,z:30,speed:2.2,foot:i%2});await sl(500)}// on the visitor centre's pad: paved
 S.emit({type:'jump',x:w.x,y:w.y,z:w.z});await sl(500);S.emit({type:'land',x:w.x,y:w.y,z:w.z,impact:4});await sl(600);S.emit({type:'land',x:w.x,y:w.y,z:w.z,impact:12});await sl(1500)});
const st=await p.evaluate(()=>window.__lifeSound&&{state:window.__lifeSound.state(),played:{...window.__lifeSound.played}});console.log('sound after',JSON.stringify(st));
if(process.env.SHOTS){
 const near=kind=>p.evaluate(k=>{const w=window.__livingEarth;let best=-1,d=1e9;window.__life.sample().forEach((a,i)=>{const e=Math.hypot(a.x-w.x,a.z-w.z);if(a.kind===k&&e<d){d=e;best=i}});return{i:best,d}},kind);
 const face=async i=>{for(let k=0;k<10;k++){const s=await p.evaluate(i=>window.__life.screen(i),i);if(!s)return;const off=s.z>1?600:s.x*640;if(Math.abs(off)<60)return;await p.mouse.move(640,400);await p.mouse.down();await p.mouse.move(640+Math.max(-300,Math.min(300,off*.5)),400,{steps:6});await p.mouse.up();await p.waitForTimeout(250)}};
 for(const kind of ['human','animal']){
  for(let k=0;k<6;k++){const t=await near(kind);if(t.d<9)break;await face(t.i);await p.keyboard.down('KeyW');await p.waitForTimeout(Math.min(2500,(t.d-7)/4.4*1000));await p.keyboard.up('KeyW');await p.waitForTimeout(300)}
  const t=await near(kind);await face(t.i);console.log('shooting',kind,'at',t.d.toFixed(1),'m',JSON.stringify((await p.evaluate(()=>window.__life.sample()))[t.i]));
  for(let i=0;i<4;i++){await p.screenshot({path:`test-results/life-${process.env.SHOTS}-${kind}-${i}.png`});await p.waitForTimeout(800)}
 }
}
if(process.env.HOLD)await p.waitForTimeout(+process.env.HOLD);
await browser.close();server.close();
