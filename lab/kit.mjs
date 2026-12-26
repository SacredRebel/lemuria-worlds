// Shared by the lab's scripts: a server for the build and the assets, a browser, and pictures into the log.
import {createServer} from 'node:http';import {existsSync,readFileSync,statSync} from 'node:fs';import {extname,join,normalize,resolve,sep} from 'node:path';import {chromium} from 'playwright';
const S=process.env.SET||'set';const roots=[resolve(S+'/dist'),resolve('set/export'),resolve(S+'/dream')];
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=roots.map(d=>normalize(join(d,path))).find((f,i)=>f.startsWith(roots[i]+sep)&&existsSync(f)&&!statSync(f).isDirectory());if(!f){if(extname(path)){r.writeHead(404);r.end();return}f=join(roots[0],'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));export const base='http://localhost:'+server.address().port;
export const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
export const SIZES={pc:[1366,768,false],phone:[390,664,true]};
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
export const errors=[];
export const open=async(size,init,arg)=>{const[w,h,touch]=SIZES[size],c=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,serviceWorkers:'block'});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>{errors.push(size+': '+e.message.slice(0,300));console.log('ERR '+size+' '+e.message.slice(0,300))});p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|net::/.test(m.text())){errors.push(size+' console: '+m.text().slice(0,300));console.log('ERR '+size+' console '+m.text().slice(0,300))}});if(init)await p.addInitScript(init,arg);return p};
export const pic=async(p,name,o={})=>{const b=await p.screenshot({type:'jpeg',quality:82,timeout:90000,...o}).catch(e=>{console.log('no picture '+name+' '+e.message.slice(0,100))});if(b)console.log('PICTURE '+name+' '+b.toString('base64'))};
export let bad=0;export const ok=(c,m)=>{console.log((c?'ok    ':'FAIL  ')+m);if(!c)bad++;return c};
export const info=(k,v)=>console.log('LAB '+k+' '+(typeof v==='string'?v:JSON.stringify(v)));
export const done=async()=>{await browser.close();server.close();console.log(bad?bad+' FAILED':'ALL PASSED');process.exit(bad?1:0)};
