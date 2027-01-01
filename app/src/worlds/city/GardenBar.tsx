// The garden's powers under the thumb and on the number keys, shown only while one stands in the practice bed. E does what fits.
import {useEffect,useState} from 'react';
import {isWorldInputPaused} from '../../plugs/world-input';
import type {Do} from './garden';
import type {Play} from './City';

const BUTTONS:[Do,string,string][]=[['dig','⛏','Dig'],['heap','▲','Heap'],['plant','🌱','Tree'],['water','💧','Water'],['stone','🪨','Stone'],['undo','↶','Undo'],['back','🌿','Restore']];
export function GardenBar({play}:{play:Play}){
 const [now,setNow]=useState<{energy:number;held:boolean}|null>(null),[sure,setSure]=useState(false);
 useEffect(()=>{const t=window.setInterval(()=>{const g=play.life?.garden;setNow(g?.here?{energy:Math.round(g.energy),held:g.held}:null)},250);return()=>window.clearInterval(t)},[play]);
 useEffect(()=>{if(!sure)return;const t=window.setTimeout(()=>setSure(false),3500);return()=>window.clearTimeout(t)},[sure]);
 const run=(d:Do)=>{const life=play.life;if(!life?.garden.here||life.busy||life.mounts.on)return;
  if(d==='back'&&!sure){setSure(true);return}setSure(false);play.way=[];life.garden.go(d)};
 useEffect(()=>{const down=(e:KeyboardEvent)=>{if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||isWorldInputPaused()||e.target instanceof HTMLElement&&e.target.closest('input,select,textarea'))return;const b=/^Digit([1-7])$/.exec(e.code);if(b&&play.life?.garden.here){e.preventDefault();run(BUTTONS[+b[1]-1][0])}};window.addEventListener('keydown',down);return()=>window.removeEventListener('keydown',down)});
 if(!now)return null;
 return <div className="garden-bar" role="toolbar" aria-label="Garden powers">
  <div className="garden-glow" role="meter" aria-label="Glow" aria-valuemin={0} aria-valuemax={100} aria-valuenow={now.energy}><i style={{width:now.energy+'%'}}/></div>
  {BUTTONS.map(([id,icon,name],i)=><button key={id} type="button" aria-label={id==='back'?'Give the land back':name} aria-pressed={id==='stone'?now.held:undefined} title={name+' ('+(i+1)+')'} onClick={e=>{run(id);e.currentTarget.blur()}}><span aria-hidden="true">{icon}</span><small>{id==='stone'&&now.held?'Set down':id==='back'&&sure?'Sure?':name}</small></button>)}
 </div>;
}
