// Whether live worlds may open. A deployment needs both its own flag and an acceptance recorded by the owner
// (community/live-acceptance.json). Checks on a developer's own machine may use a disposable local backend instead;
// that path only opens when the page and the backend are both on loopback, so no deployment can reach it.
import record from '../../../../community/live-acceptance.json';
export type LiveAcceptance={accepted:boolean;required:string[];evidence:string|null;approvedBy:string|null;approvedAt:string|null;migration:string|null};
export const LIVE_CHECKS=['two-independent-authenticated-accounts','unauthorized-outsider-denied','server-owned-identity','access-revocation-while-connected','message-privacy','voice-consent-and-call-isolation','block-and-report','rate-limits','reconnect-takeover-logout','voice-relay-decided'] as const;
export function liveAccepted(a:Partial<LiveAcceptance>|null|undefined){
 return a?.accepted===true&&Array.isArray(a.required)&&LIVE_CHECKS.every(c=>a.required!.includes(c))&&typeof a.evidence==='string'&&/^https:\/\/github\.com\/SacredRebel\//.test(a.evidence)
  &&typeof a.approvedBy==='string'&&a.approvedBy.trim()!==''&&typeof a.approvedAt==='string'&&!Number.isNaN(Date.parse(a.approvedAt))&&typeof a.migration==='string'&&/^[0-9a-f]{40}$/.test(a.migration);
}
const LOOP=/^(localhost|127\.0\.0\.1)$/;
export type GateInput={flag?:string;local?:string;host:string;backend:string|null;signedIn:boolean;record?:Partial<LiveAcceptance>|null};
export function liveGate(i:GateInput):{open:boolean;why:string}{
 let onLoop=false;try{onLoop=i.local==='true'&&LOOP.test(i.host)&&Boolean(i.backend)&&LOOP.test(new URL(i.backend!).hostname)}catch{/* not a url */}
 if(!onLoop){
  if(!liveAccepted(i.record===undefined?record as Partial<LiveAcceptance>:i.record))return{open:false,why:'Playing with other people online opens after Lemuria’s safety review. Until then you can play alone, or in two tabs of this browser.'};
  if(i.flag!=='true'||!i.backend)return{open:false,why:'Playing together online is not switched on here yet.'};
 }
 return i.signedIn?{open:true,why:''}:{open:false,why:'Sign in with Playground to play with other people.'};
}
