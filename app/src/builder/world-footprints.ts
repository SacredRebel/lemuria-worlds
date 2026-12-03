import type {Piece} from './world-builder';
export type Footprint={width:number;depth:number};
export type PieceFootprints=Partial<Record<string,Footprint>>;
export function footprintBlocks(p:Piece,n:{x:number;z:number},footprint?:Footprint){if(!footprint)return Math.hypot(n.x-p.x,n.z-p.z)<2.13*p.scale+.25;const a=p.rotation*Math.PI/180,dx=n.x-p.x,dz=n.z-p.z;const x=dx*Math.cos(a)-dz*Math.sin(a),z=dx*Math.sin(a)+dz*Math.cos(a);return Math.abs(x)<footprint.width*p.scale/2+.25&&Math.abs(z)<footprint.depth*p.scale/2+.25}
