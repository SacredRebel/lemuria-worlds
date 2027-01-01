// The joints of a recording, ten a second, for looking it through: node sticks.mjs <bvh folder> <out.json> file...
import {readFileSync, writeFileSync} from 'node:fs';import {bvh} from './bvh.mjs';
const [dir, out, ...L] = process.argv.slice(2), all = {};
const P = [['Hips','LowerBack','Spine','Spine1','Neck','Head'],['Spine1','LeftArm','LeftForeArm','LeftHand'],['Spine1','RightArm','RightForeArm','RightHand'],['Hips','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase'],['Hips','RightUpLeg','RightLeg','RightFoot','RightToeBase']];
for (const f of L) { const t = readFileSync(`${dir}/${f}.bvh`, 'utf8'), n = +/Frames:\s*(\d+)/.exec(t)[1], g = bvh(t), R = []; for (let i = 1; i < n; i += 12) { const o = g(i); R.push(P.map((l) => l.map((k) => o[k] ? [o[k].p.x, o[k].p.y, o[k].p.z].map((v) => +(v * 5.644).toFixed(3)) : null).filter(Boolean))); } all[f] = R; }
writeFileSync(out, JSON.stringify(all));
