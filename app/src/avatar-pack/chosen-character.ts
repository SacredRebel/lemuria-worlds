// The character the person chose in Playground, as far as Worlds can see it.
// Sources, newest wins: the account card (my_portable_character_card_v1, only with the person's consent and B-09),
// then the #character= card Playground's /enter handed over (kept for this tab). Playground's own browser storage
// is another site's and cannot be read here.
import {useSyncExternalStore} from 'react';
import {forgetBody,hasSavedLook,readBody,readLook,saveBody,saveLook,isLook,type LookId} from './wardrobe';
import {naturalColors} from './dye';
import {personOf} from './people';
import {parseCharacterCard,type CharacterCard} from '../plugs/character-entry';
import {wearOwn} from './welcome';

const KEY='lemuria-character-entry-v1';
let entry:CharacterCard|null=(()=>{try{return parseCharacterCard(JSON.parse(sessionStorage.getItem(KEY)??'null'))}catch{return null}})();
let account:CharacterCard|null=null;
let snapshot:{card:CharacterCard|null;source:'account'|'entry'|'default'}={card:account??entry,source:account?'account':entry?'entry':'default'};
const listeners=new Set<()=>void>();
function emit(){snapshot={card:account??entry,source:account?'account':entry?'entry':'default'};listeners.forEach(l=>l())}

export function setEntryCard(card:CharacterCard|null){entry=card;try{if(card)sessionStorage.setItem(KEY,JSON.stringify(card));else sessionStorage.removeItem(KEY)}catch{/* lasts for this page */}emit()}
export function setAccountCard(card:CharacterCard|null){if(JSON.stringify(card)===JSON.stringify(account))return;account=card;emit()}
/** The player picked this body, or started with it. Kept on the device, so the next visit walks as the same person. The simple figure is not kept, as before. */
export function noteBody(id:string|undefined){if(id==='aarav'||id==='ananya'){saveBody(id);repick({body:id,outfit:null})}else if(id&&personOf(id)){/* Playground's card knows no such body yet: it steps back, and the pick kept here counts */saveBody(id);repick({body:null,outfit:null})}else if(id==='stylized'){forgetBody();repick({body:'figure',outfit:null})}}
/** The player picked a linen look. */
export function noteLook(id:LookId){saveLook(id);repick({body:id==='feminine'?'ananya':'aarav',outfit:'lemurian-linen-'+id})}
/** The newest pick also replaces the body on this tab's handed-over card, or a reload would bring the older one back. */
function repick(pick:Pick<CharacterCard,'body'|'outfit'>){wearOwn(false);if(entry)setEntryCard({...entry,...pick});else emit()}
/** The character on screen as a card, for a page on another site (the Black Mountain map), so the map never shows someone else.
 *  `shown` is the loaded body; before one is loaded: the card, else the pick kept on this device, else Aarav. A linen look
 *  travels as `outfit`. An imported model of one's own cannot travel: the card or the pick goes in its place. */
export function cardForMap(card:CharacterCard|null,shown?:{stockId?:string;lookId?:string}|null):CharacterCard{
 const base={v:1 as const,colors:card?.colors??{...naturalColors,eyes:null},items:card?.items??[]};
 const linen=(look:LookId):CharacterCard=>({...base,body:look==='feminine'?'ananya':'aarav',outfit:'lemurian-linen-'+look});
 if(shown?.stockId==='aarav'||shown?.stockId==='ananya')return {...base,body:shown.stockId,outfit:null};
 {const p=personOf(shown?.stockId);if(p)return {...base,body:p.sex==='feminine'?'ananya':'aarav',outfit:null}}// the map has not these ten people yet: the nearer body stands in
 if(isLook(shown?.lookId))return linen(shown.lookId);
 if(card?.body)return card;
 return hasSavedLook()?linen(readLook()):{...base,body:mapBody(readBody()),outfit:null};
}
const mapBody=(id:string|null):'aarav'|'ananya'=>id==='ananya'||personOf(id)?.sex==='feminine'?'ananya':'aarav';
/** The linen look a card asks for, or null. */
export const linenOf=(card:CharacterCard|null):LookId|null=>{const id=card?.outfit?.replace(/^lemurian-linen-/,'');return card?.outfit?.startsWith('lemurian-linen-')&&isLook(id)?id:null};
export function useChosenCharacter(){return useSyncExternalStore(l=>{listeners.add(l);return()=>listeners.delete(l)},()=>snapshot)}
