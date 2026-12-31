// How a part of the city's look changes the picture and what it costs: the same places, the same moment, without the part and with it.
//   node scripts/city-look-check.mjs --part air --out <dir> [--dist <dir>] [--shots frame,start,sun,plaza,hills,keeper,market] [--levels low,high] [--sizes pc,phone] [--times 20]
// Two pages: one has `?<part>=off` in the address (several: air,cloth), the other has not. Chance is the same on both and the clock stands still between frames.
// Times: both are asked in turn for frames that are waited for to the last pixel, so whatever else the computer does hits both.
// Without a graphics card that is a software renderer: compare the times, do not quote them. `--only after` takes the one page alone, for tuning.
import {createServer} from 'node:http';import {existsSync,readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';import {extname,join,normalize,resolve,sep} from 'node:path';import {fileURLToPath} from 'node:url';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]},app=fileURLToPath(new URL('..',import.meta.url)),roots=[resolve(arg('dist',join(app,'dist'))),resolve(app,'../assets/export')],out=resolve(arg('out','test-results/city-look')),TIMES=Number(arg('times','20')),PART=arg('part','air').split(','),only=arg('only','');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.ktx2':'image/ktx2','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=roots.map(d=>normalize(join(d,path))).find((f,i)=>f.startsWith(roots[i]+sep)&&existsSync(f)&&!statSync(f).isDirectory());if(!f){if(extname(path)){r.writeHead(404);r.end();return}f=join(roots[0],'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const SIZE={pc:{viewport:{width:1280,height:720}},phone:{viewport:{width:390,height:844},isMobile:true,hasTouch:true}};
/** `at` is where the player stands and looks (x, z, yaw); the camera is the game's own, over the shoulder. `frame` is the start screen's own picture. */
const SHOTS={frame:{frame:true},start:{},sun:{at:[-9,14,-1.5]},plaza:{at:[3,17,Math.PI]},hills:{at:[20,20,2.2]},back:{at:[0,30,0]},market:{at:[-14,46,-2.2]},keeper:{door:'living-earth'},door:{door:'black-mountain'},evening:{at:[3,17,Math.PI],dusk:1}};
const list=(k,d)=>String(arg(k,d)).split(','),errors=[],rows=[];
async function city(size,level,off){
 const ctx=await browser.newContext({...SIZE[size],deviceScaleFactor:1}),p=await ctx.newPage();
 p.on('pageerror',e=>errors.push('page: '+e.message));p.on('console',m=>{const t=m.text();if(m.type()==='error'&&!/ERR_|Failed to load/.test(t)||/light model changed/.test(t))errors.push(t.slice(0,600))});
 await p.addInitScript(l=>{let s=7;Math.random=()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};localStorage.setItem('lemuria-shared-v1',JSON.stringify({quality:l==='low'?'light':l==='high'?'full':'auto',sound:0}))},level);
 // The picture is read after the frame, so its buffer is kept, on both pages alike.
 await p.clock.install();await p.addInitScript(()=>{const was=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,o){return was.call(this,k,/webgl/.test(k)?{...o,preserveDrawingBuffer:true}:o)}});
 await p.goto(base+'/sanctuary?place=arrival&film=1'+(off?PART.map(k=>`&${k}=off`).join(''):''),{timeout:120000});
 await p.waitForFunction(()=>document.querySelector('.city[data-ready]')&&window.__city?.play.body,null,{timeout:150000});await p.evaluate(()=>window.__city.play.city.whole);
 await p.waitForTimeout(3000);await p.clock.pauseAt(Date.now()+20000);
 return{ctx,p,frame:()=>p.clock.runFor(17),
  to:async s=>{await p.evaluate(s=>{const c=window.__city,near=(x,z,yaw,by)=>[x+Math.sin(yaw)*by,z+Math.cos(yaw)*by];if(s.door){const k=c.play.life.souls.get(s.door).home,[x,z]=near(k.x,k.z,k.yaw+.35,2.1);c.go(x,z,Math.atan2(k.x-x,k.z-z)+.5)}else c.go(...(s.at??[.5,75.1,Math.PI]));c.sim(.5)},s);
   // whoever stands near is dressed now: their files come in real time, their body in the page's own
   for(let i=0;i<8;i++){await p.clock.fastForward(120);await p.waitForTimeout(500)}
   await p.evaluate(s=>{const c=window.__city;c.sim(5);c.play.body.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});if(s.dusk!==undefined){const e=c.play.city.evening;c.play.city.evening=()=>e(s.dusk);e(s.dusk)}},s);await p.clock.runFor(60)},
  shot:async s=>{await p.evaluate(f=>{if(f)window.__city.play.since=-1e-6},s.frame);await p.clock.runFor(17);const b=await p.evaluate(()=>document.querySelector('.city canvas').toDataURL('image/png'));if(s.frame)await p.evaluate(()=>{window.__city.play.since=9});return Buffer.from(b.split(',')[1],'base64')}};
}
const timed=async v=>{const a=performance.now();await v.frame();await v.p.evaluate(()=>{const g=document.querySelector('.city canvas').getContext('webgl2'),px=new Uint8Array(4);g.bindFramebuffer(g.FRAMEBUFFER,null);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)});return performance.now()-a};
const middle=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
for(const size of list('sizes','pc,phone'))for(const level of list('levels','low,high'))try{
 const t=Date.now(),[on,off]=await Promise.all([only==='before'?null:city(size,level,false),only==='after'?null:city(size,level,true)]);
 for(const name of list('shots','start,sun,plaza')){await Promise.all([on?.to(SHOTS[name]),off?.to(SHOTS[name])]);const row={name,size,level};
  for(const[word,v]of[['before',off],['after',on]])if(v)writeFileSync(join(out,`${name}-${size}-${level}-${word}.png`),await v.shot(SHOTS[name]));
  if(on&&off&&TIMES){const a=[],b=[];for(let i=0;i<TIMES+3;i++)for(const[v,to]of i%2?[[off,a],[on,b]]:[[on,b],[off,a]]){const ms=await timed(v);if(i>2)to.push(ms)}Object.assign(row,{beforeMs:+middle(a).toFixed(1),afterMs:+middle(b).toFixed(1),percent:+((middle(b.map((v,i)=>v/a[i]))-1)*100).toFixed(1)})}
  row.atS=Math.round((Date.now()-t)/1000);rows.push(row);console.log(JSON.stringify(row))}
 await on?.ctx.close();await off?.ctx.close();
}catch(e){console.log(size,level,'FAILED',e.message.slice(0,400));rows.push({size,level,error:e.message.slice(0,400)})}
writeFileSync(join(out,arg('list','numbers')+'.json'),JSON.stringify({part:PART,rows,errors:[...new Set(errors)]},null,1));if(errors.length)console.log('errors',[...new Set(errors)].slice(0,8));
await browser.close();server.close();
