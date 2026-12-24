import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {describe,expect,it} from 'vitest';
import {FORWARD,PLACES} from '../src/game/dashboard/places';

const src=fileURLToPath(new URL('../src/',import.meta.url));
const files=(d:string):string[]=>readdirSync(d).flatMap(f=>{const p=join(d,f);return statSync(p).isDirectory()?files(p):/\.tsx?$/.test(f)?[p]:[]});
const app=readFileSync(join(src,'App.tsx'),'utf8');
const routes=[...app.matchAll(/<Route path="([^"]+)"/g)].map(m=>m[1]);
const known=(p:string)=>{const path=p.replace(/\/+$/,'')||'/';
 return path==='/'||path==='/portal'||Boolean(FORWARD[path])||PLACES.some(x=>x.path===path)||routes.some(r=>r===path||(r.includes(':')&&path.startsWith(r.split(':')[0])))};

describe('every link of ours goes somewhere',()=>{
 it('names only addresses this site answers',()=>{
  const bad:string[]=[];
  for(const f of files(src)){
   const text=readFileSync(f,'utf8');
   for(const m of text.matchAll(/(?<!<Out )\b(?:to|navigate\()\s*=?\s*\{?\s*['"`](\/[A-Za-z0-9/_-]*)/g)){
    const p=m[1];if(p.startsWith('/worlds/')&&/\.[a-z0-9]+$/.test(p))continue; // files, not pages
    if(!known(p))bad.push(f.slice(src.length)+': '+p);
   }
  }
  expect(bad).toEqual([]);
 });
});
