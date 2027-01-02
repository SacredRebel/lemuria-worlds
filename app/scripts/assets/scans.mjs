// Real ground, bark, leaves, grass and building materials: photographs scanned by Poly Haven and given to the public domain (CC0). Nothing is
// kept in the repository: each file is fetched once from the pinned list in scans.json, checked against its sha256, and
// kept in app/.cache. Without them (no network) the library falls back to surfaces made from code.
//   node scripts/assets/scans.mjs --pin     adds what is missing to scans.json; what is pinned stays pinned
import {download} from './download.mjs';
import {createHash} from 'node:crypto';import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';import {dirname,join} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
import sharp from 'sharp';
const list=fileURLToPath(new URL('./scans.json',import.meta.url)),cache=fileURLToPath(new URL('../../.cache/asset-sources/polyhaven/',import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
/** Which scan each layer of the library comes from. `flat` evens out large light and dark areas, so the tile is not seen to repeat. */
export const GROUND={
 grass:{scan:'withered_grass',flat:.8,colour:.9},soil:{scan:'brown_mud_dry',flat:.7,colour:.8},rock:{scan:'rock_boulder_dry',flat:.55,colour:.8},gravel:{scan:'sandy_gravel_02',flat:.7,colour:.8},
 litter:{scan:'forest_leaves_03',flat:.6,colour:1},'bark-oak':{scan:'bark_brown_02',flat:.5,colour:.8},'bark-pale':{scan:'japanese_sycamore',flat:.35,colour:1},
 // Buildings keep the colour their design gives them, so little of the photograph's own colour is let through.
 plaster:{scan:'white_plaster_02',flat:.75,colour:.5},masonry:{scan:'white_sandstone_blocks_02',flat:.5,colour:.7},ashlar:{scan:'sandstone_blocks_08',flat:.4,colour:.8},
 timber:{scan:'oak_veneer_01',flat:.5,colour:.7},boards:{scan:'weathered_planks',flat:.5,colour:.35},cloth:{scan:'rough_linen',flat:.8,colour:0},metal:{scan:'box_profile_metal_sheet',flat:.6,colour:0},
};
/** Leaf and blade pictures: colour and cut-out. */
export const PLANTS={oval:['tree_small_02','leaves_diff','leaves_alpha'],long:['island_tree_01','leaves_diff','leaves_alpha'],leather:['searsia_lucida','Diffuse','Alpha'],broad:['shrub_01','Diffuse','Alpha'],needle:['wild_rooibos_bush','Diffuse','Alpha'],blade:['grass_medium_02','Diffuse','Alpha'],tuft:['grass_bermuda_01','Diffuse','Alpha']};
/** Building surfaces that fill the view at arm's length: their true 4096 pixel scans are pinned as well, for pictures above 2048 only. */
export const FINE=['plaster','masonry','ashlar','timber','cloth'];
const maps=['Diffuse','nor_gl','arm','Displacement'];
const get=async u=>{const r=await download(u,q=>fetch(q,{headers:{'User-Agent':'asset-fetch'},signal:AbortSignal.timeout(90000)}));if(!r.ok)throw Error(r.status+' for '+u);return Buffer.from(await r.arrayBuffer())};
async function pin(){const old=existsSync(list)?JSON.parse(readFileSync(list,'utf8')).files:{},out={},index={},want=[...Object.values(GROUND).flatMap(g=>maps.flatMap(m=>[[g.scan,m,'1k'],[g.scan,m,'2k']])),...FINE.flatMap(id=>maps.map(m=>[GROUND[id].scan,m,'4k'])),...Object.values(PLANTS).flatMap(([s,...m])=>m.map(k=>[s,k,'1k']))],jobs=want.filter(w=>!old[w.join('/')]);
 for(const s of new Set(jobs.map(w=>w[0])))index[s]=JSON.parse(await get('https://api.polyhaven.com/files/'+s));
 await Promise.all(Array.from({length:6},async()=>{for(let w;(w=jobs.shift());){const[s,m,k]=w,f=index[s][m]?.[k],u=(/alpha/i.test(m)?f?.png:f?.jpg)??f?.jpg??f?.png;if(!u){console.error('missing',s,m,k);continue}const b=await get(u.url);old[w.join('/')]={url:u.url,bytes:b.length,sha256:sha(b)}}}));
 for(const w of want)if(old[w.join('/')])out[w.join('/')]=old[w.join('/')];
 writeFileSync(list,JSON.stringify({licence:'CC0 1.0, Poly Haven, https://polyhaven.com/license',files:out},null,1)+'\n')}
const pinned=()=>JSON.parse(readFileSync(list,'utf8')).files;
async function file(key){const p=pinned()[key];if(!p)throw Error('Not pinned: '+key);const at=join(cache,key+p.url.slice(p.url.lastIndexOf('.')));if(existsSync(at)){const b=readFileSync(at);if(sha(b)===p.sha256)return b}
 const b=await get(p.url);if(sha(b)!==p.sha256)throw Error('Pinned scan hash mismatch for '+key);mkdirSync(dirname(at),{recursive:true});writeFileSync(at,b);return b}
/** Fetches everything the ordinary sizes need; `hero` adds the larger ground. Throws when one cannot be had. */
export async function fetchScans(hero=false){const keys=Object.keys(pinned()).filter(k=>!k.endsWith('/4k')&&(hero||!k.endsWith('/2k')));await Promise.all(Array.from({length:6},async()=>{for(let k;(k=keys.shift());)await file(k)}))}
const raw=async(key,n,ch=3)=>{let s=sharp(await file(key));if(n)s=s.resize(n,n,{kernel:'lanczos3'});s=ch===1?s.greyscale():s.removeAlpha().toColourspace('srgb');const{data,info}=await s.raw({depth:'uchar'}).toBuffer({resolveWithObject:true});return{d:data,w:info.width,h:info.height,ch:info.channels}};
const toLin=Float32Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}),toByte=v=>{const c=v<=0?0:v>=1?1:v;return Math.round((c<=.0031308?c*12.92:1.055*c**(1/2.4)-.055)*255)};
/** Box blur that wraps, so tiles stay tiles. */
function blur(src,n,r){let a=src;for(let pass=0;pass<2;pass++)for(const across of[true,false]){const b=new Float32Array(n*n),w=2*r+1;for(let o=0;o<n;o++){const at=k=>across?o*n+(k+n)%n:((k+n)%n)*n+o;let s=0;for(let k=-r;k<=r;k++)s+=a[at(k)];for(let k=0;k<n;k++){b[at(k)]=s/w;s+=a[at(k+r+1)]-a[at(k-r)]}}a=b}return a}
/** One scanned surface in the library's own form (see surface-maps.mjs): colour around the middle, height; bend, roughness, openness. */
export async function scanSurface(id,n){
 const g=GROUND[id],k=n>2048&&FINE.includes(id)?'4k':n>1024?'2k':'1k',[c,nor,arm,high]=await Promise.all(maps.map((m,i)=>raw(`${g.scan}/${m}/${k}`,n,i===3?1:3))),N=n*n,colour=new Uint8Array(N*4),relief=new Uint8Array(N*4),lum=new Float32Array(N),px=[0,1,2].map(q=>{const a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=toLin[c.d[i*3+q]];return a});
 for(let i=0;i<N;i++)lum[i]=.2126*px[0][i]+.7152*px[1][i]+.0722*px[2][i];
 const wide=blur(lum,n,n>>3),mean=a=>{let s=0;for(const v of a)s+=v;return s/N},m=px.map(mean),ml=mean(lum);let lo=255,hi=0,mr=0;for(let i=0;i<N;i++){const h=high.d[i*high.ch];if(h<lo)lo=h;if(h>hi)hi=h;mr+=arm.d[i*3+1]/255/N}
 for(let i=0;i<N;i++){const even=1+(ml/wide[i]-1)*g.flat,l=lum[i]/ml;
  // Every channel around its own mean: the land gives the colour, the photograph gives what varies in it.
  for(let q=0;q<3;q++)colour[i*4+q]=toByte((l+(px[q][i]/m[q]-l)*g.colour)*even*.214);
  colour[i*4+3]=Math.round((high.d[i*high.ch]-lo)/(hi-lo||1)*255);
  // Row 0 is the near edge here and the top of the photograph there, so its up is our down.
  relief[i*4]=nor.d[i*3];relief[i*4+1]=255-nor.d[i*3+1];relief[i*4+2]=Math.max(0,Math.min(255,Math.round((arm.d[i*3+1]/255-mr+.5)*255)));relief[i*4+3]=Math.max(30,arm.d[i*3])}
 return{colour,relief,roughness:mr};
}
/** Every separate leaf or blade in a scan: linear colour, cut-out, and its own box, largest first. */
export async function pieces(id,least=400){
 const[s,d,a]=PLANTS[id],c=await raw(`${s}/${d}/1k`),{w,h}=c,al=await raw(`${s}/${a}/1k`,0,1),seen=new Uint8Array(w*h),out=[];
 for(let i=0;i<w*h;i++){if(seen[i]||al.d[i*al.ch]<165)continue;const st=[i],own=[];seen[i]=1;let x0=w,x1=0,y0=h,y1=0;while(st.length){const p=st.pop(),x=p%w,y=p/w|0;own.push(p);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const[u,v]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+u,Y=y+v,q=Y*w+X;if(X<0||Y<0||X>=w||Y>=h||seen[q]||al.d[q*al.ch]<165)continue;seen[q]=1;st.push(q)}}
  if(own.length<least)continue;const W=x1-x0+1,H=y1-y0+1,rgb=new Float32Array(W*H*3),mask=new Uint8Array(W*H);let mx=0,my=0;for(const p of own){const x=p%w-x0,y=(p/w|0)-y0,q=y*W+x;mask[q]=1;mx+=x/own.length;my+=y/own.length;for(let k=0;k<3;k++)rgb[q*3+k]=toLin[c.d[p*c.ch+k]]}
  let xx=0,yy=0,xy=0;const m=[0,0,0];for(const p of own){const x=p%w-x0-mx,y=(p/w|0)-y0-my,q=((p/w|0)-y0)*W+p%w-x0;xx+=x*x;yy+=y*y;xy+=x*y;for(let k=0;k<3;k++)m[k]+=rgb[q*3+k]/own.length}
  // Along the leaf, and how far it reaches that way and across.
  const t=.5*Math.atan2(2*xy,xx-yy),C=Math.cos(t),S=Math.sin(t);let L=0,B=0;for(const p of own){const x=p%w-x0-mx,y=(p/w|0)-y0-my;L=Math.max(L,Math.abs(x*C+y*S));B=Math.max(B,Math.abs(-x*S+y*C))}
  out.push({w:W,h:H,rgb,mask,mx,my,t,long:L,wide:B,area:own.length,mean:m,x:x0,y:y0})}
 return out.sort((p,q)=>q.area-p.area);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href&&process.argv.includes('--pin'))await pin();
