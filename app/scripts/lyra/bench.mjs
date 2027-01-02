// The game of Lyra alone on a bare page of the Vite dev server, stepped by hand. For the scripts in this folder.
//   npx vite --port 5199 --strictPort --host 127.0.0.1        (LYRA_SITE to use another address)
import {chromium} from 'playwright';
export const site=process.env.LYRA_SITE??'http://127.0.0.1:5199';
export async function bench({width,height}){
 const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1}),errors=[];page.setDefaultTimeout(0);
 page.on('pageerror',e=>errors.push('PAGE '+(e.stack??e.message).slice(0,500)));page.on('console',m=>{if(m.type()==='error'&&!/vite|WebSocket/.test(m.text()))errors.push(m.text().slice(0,300))});
 await page.route(site+'/lyra-bench.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf8><link rel=icon href="data:,"><style>body{margin:0}#r{position:fixed;inset:0}</style><div id=r></div>'}));await page.goto(site+'/lyra-bench.html');
 const start=(save,px)=>page.evaluate(async({save,px})=>{await import('/src/worlds/lyra/lyra.css');const{startLyra}=await import('/src/worlds/lyra/game.ts');window.S=await import('/src/worlds/lyra/story.ts');const el=document.getElementById('r');if(px)el.dataset.px=px;localStorage.setItem('lemuria:lyra:v1',JSON.stringify(save));window.g=await startLyra(el,{manual:true,skipIntro:true,onLeave(){window.left=true}});window.g.begin()},{save,px});
 return{browser,page,errors,start};
}
