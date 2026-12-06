import {describe,it,expect} from 'vitest';
import {characterEntryLook} from '../src/plugs/character-entry';
const card={v:1,body:'aarav',colors:{skin:'#b57a55',hair:'#33251d',outfit:'#176b5b',eyes:null},outfit:null,items:[]};
const fragment=(value:unknown)=>'#character='+Buffer.from(JSON.stringify(value)).toString('base64url');
describe('Playground stock body handoff',()=>{
 it('maps the canonical body IDs onto existing approved linen looks',()=>{
  expect(characterEntryLook(fragment(card))).toBe('masculine');
  expect(characterEntryLook(fragment({...card,body:'ananya'}))).toBe('feminine');
 });
 it('rejects arbitrary models, private fields, malformed input and invalid versions',()=>{
  for(const v of [{...card,body:'https://example.com/private.glb'},{...card,name:'private'},{...card,v:2},{...card,items:['../x']},{...card,colors:{...card.colors,skin:'red'}},null])expect(characterEntryLook(fragment(v))).toBeNull();
  for(const hash of ['', '#character=!!!', '#character='+ 'a'.repeat(4097)])expect(characterEntryLook(hash)).toBeNull();
 });
});
