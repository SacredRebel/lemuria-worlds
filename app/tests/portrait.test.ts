import {describe,expect,it} from 'vitest';
import {portraitKey} from '../src/avatar-pack/portrait';
import type {CharacterCard} from '../src/plugs/character-entry';

const card=(body:string|null,skin='#b97a57')=>({v:1,body,colors:{skin,hair:null,outfit:null,eyes:null}}) as unknown as CharacterCard;
describe('whose picture the badge shows',()=>{
 it('is nobody until the player has chosen',()=>{expect(portraitKey(null,null,null)).toBeNull();expect(portraitKey(card(null),null,null)).toBeNull()});
 it('is the simple figure\'s plain icon when that was chosen',()=>expect(portraitKey(card('figure'),'aarav',null)).toBeNull());
 it('follows the choice made here, and a Playground card before it',()=>{
  expect(portraitKey(null,'ananya',null)).toBe('ananya');
  expect(portraitKey(card('aarav'),'ananya',null)).toMatch(/^aarav/);
 });
 it('is drawn again when the colours change',()=>expect(portraitKey(card('aarav','#111111'),null,null)).not.toBe(portraitKey(card('aarav'),null,null)));
});
