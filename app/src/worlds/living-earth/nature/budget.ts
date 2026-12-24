// Keeps nature inside the time a frame has. When frames run long for a while, shrubs, outlines and litter are drawn from a
// smaller budget; when there is room again they come back slowly. Nothing moves or changes kind: there is only less of it.
export type Governor={/** Share of the full budget in use, LEAST to 1. */readonly level:number;frame:(seconds:number)=>number};
export const LEAST=.4,SLOW=1/28,QUICK=1/48;
/** `frame` takes the length of the last frame. Decisions come every `every` seconds, so one hitch changes nothing. */
export function createGovernor(every=1.5):Governor{
 let level=1,time=0,frames=0,calm=0;
 return{get level(){return level},frame(seconds){
  // A gap this long is a hidden tab or a loading pause, not a slow picture.
  if(!(seconds>0)||seconds>.5)return level;time+=seconds;frames++;if(time<every||frames<8)return level;
  const mean=time/frames;time=0;frames=0;
  if(mean>SLOW){level=Math.max(LEAST,Math.round((level-(mean>SLOW*1.6?.2:.1))*100)/100);calm=0}
  else if(mean<QUICK&&level<1&&++calm>=4){level=Math.min(1,Math.round((level+.1)*100)/100);calm=0}
  return level}};
}
