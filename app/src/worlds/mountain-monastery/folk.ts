// The seven of the mountain and their goat, made of simple shapes. An invented people: plain robes in quiet colours, no real order's dress.
import {ConeGeometry,CylinderGeometry,Group,type Material} from 'three';
import {DARK,Pile,WOOD} from './draw';

const SKIN=['#c99a73','#a9764f','#e0b896','#8d5f41'];
/** Feet (or seat) at 0, looking along +z. */
export function person(m:Material,robe:string,sash:string,skin=0,sitting=false,size=1){
 const p=new Pile(),s=SKIN[skin%SKIN.length],hip=sitting?.28:.78;
 if(sitting){p.ball(robe,0,.2,.08,.46,.46,14);p.lathe(robe,0,.18,0,[[.01,0],[.3,0],[.24,.4],[.17,.55],[.01,.6]])}
 else{p.lathe(robe,0,.04,0,[[.01,0],[.34,0],[.3,.3],[.2,.85],[.25,1.18],[.16,1.36],[.01,1.4]]);for(const x of[-.12,.12])p.box(DARK,x,0,.08,.14,.13,.24)}
 p.post(sash,0,hip-.02,hip+.12,0,.225,.24,12);
 const head=sitting?.93:1.57;p.ball(s,0,head,0,.15,1.1);p.ball(robe,0,head+.06,-.045,.165,.95);p.post(s,0,head-.2,head-.1,0,.055);
 for(const x of[-.035,.035])for(const z of[.142])p.box('#2d221c',x*1.4,head+.01,head+.03,z,.028,.01);
 for(const k of[-1,1]){const y=sitting?.62:1.16;p.add(new CylinderGeometry(.07,.1,.35,7).translate(0,-.13,0),robe,{x:k*.27,y,z:.04,rx:-.35,rz:k*.22});p.ball(s,k*(sitting?.13:.33),sitting?.38:.84,sitting?.3:.17,.052)}
 const g=p.mesh(m);g.scale.setScalar(size);return g;
}
export function goat(m:Material){
 const coat='#e4ddcd',p=new Pile();
 p.ball(coat,0,.62,-.05,.3,.9);p.ball(coat,0,.64,.2,.26);for(const x of[-.14,.14])for(const z of[-.24,.26])p.post(coat,x,0,.52,z,.06,.04);
 p.post(coat,0,.66,.98,.38,.08,.13);p.ball(coat,0,1.02,.46,.15,.95);p.ball('#cbbfa8',0,.96,.58,.09,.8);for(const x of[-.05,.05])p.ball('#2a2018',x*1.8,1.06,.57,.025);
 for(const k of[-1,1]){p.add(new ConeGeometry(.035,.3,6).translate(0,.15,0),'#8a7a62',{x:k*.07,y:1.12,z:.4,rx:-.6,rz:-k*.25});p.ball('#bba98c',k*.17,1.04,.42,.05,.5)}
 p.cone(coat,0,.68,-.4,.05,.18);p.cone('#cbbfa8',0,.72,.55,.03,.14);return p.mesh(m);
}
/** A long-handled rake, its head on the ground, held at the top. */
export function rake(m:Material){const p=new Pile();p.post(WOOD,0,0,1.25,0,.025);p.box(WOOD,0,0,.07,0,.6,.06);for(let i=-4;i<=4;i++)p.box(DARK,i*.065,-.06,0,0,.018,.018);const g=new Group();const x=p.mesh(m);x.rotation.x=-.55;x.position.set(0,.06,.66);g.add(x);return g}
