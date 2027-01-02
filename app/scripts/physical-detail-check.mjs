// Execute from app. Offline GLB comparison, then optional matched native runtime screenshots.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {join,normalize,sep,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildTemple,writeGlb,interaction} from './assets/resonance-temple-generator.mjs';
import {isMeditationCushion} from './assets/resonance/cushion-detail.mjs';
import {stand} from './assets/resonance/campus.mjs';
const app=fileURLToPath(new URL('..',import.meta.url)),out=join(app,'test-results','physical-detail');
mkdirSync(out,{recursive:true});
const hash=b=>createHash('sha256').update(b).digest('hex');
const digest=a=>hash(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const a=buildTemple({physicalDetail:false}),b=buildTemple(),before=writeGlb(a),after=writeGlb(b);
assert.deepEqual(a.campus.seats,b.campus.seats);assert.deepEqual(a.campus.solid,b.campus.solid);assert.deepEqual(interaction(a.campus),interaction(b.campus));assert.equal(digest(a.walk),digest(b.walk));
assert.deepEqual([...a.parts.keys()],[...b.parts.keys()]);
for(const [k,v] of a.parts)if(k!=='cloth'&&k!=='sand'){assert.equal(digest(v.p),digest(b.parts.get(k).p),k);assert.equal(digest(v.n),digest(b.parts.get(k).n),k);}
const seats=b.campus.shapes.filter(isMeditationCushion).length;
assert.equal(seats,b.campus.seats.length);assert.ok(seats>0);assert.equal(before.draws,after.draws);
const tris=(t,k)=>t.parts.get(k).p.length/9;assert.equal(tris(b,'cloth')-tris(a,'cloth'),seats*(704-64));assert.ok(tris(b,'sand')>tris(a,'sand'),'no masonry courses');
const distant=buildTemple({far:true});assert.deepEqual(distant.campus.solid,b.campus.solid);assert.ok(writeGlb(distant).triangles<after.triangles);
assert.notEqual(hash(before.bytes),hash(after.bytes));
const receipt={status:'geometry-only',seats,before:{sha256:hash(before.bytes),triangles:before.triangles,draws:before.draws,bytes:before.bytes.length},after:{sha256:hash(after.bytes),triangles:after.triangles,draws:after.draws,bytes:after.bytes.length},captures:[]};
const save=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');save();console.log(JSON.stringify(receipt));
if(process.argv.includes('--browser')){
 const {chromium}=await import('playwright'),dist=join(app,'dist');
 assert.ok(existsSync(join(dist,'index.html')),'run npm run assets && npm run build first');
 const built=join(dist,'worlds/masterworks/temple-of-resonance.glb');assert.equal(hash(readFileSync(built)),receipt.after.sha256,'dist is not the detailed candidate');
 const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm','.ktx2':'image/ktx2','.woff2':'font/woff2'};
 const server=createServer((req,res)=>{let f=normalize(join(dist,decodeURIComponent(new URL(req.url,'http://localhost').pathname)));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(f)){res.writeHead(404);return res.end();}f=join(dist,'index.html');}res.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});res.end(readFileSync(f));});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const origin='http://127.0.0.1:'+server.address().port;
  // Choose a seat with a clear camera position 4.2 m inward, using the original campus stand test.
  let pose;
  for(const s of b.campus.seats){const room=b.campus.rooms.find(x=>x.id===s.room),dx=room.x-s.x,dz=room.z-s.z,d=Math.hypot(dx,dz);if(d<4.5)continue;const x=s.x+dx/d*4.2,z=s.z+dz/d*4.2,y=stand(b.campus,x,z,s.y);if(y===null)continue;pose={slug:'temple-of-resonance',p:[x,y,z],yaw:Math.atan2(x-s.x,z-s.z),seat:s.id};break;}
  assert.ok(pose,'no clear camera pose');
  for(const viewport of [{width:1440,height:810},{width:390,height:844}])for(const [label,glb] of [['before',before],['after',after]]){
   const c=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:viewport.width===390,isMobile:viewport.width===390,reducedMotion:'reduce'}),p=await c.newPage(),errors=[];let served=0;await c.addInitScript(()=>localStorage.setItem('lemuria:masterwork-detail','full'));
   try{
    p.on('pageerror',e=>errors.push(String(e)));await p.addInitScript(v=>sessionStorage.setItem('lemuria:masterwork-at',JSON.stringify(v)),pose);
    await p.route('**/worlds/masterworks/temple-of-resonance.glb',async r=>{served++;await r.fulfill({status:200,contentType:'model/gltf-binary',body:glb.bytes});});
    await p.goto(origin+'/worlds/masterworks?space=temple-of-resonance',{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.__lemuriaMasterwork?.slug==='temple-of-resonance'&&window.__lemuriaMasterwork.ready,null,{timeout:120000});
    await p.waitForFunction(v=>Math.hypot(window.__lemuriaMasterwork.position[0]-v[0],window.__lemuriaMasterwork.position[2]-v[2])<.03,pose.p,{timeout:30000});
    await p.waitForTimeout(2500);const state=await p.evaluate(()=>window.__lemuriaMasterwork);
    assert.equal(state.sun,10);assert.equal(state.canvases,1);assert.ok(served>0);assert.deepEqual(errors,[]);
    const file=label+'-'+viewport.width+'.png',bytes=await p.getByTestId('masterwork-stage').locator('canvas').screenshot({timeout:90000,style:'.nm-menu{display:none!important}'});
    writeFileSync(join(out,file),bytes);receipt.captures.push({file,sha256:hash(bytes),viewport,pose,sourceOptics:{fov:62,pitch:0,season:'equinox',hour:10,exposure:.95},observed:state});save();
   }finally{await c.close();}
  }
  for(let i=0;i<receipt.captures.length;i+=2){const [x,y]=receipt.captures.slice(i,i+2);assert.deepEqual(x.pose,y.pose);assert.deepEqual(x.observed.position,y.observed.position);assert.equal(x.observed.sun,y.observed.sun);assert.notEqual(x.sha256,y.sha256,'screenshots identical: no demonstrated visible delta');}
  receipt.status='matched-capture-review-required';save();
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
}
