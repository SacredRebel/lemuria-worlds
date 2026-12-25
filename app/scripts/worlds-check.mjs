// The panels of the other worlds in the game menu's look: every page a world hangs into the menu, and the pages with their own long list.
// Measured at three sizes like panels-check: nothing past the edge, no letter under 13 px, no two controls over each other.
// Usage (after `npm run assets && npm run build`): node scripts/worlds-check.mjs [computer|phone|side] ; DIST=<folder> OUT=<folder> OLD=1 pictures only.
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import * as ui from './menu-kit.mjs';

const app=fileURLToPath(new URL('..',import.meta.url)),dist=normalize(process.env.DIST??join(app,'dist')),out=process.env.OUT??join(app,'test-results/worlds'),old=Boolean(process.env.OLD);mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),bad=[];
/** What is wrong inside one box: `sel` picks the visible one. */
const measure=sel=>{const box=[...document.querySelectorAll(sel)].find(e=>e.getClientRects().length),bad=new Set();if(!box)return['not there: '+sel];const name=e=>e.tagName.toLowerCase()+' “'+(e.textContent.trim()||e.getAttribute('aria-label')||e.type||'').slice(0,28)+'”',b=box.getBoundingClientRect();
 if(b.left<-1||b.right>innerWidth+1||b.top<-1)bad.add('off the screen: the sheet '+[b.left,b.top,b.right,b.bottom].map(Math.round));
 const shown=e=>{const s=getComputedStyle(e);return e.getClientRects().length&&s.visibility!=='hidden'&&!e.closest('.sr-only,details:not([open])>:not(summary)')};
 for(const e of box.querySelectorAll('*')){if(!shown(e)||e.closest('svg,canvas'))continue;const r=e.getBoundingClientRect();if((r.right>b.right+1||r.left<b.left-1)&&!e.closest('.earth-map,.earth-table,.tale-breath'))bad.add('past the edge: '+name(e));if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())){const px=parseFloat(getComputedStyle(e).fontSize);if(px<12.99)bad.add('small letters: '+name(e)+' '+px)}}
 for(const e of box.querySelectorAll('svg text')){if(!shown(e))continue;const m=e.getScreenCTM(),px=parseFloat(getComputedStyle(e).fontSize)*Math.hypot(m.a,m.b);if(px<12.5)bad.add('small letters in a drawing: '+name(e)+' '+px.toFixed(1))}
 const hit=[...box.querySelectorAll('button,select,summary,a[href],input')].filter(e=>shown(e)&&!e.closest('.earth-map'));/* the head stays while the page slides under it */const row=hit.filter(e=>!e.closest('header'));
 for(const e of hit){const r=(e.closest('label')??e).getBoundingClientRect();if(r.height<(e.closest('.tale-tiles')?36:40)&&e.tagName!=='A')bad.add('low to press: '+name(e)+' '+Math.round(r.height))}
 for(let i=0;i<row.length;i++)for(let j=i+1;j<row.length;j++){if(row[i].contains(row[j])||row[j].contains(row[i]))continue;const a=row[i].getBoundingClientRect(),c=row[j].getBoundingClientRect();if(Math.min(a.right,c.right)-Math.max(a.left,c.left)>2&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>2)bad.add('over each other: '+name(row[i])+' / '+name(row[j]))}
 // Letters on gold must be dark, letters on glass light: the look's two grounds.
 for(const e of hit.filter(e=>/^(BUTTON|A)$/.test(e.tagName))){const s=getComputedStyle(e),n=(s.color.match(/[\d.]+/g)??[]).map(Number),lum=(n[0]*.3+n[1]*.59+n[2]*.11),gold=/rgb\(2[0-9]{2}, (1[89]|2)[0-9]{1,2}, 1[0-9]{2}\)/.test(s.backgroundImage+s.backgroundColor);if(gold&&lum>110)bad.add('pale letters on gold: '+name(e))}
 return[...bad]};

/** Pictures are for people to look at: one that a slow machine cannot finish leaves a line and decides nothing. */
const shot=(p,file)=>p.screenshot({path:join(out,file+'.png'),timeout:60000}).catch(e=>console.log('no picture of '+file+': '+e.message.split('\n')[0]));
const WORLDS=[['sanctuary','/sanctuary'],['courtyard','/portal?depth=world'],['skysea','/worlds/skysea'],['masterworks','/worlds/masterworks'],['residences','/worlds/residences'],['village','/worlds/village'],['resort','/worlds/resort'],['estates','/worlds/estates'],['library','/worlds/library'],['tabletop','/worlds/tabletop'],['gallery','/worlds']];
async function size(name,viewport,touch){const c=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,serviceWorkers:'block'});await c.route(u=>u.hostname!=='localhost',r=>r.fulfill({status:200,contentType:'text/css',body:''}));
 for(const[id,path]of WORLDS){const p=await c.newPage();p.setDefaultTimeout(20000);p.on('pageerror',e=>bad.push(name+' '+id+': '+e.message));
  try{await p.goto(base+path);await ui.ready(p);await p.waitForFunction(()=>window.__lemuriaMenu.part==='hud',null,{timeout:60000});await p.waitForTimeout(2500);await shot(p,`${name}-${id}`);
   if(!old&&await p.locator('.nm-page main').count()&&!await p.locator('.whole-view,.whole-screen,.gallery-world,.immersive-world').count())for(const w of await p.evaluate(measure,'.nm-page main'))bad.push(`${name} ${id}: ${w}`);
   const own=await p.evaluate(async()=>{const m=window.__lemuriaMenu,all=[];for(const[a,ts]of Object.entries({map:['study','travel'],journey:['people','missions','found','learn','done'],character:['pack']}))for(const t of ts){m.show(a,t);await new Promise(r=>setTimeout(r,50));for(const b of m.root.querySelectorAll('main [data-pick]'))all.push([a,t,b.dataset.pick])}return all});
   const common=globalThis.common??=new Set();let n=0;for(const at of own){const k=at.join('/');if(common.has(name+k)||n>14)continue;common.add(name+k);await ui.show(p,...at);await p.waitForTimeout(60);if(!await ui.page(p).count())continue;n++;await p.waitForTimeout(280);await shot(p,`${name}-${id}-${at[2].replace(/[^a-z0-9-]/gi,'_')}`);if(!old)for(const w of await p.evaluate(measure,'.nm-read'))bad.push(`${name} ${id} ${k}: ${w}`)}
   console.log('ok '+name+' '+id+', '+n+' pages')}catch(e){bad.push(name+' '+id+' stopped: '+e.message.split('\n')[0]);await shot(p,`${name}-${id}-FAIL`)}await p.close()}await c.close()}
const sizes={computer:[{width:1366,height:768},false],phone:[{width:390,height:844},true],side:[{width:844,height:390},true]};for(const[k,v]of Object.entries(sizes))if(!process.argv[2]||process.argv[2]===k)await size(k,...v);
await browser.close();server.close();for(const b of new Set(bad))console.log('  '+b);if(bad.length)process.exitCode=1;else console.log('Worlds passed.');
