// What a film script tells the renderer. Apart from Finish.tsx, so asking for it does not load the finishing pass.
import type {PerspectiveCamera} from 'three';
/** `lens`: moves the eye across the glass of a lens, just before the picture is drawn (film-hook.ts). `air.held`: keep the exposure of the last picture. `idle`: land is arriving and nothing is shown, so draw no skies. */
export const finishing:{air:{held:boolean}|null;idle:boolean;lens:((eye:PerspectiveCamera)=>void)|null}={air:null,idle:false,lens:null};
