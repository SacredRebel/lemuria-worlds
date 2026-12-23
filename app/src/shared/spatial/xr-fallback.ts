// copied from playground-app@9a7327357931809df0ffb69cf6d7a99b49fd842f (archive/realtime-xr) src/lib/playground/xr-fallback.ts
// Change on copy: Scene Viewer is offered only when a static miniature is actually published
// (Capabilities.sceneViewer). lemuria-worlds publishes none today, so it is reported unavailable.
// Chooses the best available way to experience a world on this device and explains the others.
// Every route is a real capability check; nothing is shown as available without one.
export type Platform={ios:boolean;android:boolean;quest:boolean;visionOS:boolean};
export function detectPlatform(ua:string,maxTouchPoints=0,platform=''):Platform{
 const quest=/OculusBrowser|Quest/i.test(ua);
 const visionOS=/visionOS|AppleVision/i.test(ua);
 const iPadDesktopUA=/Macintosh/.test(ua)&&maxTouchPoints>1&&!visionOS;
 const ios=!visionOS&&(/iPhone|iPad|iPod/.test(ua)||iPadDesktopUA||/iPhone|iPad/.test(platform));
 const android=!quest&&/Android/i.test(ua);
 return{ios,android,quest,visionOS};
}

export type AccessId='webxr-vr'|'webxr-ar'|'quick-look'|'scene-viewer'|'browser-3d'|'layout';
export type AccessOption={id:AccessId;label:string;available:boolean;detail:string};
export type Capabilities={secure:boolean;vr:boolean;ar:boolean;quickLook:boolean;webgl:boolean;platform:Platform;/** A same-origin /worlds/ar-miniatures/*.glb exists for this world. */sceneViewer?:boolean};

/** Ordered options; the first available one is the recommendation. Unavailable ones say why. */
export function planSpatialAccess(c:Capabilities):AccessOption[]{
 const p=c.platform;
 const insecure='Needs a secure (https) page.';
 const options:AccessOption[]=[
  {id:'webxr-ar',label:'Place in your room (WebXR AR)',available:c.secure&&c.ar&&c.webgl,detail:!c.secure?insecure:c.ar?'Tap a level surface, then drag, pinch and twist to adjust.':p.visionOS?'Safari on Apple Vision Pro offers WebXR VR only, no see-through AR. Use VR, or Quick Look for one building.':p.android?'This browser has no WebXR AR. Use Chrome with Google Play Services for AR, or Scene Viewer below.':'No WebXR AR on this device or browser.'},
  {id:'webxr-vr',label:'Walk through in a headset (WebXR VR)',available:c.secure&&c.vr&&c.webgl,detail:!c.secure?insecure:c.vr?'Snap turn, teleport, optional vignette and seated mode.':p.visionOS?'Safari on visionOS 2 and later has VR on from the start; look for it under Safari settings if it was turned off. Not yet tried by this team.':'No WebXR headset session available here.'},
  {id:'quick-look',label:'Apple AR Quick Look (USDZ)',available:c.quickLook,detail:c.quickLook?'Static miniature, generated on this device.':p.ios?'Quick Look is unavailable in this browser; open the page in Safari.':'Only on iPhone and iPad.'},
  {id:'scene-viewer',label:'Android Scene Viewer',available:p.android&&c.secure&&c.sceneViewer===true,detail:!p.android?'Only on Android phones.':!c.secure?insecure:c.sceneViewer?'Static miniature opened in Google’s AR viewer; requires Google Play Services for AR.':'No static Android miniature is published for this world yet; use WebXR AR in Chrome.'},
  {id:'browser-3d',label:'3D walkthrough in the browser',available:c.webgl,detail:c.webgl?'Keyboard (WASD/arrows, E), gamepad, touch buttons or orbit view.':'WebGL is unavailable or disabled.'},
  {id:'layout',label:'Accessible layout and downloads',available:true,detail:'Text description, World Builder layout and GLB downloads; no 3D required.'},
 ];
 // Headsets prefer VR; phones prefer AR; desktop prefers the browser walkthrough.
 const order:AccessId[]=p.quest||p.visionOS?['webxr-vr','webxr-ar','browser-3d','layout','quick-look','scene-viewer']:p.ios||p.android?['webxr-ar','quick-look','scene-viewer','browser-3d','webxr-vr','layout']:['browser-3d','webxr-vr','webxr-ar','layout','quick-look','scene-viewer'];
 return order.map(id=>options.find(o=>o.id===id)!);
}
export const recommended=(options:AccessOption[])=>options.find(o=>o.available)??options[options.length-1];

/**
 * Android Scene Viewer intent for a same-origin static GLB. Only /worlds/ar-miniatures/*.glb paths on
 * an https origin are accepted, so the link can never point the AR app at an arbitrary URL.
 */
export function sceneViewerUrl(origin:string,path:string,title:string,fallback:string):string|null{
 let base:URL;try{base=new URL(origin)}catch{return null}
 if(base.protocol!=='https:'||!/^\/worlds\/ar-miniatures\/[a-z0-9-]+\.glb$/.test(path))return null;
 let back:URL;try{back=new URL(fallback,base)}catch{return null}if(back.origin!==base.origin)return null;
 const file=base.origin+path;
 const q='file='+encodeURIComponent(file)+'&mode=ar_preferred&resizable=true&title='+encodeURIComponent(title.slice(0,60));
 return 'intent://arvr.google.com/scene-viewer/1.2?'+q+'#Intent;scheme=https;package=com.google.ar.core;action=android.intent.action.VIEW;S.browser_fallback_url='+encodeURIComponent(back.href)+';end;';
}
