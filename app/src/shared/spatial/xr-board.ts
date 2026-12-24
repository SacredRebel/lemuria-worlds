// Words inside a headset. A web page's own text does not show there, so labels are drawn on a small canvas.
import {CanvasTexture,SRGBColorSpace} from 'three';
export type BoardWords={title:string;lines:readonly string[];foot?:string};
export const boardKey=(w:BoardWords|null)=>w?[w.title,...w.lines,w.foot??''].join('\n'):'';

/** Breaks words into at most `most` lines no wider than `width`; the last one ends in … when there was more. */
export function wrap(text:string,width:number,most:number,measure:(s:string)=>number):string[]{
 const out:string[]=[];let line='';
 for(const word of text.split(/\s+/).filter(Boolean)){const next=line?line+' '+word:word;if(line&&measure(next)>width){out.push(line);line=word}else line=next}
 if(line)out.push(line);if(out.length<=most)return out.map(l=>clip(l,width,measure));
 return[...out.slice(0,most-1).map(l=>clip(l,width,measure)),clip(out[most-1]+' …',width,measure)];
}
const clip=(t:string,width:number,measure:(s:string)=>number)=>{if(measure(t)<=width)return t;let s=t;while(s.length>2&&measure(s+'…')>width)s=s.slice(0,-1);return s.trimEnd()+'…'};

export class Board{
 readonly canvas:HTMLCanvasElement;readonly map:CanvasTexture;private key='';
 constructor(width=1024,height=512){this.canvas=document.createElement('canvas');this.canvas.width=width;this.canvas.height=height;this.map=new CanvasTexture(this.canvas);this.map.colorSpace=SRGBColorSpace}
 /** Draws only when the words change. */
 write(w:BoardWords|null){
  const key=boardKey(w);if(key===this.key)return;this.key=key;const c=this.canvas,g=c.getContext('2d');if(!g)return;g.clearRect(0,0,c.width,c.height);this.map.needsUpdate=true;if(!w)return;
  g.fillStyle='rgba(10,34,30,.9)';g.beginPath();g.roundRect(4,4,c.width-8,c.height-8,36);g.fill();g.strokeStyle='#e3c689';g.lineWidth=3;g.stroke();g.textBaseline='top';
  const width=c.width-96,m=(s:string)=>g.measureText(s).width;let y=36;
  g.fillStyle='#e3c689';g.font='600 52px system-ui, sans-serif';for(const t of wrap(w.title,width,2,m)){g.fillText(t,48,y);y+=62}y+=8;
  g.fillStyle='#f7f0df';g.font='40px system-ui, sans-serif';const foot=w.foot?c.height-78:c.height-20;
  for(const l of w.lines)for(const t of wrap(l,width,2,m)){if(y+44>foot)break;g.fillText(t,48,y);y+=50}
  if(w.foot){g.fillStyle='#b6f4d1';g.font='34px system-ui, sans-serif';g.fillText(wrap(w.foot,width,1,m)[0]??'',48,c.height-70)}
 }
 dispose(){this.map.dispose()}
}
