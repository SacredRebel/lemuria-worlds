// Rim light (src/avatar-pack/rim.ts), before and after: the same places, the same moment, pictures and frame times on Low and High.
//   node scripts/rim-check.mjs --out <dir> [--dist <dir>] [--shots start,sun,keeper,village,evening,horse] [--levels low,high] [--sizes pc,phone] [--times 20]
// Pictures: one page, two pictures a sixtieth of a second apart, the edge at nothing and then as it is. Times: two pages, one without the patch at all
// (?rim=off), one with it, asked in turn for frames that are waited for to the last pixel, so whatever else the computer does hits both.
// Without a graphics card that is a software renderer: compare the times, do not quote them.
import {createServer} from 'node:http';import {existsSync,readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';import {extname,join,normalize,resolve,sep} from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]},app=fileURLToPath(new URL('..',import.meta.url)),roots=[resolve(arg('dist',join(app,'dist'))),resolve(app,'../assets/export')],out=resolve(arg('out','test-results/rim')),TIMES=Number(arg('times','20'));mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.ktx2':'image/ktx2','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=roots.map(d=>normalize(join(d,path))).find((f,i)=>f.startsWith(roots[i]+sep)&&existsSync(f)&&!statSync(f).isDirectory());if(!f){if(extname(path)){r.writeHead(404);r.end();return}f=join(roots[0],'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const SIZE={pc:{viewport:{width:1280,height:720}},phone:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}},KEY='lemuria:living-earth:v1:guest';
const SHOTS={
 // The Sanctuary: `at` is where the player stands and looks (x, z, yaw); the camera is the game's own, over the shoulder.
 start:{land:'city'},
 sun:{land:'city',at:[-9,14,-1.5]},
 keeper:{land:'city',door:'living-earth'},
 // Living Earth: eye and look are [x, metres above the ground, z], player is x, z, yaw. The horse stands `horse` metres from there.
 village:{eye:[-3.2,1.5,-12.2],look:[-6,1.05,-16.4],fov:35,hour:9.6,player:[-6,-16.4,.6]},
 evening:{eye:[-3.2,1.5,-15.6],look:[-6,1.1,-16.4],fov:38,hour:17.3,player:[-6,-16.4,1.2]},
 horse:{eye:[2.6,1.5,-12.6],look:[-1.4,1.15,-14.6],fov:42,hour:17.3,player:[-1.2,-13.2,2.6],horse:[-1.4,-15.2]},
};
const list=(k,d)=>String(arg(k,d)).split(','),errors=[],rows=[];
async function open(size,level,url,off,clock){
 const ctx=await browser.newContext({...SIZE[size],deviceScaleFactor:1}),p=await ctx.newPage();
 p.on('pageerror',e=>errors.push('page: '+e.message));p.on('console',m=>{const t=m.text();if(m.type()==='error'&&!/ERR_|Failed to load/.test(t)||/Rim light/.test(t))errors.push(t.slice(0,300))});
 await p.addInitScript(([k,l])=>{let was={};try{was=JSON.parse(localStorage.getItem('lemuria-shared-v1'))??{}}catch{/* none yet */}localStorage.setItem('lemuria-shared-v1',JSON.stringify({...was,quality:l==='low'?'light':'full',sound:0}));const s=localStorage.getItem(k);if(s){const v=JSON.parse(s);v.comfort.detail=l==='low'?'light':'rich';localStorage.setItem(k,JSON.stringify(v))}},[KEY,level]);
 // The city's picture is read after the frame, so its buffer is kept, on both pages alike.
 if(clock){await p.clock.install();await p.addInitScript(()=>{const was=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,o){return was.call(this,k,/webgl/.test(k)?{...o,preserveDrawingBuffer:true}:o)}})}
 return{ctx,p,go:()=>p.goto(base+url+(url.includes('?')?'&':'?')+'film=1'+(off?'&off=rim':''),{timeout:120000})};
}
/** Each land opens once for a size and a level; `to` goes to a shot, `frame` draws one picture, `shot` gives it back with the edge or without. */
const turnRim=v=>{const r=window.__rim;if(r){r.sun.value=v?window.__was[0]:0;r.sky.value=v?window.__was[1]:0}};
async function city(size,level,off){
 const{ctx,p,go}=await open(size,level,'/sanctuary?place=arrival',off,true);await go();
 await p.waitForFunction(()=>document.querySelector('.city[data-ready]')&&window.__city?.play.body,null,{timeout:150000});await p.evaluate(()=>window.__city.play.city.whole);
 await p.waitForTimeout(3000);await p.clock.pauseAt(Date.now()+20000);
 return{ctx,p,frame:()=>p.clock.runFor(17),
  to:async s=>{await p.evaluate(async s=>{const c=window.__city,near=(x,z,yaw,by)=>[x+Math.sin(yaw)*by,z+Math.cos(yaw)*by];if(s.door){const k=c.play.life.souls.get(s.door).home,[x,z]=near(k.x,k.z,k.yaw+.35,2.1);c.go(x,z,Math.atan2(k.x-x,k.z-z)+.5)}else if(s.at)c.go(...s.at);c.sim(.5)},s);
   // whoever stands near is dressed now: their files come in real time, their body in the page's own
   for(let i=0;i<8;i++){await p.clock.fastForward(120);await p.waitForTimeout(500)}await p.evaluate(()=>{const c=window.__city;c.sim(5);c.play.body.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})});await p.clock.runFor(60)},
  shot:async rim=>{await p.evaluate(turnRim,rim);await p.clock.runFor(17);return Buffer.from((await p.evaluate(()=>document.querySelector('.city canvas').toDataURL('image/png'))).split(',')[1],'base64')}};
}
async function earth(size,level,off){
 const{ctx,p,go}=await open(size,level,'/worlds/living-earth',off,false);
 const start=async()=>{await go();await p.waitForFunction(()=>document.querySelector('.earth[data-playing]')&&window.__livingEarthFilm,null,{timeout:120000})};
 await start();await p.evaluate(()=>window.__livingEarthFilm.step(.35,6));await p.waitForFunction(k=>localStorage.getItem(k),KEY,{timeout:20000}).catch(()=>{});await start();
 await p.addStyleTag({content:'.earth-view~*,.earth-hud,.nm-menu{visibility:hidden}'});
 const to=s=>p.evaluate(async({s,far})=>{const f=window.__livingEarthFilm,at=([x,y,z])=>({x,y:f.height(x,z)+y,z});
  f.shot(null);f.place(...s.player);await f.settle(far);
  if(s.horse){for(let i=0;i<400&&window.__life?.state()!=='ready';i++)await f.step(.2);window.__life?.put('horse',...s.horse);await f.step(.1,10);window.__life?.put('horse',...s.horse)}
  const key={eye:at(s.eye),look:at(s.look),fov:s.fov,hour:s.hour};if(!f.shot(JSON.stringify({format:'lemuria.living-earth.shot.v1',name:'rim',keys:[{at:0,...key},{at:1,...key}]})))throw Error('The shot was refused');f.seek(0);
  for(let i=0;i<8;i++)await f.step(.35);for(let i=0;i<4;i++)await f.step(.1);return{life:window.__life?.state?.()}},{s,far:level==='low'?120:200});
 return{ctx,p,to,frame:()=>p.evaluate(()=>window.__livingEarthFilm.step(1/60)),shot:async rim=>Buffer.from((await p.evaluate(turnRim,rim),await p.evaluate(()=>window.__livingEarthFilm.frame(0))).split(',')[1],'base64')};
}
const timed=async v=>{const a=performance.now();await v.frame();await v.p.evaluate(()=>{const g=[...document.querySelectorAll('canvas')].map(c=>c.getContext('webgl2')).find(g=>g&&g.canvas.width>=200),px=new Uint8Array(4);g.bindFramebuffer(g.FRAMEBUFFER,null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)});return performance.now()-a};
/** The mean of the quickest third: what is left when the computer had something else to do is taken out. */
const calm=a=>{const q=[...a].sort((x,y)=>x-y).slice(0,Math.ceil(a.length/3));return q.reduce((x,y)=>x+y)/q.length};
const middle=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
const names=list('shots','start,sun,keeper,evening,horse');
for(const[make,here]of[[city,names.filter(n=>SHOTS[n].land==='city')],[earth,names.filter(n=>SHOTS[n].land!=='city')]])if(here.length)for(const size of list('sizes','pc,phone'))for(const level of list('levels','low,high'))try{
 const t=Date.now(),[on,off]=await Promise.all([make(size,level,false),TIMES?make(size,level,true):null]);await on.p.evaluate(()=>{window.__was=[window.__rim.sun.value,window.__rim.sky.value]});
 for(const name of here){const[info]=await Promise.all([on.to(SHOTS[name]),off?.to(SHOTS[name])]),row={name,size,level,...info};
  for(const[word,v]of[['before',false],['after',true]])writeFileSync(join(out,`${name}-${size}-${level}-${word}.png`),await on.shot(v));
  if(off){const a=[],b=[];for(let i=0;i<TIMES+3;i++)for(const[v,to]of i%2?[[off,a],[on,b]]:[[on,b],[off,a]]){const ms=await timed(v);if(i>2)to.push(ms)}Object.assign(row,{beforeMs:+middle(a).toFixed(1),afterMs:+middle(b).toFixed(1),percent:+((middle(b.map((v,i)=>v/a[i]))-1)*100).toFixed(1),calmBeforeMs:+calm(a).toFixed(1),calmAfterMs:+calm(b).toFixed(1),each:[a.map(Math.round),b.map(Math.round)]})}
  row.atS=Math.round((Date.now()-t)/1000);rows.push(row);console.log(JSON.stringify({...row,each:undefined}))}
 await on.ctx.close();await off?.ctx.close();
}catch(e){console.log(size,level,'FAILED',e.message.slice(0,400));rows.push({size,level,error:e.message.slice(0,400)})}
writeFileSync(join(out,arg('list','numbers')+'.json'),JSON.stringify({rows,errors:[...new Set(errors)]},null,1));if(errors.length)console.log('errors',[...new Set(errors)].slice(0,8));
await browser.close();server.close();
