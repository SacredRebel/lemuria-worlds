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
