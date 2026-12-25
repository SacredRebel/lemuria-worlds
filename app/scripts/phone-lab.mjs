// Lab: how a phone's first visit loads and looks. node scripts/phone-lab.mjs <set> <label> <mode: load|look> <page>
import {createServer} from 'node:http';import {existsSync,readFileSync,statSync,mkdirSync} from 'node:fs';import {extname,join,normalize,resolve,sep} from 'node:path';import {gzipSync} from 'node:zlib';import {createRequire} from 'node:module';
const [root,label,mode,page]=process.argv.slice(2),{chromium}=createRequire(resolve(root,'app/package.json'))('playwright');
const roots=[resolve(root,'app/dist'),resolve(root,'assets/export')],zip=new Map(),text=/\.(js|css|html|json|svg|txt|webmanifest)$/;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=roots.map(d=>normalize(join(d,path))).find((f,i)=>f.startsWith(roots[i]+sep)&&existsSync(f)&&!statSync(f).isDirectory());if(!f){if(extname(path)){r.writeHead(404);r.end();return}f=join(roots[0],'index.html')}
 const h={'content-type':types[extname(f)]??'application/octet-stream','cache-control':'public, max-age=3600'};let b;if(text.test(f)){if(!zip.has(f))zip.set(f,gzipSync(readFileSync(f)));b=zip.get(f);h['content-encoding']='gzip'}else b=readFileSync(f);h['content-length']=b.length;r.writeHead(200,h);r.end(b)});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const phone=(w,h,s)=>browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:s,hasTouch:true,isMobile:true,serviceWorkers:'block',userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});
const watch=()=>{window.__seen={};const t0=performance.now(),mark=(k,v)=>{if(v&&!(k in window.__seen))window.__seen[k]=Math.round(performance.now())};
 const id=setInterval(()=>{mark('menu',document.querySelector('[role=option]')||window.__lemuriaMenu);mark('scene',[...document.querySelectorAll('canvas')].some(c=>c.dataset.renderedAt));mark('land',(window.__livingEarth?.frames??0)>=1);mark('houses',(window.__livingEarth?.houses??0)>=1);mark('arrived',window.__livingEarth?.arrived)},50)};
const url=page==='home'?'/':'/worlds/living-earth?kittest';
if(mode==='load'){
 const c=await phone(390,844,1),p=await c.newPage(),bad=[],got=[];p.on('pageerror',e=>bad.push(e.message.slice(0,160)));await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.addInitScript(watch);
 const s=await c.newCDPSession(p);await s.send('Network.enable');await s.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:9e6/8,uploadThroughput:3e6/8});
 const urls=new Map();s.on('Network.requestWillBeSent',e=>urls.set(e.requestId,e.request.url));s.on('Network.loadingFinished',e=>got.push({t:e.timestamp,b:e.encodedDataLength,u:new URL(urls.get(e.requestId)??base).pathname}));let first;s.on('Network.requestWillBeSent',e=>{first??=e.timestamp});
 await p.goto(base+url,{timeout:120000});await p.waitForFunction(k=>window.__seen[k],page==='home'?'menu':'land',{timeout:240000});if(page!=='home')await p.waitForFunction(()=>window.__seen.houses,null,{timeout:120000}).catch(()=>{});
 await p.waitForTimeout(15000);const seen=await p.evaluate(()=>({...window.__seen,fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime??0),detail:(()=>{try{return JSON.parse(localStorage.getItem('lemuria:living-earth:v1:guest')).comfort.detail}catch{return null}})()}));
 const mb=ms=>+(got.filter(g=>(g.t-first)*1000<=ms).reduce((a,g)=>a+g.b,0)/1e6).toFixed(2),at=page==='home'?seen.menu:seen.land;
 console.log('LOAD '+JSON.stringify({label,page,...seen,mbAtFcp:mb(seen.fcp),mbAtFirst:mb(at),mbAll:mb(1e9),files:got.length,bad:[...new Set(bad)].slice(0,4)}));
 console.log('BIG '+label+' '+page+' '+got.sort((a,b)=>b.b-a.b).slice(0,14).map(g=>g.u.replace(/^.*\//,'')+' '+(g.b/1e3).toFixed(0)+'k@'+((g.t-first)).toFixed(1)+'s').join(' | '));await c.close()}
else for(const[w,h,n]of[[390,844,'tall'],[844,390,'side']]){const c=await phone(w,h,w<h?2:1.5),p=await c.newPage();await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 const shot=async k=>{const b=await p.screenshot({type:'jpeg',quality:80,timeout:90000}).catch(e=>{console.log('no picture',k,e.message.slice(0,80))});if(b)console.log(`PICTURE ${label}-${page}-${n}-${k} `+b.toString('base64'))};
 try{await p.goto(base+url,{timeout:120000});if(page==='home'){await p.locator('[role=option]').first().waitFor({timeout:120000});await p.waitForTimeout(12000);await shot('start')}
 else{await p.waitForFunction(()=>window.__livingEarth?.frames>=1,null,{timeout:240000});await p.waitForTimeout(3000);await shot('prologue');
  const skip=p.getByRole('option',{name:'Skip the prologue'});if(await skip.count())await skip.tap();await p.waitForFunction(()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=1,null,{timeout:120000}).catch(()=>{});await p.waitForTimeout(9000);await shot('land');
  await p.evaluate(()=>{const s=window.__kitTest?.sim?.current;if(s)s.yaw+=Math.PI/2});await p.waitForTimeout(7000);await shot('land2');
  await p.evaluate(()=>{const s=window.__kitTest?.sim?.current;if(s)s.yaw+=Math.PI});await p.waitForTimeout(7000);await shot('land3')}}catch(e){console.log('LOOK FAILED',label,page,n,e.message.split('\n')[0]);await shot('fail')}await c.close()}
await browser.close();server.close();
