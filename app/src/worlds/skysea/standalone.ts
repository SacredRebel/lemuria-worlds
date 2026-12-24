// Skysea alone in one HTML file (`npm run build:skysea`), for the checks: no menu, only the world, its keys and its touch stick.
import {startSkysea} from './game';
import './skysea.css';
const root=document.getElementById('skysea')!,q=new URLSearchParams(location.search);
startSkysea(root,{manual:q.has('manual')}).then(g=>{(root as HTMLElement&{skysea?:unknown}).skysea=g;g.act('start')}).catch(e=>console.error(e));
