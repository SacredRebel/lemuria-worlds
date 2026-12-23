// The Black Mountain map shows the character that is on screen in Worlds (black-mountain-spatial twin/visitor.mjs reads it).
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {characterEntryCard,characterEntryHash,parseCharacterCard} from '../src/plugs/character-entry';

const kept=()=>{const m=new Map<string,string>();return {getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>void m.set(k,v),removeItem:(k:string)=>void m.delete(k)}};
const card=parseCharacterCard({v:1,body:'ananya',colors:{skin:'#8d5a3b',hair:'#1f1410',outfit:'#7a2f4d',eyes:null},outfit:null,items:[]})!;
let c:typeof import('../src/avatar-pack/chosen-character');
beforeEach(async()=>{vi.stubGlobal('localStorage',kept());vi.stubGlobal('sessionStorage',kept());vi.resetModules();c=await import('../src/avatar-pack/chosen-character')});

describe('the character that goes to the map',()=>{
 it('is the chosen card, with its colours',()=>expect(c.cardForMap(card)).toEqual(card));
 it('is Aarav, as Worlds starts, when nothing was chosen',()=>expect(c.cardForMap(null)).toMatchObject({body:'aarav',outfit:null}));
 it('is the body picked here, or the one on screen',()=>{
  c.noteBody('ananya');expect(c.cardForMap(null).body).toBe('ananya');
  expect(c.cardForMap(card,{stockId:'aarav'})).toMatchObject({body:'aarav',colors:card.colors});
  expect(c.cardForMap({...card,body:'figure'}).body).toBe('figure');
 });
 it('takes a linen look along and brings it back',()=>{
  const sent=c.cardForMap(null,{lookId:'masculine'}),back=characterEntryCard(characterEntryHash(sent));
  expect(back).toEqual(sent);expect(c.linenOf(back)).toBe('masculine');expect(c.linenOf(card)).toBeNull();expect(c.linenOf({...card,outfit:'other'})).toBeNull();
 });
 it('lets a newer pick replace the card that came with the link',()=>{
  c.setEntryCard(card);c.noteBody('aarav');expect(JSON.parse(sessionStorage.getItem('lemuria-character-entry-v1')!)).toMatchObject({body:'aarav',colors:card.colors});
  c.noteLook('feminine');expect(c.linenOf(JSON.parse(sessionStorage.getItem('lemuria-character-entry-v1')!))).toBe('feminine');
 });
});
