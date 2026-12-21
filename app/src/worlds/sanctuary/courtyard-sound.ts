// Soft wind and fountain water, made from filtered noise. No sound file. Starts only when the player asks.
/** Starts the sound and returns the function that ends it. `near` is the metres to the fountain. */
export function startCourtyardSound(near:()=>number):()=>void{
 const audio=new AudioContext(),length=audio.sampleRate*4,buffer=audio.createBuffer(1,length,audio.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<length;i++)data[i]=Math.random()*2-1;
 const out=audio.createGain();out.gain.value=0;out.gain.linearRampToValueAtTime(.5,audio.currentTime+2);out.connect(audio.destination);
 const layer=(type:BiquadFilterType,frequency:number,q:number,volume:number,rate:number)=>{
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  source.buffer=buffer;source.loop=true;source.playbackRate.value=rate;filter.type=type;filter.frequency.value=frequency;filter.Q.value=q;gain.gain.value=volume;
  source.connect(filter).connect(gain).connect(out);source.start();return {filter,gain};
 };
 const wind=layer('lowpass',360,.4,.16,.6),water=layer('bandpass',1500,.7,0,1);
 let t=0;
 const tick=setInterval(()=>{
  t+=.25;const now=audio.currentTime,gust=.5+.32*Math.sin(t*.31)+.18*Math.sin(t*.83);
  wind.gain.gain.setTargetAtTime(.07+.15*gust,now,.8);wind.filter.frequency.setTargetAtTime(240+320*gust,now,.8);
  water.gain.gain.setTargetAtTime(.1/(1+Math.max(0,near()-1)**2*.35),now,.3);water.filter.frequency.setTargetAtTime(1300+500*Math.random(),now,.2);
 },250);
 const visible=()=>{void (document.hidden?audio.suspend():audio.resume())};
 document.addEventListener('visibilitychange',visible);
 return()=>{clearInterval(tick);document.removeEventListener('visibilitychange',visible);void audio.close()};
}
