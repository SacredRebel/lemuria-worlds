// Look check: the same spot on Low, High and Automatic (and an evening on High), each with a screenshot and a rough frame time.
// Writes test-results/look-<pass>.png. Run from app/ after a build (see RULES.md).
import {createServer} from 'node:http';import {existsSync,readFileSync,statSync,mkdirSync} from 'node:fs';import {extname,join,normalize,sep} from 'node:path';import {fileURLToPath} from 'node:url';import {chromium} from 'playwright';
const dist=join(fileURLToPath(new URL('..',import.meta.url)),'dist'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;mkdirSync('test-results',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});
const KEY='lemuria:living-earth:v1:guest';
async function open(save){
 const ctx=await browser.newContext({viewport:{width:1280,height:720}});if(save)await ctx.addInitScript(([k,v])=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem(k,v);sessionStorage.setItem('seeded','1')}},[KEY,save]);
 const p=await ctx.newPage();p.on('pageerror',e=>console.log('pageerror',e.message));p.on('console',m=>{if(m.type()==='error')console.log('console',m.text().slice(0,200))});
 await p.goto(base+'/worlds/living-earth');await p.getByRole('button',{name:/^(Start|Continue) Game$/}).click({timeout:90000});
 await p.waitForFunction(()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=10,null,{timeout:120000});return{ctx,p};
}
const frames=p=>p.evaluate(()=>window.__livingEarth.frames);
async function measure(p){await p.waitForTimeout(4000);const a=await frames(p),t=Date.now();await p.waitForTimeout(5000);return((Date.now()-t)/Math.max(1,(await frames(p))-a)).toFixed(1)}
// First run: a fresh game, saved after a few seconds, gives the spot every pass starts from.
let {ctx,p}=await open(null);
console.log('renderer:',await p.evaluate(()=>{const c=document.createElement('canvas').getContext('webgl');const d=c.getExtension('WEBGL_debug_renderer_info');return c.getParameter(d.UNMASKED_RENDERER_WEBGL)}));
await p.keyboard.down('KeyW');await p.waitForTimeout(1200);await p.keyboard.up('KeyW');await p.waitForTimeout(6500);
const seed=JSON.parse(await p.evaluate(k=>localStorage.getItem(k),KEY));await ctx.close();
for(const [name,detail,clock] of [['low','light',8],['high','rich',8],['auto','auto',8],['high-evening','rich',56],['low-evening','light',56]]){
 const e={...seed,comfort:{...seed.comfort,detail},garden:{...seed.garden,clock}};({ctx,p}=await open(JSON.stringify(e)));
 const ms=await measure(p);await p.screenshot({path:`test-results/look-${name}.png`});
 console.log(name,'frame ms',ms,'detail',await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).comfort.detail,KEY));await ctx.close();
}
await browser.close();server.close();
