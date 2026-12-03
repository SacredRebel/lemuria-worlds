// Portable, non-biometric stock character preferences. Never a raw face or private GLB.
export const stockIds=['aarav','ananya'];
export const presetLimits={height:[1.5,2],width:[.85,1.15],smile:[0,.45],brow:[0,.35]};
export function defaultStockPreset(stockId){if(!stockIds.includes(stockId))throw Error('Unknown stock avatar');return {version:1,stockId,height:1.8,width:1,smile:0,brow:0}}
export function parseStockPreset(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||value.version!==1||!stockIds.includes(value.stockId))throw Error('Invalid stock preset');
 const keys=['version','stockId',...Object.keys(presetLimits)];
 if(Object.keys(value).length!==keys.length||Object.keys(value).some(k=>!keys.includes(k)))throw Error('Unexpected preset fields');
 for(const [k,[lo,hi]] of Object.entries(presetLimits)){if(typeof value[k]!=='number'||!Number.isFinite(value[k])||value[k]<lo||value[k]>hi)throw Error('Invalid '+k)}
 return Object.fromEntries(keys.map(k=>[k,value[k]]));
}
export function expressionOffset(name,preset){return ['mouthSmileLeft','mouthSmileRight'].includes(name)?preset.smile:name==='browInnerUp'?preset.brow:0}
