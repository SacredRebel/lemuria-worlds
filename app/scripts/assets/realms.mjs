// The two worlds whose models are built with Blender and not by `npm run assets`: The Celestial Kingdom and The Lost Star Calendar.
//   npm run assets:realms                 builds both into assets/export (needs python3 with bpy, see each README; PY=<python>)
//   npm run assets:realms -- celestial    only one of them (or star-calendar)
//   npm run assets:realms -- --list       writes assets/realms.v1.json, the list of every world's files, from what lies in assets/export
//   npm run assets:realms -- --check      compares what lies there with that list, by size and SHA-256
// A build that lacks these files leaves both worlds out of its menu and off its routes' doors (vite.config.ts, __REALMS__).
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,relative,resolve} from 'node:path';
const root=resolve(import.meta.dirname,'../../..'),models=join(root,'assets/export/worlds'),list=join(root,'assets/realms.v1.json'),args=process.argv.slice(2),py=process.env.PY??'python3';
const REALMS={
 lyra:{name:'Lyra',made:'npm run assets (from black-mountain-spatial, pinned in lyra.json)',licence:'Original work for Lemuria Worlds'},
 celestial:{name:'The Celestial Kingdom',made:'npm run assets:realms -- celestial',licence:'Original geometry; licensed scans in assets/source/celestial/sources.json'},
 'star-calendar':{name:'The Lost Star Calendar',made:'npm run assets:realms -- star-calendar',licence:'Original geometry; Poly Haven (CC0) and Microsoft Rocketbox (MIT) in assets/source/star-calendar/sources.lock.json'},
};
const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(d,e.name)):[join(d,e.name)]).sort();
function triangles(b){const n=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+n));let t=0;for(const m of g.meshes??[])for(const p of m.primitives){const c=p.indices!==undefined?g.accessors[p.indices].count:g.accessors[p.attributes.POSITION].count;if((p.mode??4)===4)t+=c/3}return Math.round(t)}
const read=id=>{const d=join(models,id);if(!existsSync(d))return null;const files={};for(const f of walk(d)){const b=readFileSync(f);files[relative(d,f).replaceAll('\\','/')]={bytes:b.length,sha256:createHash('sha256').update(b).digest('hex'),...(f.endsWith('.glb')?{triangles:triangles(b)}:{})}}return files};
const total=(f,k)=>Object.values(f).reduce((a,x)=>a+(x[k]??0),0);
if(args.includes('--list')){
 const worlds={};for(const[id,r]of Object.entries(REALMS)){const files=read(id);if(!files)throw Error(`No files of ${r.name}. Build them first: ${r.made}`);worlds[id]={...r,files:Object.keys(files).length,bytes:total(files,'bytes'),triangles:total(files,'triangles'),list:files}}
 writeFileSync(list,JSON.stringify({schema:'lemuria-realms/v1',status:'fictional worlds; triangles count every level of detail once, not what one picture draws',code:{'infinite-dream':'built by its own code while it opens; no model files','skysea':'built by its own code while it opens; no model files'},worlds},null,1)+'\n');
 for(const[id,w]of Object.entries(worlds))console.log(id,w.files,'files',(w.bytes/1e6).toFixed(1)+' MB',w.triangles,'triangles');
}else if(args.includes('--check')){
 let bad=0;for(const[id,w]of Object.entries(JSON.parse(readFileSync(list,'utf8')).worlds)){const now=read(id);if(!now){console.log('not built   '+id);continue}
  const off=[...new Set([...Object.keys(w.list),...Object.keys(now)])].filter(f=>w.list[f]?.sha256!==now[f]?.sha256);bad+=off.length;console.log((off.length?'differs     ':'as listed   ')+id+(off.length?': '+off.slice(0,8).join(', '):''))}
 process.exit(bad?1:0);
}else{
 const want=args.filter(a=>!a.startsWith('-')),run=(c,a,o)=>execFileSync(c,a,{stdio:'inherit',...o});
 if(!want.length||want.includes('celestial')){const cwd=join(root,'assets/source/celestial');run(py,['fetch_sources.py'],{cwd});run(py,['build.py'],{cwd});run('node',['compress.mjs'],{cwd})}
 if(!want.length||want.includes('star-calendar')){const cwd=join(root,'assets/source/star-calendar');run('npm',['install','--no-save'],{cwd:join(cwd,'tools')});run('sh',['build.sh',process.env.WORK??join(tmpdir(),'star-calendar')],{cwd,env:{...process.env,PY:py}})}
}
