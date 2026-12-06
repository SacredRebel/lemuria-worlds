// copied from playground-app@53bf145996a7ff2b6dd6574c32231d8b2b1644ac (scripts/generate-lemuria-assets.mjs); output paths moved to assets/export
// Original project-authored geometry; no external assets, services or credits.
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {deflateSync} from 'node:zlib';
// V8 versions can round trigonometric results differently. Keep asset coordinates
// at a fixed precision before encoding JSON metadata and float buffers.
const stable = value => Number(value.toFixed(9));
const cosine = angle => stable(Math.cos(angle));
const sine = angle => stable(Math.sin(angle));
function generate(kind){
 const materials=[["Sandstone",[.72,.60,.43]],["Pale stone",[.85,.77,.61]],["Brass",[.59,.43,.22]],["Soil",[.27,.16,.075]],["Timber",[.40,.25,.13]],["Leaf green",[.13,.34,.16]],["Sage",[.28,.43,.22]],["Water",[.11,.45,.43]],["Paving",[.54,.51,.40]]];
 const d={asset:{version:"2.0",generator:"Lemuria original procedural asset generator v1"},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:materials.map(([name,c])=>({name,pbrMetallicRoughness:{baseColorFactor:[...c,1],metallicFactor:name==="Brass"?.35:0,roughnessFactor:name==="Water"?.24:.84}})),buffers:[{byteLength:0}],bufferViews:[],accessors:[]};
 const bytes=[];function pushFloats(v){while(bytes.length%4)bytes.push(0);const offset=bytes.length;for(const n of v){const b=new Uint8Array(4);new DataView(b.buffer).setFloat32(0,stable(n),true);bytes.push(...b)}return {offset,length:bytes.length-offset}}
 function geometry(positions,normals,shape="planar"){const a=pushFloats(positions),b=pushFloats(normals);const count=positions.length/3;const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<positions.length;i++) {let k=i%3;min[k]=Math.min(min[k],positions[i]);max[k]=Math.max(max[k],positions[i]);}const ix=d.bufferViews.length;d.bufferViews.push({buffer:0,byteOffset:a.offset,byteLength:a.length,target:34962},{buffer:0,byteOffset:b.offset,byteLength:b.length,target:34962});const j=d.accessors.length;d.accessors.push({bufferView:ix,componentType:5126,count,type:"VEC3",min,max},{bufferView:ix+1,componentType:5126,count,type:"VEC3"});const attributes={POSITION:j,NORMAL:j+1};
  if(kind==="temple"){
   const uv=[];
   for(let i=0;i<positions.length;i+=3){const [x,y,z]=positions.slice(i,i+3),[nx,ny,nz]=normals.slice(i,i+3);
    if(shape==="cylinder" && Math.abs(ny)<.5){let u=Math.atan2(z,x)/(2*Math.PI);if(u<0)u+=1;uv.push(u,y+.5)}
    else if(Math.abs(ny)>=Math.abs(nx)&&Math.abs(ny)>=Math.abs(nz))uv.push(x+.5,z+.5);
    else if(Math.abs(nx)>=Math.abs(nz))uv.push(z+.5,y+.5);else uv.push(x+.5,y+.5);
   }
   // Keep angular UV triangles continuous across the seam.
   if(shape==="cylinder")for(let i=0;i<count;i+=3){if(Math.abs(normals[i*3+1])>=.5)continue;const us=[uv[2*i],uv[2*i+2],uv[2*i+4]];if(Math.max(...us)-Math.min(...us)>.5)for(let k=0;k<3;k++)if(uv[2*(i+k)]<.5)uv[2*(i+k)]+=1;}
   const u=pushFloats(uv),view=d.bufferViews.push({buffer:0,byteOffset:u.offset,byteLength:u.length,target:34962})-1;
   attributes.TEXCOORD_0=d.accessors.push({bufferView:view,componentType:5126,count,type:"VEC2"})-1;
  }return attributes}
 const pos=[],norm=[];function tri(a,b,c){const u=b.map((n,i)=>n-a[i]),v=c.map((n,i)=>n-a[i]);const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;pos.push(...a,...b,...c);for(let i=0;i<3;i++)norm.push(...n.map(x=>x/l))}
 function quad(a,b,c,e){tri(a,b,c);tri(a,c,e)}
 const f=.5;quad([-f,-f,f],[f,-f,f],[f,f,f],[-f,f,f]);quad([f,-f,-f],[-f,-f,-f],[-f,f,-f],[f,f,-f]);quad([f,-f,f],[f,-f,-f],[f,f,-f],[f,f,f]);quad([-f,-f,-f],[-f,-f,f],[-f,f,f],[-f,f,-f]);quad([-f,f,f],[f,f,f],[f,f,-f],[-f,f,-f]);quad([-f,-f,-f],[f,-f,-f],[f,-f,f],[-f,-f,f]);
 const box=geometry(pos,norm);pos.length=0;norm.length=0;
 for(let i=0;i<24;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;const lo=[cosine(a)*.5,-.5,sine(a)*.5],hi=[lo[0],.5,lo[2]],lo2=[cosine(b)*.5,-.5,sine(b)*.5],hi2=[lo2[0],.5,lo2[2]];quad(lo,hi,hi2,lo2);tri([0,.5,0],hi2,hi);tri([0,-.5,0],lo,lo2)}
 // Smooth only cylinder walls; cap normals stay flat. All positions and topology are unchanged.
 if(kind==="temple")for(let i=0;i<norm.length;i+=3)if(Math.abs(norm[i+1])<.5){const l=Math.hypot(pos[i],pos[i+2]);norm[i]=pos[i]/l;norm[i+1]=0;norm[i+2]=pos[i+2]/l;}
 const cyl=geometry(pos,norm,"cylinder");pos.length=0;norm.length=0;
 const top=[0,.5,0],bot=[0,-.5,0];const equ=[[.5,0,0],[0,0,.5],[-.5,0,0],[0,0,-.5]];for(let i=0;i<4;i++){tri(top,equ[(i+1)%4],equ[i]);tri(bot,equ[i],equ[(i+1)%4])}const leaf=geometry(pos,norm);
 const cache={};function add(shape,mat,xyz,scale,name,angle=0){const k=shape+":"+mat;if(cache[k]===undefined){cache[k]=d.meshes.length;d.meshes.push({name:k,primitives:[{attributes:shape==="box"?box:shape==="cyl"?cyl:leaf,material:mat}]})}const node={name,mesh:cache[k],translation:xyz.map(stable),scale:scale.map(stable),rotation:[0,sine(angle/2),0,cosine(angle/2)]};d.scenes[0].nodes.push(d.nodes.length);d.nodes.push(node)}
 if(kind==="temple"){
 add("cyl",0,[0,.045,0],[2.94,.09,2.94],"Stone foundation");add("cyl",1,[0,.12,0],[2.74,.06,2.74],"Accessible platform");
 for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,x=1.15*cosine(a),z=1.15*sine(a);add("cyl",0,[x,.21,z],[.35,.12,.35],"Column base "+i);add("cyl",1,[x,1.04,z],[.22,1.58,.22],"Column "+i);add("cyl",2,[x,1.85,z],[.31,.06,.31],"Capital band "+i);add("cyl",1,[x,1.92,z],[.35,.10,.35],"Capital "+i)}
 for(let i=0;i<16;i++){const a=i*Math.PI/8;add("box",1,[1.15*cosine(a),2.03,1.15*sine(a)],[.48,.18,.32],"Ring lintel "+i,Math.PI/2-a);add("box",2,[1.15*cosine(a),2.145,1.15*sine(a)],[.47,.045,.34],"Gold trim "+i,Math.PI/2-a)}
 add("cyl",0,[0,.22,0],[.75,.14,.75],"Central altar base");add("cyl",7,[0,.31,0],[.62,.05,.62],"Water center");for(let i=0;i<8;i++){let a=i*Math.PI/4;add("box",8,[.82*cosine(a),.155,.82*sine(a)],[.38,.01,.38],"Paving "+i,a)}
 }else if(kind==="garden"){
 add("box",8,[0,.025,0],[2.94,.05,2.94],"Garden paving");
 for(let i=0;i<3;i++){const x=(i-1)*.94;add("box",3,[x,.16,0],[.65,.25,2.6],"Living soil "+i);for(const s of [-1,1]){add("box",4,[x+s*.36,.18,0],[.075,.32,2.7],"Timber side "+i+" "+s);add("box",4,[x,.18,s*1.33],[.79,.32,.075],"Timber end "+i+" "+s)}
 for(let j=0;j<5;j++){const z=(j-2)*.45;add("cyl",4,[x,.35,z],[.045,.23,.045],"Stem "+i+" "+j);for(let k=0;k<3;k++){const a=k*Math.PI*2/3+j*.4;add("leaf",(j+k)%2?5:6,[x+.105*cosine(a),.47,z+.105*sine(a)],[.28,.32,.25],"Leaf "+i+" "+j+" "+k,a)}}
 }
 }else throw Error("Unsupported asset");
 if(kind==="temple"){
 // Original tileable procedural maps; no new source, service or licence dependency.
 const w=64,tau=2*Math.PI;
 const crc32=b=>{let c=0xffffffff;for(const x of b){c^=x;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
 const be=x=>{const b=Buffer.alloc(4);b.writeUInt32BE(x>>>0);return b;};
 const chunk=(name,b)=>{const t=Buffer.from(name);return Buffer.concat([be(b.length),t,b,be(crc32(Buffer.concat([t,b])))])};
 const png=(pixel)=>{const rows=Buffer.alloc(w*(1+w*3));for(let y=0;y<w;y++)for(let x=0;x<w;x++){const at=y*(1+w*3)+1+x*3;rows.set(pixel(x,y).map(n=>Math.max(0,Math.min(255,Math.round(n)))),at);}return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',Buffer.concat([be(w),be(w),Buffer.from([8,2,0,0,0])])),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);};
 d.images=[];d.textures=[];d.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}];
 function texture(name,pixel){const b=png(pixel);while(bytes.length%4)bytes.push(0);const offset=bytes.length;for(const n of b)bytes.push(n);const view=d.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length})-1;const source=d.images.push({name,mimeType:'image/png',bufferView:view})-1;return d.textures.push({source,sampler:0})-1;}
 const used=new Set(d.meshes.flatMap(m=>m.primitives.map(p=>p.material))), shared=new Map();
 for(const i of used){const m=d.materials[i],water=m.name==='Water',metal=m.name==='Brass';
  const height=(x,y)=>{const a=tau*x/w,b=tau*y/w;return water?.5+.17*Math.sin(a*3+b*2)+.08*Math.cos(a*5-b*4):metal?.5+.12*Math.sin(a*14)+.035*Math.cos(b*3+a*5):.5+.10*Math.sin(a*4+b*3)+.09*Math.cos(a*9-b*5)+.07*Math.sin(a*17+b*13);};
  const p=m.pbrMetallicRoughness;p.roughnessFactor=water?.30:metal?.42:.85;p.metallicFactor=metal?.72:0;
  const category=water?'Water':metal?'Brass':'Stone';
  if(!shared.has(category)){
  const baseColorTexture={index:texture(category+' color',(x,y)=>{const v=220+height(x,y)*35;return [v,v,v]})};
  const normalTexture={index:texture(category+' normal',(x,y)=>{const dx=(height(x+1,y)-height(x-1,y))*1.5,dy=(height(x,y+1)-height(x,y-1))*1.5,l=Math.hypot(dx,dy,1);return [127.5-127.5*dx/l,127.5-127.5*dy/l,127.5+127.5/l]}),scale:water?.35:metal?.15:.32};
  const metallicRoughnessTexture={index:texture(category+' roughness',(x,y)=>[255,205+height(x,y)*45,255])};
  shared.set(category,{baseColorTexture,normalTexture,metallicRoughnessTexture});
  }
  const maps=shared.get(category);p.baseColorTexture=maps.baseColorTexture;p.metallicRoughnessTexture=maps.metallicRoughnessTexture;m.normalTexture=maps.normalTexture;
 }
}
while(bytes.length%4)bytes.push(0);
 d.buffers[0].byteLength=bytes.length;
 const json=JSON.stringify(d),jbytes=Array.from(json).map(c=>c.charCodeAt(0));while(jbytes.length%4)jbytes.push(32);while(bytes.length%4)bytes.push(0);const result=new Uint8Array(12+8+jbytes.length+8+bytes.length),v=new DataView(result.buffer);v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,result.length,true);v.setUint32(12,jbytes.length,true);v.setUint32(16,0x4e4f534a,true);result.set(jbytes,20);const off=20+jbytes.length;v.setUint32(off,bytes.length,true);v.setUint32(off+4,0x004e4942,true);result.set(bytes,off+8);return result;
}
const dir=new URL('../../../assets/export/assets/lemuria/',import.meta.url);mkdirSync(dir,{recursive:true});for(const kind of ['temple','garden']){const result=generate(kind),path=new URL(kind+'-v1.glb',dir);if(process.argv.includes('--check'))assert.deepEqual(Buffer.from(result),readFileSync(path));else writeFileSync(path,result);console.log(kind+' GLB '+result.length+' bytes');}
