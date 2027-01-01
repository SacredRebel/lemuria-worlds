// The route is already collision-checked at 0.3 m intervals; Traveller still consumes it in 50 ms steps.
// A slow software renderer was discarding almost all guided walk time (L85 CI job 161398897212).
// Bound guided catch-up to two seconds: at 1.7 m/s this is 3.4 m, inside the current server's 4 m
// movement allowance even if a sync lands just before a frame. Never apply that budget to manual/XR input.
// Do not walk a guided route in a hidden tab; do not catch up an entire suspended tab on return.
export function masterworkFrameSeconds(raw:number, o:{xr:boolean;guided:boolean;visible:boolean}):number {
  if (!Number.isFinite(raw) || raw<=0) return 0;
  if (o.xr) return Math.min(raw,.05);
  if (o.guided) return o.visible?Math.min(raw,2):0;
  return Math.min(raw,.5);
}
