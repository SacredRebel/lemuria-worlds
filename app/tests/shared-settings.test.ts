import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {LEVELS,choose,chooseKeys,chosen,usualKey} from '../src/game/shared-settings';
import {readShared,writeShared} from '../src/menu/shared.mjs';
import {freshEarth} from '../src/worlds/living-earth/save';
import {tellChosen,wearChosen} from '../src/worlds/living-earth/same';
const own={volume:.7,look:1,invert:false,quality:'auto',calm:false};
describe('one set of settings for every world',()=>{
 beforeEach(()=>{const m=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v),removeItem:(k:string)=>void m.delete(k)})});
 afterEach(()=>vi.unstubAllGlobals());
 it('leaves a world as it is until something was chosen',()=>{expect(chosen(own,LEVELS.skysea)).toEqual({});const e=freshEarth();expect(wearChosen(e)).toBe(e)});
 it('takes what was chosen elsewhere, in this world’s own words',()=>{
  writeShared({sound:20,look:100,invert:true,quality:'light',calm:true});
  expect(chosen(own,LEVELS.lyra)).toEqual({volume:.2,look:1.6,invert:true,quality:'mobile',calm:true});
  expect(chosen({...own,...chosen(own,LEVELS.lyra)},LEVELS.lyra)).toEqual({});
  const e=wearChosen(freshEarth());expect(e.comfort).toMatchObject({volume:.2,sensitivity:1.6,invert:true,detail:'light',reduced:true});expect(wearChosen(e)).toBe(e)});
 it('keeps a finer level of the same kind',()=>{writeShared({quality:'full'});expect(chosen({...own,quality:'ultra'},LEVELS.lyra)).toEqual({})});
 it('tells the others what changed here, and only that',()=>{
  choose({volume:.35},LEVELS.skysea);expect(readShared()).toEqual({sound:35});
  const a=freshEarth(),b={...a,comfort:{...a.comfort,detail:'rich' as const,largeText:true}};tellChosen(a,b);expect(readShared()).toEqual({sound:35,quality:'full',text:1.15});
  tellChosen(b,{...b,comfort:{...b.comfort,largeText:false}});expect(readShared().text).toBe(1)});
 it('one set of keys: a world with fixed keys reads the chosen one as the usual one',()=>{
  chooseKeys({forward:'KeyZ'});expect(readShared().keys?.forward).toBe('KeyZ');
  expect(usualKey('KeyZ')).toBe('KeyW');expect(usualKey('KeyW')).toBe('');expect(usualKey('ArrowUp')).toBe('ArrowUp');expect(usualKey('KeyS')).toBe('KeyS');expect(usualKey('KeyQ')).toBe('KeyQ');
  chooseKeys({forward:'KeyW'});expect(readShared().keys).toBeUndefined()});
 it('a key the menu needs is not given away',()=>{chooseKeys({use:'KeyC'});expect(readShared().keys).toBeUndefined()});
});
