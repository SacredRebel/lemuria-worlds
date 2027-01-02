// The fantasy worlds that stand behind a gate in Living Earth: where each gate is, what is said there, and what may be carried
// through it. Lyra's own gate is older and stays in worlds/lyra/gate.ts. Progress travels in each world's save, never in here.
import type {Passport,WorldId} from './passport';
export type GateWorld=Exclude<WorldId,'lyra'>;
export type Gate={id:GateWorld;name:string;path:string;/** What stands there before anyone has been through. */line:string;x:number;z:number;/** The way out of it looks. */yaw:number;/** Light behind the gate, its edge, and its stone. */deep:string;glow:string;stone:string;shape:'bloom'|'ring'|'stair';
 /** What counts as a step of its story, for the words at the gate. */unit:[one:string,many:string,of:number];count:RegExp;passport:()=>Promise<Passport>};
/** Worlds whose models are made by their own build step. They are offered only in a build that holds them (vite.config.ts). */
declare const __REALMS__:readonly string[]|undefined;
const built:readonly string[]=typeof __REALMS__==='undefined'?[]:__REALMS__;
export const isBuilt=(id:string)=>(id!=='celestial'&&id!=='star-calendar')||built.includes(id);
/** On the open lawns west and south of the arrival place, each clear of buildings, work sites, people and the other gates. */
export const ALL_GATES:readonly Gate[]=[
 {id:'infinite-dream',name:'The Infinite Dream',path:'/worlds/infinite-dream',line:'A gate that hums when you hum',x:-34,z:36,yaw:1.97,deep:'#2a1454',glow:'#ffb8ec',stone:'#8d79b8',shape:'bloom',unit:['mission','missions',29],count:/^Mission /,passport:()=>import('../../worlds/infinite-dream/passport').then(m=>m.DREAM_PASSPORT)},
 {id:'celestial',name:'The Celestial Kingdom',path:'/worlds/celestial-kingdom',line:'The first of twelve gates',x:-10,z:72,yaw:2.88,deep:'#0d1c55',glow:'#ffe2a0',stone:'#efe4cf',shape:'ring',unit:['gate','gates',12],count:/^Gate /,passport:()=>import('../../worlds/celestial/passport').then(m=>m.CELESTIAL_PASSPORT)},
 {id:'star-calendar',name:'The Lost Star Calendar',path:'/worlds/star-calendar',line:'A stone ring, green with age',x:-38,z:54,yaw:2.25,deep:'#06322f',glow:'#7ff0c4',stone:'#b9ad8c',shape:'stair',unit:['mission','missions',16],count:/^Mission /,passport:()=>import('../../worlds/star-calendar/passport').then(m=>m.STAR_CALENDAR_PASSPORT)},
];
export const GATES=ALL_GATES.filter(g=>isBuilt(g.id));
export const REACH=5;
export const gateFor=(id:unknown)=>ALL_GATES.find(g=>g.id===id)??null;
export const gateNear=(p:{x:number;z:number},gates:readonly Gate[]=GATES)=>gates.find(g=>Math.hypot(p.x-g.x,p.z-g.z)<REACH)??null;
/** A few steps in front of a gate, looking away from it. */
export const outOf=({x,z,yaw}:Pick<Gate,'x'|'z'|'yaw'>)=>({x:x+Math.sin(yaw)*6,z:z+Math.cos(yaw)*6,to:{x:x+Math.sin(yaw)*16,z:z+Math.cos(yaw)*16}});
const rec=(v:unknown)=>v&&typeof v==='object'?v as Record<string,unknown>:{};
/** What a page is told on the way in and on the way back. Anything else in a history state is ignored. */
export const into=(id:GateWorld)=>({through:{gate:id}});
export const home=(id:GateWorld)=>({gate:{back:id}});
export const HOME='/worlds/living-earth';
export const cameThrough=(state:unknown,id:GateWorld)=>rec(rec(state).through).gate===id;
export const backThrough=(state:unknown)=>gateFor(rec(rec(state).gate).back);
export const progressLine=(g:Gate,marks:readonly string[])=>{const n=marks.filter(m=>g.count.test(m)).length;return n?n+' of '+g.unit[2]+' '+g.unit[1]+' done':g.line};
/** Two fantasy worlds whose models are made by a build step of their own: they have a gate in Living Earth and an arch here, only in a build that holds them. */
export const REALMS=[
 {id:'celestial',name:'The Celestial Kingdom',line:'Twelve gates in the sky. A fantasy world',colour:'#ffe2a0',path:'/worlds/celestial-kingdom',seeds:['#fffbe8','#ffe2a0','#a9c4ff','#f2b84b','#dfe6f2','#7c93e8','#f0b9c9'],inside:[['sun','Twelve islands to raise'],['wing','Wings of light'],['study','Real stars']]},
 {id:'star-calendar',name:'The Lost Star Calendar',line:'A jungle city and its calendar. An invented story',colour:'#7ff0c4',path:'/worlds/star-calendar',seeds:['#eafff4','#7ff0c4','#3fa58f','#f0c479','#b9ad8c','#5f9270','#ffe9b0'],inside:[['sacred','Temples of sun and moon'],['water','Falls and a cenote'],['people','Mechanisms for two']]},
] as const;
export const builtRealms=()=>REALMS.filter(w=>isBuilt(w.id)) as unknown as typeof import('../../menu/worlds.mjs').WORLDS;
