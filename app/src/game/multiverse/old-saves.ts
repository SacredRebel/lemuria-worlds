// Until the passport came to them, Lyra, the Infinite Dream and Sky Sea kept one save for everybody on a device, signed in or not.
// That save stays the guest's. What is finished in it is noted once among the guest's things, so that the account's own question
// ("add what you played as a guest?") offers it to a player who was signed in back then. Nothing is handed over unasked.
import {carry,WORLD_KEYS} from './passport';
import {toAccount} from '../../worlds/skysea/account';
import {readSave,SAVE_KEY} from '../../worlds/skysea/plan';
import {LYRA_PASSPORT} from '../../worlds/lyra/passport';
import {DREAM_PASSPORT} from '../../worlds/infinite-dream/passport';
import {placeProgressKey} from '../place-interactions';
const NOTED='lemuria:old-saves-noted:v1';
/** True when the question has something new to offer this account. */
export function noteOldSaves(store:Pick<Storage,'getItem'|'setItem'|'removeItem'>,owner:string):boolean{
 if(store.getItem(NOTED))return false;
 const key=placeProgressKey('guest'),before=store.getItem(key);
 for(const p of[LYRA_PASSPORT,DREAM_PASSPORT])carry(store,'guest',p,p.marks(store.getItem(WORLD_KEYS[p.id])));
 const sky=store.getItem(SAVE_KEY);if(sky)toAccount(store,'guest',readSave(sky));
 store.setItem(NOTED,'1');if(store.getItem(key)===before)return false;
 store.removeItem('lemuria:guest-added:v1:'+owner);return true;
}
