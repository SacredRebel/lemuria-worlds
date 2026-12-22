// The player's own sanctuary: a 14 × 14 m clearing where they place approved pieces. It is a private design on this
// device: it claims no land, and nothing placed here exists or is planned on the ranch.
import type {Theme} from './missions';
export type PieceId='path'|'planter'|'bench'|'table'|'lantern'|'arch'|'water'|'tree'|'flowers'|'screen'|'stones'|'birdhouse'|'pergola'|'beehive'|'sundial'|'easel'|'hearth';
export type Piece={id:PieceId;label:string;w:number;d:number;solid:number;max:number;/** Opens after this many finished missions in a theme. */after?:{theme:Theme;done:number}};
/** Only these pieces can be placed. Sizes in 1 m cells; `solid` is the radius that blocks walking, 0 to walk over. */
export const PIECES:readonly Piece[]=[
 {id:'path',label:'Stepping stones',w:1,d:1,solid:0,max:40},{id:'planter',label:'Timber planter',w:2,d:1,solid:.6,max:8},
 {id:'bench',label:'Bench',w:2,d:1,solid:.5,max:6},{id:'table',label:'Shared table',w:2,d:2,solid:.9,max:3},
 {id:'lantern',label:'Solar lantern',w:1,d:1,solid:.2,max:12},{id:'arch',label:'Vine arch',w:3,d:1,solid:0,max:3},
 {id:'water',label:'Still water bowl',w:2,d:2,solid:.8,max:2},{id:'tree',label:'Young oak',w:2,d:2,solid:.3,max:6},
 {id:'flowers',label:'Native flowers',w:1,d:1,solid:0,max:24},{id:'screen',label:'Woven screen',w:2,d:1,solid:.6,max:6},
 {id:'stones',label:'Dry stone seat',w:1,d:1,solid:.4,max:10},{id:'birdhouse',label:'Bird house',w:1,d:1,solid:.2,max:4},
 {id:'pergola',label:'Shade pergola',w:3,d:3,solid:0,max:2,after:{theme:'Architecture',done:2}},{id:'beehive',label:'Bee hives',w:1,d:1,solid:.4,max:3,after:{theme:'Ecology',done:3}},
 {id:'sundial',label:'Sundial',w:1,d:1,solid:.3,max:1,after:{theme:'Education',done:2}},{id:'easel',label:'Easel',w:1,d:1,solid:.3,max:3,after:{theme:'Creativity',done:1}},
 {id:'hearth',label:'Fire circle',w:3,d:3,solid:.6,max:1,after:{theme:'Community',done:2}},
];
export const piece=(id:PieceId)=>PIECES.find(p=>p.id===id)!;
export const isPiece=(v:unknown):v is PieceId=>PIECES.some(p=>p.id===v);
export const GROUNDS=[{id:'meadow',label:'Meadow',colour:'#7f9a4e'},{id:'gravel',label:'Pale gravel',colour:'#cbbf9f'},{id:'clover',label:'Clover lawn',colour:'#5f8f4a'},{id:'earth',label:'Warm earth',colour:'#a67c52'}] as const;
export const ACCENTS=[{id:'terracotta',label:'Terracotta',colour:'#c4704a'},{id:'teal',label:'Teal',colour:'#2f8f86'},{id:'indigo',label:'Indigo',colour:'#4a5a9c'},{id:'gold',label:'Gold',colour:'#d3a94c'}] as const;
export type GroundId=typeof GROUNDS[number]['id'];export type AccentId=typeof ACCENTS[number]['id'];
export const SIDE=14,MOST=80;
export type Item={piece:PieceId;x:number;z:number;turn:0|1|2|3};
export type Plot={name:string;ground:GroundId;accent:AccentId;items:Item[]};
export const freshPlot=():Plot=>({name:'My sanctuary',ground:'meadow',accent:'terracotta',items:[]});
export const span=(i:Pick<Item,'piece'|'turn'>)=>{const p=piece(i.piece);return i.turn%2?{w:p.d,d:p.w}:{w:p.w,d:p.d}};
/** Cells a piece covers; x and z are its lowest corner, 0 to 13. */
export function cells(i:Item){const s=span(i),out:string[]=[];for(let a=0;a<s.w;a++)for(let b=0;b<s.d;b++)out.push((i.x+a)+','+(i.z+b));return out}
/** Middle of the south side stays open, so the player can always walk in and out. */
const GATE=new Set(['6,13','7,13','6,12','7,12']);
export function canPlace(plot:Plot,i:Item):{ok:boolean;why:string}{
 const p=piece(i.piece),s=span(i),whole=[i.x,i.z].every(Number.isInteger);
 if(!whole||i.x<0||i.z<0||i.x+s.w>SIDE||i.z+s.d>SIDE)return{ok:false,why:'That does not fit inside your sanctuary.'};
 if(plot.items.length>=MOST)return{ok:false,why:'Your sanctuary is full. Remove something first.'};
 if(plot.items.filter(q=>q.piece===i.piece).length>=p.max)return{ok:false,why:'You can place up to '+p.max+' of these.'};
 const mine=cells(i),used=new Set(plot.items.flatMap(cells));
 if(p.solid&&mine.some(c=>GATE.has(c)))return{ok:false,why:'Keep the entrance clear.'};
 if(mine.some(c=>used.has(c)))return{ok:false,why:'Something is already there.'};
 return{ok:true,why:'Fits here'};
}
export const place=(plot:Plot,i:Item):Plot=>canPlace(plot,i).ok?{...plot,items:[...plot.items,i]}:plot;
export const itemAt=(plot:Plot,x:number,z:number)=>plot.items.findIndex(i=>cells(i).includes(x+','+z));
export const remove=(plot:Plot,index:number):Plot=>({...plot,items:plot.items.filter((_,k)=>k!==index)});
export function cleanName(raw:string){// eslint-disable-next-line no-control-regex -- removes control characters
 return raw.replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,32)||'My sanctuary'}
