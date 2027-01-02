// What one picture of each world costs to draw, from the built app: draw calls, triangles and the megabytes that opening it loads.
// Counts do not depend on the graphics card. Frames a second are left out: in software drawing they say nothing about a real device.
//   npm run build && node scripts/realms-cost.mjs [world ...]     PHONE=1  DIST=<folder>
import {createServer} from 'node:http';
import {createReadStream,existsSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {extname,join,normalize,sep,resolve} from 'node:path';
import {chromium} from 'playwright';
const dist=resolve(process.env.DIST??join(import.meta.dirname,'../dist')),phone=!!process.env.PHONE,PATHS={'living-earth':'/worlds/living-earth',skysea:'/worlds/skysea',lyra:'/worlds/lyra','infinite-dream':'/worlds/infinite-dream',celestial:'/worlds/celestial-kingdom','star-calendar':'/worlds/star-calendar'},want=process.argv.slice(2),capture=process.env.L84_CAPTURE_DIR,report=[];
const defaults=Object.keys(PATHS);Object.assign(PATHS,{temple:'/worlds/masterworks?space=temple-of-resonance',village:'/worlds/village'});
if(want.some(id=>!Object.hasOwn(PATHS,id)))throw Error('Unknown benchmark world: '+want.filter(id=>!Object.hasOwn(PATHS,id)).join(', '));
if(capture)mkdirSync(capture,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml'};let sent=0;
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}sent+=statSync(f).size;r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});createReadStream(f).pipe(r)});
await new Promise(k=>server.listen(0,k));
/** Counts what the browser is told to draw between two frames. */
const count=()=>{const n=window.__drawn={calls:0,triangles:0,frames:[]},tri=(m,c,i=1)=>{n.calls++;n.triangles+=(m===4?c/3:m===5||m===6?Math.max(0,c-2):0)*i},P=WebGL2RenderingContext.prototype;
 for(const[k,f]of Object.entries({drawElements:a=>tri(a[0],a[1]),drawArrays:a=>tri(a[0],a[2]),drawElementsInstanced:a=>tri(a[0],a[1],a[4]),drawArraysInstanced:a=>tri(a[0],a[2],a[3])})){const was=P[k];P[k]=function(...a){f(a);return was.apply(this,a)}}
 let previous;const turn=t=>{const ms=previous===undefined?null:t-previous;previous=t;if(n.calls){n.frames.push([n.calls,Math.round(n.triangles),ms]);if(n.frames.length>400)n.frames.shift()}n.calls=n.triangles=0;requestAnimationFrame(turn)};requestAnimationFrame(turn)};
console.log((phone?'390 x 844, touch':'1280 x 720')+', the setting each world chooses there itself');
const percentile=(a,p)=>{const v=a.filter(Number.isFinite).sort((x,y)=>x-y);return v.length?v[Math.max(0,Math.ceil(v.length*p)-1)]:null};
for(const id of want.length?want:defaults){
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),c=await b.newContext(phone?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await c.addInitScript(count);/* the full Temple, which software drawing would not be given */await c.addInitScript(()=>localStorage.setItem('lemuria:masterwork-detail','full'));sent=0;
 const p=await c.newPage();try{await p.goto('http://localhost:'+server.address().port+PATHS[id]);await p.waitForFunction(()=>window.__drawn.frames.filter(f=>f[1]>5000).length>12,null,{timeout:150000,polling:250});await p.evaluate(()=>{window.__drawn.frames.length=0});await p.waitForFunction(()=>window.__drawn.frames.length>=30,null,{timeout:150000,polling:250});
  const f=await p.evaluate(()=>window.__drawn.frames.slice(-30));const row={id,path:PATHS[id],samples:f.length,drawCallsP50:percentile(f.map(x=>x[0]),.5),trianglesP50:percentile(f.map(x=>x[1]),.5),frameIntervalMsP95:percentile(f.map(x=>x[2]),.95),servedBytes:sent,renderer:'SwiftShader software; not hardware GPU or CPU timing'};
  if(capture){row.screenshot=id+(phone?'-phone':'-desktop')+'.png';await p.screenshot({path:join(capture,row.screenshot)});}report.push(row);console.log(JSON.stringify(row));}catch(e){const row={id,error:e.message};report.push(row);process.exitCode=1;console.error(id,'not measured:',e.message.slice(0,200))}finally{await b.close()}}
if(capture)writeFileSync(join(capture,phone?'phone.json':'desktop.json'),JSON.stringify({viewport:phone?[390,844]:[1280,720],camera:'native initial view; not locked',results:report},null,2)+'\n');
server.close();
