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

// ---- Names: what anybody may call themselves, and what others see of a name that should not have got through ----
/** Kinds of letters. Chinese, Japanese and Korean belong together: one name may hold all of them. */
const LETTERS=['Latin','Greek','Cyrillic','Armenian','Hebrew','Arabic','Syriac','Thaana','Nko','Devanagari','Bengali','Gurmukhi','Gujarati','Oriya','Tamil','Telugu','Kannada','Malayalam','Sinhala','Thai','Lao','Tibetan','Myanmar','Georgian','Ethiopic','Cherokee','Canadian_Aboriginal','Khmer','Mongolian','Tifinagh'].map(s=>new RegExp('\\p{Script='+s+'}','u'));
LETTERS.push(/\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Script=Hangul}|\p{Script=Bopomofo}/u);
/** Words that would make somebody look like the people who run this, also written with digits or “rn” for “m”. */
const OFFICE=/(^|[^a-z])([a4]d(m|rn)[il1!|]n|(m|rn)[o0]d[e3]r[a4][t7][o0]r|[o0]ff[il1!|]c[il1!|][a4][l1|i]|[s5$]y[s5$][t7][e3](m|rn))[s5$]?([^a-z]|$)/;
const oneAlphabet=(name:string)=>{const n=name.normalize('NFKC');return LETTERS.filter(r=>r.test(n)).length<=1&&!OFFICE.test(n.normalize('NFD').replace(/[\u0300-\u036f\u00ad\u200b-\u200f\u2060\ufeff]/g,'').toLowerCase())};
/** A name or title of somebody else, as it is shown: rude words covered, and a name that pretends to be another one not shown at all. */
export const shownTitle=(text:string)=>{const letters=text.split(/[\s._-]+/);return letters.length>2&&letters.every(w=>[...w].length<2)&&isRude(letters.join(''))?'•'.repeat(letters.length):mild(text)};
export const shownName=(name:string)=>oneAlphabet(name)?shownTitle(name):'Traveller';
/** Why a name cannot be taken, or null. */
export const nameTrouble=(name:string)=>!oneAlphabet(name)?'Please choose a name in one alphabet, without words like admin.':shownTitle(name)!==name?'Please choose a friendlier name.':null;
