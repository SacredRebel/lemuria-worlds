// The way to the Black Mountain map, which is a site of its own.
export const bmrMapUrl='https://black-mountain-spatial.vercel.app/twin/';
/** Only the map's own three parameters travel on, each matched to its pattern; anything else in the address stays here. */
export function mapAddress(search:string,hash=''){
 const asked=new URLSearchParams(search),url=new URL(bmrMapUrl);
 for(const [key,ok] of [['building',/^[A-Za-z0-9_-]{1,64}$/],['scenario',/^[a-z0-9]{1,16}$/],['enter',/^1$/]] as const){const v=asked.get(key);if(v&&ok.test(v))url.searchParams.set(key,v)}
 return url.href+hash;
}
/** The player's comfort goes along, the way the look does: three known values, each only when it is not the usual one. An older map ignores them. */
export function withComfort(href:string,c:{text:number;calm:boolean;strong:boolean}){
 const url=new URL(href);
 for(const [key,v] of [['text',c.text===1?null:String(c.text)],['calm',c.calm?'1':null],['contrast',c.strong?'1':null]] as const)if(v)url.searchParams.set(key,v);else url.searchParams.delete(key);
 return url.href;
}
