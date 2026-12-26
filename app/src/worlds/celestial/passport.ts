// What the Celestial Kingdom's opened gates are called in the account's practice save.
import type {Passport} from '../../game/multiverse/passport';
import {readSave} from './plan';
const N=12,gate=(n:number)=>'Gate '+n,END='Grand Council';
export const CELESTIAL_PASSPORT:Passport={id:'celestial',all:[...Array.from({length:N},(_,i)=>gate(i+1)),END],
 marks:raw=>{const s=readSave(raw);return[...Array.from({length:s.gate},(_,i)=>gate(i+1)),...(s.done?[END]:[])]},
 fold:(raw,marks)=>{if(!raw&&!marks.length)return null;const s=readSave(raw);let n=0;for(let i=1;i<=N;i++)if(marks.includes(gate(i)))n=i;if(n>s.gate){s.gate=n;s.mask=0}if(marks.includes(END)&&s.gate===N)s.done=true;return JSON.stringify(s)}};
