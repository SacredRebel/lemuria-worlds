// What each named place costs, in numbers that can be compared from build to build: time of a picture (half, 95 and 99 of a hundred), processor
// time, draws, triangles, shader programs and how long the page stands still for them, graphics memory, loading.
//   node scripts/graphics-bench.mjs --out <dir> [--dist <dir>] [--also <dir with more files to serve>] [--places kitchen,lake] [--on mobile,desktop,ultra] [--size 3840x2160] [--gpu]
// Counts, memory and megabytes do not depend on the graphics card. Times do: without --gpu a software renderer draws, so they are only good for
// comparing two builds on one computer, never for saying how many pictures a second a device will show. For that, open a world with ?measure on it.
// The meter is the one the game has (src/shared/graphics/meter.ts). It is put into the page from here, so older builds are measured the same way.
import {createServer} from 'node:http';import {createReadStream,existsSync,statSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';import {extname,join,normalize,resolve,sep} from 'node:path';import {cpus} from 'node:os';import {createRequire} from 'node:module';
import {transformSync} from 'esbuild';import {SHOTS} from './render-check.mjs';
const {chromium}=createRequire(import.meta.url)('playwright'),app=resolve(import.meta.dirname,'..');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]?.startsWith('--')||process.argv[i+1]===undefined?true:process.argv[i+1]};
/** In Living Earth a place is a fixed camera and the script turns the pictures; the other worlds run by themselves from where a visitor stands. */
const earth=shot=>({path:'/worlds/living-earth',shot}),PLACES={
 kitchen:earth('signature-kitchen'),'living-room':earth('signature-room'),temple:earth('temple-hall'),village:earth('plaza'),lake:earth('lookout'),garden:earth('garden'),'food-forest':earth('food-forest'),
 start:{path:'/worlds/living-earth'},skysea:{path:'/worlds/skysea',game:'skysea'},
 'lyra-sun':{path:'/worlds/lyra',game:'lyra',realm:'sun'},'lyra-moon':{path:'/worlds/lyra',game:'lyra',realm:'moon'},mayan:{path:'/worlds/star-calendar'},dream:{path:'/worlds/infinite-dream'}};
