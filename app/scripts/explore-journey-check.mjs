// Browser gate for the Sanctuary's ways of walking (sticks, controller, guide), tab-local return and the real Village GLB.
// Everything that is not in the hand is a row of the game menu.
import {chromium} from 'playwright';
import {mkdirSync} from 'node:fs';
import * as ui from './menu-kit.mjs';
import assert from 'node:assert/strict';

const out='test-results/explore';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 p.setDefaultTimeout(90000);
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 // Opens a row of the menu, as soon as the world has handed it over; go also does what the row is for.
 const row=(part,tab,id)=>p.waitForFunction(([a,b,c])=>{const m=window.__lemuriaMenu;if(!m||m.part==='none')return false;m.show(a,b,c);return m.chosen===c},[part,tab,id],{timeout:90000,polling:300});
 const go=async(tab,id)=>{await row('map',tab,id);await p.evaluate(()=>window.__lemuriaMenu.root.querySelector('#foot [data-enter]').click());await ui.walking(p)};
 const gait=words=>p.getByTestId('explorer-gait').filter({hasText:words}).waitFor({state:'attached'});
 const crouch=()=>p.locator('.nm-menu [data-thumb="crouch"]').tap();
 const button=name=>p.getByRole('button',{name,exact:true});
 await p.addInitScript(()=>{
  window.locations=0;
  navigator.geolocation.getCurrentPosition=()=>{window.locations++};
  window.pad=null;
  navigator.getGamepads=()=>[window.pad];
 });
 await p.goto((process.env.BASE||'http://localhost:4173')+'/sanctuary');
 const scene=p.locator('canvas[data-rendered-avatar]').first();
 await scene.waitFor();
 const body=await scene.getAttribute('data-rendered-avatar');
 // The guide walks to a place chosen on the map, and stops when asked.
 await go('places','walk-1');
 await p.waitForFunction(()=>/The guide walks you/.test(window.__lemuriaMenu.root.querySelector('.goal').textContent));
 await gait('Walking');
 const stop=ui.extra(p,'Stop the guide');await stop.waitFor();await stop.evaluate(b=>b.click());
 await gait('Standing');
 console.log('Guide sets off and stops passed');
 await ui.view(p,1);
 await row('settings','account','sanctuary-comfort');
 await p.getByLabel('Reduced motion').check();
 await ui.walk(p);
 await crouch();
 await p.waitForTimeout(1200);
 await p.screenshot({path:out+'/first-person.png'});
 await crouch();
 await ui.view(p,0);
 await p.evaluate(()=>{window.pad={mapping:'standard',axes:[0,-1,.25,0],buttons:[{pressed:false}]}});
 await gait('Walking');
 await p.evaluate(()=>{window.pad=null});
 await gait('Standing');
 console.log('Standard controller simulation passed');
 const cdp=await p.context().newCDPSession(p);
 const points=[];
 // One thumb on the stick, the other finger on the open picture, where it turns the view.
 const box=await p.getByLabel('Move stick',{exact:true}).boundingBox();
 points.push({x:box.x+62,y:box.y+62,id:0},{x:250,y:Math.round(box.y-90),id:1});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...points[0],y:points[0].y-44},{...points[1],x:200}]});
 await gait(/Walking|Running/);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await gait('Standing');
 console.log('Two simultaneous touch pointers and release passed');
 await row('journey','missions','village');
 await p.getByText(/Garden observation/).click();
 await button('Explore remotely').click();
 await button('Planted soil').click();
 await p.getByText(/Practice complete/).first().waitFor();
 assert.equal(await p.evaluate(()=>window.locations),0);
 await ui.walk(p);
 const spot=()=>scene.evaluate(c=>[Number(c.dataset.renderedX),Number(c.dataset.renderedZ)]);
 await p.waitForTimeout(800);
 const left=await spot();
 await go('travel','buildings');
 await p.getByTestId('village-card-farm-stand').click();
 await p.waitForFunction(()=>window.__lemuriaResidence?.ready);
 await go('travel','enter');
 await p.waitForFunction(()=>window.__lemuriaResidence?.inside&&!window.__lemuriaResidence.guiding);
 console.log('Farm Stand entered');
 await p.screenshot({path:out+'/farm-stand.png'});
 await go('travel','back');
 await p.getByRole('link',{name:'Return to Sanctuary',exact:true}).click();
 await scene.waitFor();
 assert.equal(await scene.getAttribute('data-rendered-avatar'),body);
 await p.waitForFunction(([x,z])=>{const c=document.querySelector('canvas[data-rendered-avatar]');return c&&Math.hypot(Number(c.dataset.renderedX)-x,Number(c.dataset.renderedZ)-z)<.4},left);
 assert.deepEqual(errors,[]);
 console.log('Remote practice, avatar and return to the same spot passed.');
}finally{await browser.close()}
