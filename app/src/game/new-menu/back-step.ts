// The phone's own back button (and a browser's back arrow): first the sheet, then the menu, then the page before.
// Each layer that opens puts one more entry of the same page into the browser's history, at the moment of the player's own tap,
// so Back takes one away. Entries whose layer was closed another way are passed over, so one press is always one visible step.
export type Layers={/** How many layers lie over the land now. */count:()=>number;/** Close the topmost. */close:()=>void};
type Entry={key?:string;layer?:number}|null;
type Browser={history:Pick<History,'pushState'|'back'>&{readonly state:unknown}};

export function backStep(layers:Layers,win:Browser){
 const read=()=>win.history.state as Entry,at=(e:Entry)=>e?.layer??0;let now=read();
 return{
  /** Something opened or closed. */
  changed(){now=read();const n=layers.count();for(let d=at(now)+1;d<=n;d++)win.history.pushState({...now,layer:d},'');now=read()},
  /** The browser went to another entry. */
  popped(){const was=now;now=read();if(was?.key!==now?.key||at(now)>=at(was))return;// another page, or forward
   if(layers.count()>at(now)){for(let i=0;i<4&&layers.count()>at(now);i++)layers.close()}else win.history.back()},
 };
}
