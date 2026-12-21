// Consumer of the v1 Playground character card (ui/C-02-home-phone at b8a88ce).
// A URL fragment is untrusted appearance input, not authentication or permission.
import type {LookId} from '../avatar-pack/wardrobe';
export type CardColors={skin:string;hair:string;outfit:string;eyes:string|null};
export type CharacterCard={v:1;body:'aarav'|'ananya'|'figure'|null;colors:CardColors;outfit:string|null;items:string[]};
const color=(v:unknown)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const id=(v:unknown)=>typeof v==='string'&&/^[a-z0-9-]{1,64}$/.test(v);
const shape=(v:unknown,keys:string[]):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k)));
const bodies=['aarav','ananya','figure',null];
/** Strict check of a card object, from the URL fragment or Playground's my_portable_character_card_v1. */
export function parseCharacterCard(card:unknown):CharacterCard|null{
 if(!shape(card,['v','body','colors','outfit','items'])||card.v!==1||!bodies.includes(card.body as string|null)||!shape(card.colors,['skin','hair','outfit','eyes']))return null;
 if(!color(card.colors.skin)||!color(card.colors.hair)||!color(card.colors.outfit)||(card.colors.eyes!==null&&!color(card.colors.eyes)))return null;
 if(card.outfit!==null&&!id(card.outfit))return null;
 if(!Array.isArray(card.items)||card.items.length>32||!card.items.every(id))return null;
 const c=card.colors as Record<string,string|null>;
 return {v:1,body:card.body as CharacterCard['body'],colors:{skin:c.skin!.toLowerCase(),hair:c.hair!.toLowerCase(),outfit:c.outfit!.toLowerCase(),eyes:c.eyes?.toLowerCase()??null},outfit:card.outfit as string|null,items:card.items as string[]};
}
export function characterEntryCard(hash:string):CharacterCard|null{
 if(!/^#character=[A-Za-z0-9_-]{1,4096}$/.test(hash))return null;
 try{return parseCharacterCard(JSON.parse(atob(hash.slice(11).replace(/-/g,'+').replace(/_/g,'/'))))}catch{return null}
}
/** The same card as a fragment, for the places that read it: the map, and this site when it is opened from there. */
export const characterEntryHash=(card:CharacterCard)=>'#character='+btoa(JSON.stringify(card)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
/** The linen look nearest the card's body (kept for the wardrobe and its tests). */
export function characterEntryLook(hash:string):LookId|null{
 const body=characterEntryCard(hash)?.body;
 return body==='aarav'?'masculine':body==='ananya'?'feminine':null;
}
