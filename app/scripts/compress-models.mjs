// Meshopt compression of the large resort models in a finished build (dist), after `vite build`. The sources in
// assets/export stay as they are. Lossless: equal vertices are shared and reordered, no number is rounded, and every file
// is read back and compared triangle by triangle before it replaces the original.
// Only the resort: those models are loaded through drei's useGLTF, which carries the decoder, and they gain most. The small
// buildings are plain triangle lists that gzip already shrinks further than Meshopt does, and their planted ranges need the
// original vertex order; the estates are read by another project's map. Measured in the pull request.
import {existsSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';import {join} from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {gzipSync} from 'node:zlib';
import {Logger,NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {reorder,weld} from '@gltf-transform/functions';import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer';
await MeshoptEncoder.ready;await MeshoptDecoder.ready;
const io=new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
/** Every triangle with all its numbers, in an order that does not depend on how the file lists them. */
export function fingerprint(doc){
 const out=[];for(const mesh of doc.getRoot().listMeshes())for(const p of mesh.listPrimitives()){const names=p.listSemantics().sort(),at=names.map(n=>p.getAttribute(n)),ix=p.getIndices(),n=ix?ix.getCount():at[0].getCount(),rows=[],v=[];
  for(let i=0;i+2<n;i+=3){const c=[0,1,2].map(k=>{const q=ix?ix.getScalar(i+k):i+k;return at.map(a=>a.getElement(q,v).join()).join(';')});const s=c.indexOf([...c].sort()[0]);rows.push(c[s]+'|'+c[(s+1)%3]+'|'+c[(s+2)%3])}
  const h=createHash('sha256');rows.sort().forEach(r=>h.update(r));out.push([mesh.getName(),p.getMaterial()?.getName(),names.join(),rows.length,h.digest('hex')].join(':'))}
 return out.sort().join('\n');
}
export async function compress(bytes){
 const doc=await io.readBinary(bytes);if(doc.getRoot().listExtensionsRequired().length)return null;const before=fingerprint(doc),extras=JSON.stringify(doc.getRoot().listNodes().map(n=>n.getExtras()));
 await doc.transform(weld(),reorder({encoder:MeshoptEncoder}));doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
 const file=await io.writeBinary(doc),back=await io.readBinary(file);if(fingerprint(back)!==before||JSON.stringify(back.getRoot().listNodes().map(n=>n.getExtras()))!==extras)throw Error('The compressed model is not the same model');
 return Buffer.from(file);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const dir=process.argv[2]??join(fileURLToPath(new URL('..',import.meta.url)),'dist/worlds/resort'),sum={files:0,kept:0,raw:0,made:0,rawGzip:0,madeGzip:0};
 for(const f of existsSync(dir)?readdirSync(dir).filter(f=>f.endsWith('.glb')):[]){const from=readFileSync(join(dir,f)),to=await compress(from);if(!to)continue;const a=gzipSync(from).length,b=gzipSync(to).length;
  // Whatever way a host sends it, the new file must be the smaller one.
  if(to.length>=from.length||b>=a){sum.kept++;continue}writeFileSync(join(dir,f),to);sum.files++;sum.raw+=from.length;sum.made+=to.length;sum.rawGzip+=a;sum.madeGzip+=b}
 console.log('Resort models '+JSON.stringify(sum));
}
