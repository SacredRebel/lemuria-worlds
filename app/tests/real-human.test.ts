import {expect,test} from 'vitest';
import {characterEntryCard,parseCharacterCard} from '../src/plugs/character-entry';
import {dyeChannels,naturalColors} from '../src/avatar-pack/dye';
const card={v:1,body:'ananya',colors:{skin:'#AA7755',hair:'#33251d',outfit:'#3355aa',eyes:null},outfit:null,items:[]};
const frag=(v:unknown)=>'#character='+btoa(JSON.stringify(v)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
test('card parses from the fragment and the account answer alike, colours lower-cased',()=>{
 expect(characterEntryCard(frag(card))?.colors.skin).toBe('#aa7755');
 expect(parseCharacterCard(card)?.body).toBe('ananya');
 expect(parseCharacterCard({...card,body:'figure'})?.body).toBe('figure');
 for(const bad of [{...card,body:'x.glb'},{...card,extra:1},null,'card'])expect(parseCharacterCard(bad)).toBeNull();
});
test('dye touches only colours that differ from Playground natural ones',()=>{
 const c=parseCharacterCard(card)!.colors;
 expect(dyeChannels('body',c)).toEqual(['#aa7755',null,'#3355aa']);
 expect(dyeChannels('opacity',c)).toEqual([null,null,null]);
 expect(dyeChannels('head',null)).toEqual([null,null,null]);
 expect(dyeChannels('head',{...naturalColors})).toEqual([null,null,null]);
});
