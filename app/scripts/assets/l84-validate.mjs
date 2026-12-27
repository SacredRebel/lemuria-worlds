import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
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
 if(process.argv.length<3) throw Error('Usage: node l84-validate.mjs asset.json');
 for(const file of process.argv.slice(2)){
  const errors=validateAsset(JSON.parse(readFileSync(file,'utf8')),dictionary);
  if(errors.length){console.error(file,errors);process.exitCode=1;}else console.log(file,'structural contract pass; runtime evidence not certified');
 }
}
