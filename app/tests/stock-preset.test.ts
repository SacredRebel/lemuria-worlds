import {describe,it,expect} from 'vitest';
import {defaultStockPreset,parseStockPreset,expressionOffset} from '../src/avatar-pack/stock-preset.mjs';
describe('portable stock presets',()=>{
 it('round trips only generic allowlisted settings',()=>{const p={...defaultStockPreset('aarav'),height:1.95,smile:.2};expect(parseStockPreset(JSON.parse(JSON.stringify(p)))).toEqual(p)});
 it('rejects private references, unknown ids and malformed limits',()=>{const p=defaultStockPreset('ananya');for(const bad of [{...p,photo:'blob:test'},{...p,userId:'x'},{...p,stockId:'private'},{...p,width:2},{...p,smile:NaN},{...p,height:'1.8'},{...p,brow:-1},null])expect(()=>parseStockPreset(bad)).toThrow()});
 it('applies only supported expression names',()=>{const p={...defaultStockPreset('aarav'),smile:.3,brow:.2};expect(expressionOffset('mouthSmileLeft',p)).toBe(.3);expect(expressionOffset('browInnerUp',p)).toBe(.2);expect(expressionOffset('jawOpen',p)).toBe(0)});
});
