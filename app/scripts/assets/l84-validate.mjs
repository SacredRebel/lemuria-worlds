import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
/** Validate the versioned production contract before any generated asset step. */
export function validateDictionary(d) {
 const errors=[],keys=['keyword','definition','categories','sourceGeometry','materialParameters','method','cost','mobile','validation'];
 if(d?.schema!=='lemuria-visual-intelligence/1') errors.push('unsupported schema');
 if(!Array.isArray(d?.entries)||!d.entries.length) errors.push('missing entries');
 else {const seen=new Set();for(const e of d.entries){
  if(!e||keys.some(k=>typeof e[k]!=='string'||!e[k].trim())){errors.push('incomplete dictionary entry');continue;}
  const k=e.keyword.toLowerCase();if(seen.has(k))errors.push('duplicate '+k);seen.add(k);
 }}
 if(!d?.materials||typeof d.materials!=='object'||!Object.keys(d.materials).length)errors.push('missing materials');
 else for(const [id,m] of Object.entries(d.materials))if(!m||![m.roughness,m.metalness].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||!Number.isFinite(m.repeatM)||m.repeatM<=0)errors.push('invalid material '+id);
 const required=['id','source','license','dimensionsM','geometry','construction','material','microstructure','lighting','imperfections','movement','interaction','runtimeExport','performance','evidence'];
 if(!Array.isArray(d?.requiredAssetFields)||required.some(k=>!d.requiredAssetFields.includes(k))) errors.push('mandatory asset fields missing');
 return errors;
}
export function validateAsset(asset, dictionary) {
 const errors=[];
 if(!asset || typeof asset!=='object' || Array.isArray(asset)) return ['asset must be an object'];
 for(const key of dictionary.requiredAssetFields) if(asset[key]==null || asset[key]==='' || (Array.isArray(asset[key])&&!asset[key].length)) errors.push('missing '+key);
 if(!Array.isArray(asset.dimensionsM)||asset.dimensionsM.length!==3||asset.dimensionsM.some(x=>!Number.isFinite(x)||x<=0)) errors.push('dimensionsM must be three positive finite metres');
 const m=dictionary.materials[asset.material];
 if(!m || !Object.hasOwn(dictionary.materials,asset.material)) errors.push('unknown material preset');
 else if(![m.roughness,m.metalness].every(x=>Number.isFinite(x)&&x>=0&&x<=1)||!Number.isFinite(m.repeatM)||m.repeatM<=0) errors.push('invalid material preset');
 if(typeof asset.runtimeExport!=='string'||!asset.runtimeExport.endsWith('.glb')) errors.push('runtimeExport must identify a GLB');
 return errors;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 const dictionary=JSON.parse(readFileSync(new URL('./l84-visual-dictionary.json',import.meta.url),'utf8'));
 const dictionaryErrors=validateDictionary(dictionary);if(dictionaryErrors.length)throw Error(dictionaryErrors.join('; '));
 if(process.argv[2]==='--dictionary'){console.log('L84 dictionary contract pass; no runtime evidence certified');}
 else if(process.argv.length<3) throw Error('Usage: node l84-validate.mjs --dictionary | asset.json');
 for(const file of process.argv.slice(2).filter(f=>f!=='--dictionary')){
  const errors=validateAsset(JSON.parse(readFileSync(file,'utf8')),dictionary);
  if(errors.length){console.error(file,errors);process.exitCode=1;}else console.log(file,'structural contract pass; runtime evidence not certified');
 }
}
