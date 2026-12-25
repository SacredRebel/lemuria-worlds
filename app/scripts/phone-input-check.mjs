// Synthetic approved HTTPS parent and actual Worlds build, no hosted credentials.
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync,mkdirSync} from 'node:fs';
import {resolve,join,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import * as ui from './menu-kit.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),dist=resolve(root,'dist-phone'),out=join(root,'test-results/browser');
mkdirSync(out,{recursive:true});
const base='http://localhost:4181',host='https://playground.example';
const types={'.html':'text/html','.js':'text/javascript','.wasm':'application/wasm','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const server=createServer((req,res)=>{let file=resolve(dist,'.'+new URL(req.url,base).pathname);if(!file.startsWith(dist+sep)||!existsSync(file)||statSync(file).isDirectory()){if(extname(new URL(req.url,base).pathname)){res.writeHead(404);res.end();return}file=join(dist,'index.html')}res.writeHead(200,{'content-type':types[extname(file)]??'application/octet-stream'});res.end(readFileSync(file))});
await new Promise(r=>server.listen(4181,r));
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try{
// The incoming #character= card names a stock human; since bd31a19 the world renders that human's pilot body
// (the same contract browser-check.mjs asserts for the portable body), not a linen look.
const stock=JSON.parse(readFileSync(join(root,'src/avatar-pack/data/stock-human-avatars.v1.json'),'utf8')).assets;
const pilotOf=body=>{const asset=stock.find(a=>a.id===body);assert.ok(asset,body+' stock body is registered');return asset.name.replace(/\.glb$/i,'-pilot.glb')};
 for(const [width,height,tag,body] of [[1366,900,'desktop','aarav'],[390,844,'mobile-390','ananya']]){
  // The walking stick stands there for fingers only; a computer walks with its keys.
  const phone=width<500,device={viewport:{width,height},...(phone?{hasTouch:true,isMobile:true,deviceScaleFactor:1}:{})},page=await browser.newPage(device);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const card={v:1,body,colors:{skin:'#b57a55',hair:'#33251d',outfit:'#176b5b',eyes:null},outfit:null,items:[]};
  const fragment=Buffer.from(JSON.stringify(card)).toString('base64url');
  const html=target=>'<html><head><meta name="viewport" content="width=device-width"></head><body style="margin:0"><iframe title="Worlds" sandbox="allow-scripts allow-same-origin allow-forms allow-pointer-lock allow-popups allow-popups-to-escape-sandbox" style="border:0;width:100vw;height:100vh" src="'+target+'"></iframe><script>window.acks=[];addEventListener("message",e=>{if(e.source===document.querySelector("iframe").contentWindow&&e.origin==="'+base+'")acks.push(e.data)})</script></body></html>';
  const embedded=async(page,address)=>{await page.route(host+'/**',r=>r.fulfill({contentType:'text/html',body:html(address)}));await page.goto(host);const f=await (await page.getByTitle('Worlds').elementHandle()).contentFrame();assert.ok(f);return f};
  // Play in Playground: the character is chosen, so it lands on the land itself, with no form page and no card.
  {const own=await browser.newPage(device);
   // The menu may arrive long after the page has read the character and cleaned the address.
   await own.route(/GameShell/,async r=>{await new Promise(f=>setTimeout(f,3000));await r.continue()});const played=await embedded(own,base+'/portal#character='+fragment);own.on('pageerror',e=>errors.push(e.message));await played.waitForFunction(()=>location.pathname==='/worlds/living-earth'&&!location.hash,null,{timeout:120000});
   await played.waitForFunction(()=>window.__livingEarth?.arrived&&document.querySelector('main.earth[data-playing]'),null,{timeout:210000});assert.equal(await played.locator('.earth-start').count(),0);await own.close()}
  // The Sanctuary's courtyard opens at once too, with the same character and the menu closed.
  const frame=await embedded(page,base+'/portal?depth=portal#character='+fragment);
  await ui.ready(frame);await ui.walking(frame);
  const canvas=frame.locator('.world-hud-canvas canvas');
  await frame.waitForFunction(name=>document.querySelector('.world-hud-canvas canvas')?.dataset.renderedAvatar===name,pilotOf(body),{timeout:210000});
  /** One step north, the way this device walks: the single step kept for switches and screen readers, or a quick press of W. */
  const pad=frame.locator('button[aria-label="HUD: Move north"]'),north=()=>phone?pad.evaluate(b=>b.click()):frame.evaluate(()=>{for(const t of['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(t,{key:'w',code:'KeyW',bubbles:true}))});
  assert.equal(await frame.locator('.walk-zone').isVisible(),phone,'the walking stick is for touch');
  const coords=()=>canvas.evaluate(c=>[Number(c.dataset.renderedX),Number(c.dataset.renderedZ)]);
  const send=async(seq,paused,session='visit-1')=>page.evaluate(({seq,paused,session,base})=>document.querySelector('iframe').contentWindow.postMessage({protocol:'playground.world-input.v1',kind:'set',session,seq,paused},base),{seq,paused,session,base});
  const ack=async(seq,paused)=>page.waitForFunction(({seq,paused})=>window.acks.some(m=>m.kind==='ack'&&m.seq===seq&&m.paused===paused),{seq,paused},{timeout: 45000});
  await send(1,false);await ack(1,false);
  await north();
  await frame.waitForFunction(()=>Math.abs(Number(document.querySelector('.world-hud-canvas canvas')?.dataset.renderedZ))>.1);
  await send(2,true);await ack(2,true);
  const stopped=await coords();assert.ok(stopped.every(Number.isFinite));
  await frame.waitForFunction(()=>document.querySelector('[data-world-input]')?.dataset.worldInput==='paused');
  assert.equal(await pad.isDisabled(),true);
  await frame.evaluate(()=>{document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'w',bubbles:true}));document.querySelector('button[aria-label="HUD: Move north"]').click()});
  await send(1,false);
  // Forged message from the child itself, not the approved parent.
  await frame.evaluate(()=>window.postMessage({protocol:'playground.world-input.v1',kind:'set',session:'visit-1',seq:9,paused:false},location.origin));
  await page.waitForTimeout(400);assert.deepEqual(await coords(),stopped,'rendered movement changed while paused');
  assert.equal(await page.evaluate(()=>window.acks.filter(a=>a.seq===1).length),1,'stale message acknowledged');
  await page.screenshot({path:join(out,tag+'-phone-input-paused.png')});
  await send(3,false);await ack(3,false);
  await frame.evaluate(()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'w',repeat:true,bubbles:true})));
  await page.waitForTimeout(400);const resumed=await coords();
  assert.ok(Math.hypot(resumed[0]-stopped[0],resumed[1]-stopped[1])<.06,'held key resumed without fresh input');
  await north();
  await frame.waitForFunction(z=>Math.abs(Number(document.querySelector('.world-hud-canvas canvas')?.dataset.renderedZ)-z)>.1,resumed[1],{timeout: 45000});
  // The game's own menu pauses walking as well, and the parent's word does not wake it.
  await ui.show(frame,'map');await frame.waitForFunction(()=>document.querySelector('[data-world-input]')?.dataset.worldInput==='paused');await send(4,false);await ack(4,false);assert.equal(await frame.evaluate(()=>document.querySelector('[data-world-input]').dataset.worldInput),'paused');await ui.walk(frame);await frame.waitForFunction(()=>document.querySelector('[data-world-input]')?.dataset.worldInput==='ready');
  await page.screenshot({path:join(out,tag+'-phone-input-resumed.png')});
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('Phone input: desktop + mobile actual renderer, both stock bodies, stop, stale rejection and fresh resume passed.');
}finally{await browser.close();await new Promise(r=>server.close(r))}
