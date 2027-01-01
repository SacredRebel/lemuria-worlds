// node hands.mjs : the skeleton that the model works with is built a little differently from our people, so the hands of the finished climbs came to rest about 15 cm under the edge.
// This lifts the hips of each climb while the hands hold (metres, against the frame), and writes the new height of the hands into real.json. Run once on files that came from make.mjs.
import {readFileSync,writeFileSync} from 'node:fs';import {pack,unpack} from '../../../src/movement/move-file.mjs';
const D=new URL('../../../../assets/source/moves-free-2026-12-29/real/',import.meta.url).pathname,J=JSON.parse(readFileSync(D+'real.json')),s=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
/** Straight arms leave a smaller person short of the edge: everybody hangs with the elbows a little bent. */
const BEND={hi:()=>.09,sh:()=>.1,hr:()=>.1,hu:()=>.1,gr:f=>.09*s((f-1)/10),hc:f=>.09*(1-s(f/10))};
const LIFT={hi:()=>.156,sh:()=>.157,hr:()=>.157,hu:()=>.157,gr:f=>.156*s((f-1)/10),hc:f=>.157*(1-s(f/6)),wc:f=>.2*s((f-3)/6)*(1-s((f-12)/5))};
for(const[n,lift]of Object.entries(LIFT)){const b=readFileSync(D+n+'.move'),m=unpack(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),R=J[n];if(R.lifted)continue;for(let f=0;f<m.n;f++){const y=lift(f);m.hips[f*3+1]+=y+(BEND[n]?.(f)??0);R.HY[f]=+(R.HY[f]+y).toFixed(4);R.RY[f]=+(R.RY[f]+y).toFixed(4)}R.lifted=true;writeFileSync(D+n+'.move',pack({...m}));console.log(n)}
// the hop and the vault let go a little sooner: the shoulder is past the wall by then, and no arm is long enough
Object.assign(J.up,{hands:[[3,7,20,25],[3,7,17,22]]});J.vt.hands=[[6,10,16,21],null];
writeFileSync(D+'real.json',JSON.stringify(J));
