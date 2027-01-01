// One self-contained GLB per place, with its stone, plaster and wood pictures inside, for engines that do not use
// this world's own materials. node pack-glb.mjs OUT DEST [512|1024|2048]
import {MeshoptDecoder} from '../../../../app/node_modules/meshoptimizer/index.js';
await MeshoptDecoder.ready;
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTTextureWebP} from '@gltf-transform/extensions';import {readFileSync,readdirSync,existsSync,mkdirSync,statSync} from 'node:fs';
const [OUT,DEST,R='512']=process.argv.slice(2),io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});mkdirSync(DEST,{recursive:true});
const FLAT={wood:[.102,.042,.016,.78,0],clay:[.352,.102,.034,.72,0],jade:[.028,.275,.168,.25,0],gold:[.694,.397,.069,.32,1],leaf:[.105,.255,.025,.6,0],maize:[.76,.51,.093,.55,0],paper:[.686,.572,.323,.85,0],dark:[.002,.002,.002,1,0],mirror:[.67,.64,.55,.08,1],glow:[.2,.91,.69,.4,0],thatch:[.275,.195,.069,.95,0]};
for(const f of readdirSync(OUT+'/glb').filter(f=>/_[01]\.glb$|^props\.glb$/.test(f))){const d=await io.read(`${OUT}/glb/${f}`);d.createExtension(EXTTextureWebP).setRequired(true);d.getRoot().listExtensionsUsed().find(x=>x.extensionName==='EXT_meshopt_compression')?.dispose();const b=d.getRoot().listBuffers()[0];
 for(const m of d.getRoot().listMaterials()){const n=m.getName().replace(/\.\d+$/,''),t=k=>{const p=`${OUT}/tex/${R}/${n}_${k}.webp`;return existsSync(p)?d.createTexture(n+'_'+k).setImage(new Uint8Array(readFileSync(p))).setMimeType('image/webp'):null},c=t('color');
  if(c){const arm=t('arm');m.setBaseColorTexture(c).setBaseColorFactor([1,1,1,1]).setNormalTexture(t('nor')).setMetallicRoughnessTexture(arm).setRoughnessFactor(1).setMetallicFactor(0)}else{const q=FLAT[n]??FLAT.wood;m.setBaseColorFactor([...q.slice(0,3),1]).setRoughnessFactor(q[3]).setMetallicFactor(q[4]);if(n==='glow')m.setEmissiveFactor([.05,.88,.55])}}
 void b;await io.write(`${DEST}/${f}`,d);console.log(f,(statSync(`${DEST}/${f}`).size/1e6).toFixed(1),'MB')}
