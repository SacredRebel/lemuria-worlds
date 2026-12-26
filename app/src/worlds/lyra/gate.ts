// The way between Living Earth and Lyra: where the standing gate is, and what is carried through it. Progress itself travels in
// each world's own save, so nothing here can add to it.
/** On the open lawn west of the arrival place, clear of the tide doors, the community's work sites and the story's people. */
export const LYRA_GATE={x:-18,z:54,yaw:1.99,reach:5} as const;
export const nearGate=(p:{x:number;z:number})=>Math.hypot(p.x-LYRA_GATE.x,p.z-LYRA_GATE.z)<LYRA_GATE.reach;
/** A few steps in front of the gate, looking away from it. */
export const outOfGate=()=>{const{x,z,yaw}=LYRA_GATE;return{x:x+Math.sin(yaw)*6,z:z+Math.cos(yaw)*6,to:{x:x+Math.sin(yaw)*16,z:z+Math.cos(yaw)*16}}};
const rec=(v:unknown)=>v&&typeof v==='object'?v as Record<string,unknown>:{};
export const throughGate=(state:unknown)=>{const t=rec(rec(state).through);return{through:t.gate==='lyra',tabs:t.gate==='lyra'&&t.tabs===true}};
export const backFromLyra=(state:unknown)=>{const b=rec(rec(state).lyra);return b.back===true?{tabs:b.tabs===true,keys:Number.isInteger(b.keys)&&(b.keys as number)>=0&&(b.keys as number)<=7?b.keys as number:0}:null};
