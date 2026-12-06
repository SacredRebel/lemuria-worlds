// Checks on the locally generated USDZ before it is offered to Apple AR Quick Look.

/**
 * Returns the first entry name of a USDZ (an uncompressed zip whose first file must be the root
 * USD layer), or null when the bytes are not such an archive. A PK signature alone is not enough:
 * Quick Look rejects archives whose first entry is not .usda/.usdc/.usd, or that are compressed.
 */
export function usdzRootEntry(bytes:Uint8Array):string|null{
 if(bytes.length<30)return null;
 const u16=(o:number)=>bytes[o]|bytes[o+1]<<8,u32=(o:number)=>(bytes[o]|bytes[o+1]<<8|bytes[o+2]<<16|bytes[o+3]<<24)>>>0;
 if(u32(0)!==0x04034b50)return null;
 if(u16(8)!==0)return null; // compression method must be "stored"
 const nameLength=u16(26);if(nameLength<1||nameLength>255||30+nameLength>bytes.length)return null;
 let name='';for(let i=0;i<nameLength;i++)name+=String.fromCharCode(bytes[30+i]);
 return /^[^/\\]+\.(usda|usdc|usd)$/i.test(name)?name:null;
}

/** Quick Look opens <a rel="ar"> links only where the browser declares support for it (Safari on iOS/iPadOS). */
export function quickLookSupported(doc:Pick<Document,'createElement'>|undefined):boolean{
 try{return Boolean(doc?.createElement('a').relList?.supports?.('ar'))}catch{return false}
}

/** A stable key for the inputs that determine the exported model; a different key means the link is stale. */
export function quickLookKey(i:{modelUrl:string;detailUrl?:string;landmarkUrl?:string;craftWorldId?:string;scale:number;yaw:number}){
 return [i.modelUrl,i.detailUrl??'',i.landmarkUrl??'',i.craftWorldId??'',i.scale.toFixed(5),i.yaw.toFixed(1)].join('|');
}
