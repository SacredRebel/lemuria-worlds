// L72-06 proposal. Use Spatial's sites and collider data, never substitute a position.
import {createHash} from 'node:crypto';
import {mkdirSync,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {download} from './download.mjs';

const base='https://raw.githubusercontent.com/SacredRebel/black-mountain-spatial/80a5995beb4d9541eeaf837a1d9ebe5eab49dc9e/docs/master-plan/l72-06/';
const pins={
 sites:'ddb2cc34a2a9b8a0e39169b67875ab329917b820c33cb1c16379ca83a04993ac',
 walk:'5d6f0e48c708a889b9800c1869ce4b537195d91c6090d5399bfe417973041b87',
 models:'6b9e2fe1797f4a3dc19d81fc9ea649824edd55c036a6923977b2c62bd2b550fa'
};
export async function district(cache,out,X,Z,height){
 const dir=join(out,'worlds/resonance');
 mkdirSync(dir,{recursive:true});
 async function get(path,file,hash){
  // Output filenames are stable across revisions; old generated GLBs are not valid cache hits.
  const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
  if(existsSync(file)){
   const cached=readFileSync(file);
   if(digest(cached)===hash)return cached;
  }
  const bytes=Buffer.from(await (await download(base+path)).arrayBuffer());
  if(digest(bytes)!==hash)throw Error('Spatial source mismatch '+path);
  writeFileSync(file,bytes);
  return bytes;
 }
 const [sites,walk,models]=await Promise.all(Object.entries(pins).map(async ([key,hash])=>
  JSON.parse(await get(key+'-l72.json',join(cache,hash),hash))));
 return Promise.all(sites.sites.map(async s=>{
  const id=s.asset_id,m=models.models[id],x=X(s.x),z=Z(s.y);
  if(!m || !Number.isFinite(height(x,z)) || walk.models[id].length!==m.colliders)throw Error('Invalid district site '+id);
  await Promise.all(['lod0','lod1'].map(level=>{
   const file=id+(level==='lod0'?'':'-lod1')+'.glb';
   return get('concepts/'+id+'/'+file,join(dir,file),m[level].sha256);
  }));
  return {id,name:m.name,x,z,w:m.w,d:m.d,pad:height(x,z),boxes:walk.models[id]};
 }));
}
