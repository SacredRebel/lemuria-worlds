import {useCallback,useState} from 'react';
import {comfortPresets,DEFAULT_COMFORT,readComfort,writeComfort,type ComfortSettings} from './xr-comfort';

function storage():Storage|null{try{return typeof window==='undefined'?null:window.localStorage}catch{return null}}

/** Headset comfort settings, remembered on this device only. Invalid stored values fall back to defaults. */
export function useComfortSettings(){
 const [comfort,setState]=useState<ComfortSettings>(()=>readComfort(storage()));
 const setComfort=useCallback((next:ComfortSettings)=>{setState(next);writeComfort(storage(),next)},[]);
 return {comfort,setComfort};
}

export function XRComfortControls({comfort,onChange,disabled=false}:{comfort:ComfortSettings;onChange:(c:ComfortSettings)=>void;disabled?:boolean}){
 const set=(patch:Partial<ComfortSettings>)=>onChange({...comfort,...patch});
 return <fieldset className="rounded-lg border p-3 space-y-2 text-sm" aria-label="VR comfort settings" disabled={disabled}>
  <legend className="px-1 font-medium">VR comfort</legend>
  <div className="flex flex-wrap gap-2" role="group" aria-label="Comfort presets">
   {(Object.keys(comfortPresets) as (keyof typeof comfortPresets)[]).map(k=><button key={k} type="button" className="rounded-full border px-3 py-1 text-[12px] capitalize" aria-pressed={JSON.stringify(comfortPresets[k])===JSON.stringify(comfort)} onClick={()=>onChange(comfortPresets[k])}>{k}</button>)}
   <button type="button" className="rounded-full border px-3 py-1 text-[12px]" onClick={()=>onChange(DEFAULT_COMFORT)}>Reset</button>
  </div>
  <label className="flex flex-wrap items-center gap-2">Turning
   <select aria-label="VR turning" value={comfort.turn} onChange={e=>set({turn:e.target.value as ComfortSettings['turn']})} className="rounded border bg-background px-2 py-1">
    <option value="snap">Snap turn (recommended)</option><option value="smooth">Smooth turn</option><option value="off">Off (turn your body)</option>
   </select>
  </label>
  {comfort.turn==='snap'&&<label className="flex flex-wrap items-center gap-2">Snap angle
   <select aria-label="Snap angle" value={comfort.snapDegrees} onChange={e=>set({snapDegrees:Number(e.target.value) as ComfortSettings['snapDegrees']})} className="rounded border bg-background px-2 py-1">
    {[15,30,45].map(d=><option key={d} value={d}>{d}°</option>)}
   </select>
  </label>}
  <label className="flex items-center gap-2"><input type="checkbox" checked={comfort.smoothMove} onChange={e=>set({smoothMove:e.target.checked})}/>Smooth thumbstick movement (off by default; teleport is the comfort mode)</label>
  <label className="flex items-center gap-2"><input type="checkbox" checked={comfort.vignette} onChange={e=>set({vignette:e.target.checked})}/>Comfort vignette during artificial movement and turning</label>
  <label className="flex items-center gap-2"><input type="checkbox" checked={comfort.seated} onChange={e=>set({seated:e.target.checked})}/>Seated mode (raises your view by 45 cm)</label>
  <p className="text-xs text-muted-foreground">Controllers: point and select to teleport or interact. Right stick turns; with smooth movement on, left stick moves. Press the right stick to re-centre. Settings are saved on this device only.</p>
 </fieldset>;
}
