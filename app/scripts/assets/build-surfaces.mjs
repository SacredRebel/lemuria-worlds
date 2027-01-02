// Writes the material library as KTX2 texture arrays: colour-<size>-a.ktx2 and -b.ktx2, relief likewise, one layer per surface
// in SURFACES order with mip chains (two halves: the encoder takes 12 layers of 1024 pixels at most, the game joins them), plus surfaces.json (what each layer is and how wide it lies).
//   node scripts/assets/build-surfaces.mjs               runtime sizes 512 and 1024 (ETC1S, small enough to stream)
//   node scripts/assets/build-surfaces.mjs --hero 2048   one more size in UASTC for ultra and cinematic work on this computer; 4096 too
//   node scripts/assets/build-surfaces.mjs --source 8192 grass,rock --to <dir>   source pictures as PNG, any size up to 8192
//   ... --source 4096 masonry,cloth --scans --to <dir>                          the same from the photographs: true 4K for the names in FINE (scans.mjs)
import {copyFileSync,mkdirSync,rmSync,writeFileSync,existsSync,readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {join} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {availableParallelism} from 'node:os';import {Worker,isMainThread,parentPort} from 'node:worker_threads';import * as zlib from 'node:zlib';
import {KTX2Container,read,write} from 'three/examples/jsm/libs/ktx-parse.module.js';
import {surface,SURFACES} from './surface-maps.mjs';import {fetchScans,GROUND,scanSurface} from './scans.mjs';import {card,CARDS} from './foliage.mjs';
const here=fileURLToPath(import.meta.url),out=join(fileURLToPath(new URL('../../../',import.meta.url)),'assets/export/surfaces');
export const SIZES=[512,1024],HALF=8;
/** RGBA bytes to a PNG, for the source pictures. */
export function png(px,n){const raw=Buffer.alloc((n*3+1)*n);for(let y=0;y<n;y++)for(let x=0,d=y*(n*3+1)+1,s=y*n*4;x<n;x++,d+=3,s+=4){raw[d]=px[s];raw[d+1]=px[s+1];raw[d+2]=px[s+2]}
 const chunk=(t,b)=>{const h=Buffer.alloc(8);h.writeUInt32BE(b.length);h.write(t,4,'latin1');const c=Buffer.alloc(4);c.writeUInt32BE(zlib.crc32(Buffer.concat([h.subarray(4),b])));return Buffer.concat([h,b,c])},H=Buffer.alloc(13);H.writeUInt32BE(n);H.writeUInt32BE(n,4);H[8]=8;H[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',H),chunk('IDAT',zlib.deflateSync(raw,{level:3})),chunk('IEND',Buffer.alloc(0))])}

/** The Basis Universal encoder, called directly: its npm wrapper offers single pictures and cube maps, not arrays. */
async function basis(){const{nodeEncoder}=await import('ktx2-encoder');const m=nodeEncoder?await nodeEncoder.init():await(await import(new URL('../../node_modules/ktx2-encoder/dist/node/NodeBasisEncoder.js',import.meta.url).href)).nodeEncoder.init();return m}
function encode(m,layers,n,colour,uastc,mips=true,zstd=true){const e=new m.BasisEncoder();try{
 e.setDebug(false);e.setCreateKTX2File(true);e.setUASTC(uastc);e.setMipGen(mips);e.setPerceptual(colour);(e.setKTX2AndBasisSRGBTransferFunc??e.setKTX2SRGBTransferFunc).call(e,colour);e.setTexType(layers.length>1?1:0);
 if(uastc){e.setPackUASTCFlags(0);e.setKTX2UASTCSupercompression(zstd)}else{e.setQualityLevel(colour?150:220);(e.setETC1SCompressionLevel??e.setCompressionLevel).call(e,1)}
 layers.forEach((px,i)=>{if(e.setSliceSourceImage(i,px,n,n,0)===false)throw Error('The encoder refused layer '+i)});
 const o=new Uint8Array(n*n*layers.length*2+65536),l=e.encode(o);if(!l)throw Error('The encoder gave nothing back');return o.slice(0,l)}finally{e.delete()}}

if(!isMainThread){let m;parentPort.on('message',async q=>{
 if(q.card){m??=await basis();const b=encode(m,[await card(q.card,q.size)],q.size,true,false);parentPort.postMessage({card:q.card,size:q.size,file:b});return}
 if(q.id){const s=q.scan?await scanSurface(q.id,q.size):surface(q.id,q.size);parentPort.postMessage({id:q.id,size:q.size,roughness:s.roughness,colour:s.colour,relief:s.relief},[s.colour.buffer,s.relief.buffer]);return}
 m??=await basis();
 if(q.piece){const b=encode(m,[q.piece],q.size,q.kind==='colour',true,false,false);parentPort.postMessage({key:q.key,data:read(b).levels[0].levelData});return}
 const b=encode(m,q.layers,q.size,q.kind==='colour',q.uastc);parentPort.postMessage({kind:q.kind,size:q.size,part:q.part,file:b})})}
function pool(jobs,most){const out=[];return Promise.all(Array.from({length:Math.min(most,jobs.length)},()=>new Promise((ok,no)=>{const w=new Worker(here,{stdout:true}),next=()=>{const j=jobs.shift();if(!j){w.terminate();ok();return}w.postMessage(j)};w.on('message',v=>{out.push(v);next()});w.on('error',no);next()}))).then(()=>out)}
/** The next size down, by averaging, as RGBA bytes. */
const half=(px,n)=>{const m=Math.max(1,n>>1),o=new Uint8Array(m*m*4);for(let y=0;y<m;y++)for(let x=0;x<m;x++)for(let k=0;k<4;k++){const a=(y*2*n+x*2)*4+k,r=n>1?4:0,d=n>1?n*4:0;o[(y*m+x)*4+k]=(px[a]+px[a+r]+px[a+d]+px[a+d+r]+2)>>2}return o};
const PIECE=1024,share=part=>part==='a'?SURFACES.slice(0,HALF):SURFACES.slice(HALF);
/** Sizes the encoder will not take whole: every layer and mip level is encoded in pieces of 1024 pixels as UASTC, whose blocks
 * stand alone, and put together into one KTX2 array. */
async function heroArray(layers,n,kind,cores){
 const jobs=[],at=new Map(),sizes=[];for(let s=n;s>=1;s>>=1)sizes.push(s);
 layers.forEach((px,L)=>{for(const s of sizes){const p=Math.min(PIECE,Math.max(4,s)),k=Math.max(1,s/p|0);for(let b=0;b<k;b++)for(let a=0;a<k;a++){const piece=new Uint8Array(p*p*4);for(let y=0;y<p;y++)for(let x=0;x<p;x++){const f=(Math.min(s-1,b*p+y)*s+Math.min(s-1,a*p+x))*4,t=(y*p+x)*4;piece.set(px.subarray(f,f+4),t)}jobs.push({key:[L,s,a,b].join(),piece,size:p,kind})}px=half(px,s)}});
 for(const r of await pool(jobs,cores))at.set(r.key,r.data);
 const c=new KTX2Container(),m=await basis(),sample=read(encode(m,[new Uint8Array(64).fill(128)],4,kind==='colour',true,false,true));
 Object.assign(c,{vkFormat:0,typeSize:1,pixelWidth:n,pixelHeight:n,pixelDepth:0,layerCount:layers.length,faceCount:1,levelCount:sizes.length,supercompressionScheme:2,dataFormatDescriptor:sample.dataFormatDescriptor,keyValue:{KTXwriter:'lemuria build-surfaces'}});
 c.levels=sizes.map(s=>{const p=Math.min(PIECE,Math.max(4,s)),k=Math.max(1,s/p|0),row=p/4*16,wide=row*k,raw=new Uint8Array(wide*(p/4)*k*layers.length);layers.forEach((_,L)=>{const o=L*wide*(p/4)*k;for(let b=0;b<k;b++)for(let a=0;a<k;a++){const d=at.get([L,s,a,b].join());for(let y=0;y<p/4;y++)raw.set(d.subarray(y*row,(y+1)*row),o+(b*(p/4)+y)*wide+a*row)}});return{levelData:new Uint8Array(zlib.zstdCompressSync(raw)),uncompressedByteLength:raw.length}});
 return Buffer.from(write(c,{keepWriter:true}));
}
export async function buildSurfaces({sizes=SIZES,uastc=false}={}){
 mkdirSync(join(out,'basis'),{recursive:true});// The browser's KTX2 reader needs the transcoder three.js ships (Apache-2.0).
 for(const f of['basis_transcoder.js','basis_transcoder.wasm'])copyFileSync(new URL('../../node_modules/three/examples/jsm/libs/basis/'+f,import.meta.url),join(out,'basis',f));
 const stamp=['./build-surfaces.mjs','./surface-maps.mjs','./scans.mjs','./scans.json','./foliage.mjs'].reduce((h,f)=>h.update(readFileSync(new URL(f,import.meta.url))),createHash('sha256')).digest('hex').slice(0,16),list=join(out,'surfaces.json');
 const old=existsSync(list)?JSON.parse(readFileSync(list,'utf8')):{};if(old.stamp===stamp&&old.photographs&&sizes.every(s=>old.files['colour-'+s+'-a']&&existsSync(join(out,`relief-${s}-b.ktx2`))))return;
 let scan=true;try{await fetchScans(sizes.some(n=>n>1024))}catch(e){scan=false;console.warn('Scans not available, using made surfaces and painted leaves: '+e.message)}
 const cores=Math.min(availableParallelism(),8),made=await pool(sizes.flatMap(size=>SURFACES.map(s=>({id:s.id,size,scan:scan&&s.id in GROUND}))).sort((a,b)=>b.size-a.size),cores),of=(id,size)=>made.find(m=>m.id===id&&m.size===size);
 const files=uastc?await(async()=>{const l=[];for(const size of sizes)for(const kind of['colour','relief'])for(const part of['a','b'])l.push({kind,size,part,file:await heroArray(share(part).map(s=>of(s.id,size)[kind]),size,kind,cores)});return l})():await pool(sizes.flatMap(size=>['colour','relief'].flatMap(kind=>['a','b'].map(part=>({kind,size,part,uastc:false,layers:share(part).map(s=>of(s.id,size)[kind])})))),cores),sizesOut=old.stamp===stamp?old.files:{},leaves=scan?(await pool(sizes.filter(n=>n<=1024).flatMap(size=>Object.keys(CARDS).map(card=>({card,size}))),cores)).map(c=>({kind:'leaf-'+c.card,size:c.size,file:c.file})):[];
 for(const f of[...files,...leaves]){const name=`${f.kind}-${f.size}${f.part?'-'+f.part:''}`;writeFileSync(join(out,name+'.ktx2'),f.file);sizesOut[name]=f.file.length}
 for(const s of sizes)for(const k of['colour','relief'])rmSync(join(out,`${k}-${s}.ktx2`),{force:true});// from before the halves
 writeFileSync(list,JSON.stringify({stamp,/* Whether the browser may ask for the scanned leaves. */photographs:scan,licence:scan?'Land surfaces and leaves: CC0 1.0, Poly Haven (scans.json). The rest: original to this repository':'Original to this repository (scripts/assets/surface-maps.mjs)',layers:SURFACES.map(s=>({...s,roughness:+of(s.id,sizes[0]).roughness.toFixed(3)})),files:sizesOut},null,1)+'\n');
}
if(isMainThread&&process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const i=process.argv.indexOf('--source');
 const hero=process.argv.indexOf('--hero');if(hero>0){await buildSurfaces();await buildSurfaces({sizes:[+process.argv[hero+1]],uastc:true})}
 else if(i<0)await buildSurfaces();
 else{const n=+process.argv[i+1],dir=process.argv[process.argv.indexOf('--to')+1];mkdirSync(dir,{recursive:true});for(const id of process.argv[i+2].split(',')){const t=Date.now(),s=process.argv.includes('--scans')&&id in GROUND?await scanSurface(id,n):surface(id,n);for(const k of['colour','relief'])writeFileSync(join(dir,`${id}-${k}-${n}.png`),png(s[k],n));console.log(id,n+' x '+n,Date.now()-t+' ms')}}
}
