import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const out='test-results/explore';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const baseline=process.argv.includes('--baseline');
try {
 for(const width of process.env.WIDTH?[Number(process.env.WIDTH)]:[1280,390]){
  const page=await browser.newPage({viewport:{width,height:844},hasTouch:width===390});
  page.setDefaultTimeout(90000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const proto=WebGL2RenderingContext.prototype;
   let draws=0,last=0;
   for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
    const original=proto[key];
    proto[key]=function(...args){draws++;return original.apply(this,args)};
   }
   window.framesSample=[];
   requestAnimationFrame(function tick(t){
    if(draws)window.framesSample.push([t-last,draws]);
    draws=0;last=t;requestAnimationFrame(tick);
   });
  });
  await page.goto((process.env.BASE||'http://localhost:4173')+'/sanctuary');
  await page.locator('canvas').first().scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>window.framesSample.length>=6,null,{timeout:90000});
  const start=await page.evaluate(()=>{window.framesSample=[];return performance.now()});
  await page.keyboard.down('w');
  await page.waitForTimeout(950);
  await page.keyboard.up('w');
  await page.waitForFunction(()=>window.framesSample.length>=20,null,{timeout:90000});
  console.log({width,baseline,start,...await page.evaluate(()=>{
   const p95=i=>window.framesSample.map(f=>f[i]).sort((a,b)=>a-b)[Math.ceil(window.framesSample.length*.95)-1];
   return {samples:window.framesSample.length,p95:p95(0),draws:p95(1),heap:performance.memory.usedJSHeapSize,bytes:performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0)};
  })});
  if(!baseline){
   await page.getByRole('button',{name:'Explore controls'}).click();
   const stick=page.getByLabel('Move stick',{exact:true});
   await stick.scrollIntoViewIfNeeded();
   await stick.hover({position:{x:40,y:15}});
   await page.mouse.down();
   await page.getByTestId('explorer-gait').filter({hasText:/Walking|Running/}).waitFor();
   await page.mouse.up();
   await page.getByRole('button',{name:'Jump',exact:true}).click();
   await page.getByTestId('explorer-gait').filter({hasText:'Standing'}).waitFor();
   await page.waitForTimeout(800);
   await page.locator('canvas').first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  }
  await page.screenshot({path:out+'/'+(baseline?'before':'after')+width+'.png'});
  assert.deepEqual(errors,[]);
  await page.close();
 }
} finally {await browser.close()}