/** Centre of a piece in metres from the middle of the clearing. */
export function centre(i:Item){const s=span(i);return{x:i.x+s.w/2-SIDE/2,z:i.z+s.d/2-SIDE/2}}
export const cellOf=(x:number,z:number)=>({x:Math.floor(x+SIDE/2),z:Math.floor(z+SIDE/2)});

// ---- Undo and share ----
export type Past={back:Plot[];ahead:Plot[]};
export const noPast=():Past=>({back:[],ahead:[]});
export const UNDO=50;
export const did=(p:Past,was:Plot):Past=>({back:[...p.back,was].slice(-UNDO),ahead:[]});
export function step(p:Past,now:Plot,way:'back'|'ahead'):{past:Past;plot:Plot}|null{
 const from=p[way],plot=from[from.length-1];if(!plot)return null;
 return{plot,past:way==='back'?{back:from.slice(0,-1),ahead:[...p.ahead,now]}:{back:[...p.back,now],ahead:from.slice(0,-1)}};
}
const sum=(s:string)=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(36)};
/** A design as a short code to send to someone. It holds pieces and colours only: no name, account or position. */
export function shareCode(p:Plot):string{
 const g=GROUNDS.findIndex(q=>q.id===p.ground),a=ACCENTS.findIndex(q=>q.id===p.accent),n=(v:number)=>v.toString(36);
 const body=n(g)+n(a)+p.items.map(i=>n(PIECES.findIndex(q=>q.id===i.piece))+n(i.x)+n(i.z)+n(i.turn)).join('');return'LEM1-'+body+'-'+sum(body);
}
/** Reads a code through the same rules as placing by hand. `skipped` counts pieces the player has not opened yet. */
export function fromCode(code:string,now:Plot,open:(id:PieceId)=>boolean):{plot:Plot;skipped:number}|null{
 const m=/^LEM1-([0-9a-z]{2}(?:[0-9a-z]{4}){0,80})-([0-9a-z]{1,7})$/.exec(code.trim());if(!m||sum(m[1])!==m[2])return null;
 const v=[...m[1]].map(c=>parseInt(c,36)),ground=GROUNDS[v[0]],accent=ACCENTS[v[1]];if(!ground||!accent)return null;
 let plot:Plot={name:now.name,ground:ground.id,accent:accent.id,items:[]},skipped=0;
 for(let i=2;i<v.length;i+=4){const kind=PIECES[v[i]];if(!kind||v[i+3]>3)return null;if(!open(kind.id)){skipped++;continue}
  const item:Item={piece:kind.id,x:v[i+1],z:v[i+2],turn:v[i+3] as Item['turn']};if(!canPlace(plot,item).ok)return null;plot={...plot,items:[...plot.items,item]}}
 return{plot,skipped};
}
