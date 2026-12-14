import {classifySurface} from './RichWorldModel';
// Ground and water only receive shadows; architecture, trees and people cast them.
export function shadowRole(materialName:string){const kind=classifySurface(materialName);return {cast:kind!=='ground'&&kind!=='water',receive:true}}
