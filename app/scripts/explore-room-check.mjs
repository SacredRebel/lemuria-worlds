// Synthetic two-tab movement using the actual local preview. No online credentials.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import * as ui from './menu-kit.mjs';

const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const out='test-results/explore';
mkdirSync(out,{recursive:true});
try{
 const context=await browser.newContext({viewport:{width:390,height:700},hasTouch:true,isMobile:true});
 const errors=[];
 await context.addInitScript(()=>{
  const original=BroadcastChannel.prototype.postMessage;
  window.traffic={messages:0,bytes:0};
  BroadcastChannel.prototype.postMessage=function(data){
   if(data.kind!=='position')return original.call(this,data);
   window.traffic.messages++;
   window.traffic.bytes+=new TextEncoder().encode(JSON.stringify(data)).length;
   // Delay position packets only. The app must handle late movement after a departure.
   setTimeout(()=>{try{original.call(this,data)}catch(e){if(e.name!=='InvalidStateError')throw e}},85);
  };
 });
 const button=(p,name)=>p.getByRole('button',{name,exact:true});
 const panel=p=>p.getByRole('complementary',{name:'World social controls'});
 // The gathering is a row of Journey, Neighbours. Walking needs the menu closed; the room stays joined either way.
 const circle=async p=>{await p.waitForFunction(()=>{const m=window.__lemuriaMenu;if(!m||m.part==='none')return false;m.show('journey','people','circle');return m.chosen==='circle'},null,{timeout:120000,polling:300});await ui.page(p).first().waitFor()};
 async function join(){
  const p=await context.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(60000);
  await p.goto((process.env.BASE||'http://localhost:4173')+'/sanctuary');
  await circle(p);
  await button(p,'Meet travelers at the Community Circle').click();
  // The menu closes and the traveller glides to the circle: wait until the drawn body stands still there, since the menu keeps the drawn place.
  await ui.walking(p);await p.evaluate(()=>new Promise(r=>setTimeout(r,300)));
  await p.waitForFunction(()=>{const c=document.querySelector('canvas[data-rendered-avatar]');if(!c)return false;const at=c.dataset.renderedX+','+c.dataset.renderedZ;if(window.stood?.at!==at)window.stood={at,since:performance.now()};return Number(c.dataset.renderedAt)-window.stood.since>900},null,{polling:150});
  await circle(p);
  await button(panel(p),'Join local social preview').click();
  await button(panel(p),'People').click();
  return p;
 }
 const a=await join(),b=await join();
 const presence=()=>panel(b).getByText('1 nearby · 1 in this room',{exact:true}).waitFor();
 await presence();
 await panel(b).getByText(/0\.0 world units/).waitFor();
 const start=Date.now();
 await ui.walk(a);
 await a.locator('button[aria-label="Move east"]:enabled').evaluate(el=>el.click());
 await panel(b).getByText(/0\.8 world units/).waitFor();
 console.log({tabs:2,delayMs:85,step:.8,observedMs:Date.now()-start,positionJson:await a.evaluate(()=>window.traffic)});
 await b.screenshot({path:out+'/room.png'});
 await circle(a);
 await button(panel(a),'Leave social room').click();
 await panel(b).getByText('No other travelers here yet.').waitFor();
 await button(panel(a),'Join local social preview').click();
 await presence();
 await a.close({runBeforeUnload:true});
 await panel(b).getByText('No other travelers here yet.').waitFor();
 assert.deepEqual(errors,[]);
 console.log('Leave, rejoin and tab close passed.');
}finally{await browser.close()}
