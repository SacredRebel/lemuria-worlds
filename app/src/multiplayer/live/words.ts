// Hides rude words in what others write. Simple on purpose, and honest about it: it catches the plain ones, not every trick. To
// extend it, add a word to the list: whole words only, small letters; a star at the end also takes what follows ("idiot*").
export const RUDE:readonly string[]=('fuck* motherfuck* shit* bullshit* bitch* cunt* dick dickhead* cock cocksuck* prick asshole* arsehole* bastard* whore* slut* '+
 'wanker* twat* fag faggot* nigger* nigga* retard* rape* rapist* kys porn* dildo* pussy '+
 'scheiss* scheiß* arschloch* fick* hure* hurensohn* wichser* fotze* schlampe* missgeburt* spast* '+
 'puta* mierda* pendejo* cabron* salope* putain* connard* encule*').split(' ');
const plain=(w:string)=>w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/0/g,'o').replace(/[1!|]/g,'i').replace(/3/g,'e').replace(/[4@]/g,'a').replace(/[5$]/g,'s').replace(/7/g,'t').replace(/[^a-zß]/g,'').replace(/(.)\1{2,}/g,'$1');
const whole=new Set(RUDE.filter(w=>!w.endsWith('*')).map(plain)),begins=RUDE.filter(w=>w.endsWith('*')).map(w=>plain(w.slice(0,-1)));
export const isRude=(word:string)=>{const w=plain(word);return w.length>2&&(whole.has(w)||begins.some(b=>w.startsWith(b)))};
/** The same words with the rude ones covered. */
export const mild=(text:string)=>text.replace(/[^\s.,;:?"()]+/g,w=>isRude(w)?'•'.repeat(Math.min(8,w.length)):w);
