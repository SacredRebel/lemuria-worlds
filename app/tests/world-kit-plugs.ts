// Which files walk on the shared movement: they ask src/movement for its steps, directly or through the plugs this app has.
import {existsSync,readFileSync} from 'node:fs';
import {dirname,join,normalize} from 'node:path';
const STEPS=/\b(stepMover|stepPerson|joinWorld)\b/;
export function runsOn(file:string,deep=2):boolean{
 const at=normalize(join('..',file));if(!existsSync(at))return false;const text=readFileSync(at,'utf8');
 if(STEPS.test(text)&&/movement\/index\.mjs|world-kit|from '\.\/index\.mjs'/.test(text))return true;
 return deep>0&&[...text.matchAll(/from\s*'(\.[^']+)'/g)].some(m=>{const p=normalize(join(dirname(file),m[1]));return[p,p+'.ts',p+'.tsx'].some(q=>/\.(mjs|tsx?)$/.test(q)&&existsSync(join('..',q))&&runsOn(q,deep-1))});
}
