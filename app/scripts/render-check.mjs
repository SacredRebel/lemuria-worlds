// Fixed cameras for comparing rendering work in Living Earth: the same places, hours and lenses every time, with numbers.
//   node scripts/render-check.mjs --out <dir> [--dist <dir>] [--detail light,rich,ultra] [--shots terrain,water] [--size 1280x720] [--still] [--flight]
// --still draws native pixels in overlapping tiles at --size (7680x4320 for 8K) and writes a PNG with a .json beside it.
// --off land,near,... switches parts of the picture off (src/worlds/living-earth/render/parts.ts) to see what each one costs.
// --flight times every frame of one 1.6 km camera flight: long ones are the stalls of land and buildings arriving.
// Times come from whatever draws here. Without a graphics card that is a software renderer: compare them, do not quote them.
import {createServer} from 'node:http';import {existsSync,readFileSync,statSync,mkdirSync,writeFileSync} from 'node:fs';import {extname,join,normalize,resolve,sep} from 'node:path';import {fileURLToPath} from 'node:url';import {execFileSync} from 'node:child_process';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';
const {chromium}=createRequire(import.meta.url)('playwright');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]?.startsWith('--')||process.argv[i+1]===undefined?true:process.argv[i+1]};
const app=fileURLToPath(new URL('..',import.meta.url)),roots=[resolve(arg('dist',join(app,'dist'))),resolve(app,'../assets/export')],out=resolve(arg('out','test-results/render')),[W,H]=arg('size','1280x720').split('x').map(Number);mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.ktx2':'image/ktx2'};
/** eye and look: [x, metres above the ground, z]; `on` gives a fixed height instead (inside a building). */
export const SHOTS={
 terrain:{eye:[150,9,-210],look:[-330,-6,60],fov:50,hour:16.6},
 vista:{eye:[-560,46,860],look:[-1500,20,300],fov:45,hour:9.2},
 water:{eye:[-722,1.7,1003],look:[-728,1.2,1100],fov:55,hour:17.2},
 architecture:{eye:[-16,2.1,-24],look:[8,3,30],fov:50,hour:9.6},
 estate:{eye:[655,3.2,-62],look:[672,2.5,-92],fov:55,hour:16.8},
 interior:{eye:[2.5,2.9,33],look:[-9,2.6,28],on:true,fov:68,hour:10},
 character:{eye:[-3.2,1.5,-12.2],look:[-6,1.05,-16.4],fov:35,hour:9.6,player:[-6,-16.4,.6]},
 night:{eye:[-26,2.4,-38],look:[6,3,28],fov:55,hour:22.5},
 // The district of the footpaths (L74-05): botanical garden, first bridge, lake lookout.
 garden:{eye:[-44,6,178],look:[-68,.5,205],fov:50,hour:9.2},
 bridge:{eye:[-34,2.4,262],look:[-51,1.2,257],fov:50,hour:15.8},
 lookout:{eye:[-803,2.6,1030],look:[-770,1,1043],fov:54,hour:18.6},
 meadow:{eye:[-52,1.15,-96],look:[-70,.5,-124],fov:50,hour:17},
 wall:{eye:[4.5,1.65,8.5],look:[8,1.5,16],fov:50,hour:10.2,player:[-14,2,0]},
 masonry:{eye:[659,1.7,-79],look:[661.5,1.5,-92],fov:45,hour:16.8,player:[640,-60,0]},
 // Close cameras for docs/art-direction/LEMURIA-PHYSICAL-DETAIL-STANDARD.md: the Visitor Centre from 1.3 to 2 m, and its roof.
 'near-earth':{eye:[-3.31, 2.69, 26.23],look:[-2.01, 2.69, 26.12],on:true,fov:45,hour:10.2,player:[-14,2,0]},
 'near-door':{eye:[-7.43, 2.76, 20.25],look:[-7.27, 2.46, 22.36],on:true,fov:50,hour:10.2,player:[-14,2,0]},
 'near-post':{eye:[12.43, 2.26, 30.74],look:[10.96, 2.06, 31.46],on:true,fov:40,hour:10.2,player:[-14,2,0]},
 'near-roof':{eye:[9.35, 7.76, 22.15],look:[0.0, 5.26, 30.0],on:true,fov:50,hour:10.2,player:[-14,2,0]},
 // The three places every visual change is measured at (L84-01): the Temple of Resonance, the Signature Estate, the village.
 // Against the light: beams across the hall, a floor cushion at arm's length, and stone near enough to see into its joints.
 'temple-beams':{eye:[557.5,60.6,738.5],look:[535,63.6,745],on:true,fov:68,hour:16.6,player:[533,793,0]},
 'temple-cushion':{eye:[550.6,59.45,747.2],look:[552.45,58.5,747.45],on:true,fov:42,hour:16.2,player:[533,793,0]},
 'temple-stone':{eye:[537.6,60.1,762.8],look:[541.2,59.3,760.2],on:true,fov:46,hour:16.2,player:[533,793,0]},
 paving:{eye:[66,1.1,-93],look:[70,0,-97],fov:52,hour:9.6},
 'temple-approach':{eye:[531,2.2,790],look:[547.5,8,742.5],fov:55,hour:16.2,player:[533,793,0]},
 'temple-door':{eye:[543.2,61.2,775],look:[547.5,63.6,760],on:true,fov:60,hour:15.2,player:[545,778,0]},
 'temple-column':{eye:[535.2,60.2,766.5],look:[540.2,62.6,757.6],on:true,fov:50,hour:15.6,player:[532,769,0]},
 'temple-hall':{eye:[547.5,60.4,754],look:[547.5,63.4,732],on:true,fov:72,hour:9.6,player:[547.5,755.5,0]},
 'temple-wall':{eye:[549.5,60.2,744],look:[559.5,61.8,752],on:true,fov:60,hour:9.6,player:[547.5,741,0]},
 signature:{eye:[704,2.4,-409],look:[662,5,-424],fov:55,hour:9.4,player:[707,-408,0]},
 plaza:{eye:[49,2.2,-84],look:[76,2.6,-104],fov:55,hour:9.6,player:[47,-82,0]},
 'plaza-dawn':{eye:[49,2.2,-84],look:[76,2.6,-104],fov:55,hour:6.1},
 'plaza-midday':{eye:[49,2.2,-84],look:[76,2.6,-104],fov:55,hour:12.5},
 'plaza-golden':{eye:[49,2.2,-84],look:[76,2.6,-104],fov:55,hour:17.6},
 'plaza-night':{eye:[49,2.2,-84],look:[76,2.6,-104],fov:55,hour:21.5},
 'signature-room':{eye:[655.99,2.85,-430.5],look:[649.72,1.9,-426.38],on:true,fov:68,hour:10.4,player:[651.7,-426.8,0]},
 'signature-kitchen':{eye:[646.81,2.8,-429.44],look:[641.09,2.1,-427.04],on:true,fov:68,hour:10.4,player:[641.6,-427.8,0]},
 // The wellness resort (L88-02): furniture from standing and sitting height, each in the room it is used in.
 'resort-bed':{eye:[-10.9,1.9,-383.8],look:[-7.8,.85,-381.2],fov:62,hour:10.4,player:[-11.2,-378,0]},
 'resort-bath':{eye:[65.6,1.95,-391.1],look:[62.6,1,-393.2],fov:66,hour:10.4,player:[66,-392.6,0]},
 'resort-kitchen':{eye:[-146.6,1.9,-214.4],look:[-149.8,.9,-217.2],fov:62,hour:10.4,player:[-145,-213,0]},
 'resort-cushion':{eye:[-132.4,1.15,-241.5],look:[-133.9,.4,-242.5],fov:46,hour:10.4,player:[-132,-240.6,0]},
 'resort-sit':{eye:[53.1,1.5,-386.7],look:[50.45,.95,-388.2],fov:52,hour:10.4,player:[51.20,-388.20,0],sit:true},
 'resort-lounge':{eye:[54.1,1.75,-385.6],look:[50.8,.8,-388.4],fov:62,hour:10.4,player:[55.6,-385.4,0]},
 'resort-hall':{eye:[-7,1.9,-296.8],look:[-2,.9,-301],fov:62,hour:10.4,player:[-8,-297,0]},
 dusk:{eye:[-26,2.4,-38],look:[6,3,28],fov:55,hour:18.6},
};
if(process.argv[1]!==fileURLToPath(import.meta.url))throw Error('Run this file directly');
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=roots.map(d=>normalize(join(d,path))).find((f,i)=>f.startsWith(roots[i]+sep)&&existsSync(f)&&!statSync(f).isDirectory());if(!f){if(extname(path)){r.writeHead(404);r.end();return}f=join(roots[0],'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.LEMURIA_CHROMIUM||undefined,args:arg('gpu')?['--enable-gpu','--ignore-gpu-blocklist']:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const rev=execFileSync('git',['rev-parse','HEAD'],{cwd:app}).toString().trim(),dirty=execFileSync('git',['status','--porcelain'],{cwd:app}).toString().trim()!=='',KEY='lemuria:living-earth:v1:guest',rows=[];
// A still is drawn in tiles of about a quarter of its width, each a little wider than the part that is kept.
const still=Boolean(arg('still')),SMALL={width:320,height:180},FULL=still?{width:Math.min(W,2144),height:Math.min(H,1206)}:{width:W,height:H};
const renderer=async()=>{const p=await browser.newPage(),v=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2'),d=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(d.UNMASKED_RENDERER_WEBGL)});await p.close();return v};
/** Menus may keep part of the page: the page grows until the picture itself has the size asked for. */
async function fit(p){
 const box=()=>p.evaluate(()=>{const e=document.querySelector('.earth-view canvas')??document.querySelector('canvas');return[e.clientWidth,e.clientHeight]});
 // A slow computer takes seconds to lay the page out again. Measured too early, the picture still has its small size, the page was grown by
 // the difference and one version was drawn at 2240 x 1260 while the other had 1280 x 720. So: wait until the size has changed and stays.
 const settled=async from=>{let last=from;for(let i=0;i<120;i++){await p.waitForTimeout(250);const c=await box();if(String(c)!==String(from)&&String(c)===String(last))return c;last=c}return last};
 const small=await box();await p.setViewportSize(FULL);let c=await settled(small);
 if(c[0]!==FULL.width||c[1]!==FULL.height){await p.setViewportSize({width:FULL.width*2-c[0],height:FULL.height*2-c[1]});c=await settled(c)}
 if(c[0]!==FULL.width||c[1]!==FULL.height)throw Error(`The picture is ${c.join(' x ')} and not ${FULL.width} x ${FULL.height}`)}
async function open(detail){
 const ctx=await browser.newContext({viewport:SMALL});
 await ctx.addInitScript(([k,d])=>{const s=localStorage.getItem(k);if(s){const v=JSON.parse(s);v.comfort.detail=d==='cinematic'?'ultra':d;localStorage.setItem(k,JSON.stringify(v))}},[KEY,detail]);
 // Draws and triangles by the size of the picture they go into, counted at the graphics interface so older builds can be compared too.
 await ctx.addInitScript(()=>{performance.setResourceTimingBufferSize(10000);const G=WebGL2RenderingContext.prototype;let size='';window.__draws={};const v=G.viewport;G.viewport=function(x,y,w,h){size=w+'x'+h;return v.apply(this,arguments)};
  for(const[k,at,inst]of[['drawElements',1,0],['drawArrays',2,0],['drawElementsInstanced',1,4],['drawArraysInstanced',2,3]]){const was=G[k];G[k]=function(...a){const d=window.__draws[size]??=[0,0];d[0]++;if(a[0]===4)d[1]+=a[at]/3*(inst?a[inst]:1);return was.apply(this,a)}}});
 const p=await ctx.newPage(),bad=[],t0=Date.now();p.on('pageerror',e=>bad.push('page: '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))bad.push(m.text().slice(0,300))});
 // Report same-origin asset errors even if Three can keep drawing with a fallback.
 p.on('response',r=>{
  const url=new URL(r.url());
  if(url.origin===base&&r.status()>=400)bad.push(r.status()+' '+url.pathname);
 });
 const start=async()=>{await p.goto(base+'/worlds/living-earth?film=1'+(detail==='cinematic'?'&profile=cinematic':'')+(arg('off')?'&off='+arg('off'):''));
  // The game begins at once. A build from before that has a start card with one button: it is pressed there, so old builds can still be compared.
  const card=await p.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>/^(Start|Continue) Game$/.test(b.textContent.trim()))?'card':document.querySelector('.earth[data-playing]')&&'playing',null,{timeout:90000}).then(h=>h.jsonValue());
  if(card==='card')await p.getByRole('button',{name:/^(Start|Continue) Game$/}).click({timeout:90000});await p.waitForFunction(()=>window.__livingEarthFilm,null,{timeout:90000})};
 await start();await p.evaluate(()=>window.__livingEarthFilm.step(.35,6));
 // The first visit makes the save; the second one opens it with the detail asked for.
 await p.waitForFunction(k=>localStorage.getItem(k),KEY,{timeout:20000}).catch(()=>{});await start();
 return{ctx,p,bad,load:Date.now()-t0};
}
await Promise.all(String(arg('detail','rich')).split(',').map(async detail=>{
 const{ctx,p,bad,load}=await open(detail);
 await p.addStyleTag({content:'.earth-view~*,.earth-hud{visibility:hidden}.nm-menu{display:none}'});
 if(arg('flight')){// 1.6 km over the land in 240 frames at a small size, so what is timed is mostly arriving land, not drawn pixels.
  const row=await p.evaluate(async()=>{const f=window.__livingEarthFilm,k=(x,z,lx,lz)=>({eye:{x,y:f.height(x,z)+14,z},look:{x:lx,y:f.height(lx,lz)+4,z:lz},fov:55,hour:10});
   f.place(-700,900,0);await f.settle(100);if(!f.shot(JSON.stringify({format:'lemuria.living-earth.shot.v1',name:'flight',keys:[{at:0,...k(-700,900,-500,750)},{at:12,...k(600,-60,800,-210)}]})))throw Error('The flight was refused');
   f.seek(0);for(let i=0;i<8;i++)await f.step(.1);const ms=[];for(let i=0;i<240;i++){f.seek(i/20);const a=performance.now();await f.step(.05);ms.push(performance.now()-a);await new Promise(r=>setTimeout(r,8))}
   const o=[...ms].sort((a,b)=>a-b),mid=o[120],net=performance.getEntriesByType('resource');return{medianMs:Math.round(mid),p95Ms:Math.round(o[228]),worstMs:Math.round(o[239]),stalls:ms.filter(v=>v>mid+100).length,stallMs:Math.round(ms.reduce((t,v)=>t+Math.max(0,v-mid-100),0)),files:net.length,heaviest:net.map(r=>[new URL(r.name).pathname,Math.round(r.decodedBodySize/1e3)]).sort((a,b)=>b[1]-a[1]).slice(0,14),loadedMB:+(net.reduce((t,r)=>t+r.decodedBodySize,0)/1e6).toFixed(1),info:f.info?.()}}).catch(e=>({error:e.message}));
  console.log(JSON.stringify({detail,flight:row,visitsMs:load}));rows.push({detail,flight:row});await ctx.close();return;
 }
 for(const name of String(arg('shots',Object.keys(SHOTS).join())).split(',')){
  const s=SHOTS[name],t=Date.now();
  // Land and buildings arrive while the picture is small, so a software renderer is not kept busy with frames nobody sees.
  await p.setViewportSize(SMALL);
  const got=await p.evaluate(async({s,reach})=>{
   const f=window.__livingEarthFilm,at=([x,y,z])=>({x,y:s.on?y:f.height(x,z)+y,z});
   const spot=s.player??[s.eye[0]+3,s.eye[2]+3,0];f.shot(null);f.place(spot[0],spot[1],spot[2]);await f.settle(100);
   const key=()=>({eye:at(s.eye),look:at(s.look),fov:s.fov,hour:s.hour}),show=()=>{if(!f.shot(JSON.stringify({format:'lemuria.living-earth.shot.v1',name:'check',keys:[{at:0,...key()},{at:1,...key()}]})))throw Error('The shot was refused');f.seek(0)};
   show();const t=performance.now();await f.settle(reach);if(s.sit){if(!f.inside(spot[0],spot[1]))throw Error('No building here');await f.step(.1,4);if(!f.sit())throw Error('No seat within reach');await f.step(.1,12)}show();return{settleS:Math.round((performance.now()-t)/1000)};
  },{s,reach:Number(arg('reach',detail==='light'||detail==='mobile'?'200':'600'))}).catch(e=>({error:e.message}));
  if(!got.error&&!still){await fit(p);Object.assign(got,await p.evaluate(async()=>{
   const f=window.__livingEarthFilm;await new Promise(r=>setTimeout(r,250));for(let i=0;i<4;i++)await f.step(.35);for(let i=0;i<6;i++)await f.step(.1);
   const times=[];let url='';for(let i=0;i<4;i++){const a=performance.now();url=await f.frame(0);times.push(performance.now()-a)}
   // Twelve ordinary frames, each waited for to the last pixel: what the game itself draws, shadow turns included, without writing a picture.
   const gl=[...document.querySelectorAll('canvas')].map(c=>c.getContext('webgl2')).find(g=>g&&g.canvas.width>=300),px=new Uint8Array(4),each=[];window.__draws={};
   for(let i=0;i<12;i++){const a=performance.now();await f.step(1/60);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);each.push(performance.now()-a)}
   const passes=Object.fromEntries(Object.entries(window.__draws).map(([k,v])=>[k,[+(v[0]/12).toFixed(1),Math.round(v[1]/12)]]));
   times.sort((a,b)=>a-b);
   const resources=performance.getEntriesByType('resource'),sorted=each.slice().sort((a,b)=>a-b);
   return{url,medianDrawMs:(sorted[5]+sorted[6])/2,p95DrawMs:sorted[11],
    resourceCount:resources.length,transferBytes:resources.reduce((total,r)=>total+r.transferSize,0),ms:Math.round(times[1]),drawMs:+(each.reduce((a,b)=>a+b)/12).toFixed(1),passes,info:f.info?.(),heap:Math.round((performance.memory?.usedJSHeapSize??0)/1e6)};
  }).catch(e=>({error:e.message})))}
  if(!got.error&&still){await fit(p);const began=Date.now();Object.assign(got,await p.evaluate(async({W,H})=>{
   const f=window.__livingEarthFilm;await new Promise(r=>setTimeout(r,250));for(let i=0;i<4;i++)await f.step(.35);for(let i=0;i<6;i++)await f.step(.1);return{...await f.still(W,H),info:f.info?.()};
  },{W,H}).catch(e=>({error:e.message})));
   if(!got.error){const png=Buffer.from(got.url.split(',')[1],'base64'),file=`${name}-${detail}-${W}x${H}`,size=[png.readUInt32BE(16),png.readUInt32BE(20)];writeFileSync(join(out,file+'.png'),png);
    const about={file:file+'.png',size,sha256:createHash('sha256').update(png).digest('hex'),bytes:png.length,native:`${got.tiles} tiles of ${got.tile.join(' x ')} drawn pixels, joined; nothing enlarged`,profile:detail,camera:s,commit:rev,uncommitted:dirty,renderer:renderer(),renderS:Math.round((Date.now()-began)/1000),lastTile:got.info,made:new Date().toISOString()};
    about.renderer=await about.renderer;writeFileSync(join(out,file+'.json'),JSON.stringify(about,null,1));rows.push({detail,name,...about});console.log(JSON.stringify(about));continue}}
  if(got.error){console.log(detail,name,'FAILED',got.error);rows.push({detail,name,error:got.error});continue}
  const file=join(out,`${name}-${detail}.png`);
  if(got.url)writeFileSync(file,Buffer.from(got.url.split(',')[1],'base64'));
  const row={detail,name,size:[W,H],frameMs:got.ms,drawMs:got.drawMs,medianDrawMs:got.medianDrawMs,p95DrawMs:got.p95DrawMs,resourceCount:got.resourceCount,transferBytes:got.transferBytes,passes:got.passes,heapMB:got.heap,settleS:got.settleS,...got.info,tookS:Math.round((Date.now()-t)/1000)};rows.push(row);console.log(JSON.stringify(row));
 }
 rows.push({detail,loadMs:load,errors:[...new Set(bad)]});if(bad.length)console.log(detail,'errors',[...new Set(bad)].slice(0,5));await ctx.close();
}));
writeFileSync(join(out,'metrics.json'),JSON.stringify({commit:rev,uncommitted:dirty,renderer:await renderer(),shots:SHOTS,rows},null,1));
await browser.close();server.close();
