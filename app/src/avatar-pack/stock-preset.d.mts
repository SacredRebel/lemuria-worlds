export type StockPreset={version:1;stockId:string;height:number;width:number;smile:number;brow:number};
export const stockIds:readonly string[];
export const presetLimits:Record<'height'|'width'|'smile'|'brow',[number,number]>;
export function defaultStockPreset(stockId:string):StockPreset;
export function parseStockPreset(value:unknown):StockPreset;
export function expressionOffset(name:string,preset:StockPreset):number;
