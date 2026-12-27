// L79-01: original geometric detail; no third-party asset or texture. Metres, Y up.
// Same seat bounding envelope and material as L71-01. Smooth profile with 4 mm recessed seam, not a new interaction.
export const SEGMENTS=16;
export const PROFILE=Object.freeze([[0,-0.1],[0.32,-0.1],[0.43,-0.1],[0.47,-0.085],[0.49,-0.052],[0.482,-0.014],[0.478,-0.004],[0.486,0.006],[0.47,0.044],[0.43,0.077],[0.34,0.094],[0.2,0.1],[0,0.1]].map(Object.freeze));
export function isMeditationCushion(s){return s?.kind==='cyl'&&s.mat==='cloth'&&Array.isArray(s.size)&&s.size.length===4&&s.size.every((v,i)=>v===[.46,.49,.2,16][i]);}
export function cushionSurface(){
 const p=[],n=[],rings=PROFILE.length, V=(i,j)=>{const [r,y]=PROFILE[i],a=j*2*Math.PI/SEGMENTS;return [r*Math.sin(a),y,r*Math.cos(a)]};
 const N=(i,j)=>{const [r]=PROFILE[i];if(r===0)return [0,i===0?-1:1,0];const a=j*2*Math.PI/SEGMENTS,lo=PROFILE[Math.max(0,i-1)],hi=PROFILE[Math.min(rings-1,i+1)],dr=hi[0]-lo[0],dy=hi[1]-lo[1],len=Math.hypot(dr,dy);return [dy*Math.sin(a)/len,-dr/len,dy*Math.cos(a)/len]};
 const tri=(a,b,c)=>{for(const [i,j] of [a,b,c]){p.push(...V(i,j));n.push(...N(i,j));}};
 for(let i=0;i<rings-1;i++)for(let j=0;j<SEGMENTS;j++){const k=(j+1)%SEGMENTS;if(PROFILE[i][0]!==0)tri([i,j],[i,k],[i+1,k]);if(PROFILE[i+1][0]!==0)tri([i,j],[i+1,k],[i+1,j]);}
 return {position:new Float32Array(p),normal:new Float32Array(n)};
}