const want=String(arg('places',Object.keys(PLACES).join())).split(','),on=String(arg('on','mobile,desktop')).split(','),out=resolve(arg('out','test-results/bench')),gpu=Boolean(arg('gpu')),KEY='lemuria:living-earth:v1:guest';mkdirSync(out,{recursive:true});
for(const id of want)if(!Object.hasOwn(PLACES,id))throw Error('Unknown place: '+id);
const roots=[arg('dist',join(app,'dist')),join(app,'../assets/export'),arg('also')].filter(v=>typeof v==='string').map(v=>resolve(v)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.ktx2':'image/ktx2','.svg':'image/svg+xml'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=roots.map(d=>normalize(join(d,path))).find((f,i)=>f.startsWith(roots[i]+sep)&&existsSync(f)&&!statSync(f).isDirectory());if(!f){if(extname(path)){r.writeHead(404);r.end();return}f=join(roots[0],'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});createReadStream(f).pipe(r)});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const meter=transformSync(readFileSync(join(app,'src/shared/graphics/meter.ts'),'utf8'),{loader:'ts',format:'iife',globalName:'__meterFile'}).code+';__meterFile.installMeter();';
const rows=[];
for(const device of on)for(const id of want){
 const place=PLACES[id],phone=device==='mobile',size=String(arg('size',phone?'390x844':'1280x720')).split('x').map(Number),small=phone?{width:180,height:390}:{width:320,height:180},began=Date.now();
 // A browser of its own each time: no shader and no file is left over from the place before.
 const browser=await chromium.launch({args:gpu?['--enable-gpu','--ignore-gpu-blocklist']:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
  const c=await browser.newContext({viewport:place.shot?small:{width:size[0],height:size[1]},...(phone?{hasTouch:true,isMobile:true,deviceScaleFactor:3}:{})}),p=await c.newPage(),errors=[];p.setDefaultTimeout(150000);
  p.on('pageerror',e=>errors.push(e.message.slice(0,200)));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))errors.push(m.text().slice(0,200))});
  await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await c.addInitScript(meter);
  const detail=phone?'light':device==='desktop'?'rich':'ultra',frames=(n)=>p.evaluate(n=>new Promise((done,fail)=>{const f=window.__livingEarthFilm;let i=0;window.__meter.reset();const go=()=>{if(i++>n){done(window.__meter.report());return}if(f)f.step(1/60).then(()=>requestAnimationFrame(go),fail);else requestAnimationFrame(go)};requestAnimationFrame(go)}),n);
  await c.addInitScript(([k,d])=>{const s=localStorage.getItem(k);if(s){const v=JSON.parse(s);if(v.comfort){v.comfort.detail=d;localStorage.setItem(k,JSON.stringify(v))}}},[KEY,detail]);
  let full,quick;
  if(place.shot){
   const open=async()=>{await p.goto(base+place.path+'?film=1'+(device==='cinematic'?'&profile=cinematic':''));await p.waitForFunction(()=>window.__livingEarthFilm,null,{polling:200})};
   // The first visit makes the save; the second opens it at the quality asked for.
   await open();await p.evaluate(()=>window.__livingEarthFilm.step(.35,4));await p.waitForFunction(k=>localStorage.getItem(k),KEY,{timeout:20000}).catch(()=>{});await open();
   await p.evaluate(async({s,reach})=>{const f=window.__livingEarthFilm,at=([x,y,z])=>({x,y:s.on?y:f.height(x,z)+y,z}),spot=s.player??[s.eye[0]+3,s.eye[2]+3,0];f.shot(null);f.place(...spot);await f.settle(100);
    const key={eye:at(s.eye),look:at(s.look),fov:s.fov,hour:s.hour};if(!f.shot(JSON.stringify({format:'lemuria.living-earth.shot.v1',name:'bench',keys:[{at:0,...key},{at:1,...key}]})))throw Error('The shot was refused');f.seek(0);await f.settle(reach);f.seek(0)},{s:SHOTS[place.shot],reach:phone?200:400});
   quick=await frames(60);await p.setViewportSize({width:size[0],height:size[1]});await p.waitForTimeout(600);full=await frames(size[0]>2000?3:10);
  }else{
   const drawn=()=>p.waitForFunction(()=>window.__meter.report().frames>12&&window.__meter.report().triangles>5000,null,{polling:400});
   await p.goto(base+place.path);await drawn();
   if(place.realm){await p.evaluate(async({g,realm})=>{const el=[...document.querySelectorAll('div')].find(e=>e[g]);await el[g].enter(realm)},{g:place.game,realm:place.realm});await p.evaluate(()=>window.__meter.reset());await drawn()}
   await p.waitForTimeout(4000);full=await frames(10);await p.screenshot({path:join(out,`${id}-${device}.png`)});await p.setViewportSize(small);await p.waitForTimeout(1500);quick=await frames(60);
  }
  // Counts and memory are those of the full picture. Times of 60 pictures come from a very small window, where the page's own work shows most.
  const row={place:id,device,size,picture:full.picture,draws:full.draws,triangles:full.triangles,programs:full.programs,compileMs:full.compileMs,memoryMB:full.memory,heapMB:full.heapMB,loadedMB:full.loadedMB,files:full.files,firstPictureMs:full.firstPictureMs,
   full:{frames:full.frames,frameMs:full.frameMs,cpuMs:full.cpuMs,gpuMs:full.gpuMs},small:{window:[small.width,small.height],frames:quick.frames,frameMs:quick.frameMs,cpuMs:quick.cpuMs,stalls:quick.stalls},renderer:full.renderer,software:full.software,errors:[...new Set(errors)],tookS:Math.round((Date.now()-began)/1000)};
  rows.push(row);console.log(JSON.stringify(row));
 }catch(e){rows.push({place:id,device,error:e.message.slice(0,300)});console.log(id,device,'NOT MEASURED',e.message.slice(0,300));process.exitCode=1}finally{await browser.close()}
}
writeFileSync(join(out,'bench.json'),JSON.stringify({made:new Date().toISOString(),processor:cpus()[0].model,cores:cpus().length,rows},null,1));server.close();
