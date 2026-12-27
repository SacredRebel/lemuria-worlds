// Native Living Earth acceptance, not a standalone scene. Run after assets/build.
// Default: 24 uninterrupted solar hours at the village. --probe: controlled clock/weather phases.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {join,resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';
const app=fileURLToPath(new URL('..',import.meta.url)),dist=resolve(app,'dist'),out=resolve(app,'test-results/l80-05-day'),probe=process.argv.includes('--probe');
assert.ok(existsSync(join(dist,'index.html')),'Build existing game first');mkdirSync(out,{recursive:true});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.glb':'model/gltf-binary','.wasm':'application/wasm','.ktx2':'image/ktx2'};
const server=createServer((req,res)=>{try{let p=resolve(dist,'.'+decodeURIComponent(new URL(req.url,'http://x').pathname));if(p!==dist&&!p.startsWith(dist+sep)){res.writeHead(403);return res.end()}if(!existsSync(p)||statSync(p).isDirectory()){if(extname(p)){res.writeHead(404);return res.end()}p=join(dist,'index.html')}res.writeHead(200,{'content-type':mime[extname(p)]??'application/octet-stream'});res.end(readFileSync(p))}catch{res.writeHead(500);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser,context,page;const samples=[],errors=[];let passed=false;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 context=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:out,size:{width:1280,height:720}}});
 await context.route(/^https:\/\//,r=>r.abort());page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:'+server.address().port+'/worlds/living-earth');await ui.ready(page);await page.locator('main.earth[data-playing]').waitFor({state:'attached',timeout:180000});if(await page.getByTestId('tale-intro').count())await page.getByRole('option',{name:'Skip the prologue'}).click();
 await page.waitForFunction(()=>window.__livingEarth?.arrived&&window.__life?.state()==='ready'&&typeof window.__life.day==='function'&&typeof window.__districtLife==='function',null,{timeout:240000});
 const sample=()=>page.evaluate(()=>({...window.__life.day(),districts:window.__districtLife()}));
 const capture=async(name)=>{const s=await sample();samples.push({name,...s});await page.screenshot({path:join(out,name+'.png')});return s};
 if(probe){
  for(const [name,hour,rain] of [['dawn',7.2,0],['midday',11,0],['golden',18.4,0],['night',23,0],['rain',10,1],['clearing',10,0]]){
   await page.evaluate(({hour,rain})=>{window.__earthClimate={hour,rain}}, {hour,rain});await page.waitForTimeout(12000);const s=await capture('probe-'+name);assert.ok(s.people.length>=4,'NPC cast missing');assert.equal(s.hour,hour);if(name==='night')assert.ok(s.people.filter(p=>p.doing==='at home').length>=s.people.length-1,'night schedule');if(name==='rain')assert.ok(s.people.filter(p=>p.doing.includes('shelter')).length>=s.people.length-1,'rain schedule');
  }
 }else{
  let last=(await sample()).hour,total=0;const start=Date.now(),bins=new Set();
  while(total<24){assert.ok(Date.now()-start<32*60*1000,'solar clock did not complete an active day');const s=await sample();const delta=(s.hour-last+24)%24;assert.ok(delta<2,'clock jumped; not an uninterrupted day');total+=delta;last=s.hour;
   const bin=Math.floor(s.hour);if(!bins.has(bin)){bins.add(bin);await capture('hour-'+String(bin).padStart(2,'0'))}await page.waitForTimeout(5000);
  }
  assert.equal(bins.size,24,'missing solar hours');assert.ok(samples.some(s=>s.hour>8&&s.hour<18&&s.people.some(p=>p.visible)),'no daytime visible villagers');assert.ok(samples.some(s=>s.hour>22&&s.people.some(p=>p.doing==='at home')),'no nighttime home schedule');
 }
 for(const s of samples){assert.ok(s.districts.loaded<=6,'district render selection budget');assert.ok(s.districts.eligible>0,'no eligible district inhabitants')}
 assert.deepEqual(errors,[]);passed=true;
}finally{if(context)await context.close();if(browser)await browser.close();server.close();writeFileSync(join(out,'manifest.json'),JSON.stringify({mode:probe?'controlled phase probe':'natural solar cycle',passed,errors,samples,limits:'Village runtime recording with district selection telemetry. Not an actual district walk or physical-device acceptance. Review video for wildlife, foliage, water, light and audio.'},null,2));}
