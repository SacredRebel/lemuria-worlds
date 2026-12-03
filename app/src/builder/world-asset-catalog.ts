import type {Kind,Piece} from './world-builder';
export const KIT_ROOT='/worlds/sanctuary-kit/';
export const sanctuaryStarter=[
 {kind:'temple',file:'sanctuary-pavilion.glb',label:'Sanctuary pavilion',vertices:9072},
 {kind:'garden',file:'living-garden.glb',label:'Living garden',vertices:8352},
 {kind:'water',file:'water-basin.glb',label:'Water basin',vertices:1152},
 {kind:'learning',file:'community-circle.glb',label:'Community circle',vertices:768},
] as const;
export const MAX_LIBRARY_VERTICES=120000;
export const MAX_INSTANCES_PER_KIND=4;
export type AssetCatalog<T>=Partial<Record<Kind,T>>;
export function withinAssetBudget<T extends {vertices:number}>(assets:AssetCatalog<T>){return Object.values(assets).reduce((n,a)=>n+(a?.vertices??0),0)<=MAX_LIBRARY_VERTICES}
export function assetForPiece<T>(p:Piece,pieces:Piece[],assets:AssetCatalog<T>):T|undefined{return pieces.filter(a=>a.kind===p.kind).slice(0,MAX_INSTANCES_PER_KIND).some(a=>a.id===p.id)?assets[p.kind]:undefined}
