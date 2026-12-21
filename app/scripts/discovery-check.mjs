// Exercise the actual React panel with Chromium's permission manager.
// The event, origin and every allowed position are synthetic. No remote requests.
import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const {outputFiles}=await build({write:false,bundle:true,jsx:'automatic',stdin:{
 loader:'tsx',resolveDir:process.cwd(),contents:`
 import {createRoot} from 'react-dom/client';
 import {GardenDiscovery} from './src/worlds/sanctuary/GardenDiscovery';
 createRoot(document.body.appendChild(document.createElement('main'))).render(
  <GardenDiscovery site={{latitude:0,longitude:0,radius:20,opens:0,closes:Date.now()+60000,approval:'test-only'}}/>);
 `
}});
const browser=await chromium.launch({executablePath:process.env.CHROME});
try{
 for(const [label,permissions,accuracy,success] of [
  ['denied',[],5,false],['imprecise',['geolocation'],80,false],['inside',['geolocation'],5,true]
 ]){
  const context=await browser.newContext({permissions,geolocation:{latitude:0,longitude:0,accuracy}});
  const page=await context.newPage();
  const external=[];
  await page.route('**/*',route=>{
   if(route.request().url()==='https://garden.invalid/')return route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><body></body>'});
   external.push(route.request().url());return route.abort();
  });
  await page.goto('https://garden.invalid/');
  await page.addScriptTag({content:outputFiles[0].text});
  await page.getByText(/Garden observation/).click();
  if(!permissions.length)assert.equal(await page.evaluate(async()=>(await navigator.permissions.query({name:'geolocation'})).state),'denied');
  await page.getByText('Check my location once').click();
  await page.getByText(success?/Site confirmed/:/Could not confirm/).waitFor();
  if(!success)await page.getByRole('button',{name:'Explore remotely',exact:true}).click();
  await page.getByText('Planted soil',{exact:true}).click();
  await page.getByText(/Practice complete/).waitFor();
  assert.deepEqual(external,[]);
  assert.equal(await page.evaluate(()=>sessionStorage.length+localStorage.length),0);
  console.log(label,'passed, no outgoing requests or browser storage');
  await context.close();
 }
}finally{await browser.close()}
