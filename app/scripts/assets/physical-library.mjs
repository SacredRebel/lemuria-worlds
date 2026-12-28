// L84. Authoring targets in metres and perceptual roughness, not measured samples.
// Consumed at export. No runtime catalogue, extra textures or shader permutations.
export const surfaces = [
 ['brushed-bronze','metal_bronze',.32,.94,'Parallel abrasion on a copper alloy broadens highlights along the tool marks.','existing hardware','scalar GGX approximation'],
 ['steel-dark','dark_steel',.46,.82,'An oxide film reduces the exposed metal fraction.','structural steel','mixed metal and oxide'],
 ['corten','weathering_steel',.79,.13,'Porous iron oxide scatters light diffusely.','weathering sheet','oxide-dominant finish'],
 ['ceramic','glazed_ceramic',.19,0,'A vitreous dielectric layer gives a narrow highlight.','fired vessels','smooth dielectric'],
 ['terracotta','fired_clay',.82,0,'Open pores scatter light across a wide lobe.','unglazed clay','matte dielectric'],
 ['leather','leather',.57,0,'Compressed hide returns a broader highlight than glaze.','upholstery','satin dielectric'],
 ['oak-boards','oak_floor',.48,0,'Longitudinal grain follows the board axis.','plank faces','existing boards layer on high'],
 ['travertine','travertine',.53,0,'Honing removes high points while leaving open pores.','stone slabs','existing ashlar layer on high']
].map(([source,key,rough,metal,definition,geometry,method])=>({
 source,key,rough,metal,definition,geometry,method,category:'Signature Estate',
 scale:'L69-B metres, 2.5 mm body grid, 0.2 mm door grid',
 movement:'inherit source node and hinge',interaction:'preserve collision mesh',
 cost:'one batch per distinct finish per node',mobile:'glTF metallic-roughness',
 validation:'check exported PBR factors and walk every room',evidence:'estate'
}));
export const joinery={
 key:'pegged shoulder',definition:'A bearing plate spreads beam load across a post. A transverse metal pin restrains slip.',
 category:'village pergola',geometry:'180 mm square timber post, 220 mm beam',
 plate:[.25,.045,.23],pin:[.032,.032,.214],bevel:.006,
 method:'chamfered timber plate and bronze pin, shared material groups',
 movement:'fixed',interaction:'above head clearance, unchanged post footprint',
 cost:'40 triangles per joint, zero new batches on farm stand',mobile:'omit in far model',
 validation:'compare both LODs and interaction nodes',evidence:'village'
};
export const estateFinish = new Map(surfaces.map(s=>[s.source,s.key]));
export const estatePbr = Object.fromEntries(surfaces.map(s=>[s.key,{rough:s.rough,metal:s.metal}]));
