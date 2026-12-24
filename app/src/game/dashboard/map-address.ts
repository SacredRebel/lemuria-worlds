// The way to the Black Mountain map, which is a site of its own.
export const bmrMapUrl='https://black-mountain-spatial.vercel.app/twin/';
/** Only the map's own three parameters travel on, each matched to its pattern; anything else in the address stays here. */
export function mapAddress(search:string,hash=''){
 const asked=new URLSearchParams(search),url=new URL(bmrMapUrl);
 for(const [key,ok] of [['building',/^[A-Za-z0-9_-]{1,64}$/],['scenario',/^[a-z0-9]{1,16}$/],['enter',/^1$/]] as const){const v=asked.get(key);if(v&&ok.test(v))url.searchParams.set(key,v)}
 return url.href+hash;
}
