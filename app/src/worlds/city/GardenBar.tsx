// The garden's powers under the thumb and on the number keys, shown only while one stands in the practice bed. E does what fits.
import {useEffect,useState} from 'react';
import {I} from '../../menu/icons.mjs';
import {isWorldInputPaused} from '../../plugs/world-input';
import type {Do} from './garden';
import type {Play} from './City';

// the menu's own line icons; the three it lacks are drawn the same way (24 px, one line weight)
const path=(d:string)=>`<path d="${d}"/>`;
const ICON={spade:path('M15 3l6 6M18 6l-7.5 7.5M8 11l5 5-3.6 3.6a3.5 3.5 0 01-5 0 3.5 3.5 0 010-5z'),rock:path('M4 18.5l-1-4 3.5-6L13 6l6 4 2 5.5-2.5 3zM6.500 8.500L12 12l9 3.5M12 12l-2 6.500'),undo:path('M9 5L4 10l5 5M4 10h10a5.5 5.5 0 010 11h-3'),back:path('M4 12a8 8 0 108-8 8.600 8.600 0 00-6 2.600L4 9M4 4v5h5')};
const BUTTONS:[Do,string,string][]=[['dig',ICON.spade,'Dig'],['heap',I.hill,'Heap'],['plant',I.leaf,'Tree'],['water',I.water,'Water'],['stone',ICON.rock,'Stone'],['undo',ICON.undo,'Undo'],['back',ICON.back,'Restore']];
export function GardenBar({play}:{play:Play}){
 const [now,setNow]=useState<{energy:number;held:boolean}|null>(null),[sure,setSure]=useState(false);
 useEffect(()=>{const t=window.setInterval(()=>{const g=play.life?.garden;setNow(g?.here?{energy:Math.round(g.energy),held:g.held}:null)},250);return()=>window.clearInterval(t)},[play]);
 useEffect(()=>{if(!sure)return;const t=window.setTimeout(()=>setSure(false),3500);return()=>window.clearTimeout(t)},[sure]);
 const run=(d:Do)=>{const life=play.life;if(!life?.garden.here||life.mounts.on)return;
  if(d==='back'&&!sure){setSure(true);return}setSure(false);play.way=[];life.garden.go(d)};
 useEffect(()=>{const down=(e:KeyboardEvent)=>{if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||isWorldInputPaused()||e.target instanceof HTMLElement&&e.target.closest('input,select,textarea'))return;const b=/^Digit([1-7])$/.exec(e.code);if(b&&play.life?.garden.here){e.preventDefault();run(BUTTONS[+b[1]-1][0])}};window.addEventListener('keydown',down);return()=>window.removeEventListener('keydown',down)});
 if(!now)return null;
 return <div className="garden-bar" role="toolbar" aria-label="Garden powers">
  <div className="garden-glow" role="meter" aria-label="Glow" aria-valuemin={0} aria-valuemax={100} aria-valuenow={now.energy}><i style={{width:now.energy+'%'}}/></div>
  {BUTTONS.map(([id,icon,name],i)=><button key={id} type="button" aria-label={id==='back'?'Give the land back':name} aria-pressed={id==='stone'?now.held:undefined} title={name+' ('+(i+1)+')'} onClick={e=>{run(id);e.currentTarget.blur()}}><svg className="ic" viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{__html:icon}}/><small>{id==='stone'&&now.held?'Set down':id==='back'&&sure?'Sure?':name}</small></button>)}
 </div>;
}
