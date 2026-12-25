// The menu's own icons and its slider line, for a world's own panels: they stand on the page, outside the menu's shadow root.
import type {CSSProperties} from 'react';
import {ic} from '../../menu/icons.mjs';
export const Ico=({name}:{name:string})=><span className="nm-ico" aria-hidden="true" dangerouslySetInnerHTML={{__html:ic(name)}}/>;
/** How far a slider's line is gold. */
export const fill=(value:number,min:number,max:number)=>({'--v':Math.max(0,Math.min(100,(value-min)/(max-min||1)*100))+'%'}) as CSSProperties;
