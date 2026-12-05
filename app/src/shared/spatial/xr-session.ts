// WebXR session policy for the single shared session manager (WorldXR). Pure functions only, so the
// permission surface, error wording and overlay reporting are unit-tested without a headset.
export type WorldXRMode='immersive-vr'|'immersive-ar';

/**
 * Features this app never requests. Camera images, depth, lighting, anchors and room geometry are
 * not needed for placement or teleport, and requesting them would widen what the browser shares.
 * Microphone and location are not WebXR features at all and are never requested by WorldXR.
 */
export const FORBIDDEN_FEATURES=['camera-access','raw-camera-access','depth-sensing','light-estimation','anchors','plane-detection','mesh-detection','layers','secondary-views'] as const;

/**
 * Exactly what an immersive session asks the browser for.
 * VR: a floor-level tracking origin (required) and optional hand tracking.
 * AR: a local origin plus surface hit-testing when placing (required), and the optional DOM overlay
 * so scale/rotation controls stay usable while the camera view is shown.
 */
export function sessionInit(mode:WorldXRMode,{placement,overlay}:{placement:boolean;overlay:boolean}):{requiredFeatures:string[];optionalFeatures:string[]}{
 if(mode==='immersive-vr')return{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking']};
 return{requiredFeatures:placement?['local','hit-test']:['local'],optionalFeatures:overlay?['dom-overlay']:[]};
}

/** Plain-language list of what the browser will be asked for, shown before any permission prompt. */
export function permissionNotice(mode:WorldXRMode,placement:boolean):string{
 return mode==='immersive-vr'
  ?'The browser will ask to track your headset and controllers (and hands, if your device offers it) to show this world around you. Nothing is recorded or sent anywhere. No microphone, camera image or location is requested.'
  :'The browser will ask to use the camera view for motion tracking'+(placement?' and to find level surfaces':'')+'. The camera image stays inside the browser: this site never receives, records or uploads it. No microphone or location is requested.';
}

export type XRFailure={kind:'denied'|'insecure'|'unsupported'|'busy'|'interrupted'|'unknown';message:string};
/** Maps requestSession/setSession failures to an honest, actionable message. */
export function describeXRError(e:unknown):XRFailure{
 const name=typeof e==='object'&&e!==null&&'name' in e?String((e as {name:unknown}).name):'';
 switch(name){
  case 'NotAllowedError':return{kind:'denied',message:'Permission was not granted, so nothing was enabled. You can try again, or keep exploring in the browser view.'};
  case 'SecurityError':return{kind:'insecure',message:'Immersive mode needs a secure (https) page opened directly in the browser, and a tap or click to start.'};
  case 'NotSupportedError':return{kind:'unsupported',message:'This device or browser does not support the tracking this preview needs. Use the browser view or another option below.'};
  case 'InvalidStateError':return{kind:'busy',message:'Another immersive session is already running. Exit it, then try again.'};
  case 'AbortError':return{kind:'interrupted',message:'Immersive mode was interrupted before it started. Nothing is running; you can try again.'};
  default:return{kind:'unknown',message:'Immersive mode could not start on this device. Use the browser view or another option below.'};
 }
}

/** Reports whether the requested DOM overlay was actually granted by the browser. */
export function overlayStatus(mode:WorldXRMode,requested:boolean,granted:string|undefined|null):string{
 if(mode!=='immersive-ar'||!requested)return'';
 return granted?'On-screen controls are available while in AR.':'On-screen controls are not available in this AR view. Exit to change scale or rotation; tap a level surface to reposition.';
}

/** A session result is applied only if nothing replaced or ended it while it was being set up. */
export function stillCurrent(state:{mounted:boolean;generation:number;owner:unknown;renderer:unknown;ended:boolean},generation:number){
 return state.mounted&&!state.ended&&state.generation===generation&&state.owner!==null&&state.owner===state.renderer;
}
