export type TerrainGrid={schema:'playground-terrain-grid/v1';source:string;license:string;date:string;horizontalCRS:string;verticalDatum:string;origin:{easting:number;northing:number};step:number;cols:number;rows:number;heights:number[]};
export function terrainGrid(v:unknown):TerrainGrid{
 if(!v||typeof v!=='object')throw Error('Invalid terrain');
 const g=v as TerrainGrid;
 if(g.schema!=='playground-terrain-grid/v1'||![g.source,g.license,g.date,g.horizontalCRS,g.verticalDatum].every(s=>typeof s==='string'&&s.trim().length>0&&s.length<=300)||!/^EPSG:[0-9]{4,6}$/.test(g.horizontalCRS)||['EPSG:4326','EPSG:3857','EPSG:4979'].includes(g.horizontalCRS)||!/^\d{4}-\d{2}-\d{2}$/.test(g.date)||!g.origin||![g.origin.easting,g.origin.northing,g.step].every(Number.isFinite)||g.step<.1||g.step>1000||!Number.isInteger(g.rows)||!Number.isInteger(g.cols)||g.rows<2||g.cols<2||g.rows>128||g.cols>128||!Array.isArray(g.heights)||g.heights.length!==g.rows*g.cols||!g.heights.every(h=>typeof h==='number'&&Number.isFinite(h)&&h>=-12000&&h<=10000))throw Error('Terrain requires bounded projected metric grid, complete source, license, date and vertical datum; no missing elevations');
 return {schema:g.schema,source:g.source,license:g.license,date:g.date,horizontalCRS:g.horizontalCRS,verticalDatum:g.verticalDatum,origin:{easting:g.origin.easting,northing:g.origin.northing},step:g.step,rows:g.rows,cols:g.cols,heights:[...g.heights]};
}
export function gridMesh(g:TerrainGrid){const vertices:number[]=[],indices:number[]=[];const base=Math.min(...g.heights);
 for(let row=0;row<g.rows;row++)for(let col=0;col<g.cols;col++){const i=row*g.cols+col;vertices.push(col*g.step,g.heights[i]-base,row===0?0:-row*g.step);if(row<g.rows-1&&col<g.cols-1)indices.push(i,i+1,i+g.cols,i+1,i+g.cols+1,i+g.cols)}
 return{vertices,indices,base,width:(g.cols-1)*g.step,depth:(g.rows-1)*g.step}
}
export function localToProjected(g:TerrainGrid,x:number,z:number){return{easting:g.origin.easting+x,northing:g.origin.northing-z}}
