// The mountain's goat, made of simple shapes.
import {ConeGeometry} from 'three';
import {Pile,type Mats} from './draw';

export function goat(m:Mats){
 const coat='#e4ddcd',p=new Pile();
 p.ball(coat,0,.62,-.05,.3,.9);p.ball(coat,0,.64,.2,.26);for(const x of[-.14,.14])for(const z of[-.24,.26])p.post(coat,x,0,.52,z,.06,.04);
 p.post(coat,0,.66,.98,.38,.08,.13);p.ball(coat,0,1.02,.46,.15,.95);p.ball('#cbbfa8',0,.96,.58,.09,.8);for(const x of[-.05,.05])p.ball('#2a2018',x*1.8,1.06,.57,.025);
 for(const k of[-1,1]){p.add(new ConeGeometry(.035,.3,6).translate(0,.15,0),'#8a7a62',{x:k*.07,y:1.12,z:.4,rx:-.6,rz:-k*.25});p.ball('#bba98c',k*.17,1.04,.42,.05,.5)}
 p.cone(coat,0,.68,-.4,.05,.18);p.cone('#cbbfa8',0,.72,.55,.03,.14);return p.mesh(m);
}
