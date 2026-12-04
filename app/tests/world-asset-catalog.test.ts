import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {assetForPiece,sanctuaryStarter,withinAssetBudget} from '../src/builder/world-asset-catalog';
import {initialDraft,type Piece} from '../src/builder/world-builder';
describe('sanctuary multi-asset catalog',()=>{
 it('ships four distinct source assets with manifest-matching counts',()=>{const m=JSON.parse(readFileSync('../assets/export/worlds/sanctuary-kit/manifest.json','utf8'));expect(new Set(sanctuaryStarter.map(a=>a.kind)).size).toBe(4);for(const a of sanctuaryStarter){expect(m.assets.find((b:{file:string})=>b.file===a.file).vertices).toBe(a.vertices);expect(readFileSync('../assets/export/worlds/sanctuary-kit/'+a.file).toString('ascii',0,4)).toBe('glTF')}});
 it('uses separate geometry for each kind and caps repeated instances',()=>{const pieces:Piece[]=[...initialDraft.pieces,...Array.from({length:4},(_,i)=>({...initialDraft.pieces[0],id:'extra-'+i}))];const assets={temple:'T',garden:'G',water:'W',learning:'L'};expect(initialDraft.pieces.map(p=>assetForPiece(p,pieces,assets))).toEqual(['T','G','W','L']);expect(assetForPiece(pieces[pieces.length-1],pieces,assets)).toBeUndefined()});
 it('caps unique vertex budget',()=>{expect(withinAssetBudget({temple:{vertices:50000},garden:{vertices:50000},water:{vertices:20000}})).toBe(true);expect(withinAssetBudget({temple:{vertices:50000},garden:{vertices:50000},water:{vertices:20001}})).toBe(false)});
});