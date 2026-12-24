// The character the person chose in Playground, as far as Worlds can see it.
// Sources, newest wins: the account card (my_portable_character_card_v1, only with the person's consent and B-09),
// then the #character= card Playground's /enter handed over (kept for this tab). Playground's own browser storage
// is another site's and cannot be read here.
import {useSyncExternalStore} from 'react';
import {personOf} from './people';
import {forgetBody,saveBody} from './wardrobe';
import {parseCharacterCard,type CharacterCard} from '../plugs/character-entry';

const KEY='lemuria-character-entry-v1';
let entry:CharacterCard|null=(()=>{try{return parseCharacterCard(JSON.parse(sessionStorage.getItem(KEY)??'null'))}catch{return null}})();
let account:CharacterCard|null=null;
let snapshot:{card:CharacterCard|null;source:'account'|'entry'|'default'}={card:account??entry,source:account?'account':entry?'entry':'default'};
const listeners=new Set<()=>void>();
function emit(){snapshot={card:account??entry,source:account?'account':entry?'entry':'default'};listeners.forEach(l=>l())}

export function setEntryCard(card:CharacterCard|null){entry=card;try{if(card)sessionStorage.setItem(KEY,JSON.stringify(card));else sessionStorage.removeItem(KEY)}catch{/* lasts for this page */}emit()}
export function setAccountCard(card:CharacterCard|null){if(JSON.stringify(card)===JSON.stringify(account))return;account=card;emit()}
/** The player picked this body, or started with it. Kept on the device, so the next visit walks as the same person. The simple figure is not kept, as before. */
export function noteBody(id:string|undefined){if(id&&(id==='aarav'||id==='ananya'||personOf(id))){saveBody(id);emit()}else if(id==='stylized'){forgetBody();emit()}}
export function useChosenCharacter(){return useSyncExternalStore(l=>{listeners.add(l);return()=>listeners.delete(l)},()=>snapshot)}
