// The Sanctuary's Wave (Character, Movements, Do it on the land) on a device that stalls: press it, freeze the page for longer than the wave lasts, and look.
// The wave must still be seen for its whole time, end by itself, and start again when pressed again.
// Usage (after `npm run assets && npm run build`): node scripts/gesture-check.mjs   (GESTURE_DIST=<folder> for another build)
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';
const dist=process.env.GESTURE_DIST||fileURLToPath(new URL('../dist',import.meta.url)),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});let failed=0;
try{
 const context=await browser.newContext({viewport:{width:900,height:600},deviceScaleFactor:1});await context.route(/^https:\/\/fonts\./,r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);
 await page.goto('http://localhost:'+server.address().port+'/sanctuary');await page.waitForFunction(()=>document.querySelector('canvas')?.dataset.renderedClip==='Idle',null,{timeout:60000});await ui.walking(page);await page.waitForFunction(()=>window.__lemuriaMenu.root.querySelector('.goal:not([hidden])')?.textContent.trim());// the Sanctuary has handed its movements over
 await page.evaluate(()=>{window.__clips=[];const c=document.querySelector('canvas');let was='';new MutationObserver(()=>{const k=c.dataset.renderedClip;if(k!==was){was=k;window.__clips.push([k,performance.now()])}}).observe(c,{attributes:true,attributeFilter:['data-rendered-clip']})});
 const shown=()=>page.evaluate(()=>{const l=window.__clips;return l.map(([k,t],i)=>[k,l[i+1]?l[i+1][1]-t:null]).filter(q=>q[0]==='Wave')});
 // Choose the wave and press its real button in one go, so that the wave's own time is measured and not the menu's, and hold the page still from that moment, as a slow device does while it catches up.
 const press=freeze=>page.evaluate(ms=>{const m=window.__lemuriaMenu;m.show('character','moves','Wave');m.root.querySelector('#foot [data-enter]').click();const end=performance.now()+ms;while(performance.now()<end);},freeze);
 const step=async(name,f)=>{try{await f();console.log('ok   '+name)}catch(e){failed=1;console.log('FAIL '+name+': '+String(e.message).split('\n')[0])}};
 await step('a wave is seen after the page froze for four seconds',async()=>{await press(4000);await page.waitForFunction(()=>window.__clips.some(q=>q[0]==='Wave'),null,{timeout:8000})});
 await step('it stays its full time and ends by itself',async()=>{await page.waitForFunction(()=>window.__clips.at(-1)?.[0]==='Idle',null,{timeout:10000});const ms=(await shown())[0]?.[1];assert.ok(ms>=2500,'shown for '+ms+' ms')});
 await step('pressing it again half way starts a new wave',async()=>{const n=(await shown()).length;await press(0);await page.waitForFunction(k=>window.__clips.filter(q=>q[0]==='Wave').length>k,n,{timeout:8000});await page.waitForTimeout(1200);await press(0);await page.waitForFunction(k=>window.__clips.filter(q=>q[0]==='Wave').length>k+1,n,{timeout:8000});await page.waitForTimeout(1900);assert.equal((await shown()).at(-1)[1],null,'the second wave was cut short by the first')});
 await step('no page errors',async()=>assert.deepEqual(errors,[]));
}finally{await browser.close();server.close()}
process.exit(failed);
