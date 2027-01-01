// The stand-in for sign-in answers this computer alone, and is no part of the site.
import {readdirSync,readFileSync,statSync} from 'node:fs';
import {request} from 'node:http';
import {join} from 'node:path';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
// @ts-expect-error a plain script
import {PLAYERS,PUBLIC_KEY,standInServer} from '../scripts/live/stand-in-server.mjs';
const s=standInServer();let port=0;
beforeAll(async()=>{port=await s.listen(0)});afterAll(()=>s.close());
const ask=(path:string,headers:Record<string,string>={},body:unknown={})=>new Promise<number>((ok,no)=>{const q=request({host:'127.0.0.1',port,path,method:'POST',headers:{host:'localhost:'+port,'content-type':'application/json',...headers}},r=>{r.resume();r.on('end',()=>ok(r.statusCode!))});q.on('error',no);q.end(JSON.stringify(body))});
const home={p_action:'home',p_data:{}};
describe('the stand-in for sign-in',()=>{
 it('listens on this computer only',()=>{expect(s.server.address().address).toBe('127.0.0.1')});
 it('turns away another site, another name for this computer, and nobody at all',async()=>{
  const key={authorization:'Bearer '+s.session(PLAYERS[0]).access_token},rpc='/rest/v1/rpc/lemuria_live_v1';
  expect(await ask(rpc,key,home)).toBe(200);expect(await ask(rpc,{...key,origin:'http://localhost:4181'},home)).toBe(200);
  expect(await ask(rpc,{...key,origin:'https://worlds.lemuria.life'},home)).toBe(403);expect(await ask(rpc,{...key,host:'evil.example'},home)).toBe(403);
  expect(await ask(rpc,{},home)).toBe(401);expect(await ask(rpc,{authorization:'Bearer '+PUBLIC_KEY},home)).toBe(401)});
 it('is nowhere in the code the site is built from',()=>{
  const files=(d:string):string[]=>readdirSync(d).flatMap(f=>{const p=join(d,f);return statSync(p).isDirectory()?files(p):/\.(ts|tsx|mjs|js|css|html|json)$/.test(f)?[p]:[]}),root=join(__dirname,'..');
  const found=[...files(join(root,'src')),join(root,'index.html'),join(root,'vite.config.ts')].filter(f=>/stand-in-server|stand-in\.mjs|scripts\/live|play-together|iss:'stand-in'/.test(readFileSync(f,'utf8')));expect(found).toEqual([])});
 it('a closed game does not load the live session, its page or the list of moves',()=>{
  const live=(f:string)=>readFileSync(join(__dirname,'../src/multiplayer/live',f),'utf8'),heavy=/^import (?!type).*from '\.\/(live|LiveHud|LivePages|live-client|voice)'/m;for(const f of['LiveProvider.tsx','LivePanel.tsx','usePlace.ts'])expect(live(f),f).not.toMatch(heavy);expect(live('usePlace.ts')).not.toMatch(/import (?!type)[^;]*shared\/moves/)});
 it('builds into a folder of its own, never into the site’s',()=>{const t=readFileSync(join(__dirname,'../scripts/live/play-together.mjs'),'utf8');expect(t).toContain('dist-together');expect(t).not.toMatch(/outDir['", ]+dist['"]/)});
});
