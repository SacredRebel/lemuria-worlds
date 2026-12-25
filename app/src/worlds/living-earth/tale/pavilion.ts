// The design table: a small pavilion the player draws, and how it would behave. A teaching model with a few honest
// rules of thumb, not engineering, a permit drawing or a plan for the real land.
export const PLANS=[{id:'round',label:'Round',note:'Least wall for the most floor.'},{id:'square',label:'Square',note:'Simple corners, easy to add to.'},{id:'long',label:'Long',note:'One side can face the sun, one the breeze.'}] as const;
export const WALLS=[{id:'earth',label:'Earth',note:'Heavy. Evens out hot days and cold nights.'},{id:'timber',label:'Timber',note:'Light and quick, warm to touch.'},{id:'reed',label:'Woven reed',note:'Breathes. Shade more than shelter.'}] as const;
export const ROOFS=[{id:'living',label:'Living roof',note:'Soil and sedum: cool below, green above.'},{id:'gable',label:'Gable',note:'Sheds rain fast and is easy to mend.'},{id:'cone',label:'Tall cone',note:'Hot air rises out of the top.'}] as const;
export const FACES=[{id:'south',label:'South',yaw:0},{id:'east',label:'East',yaw:Math.PI/2},{id:'north',label:'North',yaw:Math.PI},{id:'west',label:'West',yaw:-Math.PI/2}] as const;
export const TRIMS=[{id:'terracotta',label:'Terracotta',colour:'#c4704a'},{id:'teal',label:'Teal',colour:'#2f8f86'},{id:'indigo',label:'Indigo',colour:'#4a5a9c'},{id:'gold',label:'Gold',colour:'#d3a94c'},
 // These open with architectural discoveries (arrival.ts, OPENS).
 {id:'bronze',label:'Temple bronze',colour:'#8f6236'},{id:'lake',label:'Lake green',colour:'#3f7a5c'},{id:'dusk',label:'Evening violet',colour:'#6d4f86'}] as const;
export type Pavilion={plan:typeof PLANS[number]['id'];wall:typeof WALLS[number]['id'];roof:typeof ROOFS[number]['id'];face:typeof FACES[number]['id'];open:1|2|3|4;trim:typeof TRIMS[number]['id']};
export const freshPavilion=():Pavilion=>({plan:'square',wall:'timber',roof:'gable',face:'south',open:2,trim:'teal'});
export function readPavilion(v:unknown):Pavilion|null{
 const p=(v&&typeof v==='object'?v:{}) as Record<string,unknown>,has=(l:readonly{id:string}[],x:unknown)=>l.some(q=>q.id===x);
 return has(PLANS,p.plan)&&has(WALLS,p.wall)&&has(ROOFS,p.roof)&&has(FACES,p.face)&&has(TRIMS,p.trim)&&[1,2,3,4].includes(p.open as number)?{plan:p.plan,wall:p.wall,roof:p.roof,face:p.face,open:p.open,trim:p.trim} as Pavilion:null;
}
export type Reading={id:'shade'|'warm'|'breeze'|'rain'|'light';label:string;score:0|1|2|3|4;why:string};
const cap=(n:number)=>Math.max(0,Math.min(4,Math.round(n))) as Reading['score'];
/** Five readings that pull against each other, so there is no best pavilion, only one that suits its use. */
export function readings(p:Pavilion):Reading[]{
 const e=p.wall==='earth',r=p.wall==='reed',open=p.open;
 return[
  {id:'shade',label:'Cool in summer',score:cap((p.roof==='living'?2:p.roof==='cone'?1.5:.5)+(e?1.5:r?1:.3)-(p.face==='west'?1:0)+(p.face==='north'?.5:0)),why:p.face==='west'?'The opening takes the low afternoon sun, the hottest of the day.':p.roof==='living'?'A living roof keeps the sun off the ceiling.':e?'Earth walls stay cool into the afternoon.':'Light walls and roof warm up quickly.'},
  {id:'warm',label:'Warm in winter',score:cap((e?2:p.wall==='timber'?1:0)+(p.face==='south'?1.5:p.face==='east'?.8:0)+(p.plan==='round'?.5:0)-(open-1)*.6+(p.roof==='cone'?-.3:.3)),why:p.face==='south'?'The low winter sun comes in from the south.':open>2?'Many openings let the warmth go.':'Little winter sun reaches inside.'},
  {id:'breeze',label:'Fresh air',score:cap((open-1)*1.1+(r?1:0)+(p.roof==='cone'?1:0)+(p.plan==='long'?.4:0)),why:open>1?'Air can come in one side and leave by another.':'With one opening, air has no way through.'},
  {id:'rain',label:'Dry in a storm',score:cap((p.roof==='gable'?2.4:p.roof==='cone'?2.2:1.4)+(r?-.4:.8)-(open-2)*.6),why:p.roof==='living'?'A living roof holds rain back; it needs a good membrane.':open>3?'Rain blows in on every side.':'A steep roof throws the rain clear of the walls.'},
  {id:'light',label:'Light on the land',score:cap((r?2:p.wall==='timber'?1.6:1.4)+(p.roof==='living'?1.4:1)+(p.plan==='round'?.8:.3)),why:p.plan==='round'?'A round plan encloses the most floor with the least wall.':r?'Reed grows back in a season.':'Local material travels a short way.'}];
}
export function verdict(p:Pavilion){const r=readings(p),hi=[...r].sort((a,b)=>b.score-a.score)[0],lo=[...r].sort((a,b)=>a.score-b.score)[0];return'Best at: '+hi.label.toLowerCase()+'. What it gives up: '+lo.label.toLowerCase()+'.'}
/** Which sides of a square or long plan stay open: the front first, then the back, then the sides. */
export const openSides=(n:number)=>[0,2,1,3].slice(0,n);
export const SIZE:Record<Pavilion['plan'],{w:number;d:number}>={round:{w:7,d:7},square:{w:6,d:6},long:{w:8,d:4.6}};
