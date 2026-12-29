// The settings that are the same everywhere (menu/shared.mjs), as each world counts them. A world keeps its own record as before; on the way
// in, and after a menu, it takes what was chosen anywhere, and what is changed inside it is kept for all the others.
import {KEYS,standard} from '../menu/keys.mjs';
import {lookFactor,lookPart,readShared,writeShared,type Shared} from '../menu/shared.mjs';

export type Own={volume:number;look:number;invert:boolean;quality:string;calm:boolean;/** Larger words and stronger edges, where a world has them. */large?:boolean;strong?:boolean};
/** What a world calls each level of drawing; the first of a list is taken when a player comes from elsewhere. */
export type Levels={light:readonly string[];full:readonly string[]};
export const LEVELS={'living-earth':{light:['light'],full:['rich','ultra']},skysea:{light:['light'],full:['full']},lyra:{light:['mobile'],full:['desktop','ultra','cinematic']}} satisfies Record<string,Levels>;
const levelOf=(q:string,l:Levels):Shared['quality']=>l.light.includes(q)?'light':l.full.includes(q)?'full':'auto';

/** The parts that differ from what this world has now; an empty object when it is up to date. */
export function chosen(now:Own,levels:Levels,s:Shared=readShared()):Partial<Own>{
 const out:Partial<Own>={},put=<K extends keyof Own>(k:K,v:Own[K]|undefined)=>{if(v!==undefined&&now[k]!==undefined&&now[k]!==v)out[k]=v};
 if(s.sound!==undefined&&Math.round(now.volume*100)!==s.sound)out.volume=s.sound/100;
 if(s.look!==undefined&&lookPart(now.look)!==s.look)out.look=Math.round(lookFactor(s.look)*100)/100;
 put('invert',s.invert);put('calm',s.calm);put('strong',s.strong);put('large',s.text===undefined?undefined:s.text>1);
 if(s.quality&&levelOf(now.quality,levels)!==s.quality)out.quality=s.quality==='auto'?'auto':levels[s.quality][0];
 return out;
}
/** Kept for every world: only what was changed just now. */
export function choose(p:Partial<Own>,levels:Levels,store?:Storage){
 const out:Parameters<typeof writeShared>[0]={};
 if(p.volume!==undefined)out.sound=Math.round(p.volume*100);if(p.look!==undefined)out.look=Math.max(0,Math.min(100,lookPart(p.look)));
 if(p.invert!==undefined)out.invert=p.invert;if(p.calm!==undefined)out.calm=p.calm;if(p.strong!==undefined)out.strong=p.strong;
 if(p.large!==undefined){const t=readShared(store).text??1;if(p.large!==t>1)out.text=p.large?1.15:1}
 if(p.quality!==undefined)out.quality=levelOf(p.quality,levels);
 if(Object.keys(out).length)writeShared(out,store);
}

/** The keys every world shares. The camera, resting and the menu belong to the menu itself. */
export const SAME_KEYS=['forward','back','left','right','sprint','jump','use'] as const;
/** The key a player chose, read as the usual one, for a world whose keys are fixed: whoever walks with Z presses W here. */
export function usualKey(code:string,own:Record<string,string>|undefined=readShared().keys):string{
 if(!own)return code;const usual=standard();
 for(const id of SAME_KEYS)if(own[id]===code)return usual[id];
 // A usual key that was given to something else, or left, means nothing here.
 return SAME_KEYS.some(id=>usual[id]===code&&own[id]&&own[id]!==code)?'':code;
}
/** Changed in one world's own list of keys: the common ones hold everywhere. */
export function chooseKeys(keys:Record<string,string>){
 const usual=standard(),was=readShared().keys??{},all={...usual,...was,...Object.fromEntries(SAME_KEYS.filter(k=>keys[k]).map(k=>[k,keys[k]]))};
 if(new Set(Object.values(all)).size!==KEYS.length)return;// it would leave the menu with two actions on one key: this world keeps it alone
 if(SAME_KEYS.some(k=>all[k]!==(was[k]??usual[k])))writeShared({keys:SAME_KEYS.every(k=>all[k]===usual[k])&&!Object.keys(was).some(k=>!SAME_KEYS.includes(k as 'jump')&&was[k]!==usual[k])?null:all});
}
