// rows of moves, one cycle each, seen from the side and from the front: node look.mjs out.png file[:cols] ...
import {Canvas} from './stage.mjs';import {P,load} from './feat.mjs';import {COUNT} from '../../../src/movement/bones.mjs';
const [,,out,...L]=process.argv,cols=10,w=118,h=190,cv=new Canvas(w*cols*2,h*L.length),rig=P.rig,D=new Float32Array(COUNT*4),H=new Float32Array(3);
L.forEach((f,r)=>{const tr=load(f),s=rig.size;let t0=0;if(tr.loop&&tr.beats)t0=tr.beats[0]*tr.seconds;for(let c=0;c<cols;c++){tr.sample(t0+c/cols*tr.seconds*(tr.loop?1:.999),D,H,false);rig.solve(D,H[0]*s,(H[1]+1)*s+rig.ball,H[2]*s);rig.write(D,true);P.frame.position.set(0,0,0);
 for(const[k,eye]of[[0,[4.6,1.0,.0]],[1,[.0,1.1,4.6]]]){cv.view(eye,[0,.9,0],25,[(c+k*cols)*w,r*h,w,h]);cv.floor(-.8,-1,.8,1);cv.person(P)}}});cv.save(out);
