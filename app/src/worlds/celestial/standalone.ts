// The Celestial Kingdom on a page of its own (`npm run build:celestial`). The models lie beside the page.
// ?manual lets a check move time; the pilot is only in the check build.
import {startCelestial,type Celestial} from './game';
import {tabsCompany} from './company';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import './celestial.css';
declare const PILOT:boolean;
// A page of its own may be forbidden to fetch blob: addresses. Without this function three.js loads pictures as plain images.
Object.defineProperty(window,'createImageBitmap',{value:undefined,configurable:true});
const root=document.getElementById('celestial') as HTMLElement&{celestial?:Celestial;pilot?:unknown},q=new URLSearchParams(location.search);
if(q.has('px'))root.dataset.px=q.get('px')!;
// Where WebAssembly is forbidden too, the same decoder in plain script does the work.
await MeshoptDecoder.ready.catch(async()=>{const {MeshoptDecoder:plain}=await import('../../../node_modules/meshoptimizer/meshopt_decoder_reference.js');Object.assign(MeshoptDecoder,{ready:Promise.resolve(),decodeGltfBuffer:plain.decodeGltfBuffer,decodeGltfBufferAsync:undefined})});
startCelestial(root,{manual:PILOT&&q.has('manual'),shelf:f=>'models/'+f,tabs:typeof BroadcastChannel==='undefined'?undefined:()=>tabsCompany()}).then(async g=>{if(PILOT){root.celestial=g;root.pilot=await import('./pilot')}}).catch(e=>console.error(e));
