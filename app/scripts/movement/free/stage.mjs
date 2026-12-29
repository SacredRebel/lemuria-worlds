// draws a person from the kit, without a browser: skinned triangles into a small picture
import * as T from 'three';
import {readFileSync,writeFileSync} from 'node:fs';
import {deflateSync} from 'node:zlib';
import {parse,rBone} from '../../../scripts/assets/rocketbox-clips.mjs';
import {createRig} from '../../../src/movement/rig.mjs';
import {unpack} from '../../../src/movement/move-file.mjs';
import {Track} from '../../../src/movement/track.mjs';
import {readdirSync} from 'node:fs';
const w=console.warn;console.warn=()=>{};const lg=console.log;
const BODY={m:'Male_Adult_04',f:'Female_Adult_07'};
export async function person(sex='m'){
 console.warn=()=>{};const fbx=await parse(readFileSync(`${process.env.LAB}/rocketbox/Avatars__Adults__${BODY[sex]}__Export__${BODY[sex]}.fbx`));
 const frame=new T.Group();fbx.scale.setScalar(.01);frame.add(fbx);frame.updateMatrixWorld(true);
 const rig=createRig(frame,{rename:n=>rBone(n)});const skins=[];fbx.traverse(o=>{if(o.isSkinnedMesh)skins.push(o)});
 const dir=process.env.LAB+'/export/assets/moves/',tracks=new Map();
 const moves={get(n){if(!tracks.has(n)){let b=null;for(const p of[sex+'-',''])try{b=readFileSync(dir+p+n+'.move');break}catch{}
   tracks.set(n,b?new Track(unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),rig):null)}return tracks.get(n)}};
 return{frame,rig,skins,moves,sex};
}
export class Canvas{
 constructor(w,h,bg=[214,222,220]){this.w=w;this.h=h;this.c=new Uint8Array(w*h*3);this.z=new Float32Array(w*h).fill(1e9);for(let i=0;i<w*h;i++){this.c.set(bg,i*3)}}
 /** cam:{eye:[x,y,z],at:[x,y,z],fov} region [x0,y0,w,h] */
 view(eye,at,fov,r=[0,0,this.w,this.h]){const f=new T.Vector3(...at).sub(new T.Vector3(...eye)).normalize(),s=new T.Vector3().crossVectors(f,new T.Vector3(0,1,0)).normalize(),u=new T.Vector3().crossVectors(s,f),k=r[3]/2/Math.tan(fov*Math.PI/360);this.p=(x,y,z)=>{const dx=x-eye[0],dy=y-eye[1],dz=z-eye[2],d=dx*f.x+dy*f.y+dz*f.z;return[r[0]+r[2]/2+(dx*s.x+dy*s.y+dz*s.z)/d*k,r[1]+r[3]/2-(dx*u.x+dy*u.y+dz*u.z)/d*k,d]};this.r=r}
 tri(a,b,c,col){const A=this.p(...a),B=this.p(...b),C=this.p(...c);if(A[2]<.1||B[2]<.1||C[2]<.1)return;const r=this.r,x0=Math.max(r[0],Math.floor(Math.min(A[0],B[0],C[0]))),x1=Math.min(r[0]+r[2]-1,Math.ceil(Math.max(A[0],B[0],C[0]))),y0=Math.max(r[1],Math.floor(Math.min(A[1],B[1],C[1]))),y1=Math.min(r[1]+r[3]-1,Math.ceil(Math.max(A[1],B[1],C[1]))),d=(B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]);if(Math.abs(d)<1e-9)return;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const u=((x+.5-A[0])*(C[1]-A[1])-(C[0]-A[0])*(y+.5-A[1]))/d,v=((B[0]-A[0])*(y+.5-A[1])-(x+.5-A[0])*(B[1]-A[1]))/d;if(u<0||v<0||u+v>1)continue;const z=A[2]+(B[2]-A[2])*u+(C[2]-A[2])*v,i=y*this.w+x;if(z<this.z[i]){this.z[i]=z;this.c.set(col,i*3)}}}
 quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}
 box(x,y,z,w,h,d,col){const X=[x-w/2,x+w/2],Y=[y,y+h],Z=[z-d/2,z+d/2],s=k=>col.map(v=>Math.min(255,v*k));this.quad([X[0],Y[1],Z[0]],[X[1],Y[1],Z[0]],[X[1],Y[1],Z[1]],[X[0],Y[1],Z[1]],s(1.1));for(const zz of Z)this.quad([X[0],Y[0],zz],[X[1],Y[0],zz],[X[1],Y[1],zz],[X[0],Y[1],zz],s(.85));for(const xx of X)this.quad([xx,Y[0],Z[0]],[xx,Y[0],Z[1]],[xx,Y[1],Z[1]],[xx,Y[1],Z[0]],s(.72))}
 floor(x0,z0,x1,z1,h=()=>0,step=.5){for(let x=Math.floor(x0/step)*step;x<x1;x+=step)for(let z=Math.floor(z0/step)*step;z<z1;z+=step){const odd=(Math.round(x/step)+Math.round(z/step))&1,c=odd?[176,170,140]:[190,184,154];const e=.001;this.quad([x,h(x+e,z+e),z],[x+step,h(x+step-e,z+e),z],[x+step,h(x+step-e,z+step-e),z+step],[x,h(x+e,z+step-e),z+step],c)}}
 person(p){p.frame.updateMatrixWorld(true);const v=new T.Vector3(),n=new T.Vector3(),e1=new T.Vector3(),e2=new T.Vector3(),L=new T.Vector3(-.5,.7,.5).normalize();
  for(const m of p.skins){const g=m.geometry,pos=g.attributes.position,sk=g.attributes.skinIndex,out=new Float32Array(pos.count*3);m.skeleton.update();for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i);m.applyBoneTransform(i,v);v.applyMatrix4(m.matrixWorld);v.toArray(out,i*3)}
   const idx=g.index?g.index.array:null,cnt=idx?idx.length:pos.count;for(let i=0;i<cnt;i+=3){const a=(idx?idx[i]:i)*3,b=(idx?idx[i+1]:i+1)*3,c=(idx?idx[i+2]:i+2)*3;e1.set(out[b]-out[a],out[b+1]-out[a+1],out[b+2]-out[a+2]);e2.set(out[c]-out[a],out[c+1]-out[a+1],out[c+2]-out[a+2]);n.crossVectors(e1,e2).normalize();const s=.35+.65*Math.max(0,n.dot(L))+.12*Math.max(0,-n.dot(L));
    const bn=m.skeleton.bones[sk.getX(a/3)]?.name||'',left=/_L_|Bip01 L/.test(bn),right=/_R_|Bip01 R/.test(bn),leg=/Thigh|Calf|Foot|Toe/.test(bn),arm=/Arm|arm|Hand|Finger/.test(bn);const col=left?(leg?[70,120,210]:[110,160,230]):right?(leg?[205,95,70]:[235,140,105]):/Head|Neck|Eye|Jaw|Mouth/.test(bn)?[214,170,140]:[230,226,214];
    this.tri([out[a],out[a+1],out[a+2]],[out[b],out[b+1],out[b+2]],[out[c],out[c+1],out[c+2]],col.map(q=>q*s))}}}
 save(file){const{w,h}=this,raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)Buffer.from(this.c.buffer,y*w*3,w*3).copy(raw,y*(w*3+1)+1);const crc=(b)=>{let c=~0;for(const x of b){c^=x;for(let k=0;k<8;k++)c=c&1?(c>>>1)^0xedb88320:c>>>1}return~c>>>0},ch=(t,d)=>{const b=Buffer.alloc(12+d.length);b.writeUInt32BE(d.length,0);b.write(t,4);d.copy(b,8);b.writeUInt32BE(crc(b.subarray(4,8+d.length)),8+d.length);return b};const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=2;writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),ch('IHDR',ih),ch('IDAT',deflateSync(raw)),ch('IEND',Buffer.alloc(0))]))}
}
