// Films the real game: the built app on this machine, its own film clock, its own controls, its own screen.
import {createRequire} from 'node:module';const {chromium}=createRequire('/opt/node-tools/')('playwright');
import {createServer} from 'node:http';import {existsSync,readFileSync,statSync,writeFileSync,mkdirSync} from 'node:fs';import {extname,join} from 'node:path';
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
export async function serve(dist,port=0){const s=createServer((q,r)=>{const p=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=join(dist,p);if(!existsSync(f)||statSync(f).isDirectory())f=join(dist,'index.html');r.writeHead(200,{'content-type':T[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});await new Promise(k=>s.listen(port,'127.0.0.1',k));return 'http://localhost:'+s.address().port}
export const SAVE=(detail='rich')=>JSON.stringify({version:1,plot:{name:'Quiet Oak',ground:'clover',accent:'terracotta',items:[]},comfort:{detail,reduced:false,guide:false},learned:['look','move','talk'],garden:{day:6,clock:20,beds:['sage','tomato','beans','squash','clover','yarrow','tomato','beans'].map((crop,i)=>({crop,growth:[1,.9,.8,1,.95,1,.7,1][i],health:1,water:.5,life:.7,mulch:.6}))}});
// Between pictures the game's clock still runs, but nothing is drawn: software drawing is the slow part.
export const SKIP=()=>{window.__skip=false;for(const C of[WebGL2RenderingContext]){for(const n of['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements','clear']){const f=C.prototype[n];C.prototype[n]=function(...a){if(!window.__skip)return f.apply(this,a)}}}};
export async function open(site,{w=1280,h=720,detail='rich',session=null}={}){
 const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']}),context=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1});await context.route(/^https:\/\//,r=>r.abort());await context.addInitScript(SKIP);
 await context.addInitScript(([s,q])=>{localStorage.setItem('lemuria:living-earth:v1:guest',s);if(q)localStorage.setItem('lemuria:living-earth:v1:'+JSON.parse(q).user.id,s);if(q&&!sessionStorage.getItem('signed')){localStorage.setItem('sb-localhost-auth-token',q);sessionStorage.setItem('signed','1')}},[SAVE(detail),session&&JSON.stringify(session)]);
 const page=await context.newPage();page.setDefaultTimeout(90000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(site+'/worlds/living-earth?film=1');await page.addStyleTag({content:'.earth{position:fixed!important;inset:0!important;z-index:9999}'});
 const go=page.getByRole('button',{name:/^(Start|Continue|Resume) Game$/,includeHidden:true});await go.waitFor({state:'attached'});await go.evaluate(b=>b.click());await page.waitForFunction(()=>window.__livingEarthFilm);
 const f=(k,...a)=>page.evaluate(([k,a])=>window.__livingEarthFilm[k](...a),[k,a]),skip=v=>page.evaluate(v=>{window.__skip=v},v);
 return{browser,context,page,errors,f,skip,
  async settle(){let r;for(let i=0;;i++)try{r=await f("settle");break}catch(e){if(i>6)throw e}await f("step",120,1);return r},
  async run(dt,n=1){await skip(true);await f('step',dt,n);await skip(false)},
  async shot(dt,path){await page.evaluate(async d=>{await window.__livingEarthFilm.frame(d,'image/jpeg',.3)},dt);await page.screenshot({path,type:'jpeg',quality:94})}};
}
