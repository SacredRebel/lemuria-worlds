// Living Earth's part of the settings every world shares (game/shared-settings).
import {SAME_KEYS,LEVELS,choose,chooseKeys,chosen,type Own} from '../../game/shared-settings';
import {readShared} from '../../menu/shared.mjs';
import {allowedKey,keysFrom} from './input';
import type {Comfort,Earth} from './save';
const own=(c:Comfort):Own=>({volume:c.volume,look:c.sensitivity,invert:c.invert,quality:c.detail,calm:c.reduced,large:c.largeText,strong:c.contrast});
const NAME={volume:'volume',look:'sensitivity',invert:'invert',quality:'detail',calm:'reduced',large:'largeText',strong:'contrast'} as const;
/** The same record when nothing was chosen elsewhere. */
export function wearChosen(e:Earth):Earth{
 const p=chosen(own(e.comfort),LEVELS['living-earth']),n=Object.keys(p) as (keyof Own)[],shared=readShared().keys,now=keysFrom(e.keys),moved=shared?SAME_KEYS.filter(k=>shared[k]&&shared[k]!==now[k]&&allowedKey(shared[k])):[];
 if(!n.length&&!moved.length)return e;
 return{...e,...(n.length?{comfort:{...e.comfort,...Object.fromEntries(n.map(k=>[NAME[k],p[k]]))}}:{}),...(moved.length?{keys:{...e.keys,...Object.fromEntries(moved.map(k=>[k,shared![k]]))}}:{})};
}
/** What a player changed in here just now, for all the others. */
export function tellChosen(was:Earth,now:Earth){
 if(was.comfort!==now.comfort){const a=own(was.comfort),b=own(now.comfort),p=Object.fromEntries((Object.keys(b) as (keyof Own)[]).filter(k=>a[k]!==b[k]).map(k=>[k,b[k]]));if(Object.keys(p).length)choose(p,LEVELS['living-earth'])}
 if(was.keys!==now.keys)chooseKeys(keysFrom(now.keys));
}
