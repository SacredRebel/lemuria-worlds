// Skysea as a page of its own: `npm run build:skysea` writes one HTML file with everything inside.
import {startSkysea} from './game';
import './skysea.css';
const root=document.getElementById('skysea')!,q=new URLSearchParams(location.search);
startSkysea(root,{manual:q.has('manual')}).then(g=>{(root as HTMLElement&{skysea?:unknown}).skysea=g}).catch(e=>console.error(e));
