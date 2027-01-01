// No link throws the player out. In a running world every link of every menu page is pressed: an outside address asks once inside the
// game (Stay keeps the world, the address and the one tab; Open makes a new tab beside it), a page of the game opens over the world,
// another world opens through the portal. Prints the list it pressed.
// Usage (after `npm run assets && npm run build`): node scripts/links-check.mjs [living|sanctuary|pad] ; DIST=<folder>
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app=fileURLToPath(new URL('..',import.meta.url)),dist=normalize(process.env.DIST??join(app,'dist')),out=join(app,'test-results/links');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),bad=[],list=[];
const ask=p=>p.locator('.nm-menu .talk[data-testid=ask]'),clean=t=>t.replace(/\s+/g,' ').trim().slice(0,60);
async function start(path,o={}){const c=await browser.newContext({viewport:{width:1366,height:768},serviceWorkers:'block',...o}),p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>bad.push(e.message));
 await c.route(u=>u.hostname!=='localhost',r=>r.fulfill({status:200,contentType:/fonts/.test(r.request().url())?'text/css':'text/html',body:''}));
 if(o.pad)await p.addInitScript(()=>{const pad={id:'Scripted pad',index:0,connected:true,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};window.__pad=pad;navigator.getGamepads=()=>[pad,null,null,null]});
 await p.goto(base+path);await ui.ready(p);return{c,p}}
/** Every page with a slot in every list of the menu. */
const spots=p=>p.evaluate(async()=>{const m=window.__lemuriaMenu,all=[];for(const[a,ts]of Object.entries({map:['places','study','travel'],journey:['people','missions','found','learn','done'],character:['look','pack'],settings:['account']}))for(const t of ts){m.show(a,t);await new Promise(r=>setTimeout(r,60));for(const b of m.root.querySelectorAll('main [data-pick]'))all.push([a,t,b.dataset.pick])}return all.filter(([a,t],i)=>!(a==='map'&&t==='places'&&i>40))});
async function sweep(name,p,c){const url=p.url();await ui.walking(p);const seen=new Set();
 for(const at of await spots(p)){await ui.show(p,...at);await p.waitForTimeout(90);if(!await ui.page(p).count())continue;await p.waitForTimeout(160);
  const links=await ui.page(p).first().locator('a[href]').evaluateAll(l=>l.map(a=>[a.href,a.textContent,a.getClientRects().length>0]));
  for(const[i,[href,text,shown]]of links.entries()){if(!shown||seen.has(href))continue;seen.add(href);const inside=new URL(href).origin===base,where=name+' · '+at.join('/')+' · '+clean(text);
   if(inside&&/^\/(worlds|sanctuary|builder|world-builder|portal\?)/.test(href.slice(base.length))){list.push([where,href.replace(base,''),'another world: through the portal']);continue}
   await ui.page(p).first().locator('a[href]').nth(i).click();await p.waitForTimeout(250);
   if(await ask(p).count()){if(await ui.page(p).count())bad.push(where+': the question stands over the page');const words=clean(await ask(p).locator('p').innerText());if(list.every(l=>!l[2].startsWith('asks')))await p.screenshot({path:join(out,name+'-ask.png')});await p.keyboard.press('Escape');await ask(p).waitFor({state:'detached'});list.push([where,href.replace(base,''),'asks: '+words])}
   else list.push([where,href.replace(base,''),'opens over the world: '+await ui.at(p)]);
   if(p.url()!==url)bad.push(where+': the address became '+p.url());if(c.pages().length!==1)bad.push(where+': a new tab without asking');
   await ui.show(p,...at);await p.waitForTimeout(200)}}
 await ui.walk(p);assert.equal(p.url(),url)}
