// Makes the finished GLBs small for phones with meshopt. Positions and UVs stay floats (no node moves, collision code keeps
// working), rounded to a power-of-two grid (1 mm at most, 0.5 in collision) so that they pack. Normals, colours and skin weights go to bytes.
// Pictures inside that the game never samples are dropped, large ones are WebP at 1024 at most. Safe to run twice.
// Usage: node assets/source/star-calendar/compress.mjs [OUTDIR]     (end of build.sh; needs app/node_modules)
import {createRequire} from 'node:module';
import {readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../../../',import.meta.url)),req=createRequire(root+'app/package.json'),load=n=>import(pathToFileURL(req.resolve(n)).href);
const {Logger,NodeIO,PropertyType}=await load('@gltf-transform/core'),{ALL_EXTENSIONS,EXTMeshoptCompression,EXTTextureWebP}=await load('@gltf-transform/extensions'),{dedup,prune,quantize,reorder,resample,weld}=await load('@gltf-transform/functions'),{MeshoptEncoder,MeshoptDecoder}=await load('meshoptimizer'),sharp=(await load('sharp')).default;
await MeshoptEncoder.ready;await MeshoptDecoder.ready;const io=new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const out=process.argv[2]??root+'assets/export/worlds/star-calendar';
const GRID={POSITION:1024,TEXCOORD_0:2048},TURN=16384,MOVE=4096;
function snap(a,steps){if(!a)return;const v=a.getArray(),type=a.getComponentType();if(type!==5126)return;for(let i=0;i<v.length;i++)v[i]=Math.round(v[i]*steps)/steps;a.setArray(v)}
async function pictures(d,plants){
 // what world.ts reads of a plant: colour, and the normal of what is not a leaf card; bark is the world's own material
 if(plants)for(const m of d.getRoot().listMaterials()){const n=m.getName().replace(/\.\d+$/,''),own=n==='bark'||n==='palmbark';m.setMetallicRoughnessTexture(null).setOcclusionTexture(null);if(own||/^(leaf|frond)/.test(n))m.setNormalTexture(null);if(own)m.setBaseColorTexture(null)}
 await d.transform(prune({propertyTypes:[PropertyType.TEXTURE],keepAttributes:true,keepLeaves:true}));
 for(const t of d.getRoot().listTextures()){const b=t.getImage(),{width,height}=await sharp(b).metadata();if(Math.max(width,height)<=1024&&t.getMimeType()!=='image/png')continue;
  const small=await sharp(b).resize(1024,1024,{fit:'inside',withoutEnlargement:true}).webp({quality:85,alphaQuality:100,exact:true}).toBuffer();if(small.length<b.length){d.createExtension(EXTTextureWebP).setRequired(true);t.setImage(new Uint8Array(small)).setMimeType('image/webp').setURI('')}}
}
const files=['plants.glb','collision.glb',...['glb','people'].flatMap(k=>readdirSync(join(out,k)).filter(f=>f.endsWith('.glb')).map(f=>k+'/'+f))];let was=0,now=0;
for(const f of files){const p=join(out,f),before=statSync(p).size,d=await io.read(p);
 await pictures(d,f==='plants.glb');
 for(const m of d.getRoot().listMeshes())for(const q of m.listPrimitives())for(const s of q.listSemantics())if(GRID[s])snap(q.getAttribute(s),s==='POSITION'&&f!=='collision.glb'?512:GRID[s]);
 for(const a of d.getRoot().listAnimations())for(const c of a.listChannels())snap(c.getSampler().getOutput(),c.getTargetPath()==='rotation'?TURN:MOVE);
 // never dedup or prune materials and nodes: the game finds both by name
 await d.transform(resample(),dedup({propertyTypes:[PropertyType.ACCESSOR]}),weld(),quantize({pattern:/^(NORMAL|COLOR_\d|WEIGHTS_\d)$/,quantizeNormal:8,quantizeColor:8,quantizeWeight:8,cleanup:false}),reorder({encoder:MeshoptEncoder,target:'size'}),prune({propertyTypes:[PropertyType.ACCESSOR],keepAttributes:true,keepLeaves:true}));
 d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
 await io.write(p,d);const n=statSync(p).size;was+=before;now+=n;console.log(f.padEnd(24),(before/1024).toFixed(0).padStart(6),'->',(n/1024).toFixed(0).padStart(5),'KB');}
console.log('total',(was/1e6).toFixed(1),'->',(now/1e6).toFixed(1),'MB');
