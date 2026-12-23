import {describe,expect,it} from 'vitest';
import type {Location} from 'react-router-dom';
import {walksItself,holdWorld} from '../src/game/world-rest';

const at=(pathname:string,key:string,search='',state:unknown=null):Location=>({pathname,search,hash:'',state,key});
const land=at('/worlds/living-earth','a'),menu=at('/portal/community','b');

describe('the world under a menu',()=>{
 const there=holdWorld(null,'living-earth',land)!,under=holdWorld(there,'community',menu)!;
 it('stays the same visit under a menu, under Home, and back',()=>{
  expect(under).toMatchObject({id:'living-earth',here:false,visit:'a',location:land});
  expect(holdWorld(under,undefined,at('/','h'))).toBe(under);
  expect(holdWorld(under,'living-earth',at('/worlds/living-earth','c'))).toMatchObject({here:true,visit:'a'});
  expect(holdWorld(under,'living-earth',land)).toMatchObject({here:true,visit:'a'});
 });
 it('starts again when the way back asks for a place, a tide call or a door',()=>{
  expect(holdWorld(under,'living-earth',at('/worlds/living-earth','d','?place=village'))!.visit).toBe('d');
  expect(holdWorld(under,'living-earth',at('/worlds/living-earth','e','',{tide:{door:'x'}}))!.visit).toBe('e');
 });
 it('is steady when nothing changed, and follows the address inside the world',()=>{
  expect(holdWorld(there,'living-earth',land)).toBe(there);
  expect(holdWorld(there,'living-earth',at('/worlds/living-earth','f'))!.visit).toBe('a');
 });
 it('holds one world at a time, and none before one is entered',()=>{
  expect(holdWorld(there,'skysea',at('/worlds/skysea','g'))).toMatchObject({id:'skysea',visit:'g',here:true});
  expect(holdWorld(null,'community',menu)).toBeNull();
 });
});

describe('what a resting world stops',()=>{
 it('a page with its own walker keeps its input; a menu does not',()=>{
  for(const p of['/worlds','/worlds/sacred','/worlds/residences','/worlds/drawn/x','/sanctuary','/build-future-earth'])expect(walksItself(p),p).toBe(true);
  for(const p of['/','/portal','/portal/map','/portal/you','/community','/account','/worldsy'])expect(walksItself(p),p).toBe(false);
 });
});
