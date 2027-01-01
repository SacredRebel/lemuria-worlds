// The way to the Black Mountain map. Its repository is a site of its own, and Lemuria Worlds shows it under its own address too
// (vercel.json, /black-mountain/): then both share one storage, and settings, keys, sound, look and way of moving are known in both.
/** The map's own address. It keeps working, for every old link. */
export const bmrMapOld='https://black-mountain-spatial.vercel.app/twin/';
/** Set to false to go back to two addresses: what the player chose then travels in the link (menu/shared.mjs, carry). */
const ONE_ADDRESS=true;
export const bmrMapUrl=ONE_ADDRESS?(typeof window==='undefined'?'https://worlds.lemuria.life':window.location.origin)+'/black-mountain/twin/':bmrMapOld;
/** The same page of the map at the address this game uses, for a link to either; null for anything else. */
export function mapPage(href:string,home=bmrMapUrl){
 const u=new URL(href,home);for(const h of [home,bmrMapOld]){const b=new URL(h),root=b.pathname.replace(/twin\/$/,'');if(u.origin===b.origin&&u.pathname.startsWith(root)&&u.pathname.length>root.length){const to=new URL(home);to.pathname=to.pathname.replace(/twin\/$/,'')+u.pathname.slice(root.length);to.search=u.search;to.hash=u.hash;return to.href}}
 return null;
}
/** Only the map's own parameters travel on (`enter` belongs to a building, `walk` starts at once on foot, `portal` steps out of the arch of that world), each matched to its pattern; anything else in the address stays here. */
export function mapAddress(search:string,hash=''){
 const asked=new URLSearchParams(search),url=new URL(bmrMapUrl);
 for(const [key,ok] of [['building',/^[A-Za-z0-9_-]{1,64}$/],['scenario',/^[a-z0-9]{1,16}$/],['enter',/^1$/],['walk',/^1$/],['portal',/^[a-z-]{1,24}$/]] as const){const v=asked.get(key);if(v&&ok.test(v))url.searchParams.set(key,v)}
 return url.href+hash;
}
/** The player's comfort goes along, the way the look does: three known values, each only when it is not the usual one. An older map ignores them. */
export function withComfort(href:string,c:{text:number;calm:boolean;strong:boolean}){
 const url=new URL(href);
 for(const [key,v] of [['text',c.text===1?null:String(c.text)],['calm',c.calm?'1':null],['contrast',c.strong?'1':null]] as const)if(v)url.searchParams.set(key,v);else url.searchParams.delete(key);
 return url.href;
}
/** The same three on arrival from the map. Null when none is there; any other value counts as not there. */
export function comfortFrom(search:string):{text?:number;calm?:true;strong?:true}|null{
 const q=new URLSearchParams(search),text=({'1.15':1.15,'1.3':1.3} as Record<string,number>)[q.get('text')??''],found={...(text&&{text}),...(q.get('calm')==='1'&&{calm:true as const}),...(q.get('contrast')==='1'&&{strong:true as const})};
 return Object.keys(found).length?found:null;
}
