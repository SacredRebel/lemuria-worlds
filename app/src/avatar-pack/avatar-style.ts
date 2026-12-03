export const options={
 hairStyle:[['short','Short'],['swept','Swept back'],['long','Long flowing'],['braids','Braids'],['bun','Tied bun'],['shaved','Shaved']],
 faceShape:[['balanced','Balanced'],['oval','Oval'],['round','Round'],['angular','Angular']],
 ears:[['human','Natural human'],['subtle','Subtle Lemurian']],
 eyeColor:[['#493525','Brown'],['#426b70','Blue'],['#56724d','Green'],['#9a773e','Hazel'],['#53585e','Grey']],
 build:[['balanced','Balanced'],['slender','Slender'],['broad','Broad']],
 clothing:[['linen','Natural linen'],['steward','Earth steward'],['ceremonial','Temple attire']],
 accessory:[['none','None'],['pendant','Gold pendant'],['headband','Fine headband']],
} as const;
export type StyleKey=keyof typeof options;
export type AvatarStyle={ [K in StyleKey]:typeof options[K][number][0] };
export const defaultStyle:AvatarStyle={hairStyle:'swept',faceShape:'balanced',ears:'human',eyeColor:'#493525',build:'balanced',clothing:'linen',accessory:'none'};
export function normalizeStyle(v:unknown):AvatarStyle{const s=v&&typeof v==='object'?v as Record<string,unknown>:{};return Object.fromEntries(Object.entries(options).map(([k,c])=>[k,(c as readonly (readonly [string,string])[]).some(([id])=>id===s[k])?s[k]:defaultStyle[k as StyleKey]])) as AvatarStyle}
export function styleKey(uid:string){return 'playground-avatar-style-v1:'+uid}
export function readStyle(uid:string){try{return normalizeStyle(JSON.parse(localStorage.getItem(styleKey(uid))||'null'))}catch{return defaultStyle}}
