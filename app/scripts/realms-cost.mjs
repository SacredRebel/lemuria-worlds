// What one picture of each world costs to draw, from the built app: draw calls, triangles and the megabytes that opening it loads.
// Counts do not depend on the graphics card. Frames a second are left out: in software drawing they say nothing about a real device.
//   npm run build && node scripts/realms-cost.mjs [world ...]     PHONE=1  DIST=<folder>
import {createServer} from 'node:http';
import {createReadStream,existsSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {chromium} from 'playwright';
const dist=process.env.DIST??join(import.meta.dirname,'../dist'),phone=!!process.env.PHONE,PATHS={'living-earth':'/worlds/living-earth',skysea:'/worlds/skysea',lyra:'/worlds/lyra','infinite-dream':'/worlds/infinite-dream',celestial:'/worlds/celestial-kingdom','star-calendar':'/worlds/star-calendar'},want=process.argv.slice(2);
const types={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml'};let sent=0;
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}sent+=statSync(f).size;r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});createReadStream(f).pipe(r)});
await new Promise(k=>server.listen(0,k));
/** Counts what the browser is told to draw between two frames. */
const count=()=>{const n=window.__drawn={calls:0,triangles:0,frames:[]},tri=(m,c,i=1)=>{n.calls++;n.triangles+=(m===4?c/3:m===5||m===6?Math.max(0,c-2):0)*i},P=WebGL2RenderingContext.prototype;
 for(const[k,f]of Object.entries({drawElements:a=>tri(a[0],a[1]),drawArrays:a=>tri(a[0],a[2]),drawElementsInstanced:a=>tri(a[0],a[1],a[4]),drawArraysInstanced:a=>tri(a[0],a[2],a[3])})){const was=P[k];P[k]=function(...a){f(a);return was.apply(this,a)}}
 const turn=()=>{if(n.calls){n.frames.push([n.calls,Math.round(n.triangles)]);if(n.frames.length>400)n.frames.shift()}n.calls=n.triangles=0;requestAnimationFrame(turn)};requestAnimationFrame(turn)};
console.log((phone?'390 x 844, touch':'1280 x 720')+', the setting each world chooses there itself');
for(const id of want.length?want:Object.keys(PATHS)){
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),c=await b.newContext(phone?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:720}});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await c.addInitScript(count);sent=0;
 const p=await c.newPage();try{await p.goto('http://localhost:'+server.address().port+PATHS[id]);await p.waitForFunction(()=>window.__drawn.frames.filter(f=>f[1]>5000).length>12,null,{timeout:150000,polling:250});await p.waitForTimeout(6000);
  const f=await p.evaluate(()=>window.__drawn.frames.slice(-15).sort((a,b)=>a[1]-b[1])),m=f[f.length>>1];console.log(id.padEnd(16),String(m[0]).padStart(5),'draw calls',String(m[1]).padStart(9),'triangles',(sent/1e6).toFixed(1).padStart(7),'MB loaded')}catch(e){console.log(id.padEnd(16),'not measured: '+e.message.slice(0,100))}await b.close()}
server.close();