const parts={
 async living(){const{c,p}=await start('/worlds/living-earth?kittest');await p.getByRole('option',{name:'Skip the prologue'}).click({timeout:90000});await p.waitForFunction(()=>window.__livingEarth?.arrived,null,{timeout:60000});await p.evaluate(()=>{window.__same=1});
  await sweep('living',p,c);assert.equal(await p.evaluate(()=>window.__same),1,'the page was loaded anew');
  // Yes opens the tab beside the game, and the game stays.
  await ui.open(p,'settings','account','playground');const url=p.url();await ui.page(p).first().getByRole('link',{name:'Open Playground'}).click();const tab=c.waitForEvent('page');await p.locator('.nm-menu .talk').getByRole('option',{name:/Open Playground/}).click();await(await tab).close();assert.equal(p.url(),url);await ask(p).waitFor({state:'detached'});
  // Start over asks inside the game and the safe answer stands first.
  await p.evaluate(()=>{const m=window.__lemuriaMenu;m.show('settings','account','over')});await ui.press(p,/Start over/);await ask(p).waitFor();await p.screenshot({path:join(out,'start-over.png')});await p.keyboard.press('Enter');await ask(p).waitFor({state:'detached'});assert.equal(await p.evaluate(()=>window.__same),1);
  await c.close()},
 async sanctuary(){const{c,p}=await start('/sanctuary');await p.waitForFunction(()=>window.__lemuriaMenu.part==='hud',null,{timeout:90000});await p.evaluate(()=>{window.__same=1});await sweep('sanctuary',p,c);
  // Another world: through the portal, without loading the site anew.
  await ui.open(p,'journey','done','journal');const link=ui.page(p).first().locator('a[href$="/worlds/living-earth"]');if(await link.count()){await link.first().click();await ask(p).waitFor();list.push(['sanctuary · field journal','/worlds/living-earth','asks: '+clean(await ask(p).locator('p').innerText())]);await ask(p).getByRole('option',{name:/^Go to/}).click();await p.waitForURL(/living-earth/,{timeout:60000});assert.equal(await p.evaluate(()=>window.__same),1,'the site was loaded anew');list.push(['sanctuary · field journal','/worlds/living-earth','through the portal'])}
  await c.close()},
 async pad(){const{c,p}=await start('/worlds/living-earth?kittest',{pad:true}),/* Held, then let go, for three beats of the page's own clock: the menu reads the pad on a beat, and a slow machine misses a short press. */push=i=>p.evaluate(async i=>{const beats=()=>new Promise(r=>{let n=0;const t=setInterval(()=>{if(++n>2){clearInterval(t);r()}},60)}),b=window.__pad.buttons[i];b.pressed=true;await beats();b.pressed=false;await beats()},i);
  await p.getByRole('option',{name:'Skip the prologue'}).click({timeout:90000});await p.waitForFunction(()=>window.__livingEarth?.arrived,null,{timeout:60000});await ui.open(p,'settings','account','playground');await ui.page(p).first().getByRole('link',{name:'Open Playground'}).click();await ask(p).waitFor();/* down until the choice has moved, and no longer: held on, it would move once more */await p.evaluate(()=>new Promise((r,no)=>{const at=()=>[...window.__lemuriaMenu.root.querySelectorAll('#over [data-pick]')].findIndex(b=>b.getAttribute('aria-selected')==='true'),was=at(),b=window.__pad.buttons[13],end=Date.now()+30000;b.pressed=true;const t=setInterval(()=>{if(at()===was&&Date.now()<end)return;clearInterval(t);b.pressed=false;at()===was?no(Error('the pad did not move the choice')):setTimeout(r,180)},5)}));await push(0);await ask(p).waitFor({state:'detached'});assert.equal(c.pages().length,1);await c.close()}};
const run=process.argv.slice(2).filter(a=>parts[a]);for(const k of run.length?run:Object.keys(parts))await parts[k]().then(()=>console.log('ok '+k)).catch(async e=>{bad.push(k+' stopped: '+e.message.split('\n').slice(0,2).join(' ')+' '+(e.stack.match(/links-check.mjs:\d+:\d+/)??''));for(const c of browser.contexts()){for(const p of c.pages())await p.screenshot({path:join(out,k+'-FAIL.png')}).catch(()=>{});await c.close()}});
await browser.close();server.close();for(const l of list)console.log('  '+l.join(' | '));for(const b of new Set(bad))console.log('  BAD '+b);if(bad.length)process.exitCode=1;else console.log('Links passed.');
