// Consumer of the v1 Playground character card (ui/C-02-home-phone at b8a88ce).
// A URL fragment is untrusted appearance input, not authentication or permission.
import type {LookId} from '../avatar-pack/wardrobe';
const color=(v:unknown)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const id=(v:unknown)=>typeof v==='string'&&/^[a-z0-9-]{1,64}$/.test(v);
const shape=(v:unknown,keys:string[]):v is Record<string,unknown>=>Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(v,k)));
export function characterEntryLook(hash:string):LookId|null{
 if(!/^#character=[A-Za-z0-9_-]{1,4096}$/.test(hash))return null;
 try{
  const card:unknown=JSON.parse(atob(hash.slice(11).replace(/-/g,'+').replace(/_/g,'/')));
  if(!shape(card,['v','body','colors','outfit','items'])||card.v!==1||!shape(card.colors,['skin','hair','outfit','eyes']))return null;
  if(!color(card.colors.skin)||!color(card.colors.hair)||!color(card.colors.outfit)||(card.colors.eyes!==null&&!color(card.colors.eyes)))return null;
  if(card.outfit!==null&&!id(card.outfit))return null;
  if(!Array.isArray(card.items)||card.items.length>32||!card.items.every(id))return null;
  // Only the existing approved linen models. Color/outfit/item application waits for pinned kit parity.
  return card.body==='aarav'?'masculine':card.body==='ananya'?'feminine':null;
 }catch{return null}
}
