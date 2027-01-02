// Measures models against assets/physical-detail.v1.json and prints what is missing at each of the three scales.
//   node scripts/detail-audit.mjs [--json out.json] [files or folders…]      default: every building under assets/export/worlds
// It measures; it does not judge looks. Triangle budgets are the asset canon's (npm run assets:audit).
import {existsSync,readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';import {basename,join,resolve} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {parseGlb} from './assets/glb-audit.mjs';
const repo=fileURLToPath(new URL('../..',import.meta.url));export const SPEC=JSON.parse(readFileSync(join(repo,'assets/physical-detail.v1.json'),'utf8'));
export const surfaceName=n=>(n??'').toLowerCase().replace(/^massing_/,'').replace(/ /g,'_');
/** Grown, poured or glowing things have their own systems (foliage, water, lamps) and are not building surfaces. */
export const OTHER=/^(glass|water|still_turquoise_water|lamp|ember|glow|leaf.*|.*leaf|.*foliage|chaparral|sage|lavender|reed|bloom|grass|meadow|.*meadow|soil|gravel|path|sand|roof_sod|mulched_growing_bed|terrain|ground|gold|being|accent)$/;
const mat=(n)=>{if(n.matrix)return n.matrix;const[x,y,z,w]=n.rotation??[0,0,0,1],[a,b,c]=n.scale??[1,1,1],[p,q,r]=n.translation??[0,0,0];return[(1-2*(y*y+z*z))*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,2*(x*y-z*w)*b,(1-2*(x*x+z*z))*b,2*(y*z+x*w)*b,0,2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*(x*x+y*y))*c,0,p,q,r,1]},mul=(A,B)=>{const o=Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)o[j*4+i]+=A[k*4+i]*B[j*4+k];return o};
export function measure(bytes){
 const{json:j,bin}=parseGlb(bytes),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],mats={},tex={};let triangles=0;
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array,5122:Int16Array,5120:Int8Array}[a.componentType],w={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],s=v.byteStride??T.BYTES_PER_ELEMENT*w,o=(v.byteOffset??0)+(a.byteOffset??0),d=new DataView(bin.buffer,bin.byteOffset,bin.byteLength),g={5126:'getFloat32',5125:'getUint32',5123:'getUint16',5121:'getUint8',5122:'getInt16',5120:'getInt8'}[a.componentType],out=new Float64Array(a.count*w);for(let k=0;k<a.count;k++)for(let c=0;c<w;c++)out[k*w+c]=d[g](o+k*s+c*T.BYTES_PER_ELEMENT,true)/(a.normalized?{5120:127,5121:255,5122:32767,5123:65535}[a.componentType]:1);return out};
 const size=i=>{const im=j.images?.[i];if(!im||im.bufferView===undefined)return null;const v=j.bufferViews[im.bufferView],b=Buffer.from(bin.buffer,bin.byteOffset+(v.byteOffset??0),v.byteLength);if(b.readUInt32BE(0)===0x89504e47)return b.readUInt32BE(16);if(b.toString('latin1',8,12)==='WEBP'){const k=b.toString('latin1',12,16);return k==='VP8X'?1+b.readUIntLE(24,3):k==='VP8L'?1+(b.readUInt16LE(21)&0x3fff):b.readUInt16LE(26)&0x3fff}if(b[0]===0xff){let p=2;while(p<b.length-9){const l=b.readUInt16BE(p+2),m=b[p+1];if(m>=0xc0&&m<=0xc3)return b.readUInt16BE(p+7);p+=2+l}}return null};
 const walk=(i,M)=>{const n=j.nodes[i],W=mul(M,mat(n));for(const p of n.mesh===undefined?[]:j.meshes[n.mesh].primitives){if((p.mode??4)!==4)continue;const P=read(p.attributes.POSITION),I=p.indices===undefined?null:read(p.indices),m=j.materials?.[p.material]??{},name=surfaceName(m.name),q=mats[name]??={triangles:0,area:0,smallest:1e9,edges:0};
   const N=P.length/3,X=new Float64Array(P.length);for(let k=0;k<N;k++)for(let c=0;c<3;c++){const v=X[k*3+c]=W[c]*P[k*3]+W[4+c]*P[k*3+1]+W[8+c]*P[k*3+2]+W[12+c];lo[c]=Math.min(lo[c],v);hi[c]=Math.max(hi[c],v)}
   const n3=I?I.length:N,uv=p.attributes.TEXCOORD_0===undefined?null:read(p.attributes.TEXCOORD_0);let aw=0,at=0;
   for(let k=0;k+2<n3;k+=3){const[a,b,c]=I?[I[k],I[k+1],I[k+2]]:[k,k+1,k+2],e=(s,t)=>[0,1,2].map(d=>X[t*3+d]-X[s*3+d]),u=e(a,b),v=e(a,c),x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0],A=Math.hypot(x,y,z)/2;triangles++;q.triangles++;if(A<1e-9)continue;q.area+=A;aw+=A;
    q.smallest=Math.min(q.smallest,2*A/Math.max(Math.hypot(...u),Math.hypot(...v),Math.hypot(...e(b,c))));if(uv)at+=Math.abs((uv[b*2]-uv[a*2])*(uv[c*2+1]-uv[a*2+1])-(uv[c*2]-uv[a*2])*(uv[b*2+1]-uv[a*2+1]))/2}
   const t=m.pbrMetallicRoughness?.baseColorTexture;if(t&&at>0){const px=size(j.textures[t.index].source??j.textures[t.index].extensions?.EXT_texture_webp?.source),sc=t.extensions?.KHR_texture_transform?.scale??[1,1];if(px)tex[name]=Math.round(px*Math.sqrt(at*sc[0]*sc[1]/aw))}}
  for(const c of n.children??[])walk(c,W)};
 for(const r of j.scenes[j.scene??0].nodes)walk(r,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 const ix=j.nodes.find(n=>n.name==='interaction')?.extras??{};return{triangles,size_m:hi.map((v,c)=>+(v-lo[c]).toFixed(2)),mats,tex,doors:(ix.doors??ix.interaction?.doors??[]).length};
}
/** What holds and what is missing, at each scale. */
export function judge(m,spec=SPEC,{maps=1024}={}){
 const miss=[],built=Object.entries(m.mats).filter(([n])=>!OTHER.test(n)),known=built.filter(([n])=>spec.materials[n]),area=l=>l.reduce((s,[,q])=>s+q.area,0),share=built.length?area(known)/area(built):0;
 if(!(m.size_m.every(v=>v>.02&&v<400)))miss.push('macro: size '+m.size_m.join(' x ')+' m is not a size in metres');
 const small=Math.min(1e9,...built.map(([,q])=>q.smallest));if(!(small<.06))miss.push('meso: no part under 60 mm (smallest '+(small*1e3).toFixed(0)+' mm)');
 for(const[n]of built)if(!spec.materials[n])miss.push('micro: no specification for '+(n||'an unnamed material'));
 const density={};for(const[n]of known){const e=spec.materials[n].engine,d=m.tex[n]??(e.tile_m?Math.round(maps/e.tile_m):0);density[n]=d;if(!d&&!e.micro)miss.push('micro: '+n+' has neither picture nor formula');else if(d<256)miss.push(`micro: ${n} has ${d} texels a metre, under 256`)}
 return{macro:!miss.some(x=>x.startsWith('macro')),meso:!miss.some(x=>x.startsWith('meso')),micro:!miss.some(x=>x.startsWith('micro')),covered:+share.toFixed(3),smallest_mm:+(small*1e3).toFixed(1),texels_per_m:density,missing:miss};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const a=process.argv.slice(2),k=a.indexOf('--json'),out=k<0?null:a.splice(k,2)[1],W=join(repo,'assets/export/worlds'),from=a.length?a:['drawn','estates','masterworks','residences','resort','sacred','village','lemurian-sanctuary'].map(d=>join(W,d)).filter(existsSync);
 if(out!==null&&!out?.endsWith('.json')){console.error('--json needs the name of a .json file to write');process.exit(2)}
 const files=from.flatMap(function f(p){p=resolve(p);return statSync(p).isDirectory()?readdirSync(p).sort().flatMap(n=>f(join(p,n))):p.endsWith('.glb')&&!/(-lod\d|-collision|-nav\w*|-unreal)\.glb$/.test(p)?[p]:[]}),rows=[];
 for(const f of files){try{const m=measure(readFileSync(f));rows.push({id:basename(f,'.glb'),triangles:m.triangles,size_m:m.size_m,doors:m.doors,...judge(m)})}catch(e){rows.push({id:basename(f,'.glb'),error:e.message,missing:['unreadable: '+e.message]})}}
 const n=s=>rows.filter(r=>r[s]).length,why={};for(const r of rows)for(const x of r.missing)why[x.replace(/\d+( mm| texels)/g,'N$1')]=(why[x.replace(/\d+( mm| texels)/g,'N$1')]??0)+1;
 console.log(`${rows.length} models: macro ${n('macro')}, meso ${n('meso')}, micro ${n('micro')}, all three ${rows.filter(r=>r.macro&&r.meso&&r.micro).length}`);for(const[x,c]of Object.entries(why).sort((p,q)=>q[1]-p[1]).slice(0,25))console.log(String(c).padStart(4),x);
 if(out)writeFileSync(out,JSON.stringify({specification:SPEC.version,rows},null,1));
}
