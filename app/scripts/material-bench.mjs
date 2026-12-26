// Nine materials under four lights, drawn by the game's own renderer, before and after a change.
//   node scripts/material-bench.mjs --out <dir> [--src <checkout>/app/src] [--profile ultra] [--materials bronze,linen] [--lights sun,evening] [--size 720x540] [--measure]
// --src points at another checkout to draw the same scene with its code. Needs `npm run assets`. Times come from whatever draws here:
// without a graphics card that is a software renderer, so compare them and do not quote them.
import {build} from 'esbuild';import {createServer} from 'node:http';import {createRequire} from 'node:module';
import {existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';import {extname,join,normalize,resolve,sep} from 'node:path';
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k),v=process.argv[i+1];return i<0?d:v===undefined||v.startsWith('--')?true:v};
const app=resolve(import.meta.dirname,'..'),src=resolve(arg('src',join(app,'src'))),out=resolve(arg('out','test-results/materials')),[W,H]=arg('size','720x540').split('x').map(Number),profiles=arg('profile','ultra').split(',');
const materials=arg('materials','limestone,timber,clay,bronze,linen,skin,fur,glass,water').split(','),lights=arg('lights','neutral,sun,interior,evening').split(',');mkdirSync(out,{recursive:true});
const root={name:'checkout',setup(b){
 // A file the older checkout does not have yet is an empty module.
 b.onResolve({filter:/^@src\//},a=>{const p=join(src,a.path.slice(5)),f=['.ts','.tsx','/index.ts'].map(e=>p+e).find(existsSync);return f?{path:f}:{path:p,namespace:'none'}});b.onLoad({filter:/.*/,namespace:'none'},()=>({contents:'export{}'}));
 b.onResolve({filter:/^@\//},a=>{const p=join(src,a.path.slice(2)),f=[p,...['.ts','.tsx','/index.ts','/index.tsx'].map(e=>p+e)].find(q=>existsSync(q)&&statSync(q).isFile());return{path:f??p}})}};
const made=await build({entryPoints:[join(app,'scripts/material-bench/scene.tsx')],bundle:true,write:false,format:'esm',target:'es2022',jsx:'automatic',outdir:'x',plugins:[root],nodePaths:[join(app,'node_modules')],loader:{'.woff2':'dataurl','.svg':'dataurl'},define:{'import.meta.env':'{}','process.env.NODE_ENV':'"production"'},resolveExtensions:['.ts','.tsx','.mjs','.js','.json'],logLevel:'error'});
const js=made.outputFiles.find(f=>f.path.endsWith('.js')).contents,html='<!doctype html><style>html,body,#bench{margin:0;height:100%;background:#000}</style><div id=bench></div><script type=module src=/bench.js></script>';
const assets=resolve(app,'../assets/export'),types={'.js':'text/javascript','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.ktx2':'image/ktx2'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);if(path==='/'||path==='/bench.js'){r.writeHead(200,{'content-type':path==='/'?'text/html':types['.js']});return r.end(path==='/'?html:js)}
 const f=normalize(join(assets,path));if(!f.startsWith(assets+sep)||!existsSync(f)||statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));
const {chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),rows=[];
const one=async(profile,some,measure)=>{const p=await browser.newPage({viewport:{width:W,height:H}}),bad=[];p.on('pageerror',e=>bad.push(e.message));p.on('console',m=>{if(m.type()==='error')bad.push(m.text().slice(0,900))});
 const t=Date.now();await p.goto(`http://localhost:${server.address().port}/?profile=${profile}`);
 for(let i=0;;i++){if(await p.evaluate(()=>{try{window.__bench?.step(.05);return Boolean(window.__bench?.ready())}catch(e){return String(e)}})===true)break;if(i>300)throw Error('Never ready: '+bad.join('\n'));await p.waitForTimeout(150)}
 const load=Date.now()-t;
 for(const l of some)for(const m of materials){if(profile==='mobile'&&m==='water')continue;
  const r=await p.evaluate(({m,l,measure})=>{const b=window.__bench;b.set(m,l);for(let i=0;i<5;i++)b.step(.5);const ms=measure?b.time(9):null,sway=measure?b.sway():null;for(let i=0;i<2;i++)b.step(.5);return{url:b.shot(),ms,sway,...b.info()}},{m,l,measure});
  writeFileSync(join(out,`${m}-${l}-${profile}.png`),Buffer.from(r.url.split(',')[1],'base64'));delete r.url;rows.push({profile,material:m,light:l,...r,loadMs:load})}
 if(bad.length){console.log('ERRORS',[...new Set(bad)].slice(0,4).join('\n'));process.exitCode=1}await p.close()};
// Pictures side by side; anything timed runs alone.
for(const profile of profiles)if(arg('measure'))await one(profile,lights,true);else await Promise.all(lights.map(l=>one(profile,[l],false)));
writeFileSync(join(out,'materials.json'),JSON.stringify({src,size:[W,H],rows},null,1));if(arg('measure'))console.table(rows.map(({profile,material,light,ms,sway,loadMs,heapMB,calls,programs})=>({profile,material,light,ms:+ms.toFixed(1),sway:+sway.toFixed(3),loadMs,heapMB,calls,programs})));
await browser.close();server.close();
