// Mouth shapes for speech. From written words (letters to the 15 visemes of the face) or from a live voice (the balance of low,
// middle and high sound). Both give a light, readable mouth; neither records, stores or recognises anything.
export type Mouth=Partial<Record<Viseme,number>>;
export const VISEMES=['sil','PP','FF','TH','DD','kk','CH','SS','nn','RR','aa','E','I','O','U'] as const;export type Viseme=typeof VISEMES[number];
const PAIRS:[string,Viseme][]=[['th','TH'],['ch','CH'],['sh','CH'],['ph','FF'],['wh','U'],['ck','kk'],['ng','nn'],['qu','kk'],['ee','I'],['ea','I'],['oo','U'],['ou','aa'],['ow','O'],['oa','O'],['ai','E'],['ay','E'],['ie','aa'],['igh','aa']];
const ONE:Record<string,Viseme>={a:'aa',e:'E',i:'I',o:'O',u:'U',y:'I',b:'PP',p:'PP',m:'PP',f:'FF',v:'FF',d:'DD',t:'DD',l:'nn',n:'nn',k:'kk',g:'kk',c:'kk',q:'kk',x:'kk',j:'CH',s:'SS',z:'SS',r:'RR',w:'U',h:'E'};
const LONG:Partial<Record<Viseme,number>>={aa:.13,E:.11,I:.11,O:.13,U:.12};
export type Said={v:Viseme;at:number;for:number}[];
/** When each mouth shape starts and how long it holds, in seconds, at an easy speaking pace. */
export function speak(text:string):{shapes:Said;length:number}{
 const shapes:Said=[];let t=0;const add=(v:Viseme,d:number)=>{shapes.push({v,at:t,for:d});t+=d},s=text.toLowerCase();
 for(let i=0;i<s.length;){
  const c=s[i];if(/[.!?…]/.test(c)){add('sil',.34);i++;continue}if(/[,;:–—]/.test(c)){add('sil',.2);i++;continue}if(!/[a-z]/.test(c)){if(/\s/.test(c))add('sil',.035);i++;continue}
  const pair=PAIRS.filter(([p])=>s.startsWith(p,i)).sort((a,b)=>b[0].length-a[0].length)[0];
  if(pair){add(pair[1],LONG[pair[1]]??.075);i+=pair[0].length;continue}
  if(c==='e'&&i>0&&/[a-z]/.test(s[i-1])&&!/[a-z]/.test(s[i+1]??' ')){i++;continue}// a silent e at the end of a word
  if(s[i+1]===c){i++;continue}
  add(ONE[c],LONG[ONE[c]]??.065);i++;
 }
 return{shapes,length:t};
}
/** The mouth at `t` seconds: each shape swells in and out and overlaps its neighbours, as lips do. */
export function mouthAt(said:Said,t:number):Mouth{
 const out:Mouth={};for(const q of said){const mid=q.at+q.for/2,reach=q.for/2+.055,d=Math.abs(t-mid);if(d>=reach||q.v==='sil')continue;const w=.5+.5*Math.cos(d/reach*Math.PI);out[q.v]=Math.max(out[q.v]??0,w*(LONG[q.v]?.85:.7))}
 return out;
}
/** A mouth from sound levels (0..1): low = open vowels, mid = spread vowels, high = hissing consonants. */
export function mouthFromBands(low:number,mid:number,high:number):Mouth{
 const loud=Math.min(1,Math.max(low,mid,high*.8));if(loud<.06)return{};const sum=low+mid+high,l=low/sum,m=mid/sum,h=high/sum;
 return{aa:loud*Math.min(1,l*1.5)*(m>.25?1:.45),O:loud*Math.max(0,l-m)*.9,E:loud*Math.min(1,m*1.3)*.7,I:loud*Math.max(0,m-l)*.6,SS:loud*Math.max(0,h-.3)*1.3};
}
const bytes=(n:number)=>new Uint8Array(n),data=new WeakMap<AnalyserNode,ReturnType<typeof bytes>>();
export function mouthFromVoice(a:AnalyserNode):Mouth{
 let d=data.get(a);if(!d)data.set(a,d=bytes(a.frequencyBinCount));a.getByteFrequencyData(d);const hz=a.context.sampleRate/2/d.length;
 const band=(from:number,to:number)=>{let s=0,n=0;for(let i=Math.floor(from/hz);i<Math.min(d!.length,Math.ceil(to/hz));i++){s+=d![i];n++}return Math.max(0,(n?s/n/255:0)-.12)*1.5};
 return mouthFromBands(band(150,900),band(900,2800),band(3800,8000));
}
