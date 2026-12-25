// The start screen as a new player first sees it: on a slow line it is green from the first moment and no unstyled drawing shows;
// on a phone one swipe turns one card, on a computer the mouse turns them too, and the line about the arriving character stays clear.
// Usage (after `npm run assets && npm run build`): node scripts/first-look-check.mjs ; DIST=<folder> OUT=<folder>
import {createServer} from 'node:http';
import {existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
process.env.PW_TEST_SCREENSHOT_NO_FONTS_READY='1'; // this check holds the scripts back, and until they come Chromium never calls the fonts ready
const app=fileURLToPath(new URL('..',import.meta.url)),dist=normalize(process.env.DIST??join(app,'dist')),out=process.env.OUT??join(app,'test-results/first-look');mkdirSync(out,{recursive:true});
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.wasm':'application/wasm'};
const server=createServer((q,r)=>{const path=decodeURIComponent(new URL(q.url,'http://x').pathname);let f=normalize(join(dist,path));if(!f.startsWith(dist+sep)||!existsSync(f)||statSync(f).isDirectory()){if(extname(path)){r.writeHead(404);r.end();return}f=join(dist,'index.html')}r.writeHead(200,{'content-type':types[extname(f)]??'application/octet-stream'});r.end(readFileSync(f))});
await new Promise(k=>server.listen(0,k));const base='http://localhost:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}),bad=[];
/** The colours of a picture of the page, read back on an empty page: [darkest, lightest] as r+g+b, and how much of it is nearly black. */
const reader=await browser.newPage();
const tones=async png=>reader.evaluate(async u=>{const i=new Image();i.src=u;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let lo=999,hi=0,black=0;for(let n=0;n<d.length;n+=4){const s=d[n]+d[n+1]+d[n+2];lo=Math.min(lo,s);hi=Math.max(hi,s);if(s<20)black++}return{lo,hi,black:black/(d.length/4)}},'data:image/png;base64,'+png.toString('base64'));
const phone={viewport:{width:390,height:844},hasTouch:true,isMobile:true},desk={viewport:{width:1366,height:768}};
async function slow(name,o){
 const c=await browser.newContext({...o,serviceWorkers:'block'}),p=await c.newPage(),gate={};for(const k of['code','style','pics','body'])gate[k]=Promise.withResolvers();
 await p.route(/^https:\/\//,r=>r.abort());
 await p.route(/\/assets\/[^?]*\.js$/,async r=>{await gate.code.promise;return r.continue()});
 await p.route(/\/assets\/menu-[^/]*\.css/,async r=>{await gate.style.promise;return r.continue()});await p.route(/\.glb/,async r=>{await gate.body.promise;return r.continue().catch(()=>{})});await p.route(/\/menu\/[^?]*\.webp/,async r=>{await gate.pics.promise;return r.continue()});
 const look=async(when,most)=>{const png=await p.screenshot({path:join(out,`${name}-${when}.png`)}),t=await tones(png);if(t.hi>most)bad.push(`${name} ${when}: something bright (${t.hi} of 765) on the empty page`);if(t.black>.005)bad.push(`${name} ${when}: ${(t.black*100).toFixed(1)} % of the page is black`);return t};
 await p.goto(base+'/',{waitUntil:'commit'});await p.waitForTimeout(1500);console.log(name,'before any script',await look('1-page',200));
 gate.code.resolve();await p.waitForFunction(()=>document.querySelector('.nm-menu > div')?.shadowRoot,null,{timeout:60000});await p.waitForTimeout(800);console.log(name,'before the menu has its style',await look('2-unstyled',765));
 gate.style.resolve();await p.waitForFunction(()=>window.__lemuriaMenu?.part==='circle',null,{timeout:60000});await p.waitForTimeout(1500);console.log(name,'before the pictures',await look('3-no-pictures',765));
 gate.pics.resolve();await p.waitForTimeout(2500);await p.screenshot({path:join(out,name+'-4-start.png')});
 // The line about the arriving character: there, and clear of the title, the cards' words and the line at the foot.
 const line=p.getByText('Your character is arriving');if(!await line.count())bad.push(name+': the line about the arriving character is not there');
 else for(const w of await p.evaluate(()=>{const box=e=>e.getBoundingClientRect(),m=window.__lemuriaMenu.root,l=box(document.querySelector('.arrival-line p'));return[...m.querySelectorAll('.brand h1,.brand p,.sign[aria-selected=true] :is(b,small),#chip,#foot button')].filter(e=>{const r=box(e);return r.width&&e.textContent.trim()&&Math.min(r.right,l.right)>Math.max(r.left,l.left)&&Math.min(r.bottom,l.bottom)>Math.max(r.top,l.top)}).map(e=>e.textContent.trim().slice(0,40))}))bad.push(name+': the arriving line covers "'+w+'"');
 return{c,p,gate};
}
const chosen=p=>p.evaluate(()=>{const m=window.__lemuriaMenu.root;return[...m.querySelectorAll('.sign')].findIndex(e=>e.getAttribute('aria-selected')==='true')});
/** One stroke across the cards in small steps, as a hand does it. */
async function stroke(p,touch,from,by){const y=await p.evaluate(()=>{const r=window.__lemuriaMenu.root.querySelector('.sign[aria-selected=true]').getBoundingClientRect();return r.y+r.height/2});const n=10,at=i=>({x:from+by*i/n,y});
 if(touch){const s=await p.context().newCDPSession(p);await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[at(0)]});for(let i=1;i<=n;i++)await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[at(i)]});await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 else{await p.mouse.move(from,y);await p.mouse.down();for(let i=1;i<=n;i++)await p.mouse.move(at(i).x,y);await p.mouse.up()}
 await p.waitForTimeout(700)}
for(const[name,o,touch]of[['phone',phone,true],['computer',desk,false]])try{
 const{c,p,gate}=await slow(name,o),mid=o.viewport.width/2;
 for(const[by,want]of[[-80,1],[-200,1],[200,-1],[-300,1]]){const a=await chosen(p);await stroke(p,touch,mid-by/2,by);const got=await chosen(p)-a;console.log(name,'a stroke of',by,'px turned',got);if(got!==want)bad.push(`${name}: a stroke of ${by} px turned ${got} cards, not ${want}`);const part=await p.evaluate(()=>window.__lemuriaMenu.part);if(part!=='circle'){bad.push(name+': a stroke opened '+part);await p.evaluate(()=>window.__lemuriaMenu.show('circle'))}}
 gate.body.resolve();await c.close();
}catch(e){bad.push(name+' stopped: '+e.message.split('\n').slice(0,8).join(' | '))}
await browser.close();server.close();for(const b of bad)console.log('  '+b);if(bad.length)process.exitCode=1;else console.log('First look passed.');
