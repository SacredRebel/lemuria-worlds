// copied from playground-app@9a7327357931809df0ffb69cf6d7a99b49fd842f (archive/realtime-xr) src/lib/playground/xr-performance.ts
// Unchanged on copy.
// Mobile and headset performance policy. The user's explicit choice always wins over automation.
export type Quality='balanced'|'battery';
export type DeviceHints={cores?:number;memoryGB?:number;saveData?:boolean;mobile?:boolean};

/** Starting quality before any frame has been measured. Conservative on low-memory or data-saver devices. */
export function initialQuality(h:DeviceHints):Quality{
 if(h.saveData)return 'battery';
 if(typeof h.memoryGB==='number'&&h.memoryGB>0&&h.memoryGB<=3)return 'battery';
 if(h.mobile&&typeof h.cores==='number'&&h.cores>0&&h.cores<=4)return 'battery';
 return 'balanced';
}
export function readDeviceHints(nav:Partial<Navigator>&{deviceMemory?:number;connection?:{saveData?:boolean};userAgentData?:{mobile?:boolean}}|undefined):DeviceHints{
 if(!nav)return {};
 const ua=typeof nav.userAgent==='string'?nav.userAgent:'';
 return{cores:nav.hardwareConcurrency,memoryGB:nav.deviceMemory,saveData:Boolean(nav.connection?.saveData),mobile:nav.userAgentData?.mobile??/Android|iPhone|iPad|Mobile|OculusBrowser/i.test(ua)};
}

export type FrameMonitor={ema:number;slowMs:number;samples:number;downgraded:boolean};
export const newFrameMonitor=():FrameMonitor=>({ema:0,slowMs:0,samples:0,downgraded:false});
/**
 * Feed real frame deltas (ms). Recommends one downgrade to battery after ~2 s of sustained frames
 * more than 25% over budget. Never upgrades automatically, which avoids quality oscillation.
 * The first 30 frames (shader compile, asset decode) are ignored.
 */
export function sampleFrame(m:FrameMonitor,frameMs:number,budgetMs=1000/60):{monitor:FrameMonitor;downgrade:boolean}{
 if(m.downgraded||!Number.isFinite(frameMs)||frameMs<=0||frameMs>1000)return{monitor:m,downgrade:false};
 const samples=m.samples+1;if(samples<=30)return{monitor:{...m,samples},downgrade:false};
 const ema=m.ema?m.ema*.9+frameMs*.1:frameMs;const slowMs=ema>budgetMs*1.25?m.slowMs+frameMs:0;
 const downgrade=slowMs>=2000;return{monitor:{ema,slowMs:downgrade?0:slowMs,samples,downgraded:downgrade},downgrade};
}

/**
 * WebXR render settings. framebufferScale must be applied before the session starts.
 * Foveation 1 is three.js' default (maximum fixed foveation where the device supports it).
 */
export function xrRenderSettings(q:Quality){return q==='battery'?{framebufferScale:.8,foveation:1,landmarks:false}:{framebufferScale:1,foveation:1,landmarks:true}}

/**
 * Pacing inside a headset (L70-08). Only Quest Browser offers a choice of refresh rate and fixed foveation; everywhere
 * else the lists are empty and the device decides. The rule is: a steady lower rate beats an uneven higher one.
 */
export const CALM_RATE=72,TOP_RATE=90;
/** The rate to ask for, or null to leave the device's own. Never one the device did not list. */
export function chooseFrameRate(supported:ArrayLike<number>|undefined|null,q:Quality,now?:number|null):number|null{
 const list=Array.from(supported??[]).filter(r=>Number.isFinite(r)&&r>0).sort((a,b)=>a-b);if(!list.length)return null;
 const most=q==='battery'?CALM_RATE:TOP_RATE,fits=list.filter(r=>r<=most+.5),pick=fits.length?fits[fits.length-1]:list[0];
 return typeof now==='number'&&Math.abs(now-pick)<.5?null:pick;
}
/** The next lower rate of at least 72, for a session that cannot hold the one it has. */
export function lowerFrameRate(supported:ArrayLike<number>|undefined|null,now:number):number|null{
 const list=Array.from(supported??[]).filter(r=>r>=CALM_RATE-.5&&r<now-.5).sort((a,b)=>b-a);return list[0]??null;
}

/** Frame times of one session: the last WINDOW of them, and what was missed over all. */
export const WINDOW=1200;
export class FrameLog{
 private times:number[]=[];private next=0;private last:number|null=null;frames=0;missed=0;ms=0;private recentMissed=0;private recent=0;
 /** `rate` is the refresh rate the frames should keep to. Gaps over a second are a pause, not a slow frame. */
 add(at:number,rate:number){
  const was=this.last;this.last=at;if(was===null)return;const d=at-was;if(!(d>0)||d>1000)return;
  if(this.times.length<WINDOW)this.times.push(d);else{this.times[this.next]=d;this.next=(this.next+1)%WINDOW}
  this.frames++;this.ms+=d;const lost=Math.max(0,Math.round(d*rate/1000)-1);this.missed+=lost;this.recentMissed+=lost;this.recent+=1+lost;
 }
 pause(){this.last=null}
 /** Share of refreshes missed since this was last asked, once there are enough of them to say. */
 lately(least=180):number|null{if(this.recent<least)return null;const r=this.recentMissed/this.recent;this.recent=this.recentMissed=0;return r}
 summary(){
  const s=[...this.times].sort((a,b)=>a-b),at=(p:number)=>s.length?s[Math.min(s.length-1,Math.floor(p*s.length))]:0;
  return{frames:this.frames,seconds:this.ms/1000,fps:this.ms?this.frames*1000/this.ms:0,medianMs:at(.5),p95Ms:at(.95),missedShare:this.frames?this.missed/(this.frames+this.missed):0};
 }
}

/**
 * Starts at full foveation. If frames come steadily for a while it is eased once, for a sharper edge of view; if that or
 * anything else then costs frames, foveation goes back to full for good, and after that the refresh rate steps down.
 */
export type Pace={foveation:number;eased:boolean;settled:boolean;steady:number};
export const newPace=(q:Quality):Pace=>({foveation:1,eased:false,settled:q==='battery',steady:0});
export const EASED=.5,SLOW=.08,STEADY=.01;
export function pace(p:Pace,missed:number):{pace:Pace;lowerRate:boolean}{
 if(missed>SLOW)return p.foveation<1?{pace:{...p,foveation:1,settled:true,steady:0},lowerRate:false}:{pace:{...p,settled:true,steady:0},lowerRate:true};
 const steady=missed<=STEADY?p.steady+1:0;
 if(!p.settled&&!p.eased&&steady>=4)return{pace:{...p,foveation:EASED,eased:true,steady:0},lowerRate:false};
 return{pace:{...p,steady},lowerRate:false};
}
