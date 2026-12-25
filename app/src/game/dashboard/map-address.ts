// The way to the Black Mountain map, which is a site of its own.
export const bmrMapUrl='https://black-mountain-spatial.vercel.app/twin/';
/** Only the map's own parameters travel on (`enter` belongs to a building, `walk` starts at once on foot), each matched to its pattern; anything else in the address stays here. */
export function mapAddress(search:string,hash=''){
 const asked=new URLSearchParams(search),url=new URL(bmrMapUrl);
 for(const [key,ok] of [['building',/^[A-Za-z0-9_-]{1,64}$/],['scenario',/^[a-z0-9]{1,16}$/],['enter',/^1$/],['walk',/^1$/]] as const){const v=asked.get(key);if(v&&ok.test(v))url.searchParams.set(key,v)}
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
