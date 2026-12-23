// What a film script tells the renderer. Apart from Finish.tsx, so asking for it does not load the finishing pass.
/** `air.held`: keep the exposure of the last picture. `idle`: land is arriving and nothing is shown, so draw no skies. */
export const finishing:{air:{held:boolean}|null;idle:boolean}={air:null,idle:false};
