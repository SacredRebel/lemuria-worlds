// Browser gate for the opt-in input path, tab-local return and the real Village GLB.
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

const out='test-results/explore';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
 p.setDefaultTimeout(90000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 // Settings and practice open as sheets over the walk.
 const sheet=async(id,open=true)=>{const tab=p.locator(`[aria-controls="sheet-${id}"]`);if((await tab.getAttribute('aria-expanded')==='true')!==open)await tab.click()};
 const button=name=>p.getByRole('button',{name,exact:true});
 await p.addInitScript(()=>{
  window.locations=0;
  navigator.geolocation.getCurrentPosition=()=>{window.locations++};
  window.pad=null;
  navigator.getGamepads=()=>[window.pad];
 });
 await p.goto((process.env.BASE||'http://localhost:4173')+'/sanctuary');
 await button('Explore controls').click();
 const scene=p.locator('canvas[data-rendered-avatar]').first();
 await scene.waitFor();
 const body=await scene.getAttribute('data-rendered-avatar');
 await p.getByLabel('Walk to',{exact:false}).first().selectOption({index:1});
 await p.getByLabel('First person').check();
 await sheet('comfort');
 await p.getByLabel('Reduced motion').check();
 await sheet('comfort',false);
 await p.getByLabel('Crouch').check();
 await scene.scrollIntoViewIfNeeded();
 await p.waitForTimeout(1200);
 await p.screenshot({path:out+'/first-person.png'});
 await p.getByLabel('Crouch').uncheck();
 await p.getByLabel('First person').uncheck();
 await p.evaluate(()=>{window.pad={mapping:'standard',axes:[0,-1,.25,0],buttons:[{pressed:false}]}});
 await p.getByTestId('explorer-gait').filter({hasText:'Walking'}).waitFor();
 await p.evaluate(()=>{window.pad=null});
 await p.getByTestId('explorer-gait').filter({hasText:'Standing'}).waitFor();
 console.log('Standard controller simulation passed');
 const cdp=await p.context().newCDPSession(p);
 await scene.scrollIntoViewIfNeeded();
 const points=[];
 for(const name of ['Move stick','Turn stick']){
  const box=await p.getByLabel(name,{exact:true}).boundingBox();
  points.push({x:box.x+40+(points.length?26:0),y:box.y+(points.length?40:16),id:points.length});
 }
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
 await p.getByTestId('explorer-gait').filter({hasText:/Walking|Running/}).waitFor();
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await p.getByTestId('explorer-gait').filter({hasText:'Standing'}).waitFor();
 console.log('Two simultaneous touch pointers and release passed');
 await sheet('journey');
 await p.getByText(/Garden observation/).click();
 await button('Explore remotely').click();
 await button('Planted soil').click();
 await p.getByText(/Practice complete/).first().waitFor();
 assert.equal(await p.evaluate(()=>window.locations),0);
 await sheet('journey',false);
 await button('Visit village buildings').click();
 await p.getByTestId('village-card-farm-stand').click();
 await button('Enter').click();
 await p.waitForFunction(()=>window.__lemuriaResidence?.inside&&!window.__lemuriaResidence.guiding);
 console.log('Farm Stand entered');
 await p.getByTestId('residence-canvas').scrollIntoViewIfNeeded();
 await p.screenshot({path:out+'/farm-stand.png'});
 await p.getByRole('link',{name:'Return to Sanctuary',exact:true}).click();
 await scene.waitFor();
 assert.equal(await scene.getAttribute('data-rendered-avatar'),body);
 assert.equal(await p.getByLabel('Walk to',{exact:false}).first().inputValue(),'1');
 assert.equal(await button('Explore controls').getAttribute('aria-pressed'),'true');
 assert.deepEqual(errors,[]);
 console.log('Remote practice, avatar, destination and return passed.');
}finally{await browser.close()}
