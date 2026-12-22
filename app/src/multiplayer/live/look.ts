// The bodies other travellers may appear in: the app's own approved ones, never a member's file.
import {LOOKS,type Look} from './protocol';
export const isLook=(v:unknown):v is Look=>LOOKS.includes(v as Look);
export function paletteOf(look:Look,id:string){
 if(look==='feminine'||look==='ananya')return{outfit:'#c9b48a',skin:'#b97a57',hair:'#33251d'};if(look==='masculine'||look==='aarav')return{outfit:'#9c8a64',skin:'#9a6446',hair:'#2a1f18'};
 // The simple figure: one of six calm colours, always the same for the same traveller, so people can be told apart.
 const n=parseInt(id.slice(0,2),16)%6;return{outfit:['#41867c','#a8553b','#4a5a9c','#8a6d2f','#6c4a7a','#3f6f43'][n],skin:['#b97a57','#8d5a3c','#d2a07c'][n%3],hair:'#33251d'};
}
