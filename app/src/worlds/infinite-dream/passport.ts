// What the Infinite Dream's finished missions are called in the account's practice save.
import type {Passport} from '../../game/multiverse/passport';
import {MISSIONS} from './missions';
const IDS=MISSIONS.map(m=>m.id),read=(raw:string|null):Record<string,unknown>=>{try{const v=JSON.parse(raw??'');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return{}}};
const done=(raw:string|null)=>{const d=read(raw).done;return IDS.filter(id=>Array.isArray(d)&&d.includes(id))};
export const DREAM_PASSPORT:Passport={id:'infinite-dream',all:IDS.map(id=>'Mission '+id),marks:raw=>done(raw).map(id=>'Mission '+id),
 // Whoever has befriended a unicorn may ride, on every device.
 fold:(raw,marks)=>{if(!raw&&!marks.length)return null;const mine=done(raw),all=IDS.filter(id=>mine.includes(id)||marks.includes('Mission '+id)),s=read(raw);return JSON.stringify({...s,done:all,ride:s.ride===true||all.includes('U1')})}};
