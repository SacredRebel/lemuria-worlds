// Measuring only, for the branch lab/W5-fps: two builds of the game on one computer, taken in turn.
//   node scripts/lab-fps.mjs <app folder before> <app folder after>
// Both folders hold the same render-check.mjs and their own dist and assets/export. Without a graphics card this is a software
// renderer: only the ratio between the two means anything. LAB=light,auto,rich  ROUNDS=3  SHOTS=architecture,meadow  PARTS=grass,…  SIZES=0
import {execFile} from 'node:child_process';import {createServer} from 'node:http';import {existsSync,mkdtempSync,readFileSync,statSync} from 'node:fs';import {tmpdir} from 'node:os';import {extname,join,normalize,resolve,sep} from 'node:path';import {createRequire} from 'node:module';import {gzipSync} from 'node:zlib';import assert from 'node:assert/strict';
const [before,after]=process.argv.slice(2).map(p=>resolve(p)),apps={before,after},env=(k,d)=>(process.env[k]??d).split(',').filter(Boolean);
const settings=env('LAB','light,auto,rich'),shots=env('SHOTS','architecture,meadow'),parts=env('PARTS','grass,plants,brush,floor,woods,houses,life,walls,land'),rounds=Number(process.env.ROUNDS??3);
export const median=a=>{const o=[...a].sort((x,y)=>x-y),m=o.length>>1;return o.length%2?o[m]:(o[m-1]+o[m])/2};
assert.equal(median([3,1,2]),2);assert.equal(median([1,4,2,3]),2.5);
/** The numbers also go to the run's notes, which can be read without signing in. */
const say=(title,lines)=>{console.log('\n== '+title+'\n'+lines.join('\n'));if(process.env.GITHUB_ACTIONS)console.log(`::notice title=${title}::${lines.join('%0A')}`)};
const run=(which,detail,off)=>new Promise(done=>{const out=mkdtempSync(join(tmpdir(),'lab-'));
 execFile(process.execPath,['scripts/render-check.mjs','--out',out,'--detail',detail,'--shots',shots.join(),...(off?['--off',off]:[])],{cwd:apps[which],timeout:25*60000,maxBuffer:1e8},(e,so,se)=>{let rows=[];try{rows=JSON.parse(readFileSync(join(out,'metrics.json'),'utf8')).rows}catch{/* said below */}
  const got=Object.fromEntries(rows.filter(r=>r.name&&!r.error).map(r=>[r.name,r])),wrong=[...rows.flatMap(r=>r.error?[r.name+': '+r.error]:r.errors??[]),...(e?[String(se||so).slice(-600)]:[])];
  for(const s of shots)if(!got[s])wrong.push(s+' was not measured');
  console.log(which,detail,off?'without '+off:'',shots.map(s=>s+' '+(got[s]?.drawMs??'-')+' ms, '+(got[s]?.draws??'-')+' draws, '+(got[s]?.triangles??'-')+' triangles').join(' | '),wrong.length?'WRONG '+wrong.join(' ; '):'');done({got,wrong})})});
let failed=false;const full={};
for(const d of settings){const all={before:[],after:[]};
 for(let i=0;i<rounds;i++)for(const w of i%2?['after','before']:['before','after'])all[w].push(await run(w,d));
 full[d]=all;const lines=[];
 for(const s of shots){const ms=w=>all[w].flatMap(r=>r.got[s]?[r.got[s].drawMs]:[]),b=ms('before'),a=ms('after');if(b.length<rounds||a.length<rounds){failed=true;lines.push(s+': only '+b.length+' before and '+a.length+' after of '+rounds)}if(!b.length||!a.length)continue;
  const last=w=>all[w].findLast(r=>r.got[s]).got[s],B=last('before'),A=last('after');
  lines.push(`${s}: a picture takes ${(median(a)/median(b)).toFixed(2)} times as long (before ${b.join(', ')} ms; after ${a.join(', ')} ms); draws ${B.draws} to ${A.draws}; triangles ${B.triangles} to ${A.triangles}; textures ${B.textures} to ${A.textures}`)}
 for(const w of['before','after']){const x=[...new Set(all[w].flatMap(r=>r.wrong))];if(x.length)lines.push('errors '+w+': '+x.slice(0,4).join(' ; ').slice(0,900))}
 say('speed on '+d,lines)}
