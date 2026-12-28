// Run against localhost Vite after npm run assets. Output is test evidence, never shipped.
import {chromium} from 'playwright';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const world=JSON.parse(readFileSync('../assets/export/worlds/living-earth/world.json'));
const views=[
 ['temple',world.resonance.find(b=>b.id==='grand-temple'),[4,2.1,10],[0,4,-6],'grand-temple.glb'],
 ['estate',world.estates.find(b=>b.model.includes('signature')),[0,1.62,-9],[5,1,0],'estate-lemuria-signature-estate.glb'],
 ['village',world.buildings.find(b=>b.id==='b029'),[4,2,9],[0,1.45,3],'village-01-farm-stand.glb']
];
const out='test-results/l84/'+(process.argv[2]??'run');
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 for(const detail of ['light','rich']){
  if(process.env.PROFILE && process.env.PROFILE!==detail)continue;
  const phone=detail==='light';
  const page=await browser.newPage({viewport:phone?{width:390,height:664}:{width:800,height:450},hasTouch:phone,isMobile:phone});
  const errors=[],loaded=new Set();
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,240))});
  page.on('response',r=>{if(r.headers()['content-type']?.includes('text/html')&&r.request().resourceType()!=='document')console.warn('HTML',r.url())});
  page.on('response',r=>{if(r.ok())loaded.add(r.url().split('/').pop());else console.warn(r.status(),r.url().slice(-90))});
  await page.route(/^https:/,r=>r.abort());
  await page.addInitScript(d=>localStorage.setItem('lemuria:living-earth:v1:guest',JSON.stringify({version:1,comfort:{detail:d,guide:false},learned:['look','move','talk']})),detail);
  await page.goto('http://127.0.0.1:5184/worlds/living-earth?film=1');
  console.log(await page.title());
  await page.waitForFunction(()=>window.__livingEarthFilm,null,{timeout:90000});
  for(const [name,b,eye,look,file] of views){
   if(process.env.VIEW && process.env.VIEW!==name)continue;
   const c=Math.cos(b.yaw??0),s=Math.sin(b.yaw??0);
   const point=([x,y,z])=>({x:b.x+x*c+z*s,y:b.pad+y,z:b.z-x*s+z*c});
   const shot={format:'lemuria.living-earth.shot.v1',name,keys:[0,2].map(at=>({at,eye:point(eye),look:point(look),hour:10,fov:phone?78:58}))};
   console.log(detail,name);
   const start=Date.now();
   await page.evaluate(async j=>{
    const f=window.__livingEarthFilm;
    if(!f.shot(j))throw Error('Rejected shot');
    f.seek(0);await f.settle(160);
   },JSON.stringify(shot));
   await page.waitForLoadState('networkidle');
   assert(loaded.has(file),'missing '+file);
   const settleMs=Date.now()-start;
   const {url,...report}=await page.evaluate(async()=>{
    const f=window.__livingEarthFilm;
    await f.frame(0);
    const url=await f.frame(0,'image/png');
    const samples=[];
    for(let i=0;i<5;i++){
     const t=performance.now(),pending=f.step(0);
     samples.push(performance.now()-t);
     await pending;
    }
    return {url,info:f.info(),tickSubmitMs:samples};
   });
   const base=out+'/'+detail+'-'+name;
   writeFileSync(base+'.png',Buffer.from(url.split(',')[1],'base64'));
   writeFileSync(base+'.json',JSON.stringify({shot,settleMs,...report,errors},null,2));
   console.log(report);
   assert.deepEqual(errors,[]);
  }
  await page.close();
 }
}finally{await browser.close()}
