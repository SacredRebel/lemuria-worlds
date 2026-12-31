import {readFileSync} from 'node:fs';import {bvh} from '../movement/bvh.mjs';
for(const f of process.argv.slice(2)){const g=bvh(readFileSync(f,'utf8'));let n=0;try{for(;g(n);n+=120){} }catch{}
 let out=[];for(let i=0;;i+=60){let o;try{o=g(i)}catch{break}if(!o||!o.Hips||Number.isNaN(o.Hips.p.x))break;
  const l=o.LeftUpLeg.p,r=o.RightUpLeg.p,yaw=Math.atan2(-(l.z-r.z),l.x-r.x),c=Math.cos(yaw),s=Math.sin(yaw);
  const fwd=(b)=>{const x=o[b].p.x-o.Hips.p.x,z=o[b].p.z-o.Hips.p.z;return x*s+z*c};
  out.push(`${(i/120).toFixed(1)} L${fwd('LeftHand').toFixed(1)} R${fwd('RightHand').toFixed(1)} y${o.Hips.p.y.toFixed(1)}`);if(i>120*200)break}
 console.log(f.split('/').pop(),out.join(' | '))}