// What each part costs: the whole picture less the picture without it, in both builds. Default is Low here, so it is not taken twice.
for(const d of settings.filter(d=>d!=='auto')){const lines=[];for(const part of parts){const without={before:[],after:[]};for(let i=0;i<(d==='light'?2:1);i++)for(const w of i%2?['after','before']:['before','after'])without[w].push(await run(w,d,part));
  lines.push(part+': '+shots.map(s=>s+' '+['before','after'].map(w=>{const t=full[d][w].flatMap(r=>r.got[s]?[r.got[s].drawMs]:[]),q=without[w].flatMap(r=>r.got[s]?[r.got[s].drawMs]:[]);return !q.length||!t.length?'?':Math.round(median(t)-median(q))+' ms'}).join(' to ')).join(' | '))}
 if(lines.length)say('cost of each part on '+d,lines)}
// What a new visitor downloads until the village stands and the line has been quiet for 20 seconds.
if(process.env.SIZES!=='0'){const {chromium}=createRequire(join(after,'package.json'))('playwright'),types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.svg':'image/svg+xml'},lines=[];
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),KEY='lemuria:living-earth:v1:guest';
 for(const w of['before','after']){let seen=new Map(),at=Date.now();const roots=[join(apps[w],'dist'),resolve(apps[w],'../assets/export')];
  const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=roots.map(d=>normalize(join(d,path))).find((f,i)=>f.startsWith(roots[i]+sep)&&existsSync(f)&&!statSync(f).isDirectory());at=Date.now();if(!f){if(extname(path)){r.writeHead(404);return r.end()}f=join(roots[0],'index.html')}
   const b=readFileSync(f),t=types[extname(f)];if(!seen.has(path))seen.set(path,t?gzipSync(b).length:b.length);r.writeHead(200,{'content-type':t??'application/octet-stream'});r.end(b)});await new Promise(k=>server.listen(0,k));const url='http://localhost:'+server.address().port+'/worlds/living-earth';
  const visit=async state=>{const c=await browser.newContext({viewport:{width:1280,height:720},...(state&&{storageState:state})}),p=await c.newPage();seen=new Map();at=Date.now();await p.goto(url,{timeout:120000});
   const there=await p.waitForFunction(()=>window.__livingEarth?.arrived&&window.__livingEarth.houses>=1,null,{timeout:240000,polling:1000}).then(()=>true,()=>false);const end=Date.now()+300000;while(Date.now()-at<20000&&Date.now()<end)await p.waitForTimeout(1000);
   const got=[...seen],quiet=Date.now()-at>=20000,kept=await c.storageState();await c.close();return{got,quiet,there,kept}};
  const low=await visit(),state=low.kept,save=state.origins.flatMap(o=>o.localStorage).find(e=>e.name===KEY);let high=null;if(save){const v=JSON.parse(save.value);v.comfort.detail='rich';save.value=JSON.stringify(v);high=await visit(state)}
  for(const[n,v]of[['Low, the default on weak graphics',low],['High, the default on a strong computer',high]]){if(!v){failed=true;lines.push(w+' '+n+': no save was written, not measured');continue}const mb=(v.got.reduce((t,e)=>t+e[1],0)/1e6).toFixed(1);if(!v.there||!v.quiet)failed=true;
   lines.push(`${w}, ${n}: ${mb} MB in ${v.got.length} files${v.there&&v.quiet?'':' (NOT finished)'}; largest ${v.got.sort((a,b)=>b[1]-a[1]).slice(0,6).map(([f,b])=>f.split('/').pop()+' '+(b/1e6).toFixed(1)).join(', ')}`)}
  await new Promise(k=>{server.close(k);server.closeAllConnections()})}
 await browser.close();say('download on first arrival',lines)}
process.exit(failed?1:0);
