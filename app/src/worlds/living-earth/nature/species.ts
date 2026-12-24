// The plants of Living Earth as data: how tall they grow, how they are built, and what each season does to them. Habits,
// bloom and dormancy follow the Ojai Valley Land Conservancy's Native Plant Guide (https://ovlc.org/native-plant-guide)
// unless `source` says otherwise. An illustration of species that grow around the Ojai Valley, not a survey of this land.
export const PLANTS=['oak','valley-oak','sycamore','cottonwood','willow','walnut','toyon','laurel','shrub','scrub-oak','ceanothus','sage','black-sage','buckwheat','encelia','monkeyflower','coyote','mulefat','mugwort','yucca','wildrye','needlegrass','rush','rock'] as const;
export type PlantKind=typeof PLANTS[number];
/** Position in PLANTS: the number the shaders know a kind by. */
export const SORT=Object.fromEntries(PLANTS.map((k,i)=>[k,i])) as Record<PlantKind,number>;
export const TREE_KINDS=['oak','valley-oak','sycamore','cottonwood','willow','walnut'] as const;
export type TreeKind=typeof TREE_KINDS[number];
export const isTree=(k:PlantKind):k is TreeKind=>(TREE_KINDS as readonly string[]).includes(k);
/** Height of a grown crown in units of `size`; brush is 1. */
export const topOf=(k:PlantKind)=>({oak:1,'valley-oak':1.12,sycamore:1.38,cottonwood:1.5,willow:1.08,walnut:1.12} as Partial<Record<PlantKind,number>>)[k]??1;
export const FORMS=['broad','tall','vase','mound','airy','tuft','stone'] as const;
/** Which far-off outline a plant has: a cell of the crown picture in flora.ts. */
export type Form=typeof FORMS[number];
/** One value for spring, summer, autumn and winter. */
export type Four<T>=readonly[T,T,T,T];
type RGB=readonly[number,number,number];
export type Species={name:string;latin:string;form:Form;/** Height drawn, metres. Trees are kept to young and middling sizes. */tall:readonly[number,number];/** Width over height. */wide:number;
 /** Leaf colour in shade and in light. */leaf:readonly[string,string];/** Season's change of leaf colour, multiplied in. */tint:Four<RGB>;/** Share of leaves held. */full:Four<number>;
 /** Flowers or fruit: how much shows and in what colour. */show?:{colour:Four<string>;much:Four<number>};fine?:boolean;note:string;source?:string};
const SAME:Four<RGB>=[[1,1,1],[1,1,1],[1,1,1],[1,1,1]],EVER:Four<number>=[1,1,1,1],one=(c:string):Four<string>=>[c,c,c,c];
/** Evergreen brush still dulls in a dry summer and freshens after rain. */
const DUSTY:Four<RGB>=[[.98,1.08,.88],[1.1,1,.82],[1.12,.98,.8],[.96,1.05,.92]];
export const SPECIES_OF:Record<PlantKind,Species>={
 oak:{name:'Coast live oak',latin:'Quercus agrifolia',form:'broad',tall:[4.2,9.2],wide:1.4,leaf:['#1a2a10','#5d7634'],tint:SAME,full:EVER,note:'Evergreen. Its shade, litter and acorns feed most of the woodland.'},
 'valley-oak':{name:'Valley oak',latin:'Quercus lobata',form:'broad',tall:[7.5,12.5],wide:1.25,leaf:['#2a3c17','#7d9445'],tint:[[.9,.95,.75],[1,1,.9],[1.65,1.1,.45],[1.6,1,.5]],full:[.9,1,.78,.04],note:'The large oak of deep valley soil. Bare in winter.'},
 sycamore:{name:'Western sycamore',latin:'Platanus racemosa',form:'tall',tall:[6,11],wide:.81,leaf:['#3a4b20','#86964a'],tint:[[.86,.9,.72],[.88,.9,.8],[1.6,.98,.42],[1.5,.95,.5]],full:[.88,1,.72,.1],note:'Marks water below the ground. Pale bark in patches; bare in winter.'},
 cottonwood:{name:'Fremont cottonwood',latin:'Populus fremontii',form:'tall',tall:[8,13],wide:.66,leaf:['#3b5423','#86a04f'],tint:[[.84,.9,.74],[.86,.9,.85],[1.75,1.08,.36],[1.8,1.2,.5]],full:[.9,1,.7,.06],note:'High water need. Turns yellow in autumn and drops its leaves.'},
 willow:{name:'Arroyo willow',latin:'Salix lasiolepis',form:'vase',tall:[3,6.2],wide:1.05,leaf:['#3b4d27','#93a566'],tint:[[.88,.94,.8],[1,1,.95],[1.5,1.25,.5],[1.3,1.1,.7]],full:[.95,1,.82,.12],note:'Holds stream banks together with a net of roots.',source:'Riparian willow is named in the Ventura River Watershed Management Plan'},
 walnut:{name:'California black walnut',latin:'Juglans californica',form:'vase',tall:[4,7.5],wide:1.15,leaf:['#33491c','#86a147'],tint:[[.9,.95,.72],[1,1,.9],[1.7,1.25,.4],[1.4,1.1,.6]],full:[.88,1,.62,.03],note:'Grows on canyon sides and near stream beds. Threatened where it lives, by loss of land.'},
 toyon:{name:'Toyon',latin:'Heteromeles arbutifolia',form:'mound',tall:[2.2,4],wide:.95,leaf:['#22330f','#66803a'],tint:SAME,full:EVER,show:{colour:['#f3efdf','#f7f3e6','#c9552f','#c22a1c'],much:[.1,.75,.5,1]},note:'White flowers in summer, red berries in winter that birds eat.'},
 laurel:{name:'Laurel sumac',latin:'Malosma laurina',form:'mound',tall:[2.2,3.8],wide:1.35,leaf:['#2e4018','#8aa055'],tint:[[1.12,1.02,.85],[1,1,.95],[1.1,.95,.85],[1,1,1]],full:EVER,show:{colour:one('#ece6cf'),much:[.5,.7,.1,0]},note:'Leaves fold along the middle and stay green through dry summers.'},
 shrub:{name:'Chamise',latin:'Adenostoma fasciculatum',form:'mound',tall:[1,2.3],wide:1.2,leaf:['#2f3a1c','#79854a'],tint:DUSTY,full:EVER,fine:true,show:{colour:['#f0ead2','#e9dfc0','#a8653a','#8a5a3a'],much:[.55,.7,.5,.18]},note:'The commonest shrub of hot chaparral slopes. Needle-like leaves lose little water.',source:'Common knowledge of California chaparral; not in the guide'},
 'scrub-oak':{name:'Scrub oak',latin:'Quercus berberidifolia',form:'mound',tall:[1.4,2.8],wide:1.1,leaf:['#283513','#6f8040'],tint:DUSTY,full:EVER,note:'A small evergreen oak of chaparral that sprouts again after fire.'},
 ceanothus:{name:'Bigpod ceanothus',latin:'Ceanothus megacarpus',form:'mound',tall:[1.6,3],wide:1,leaf:['#243512','#667c38'],tint:DUSTY,full:EVER,show:{colour:one('#e6e2f2'),much:[.6,0,0,1]},note:'White to lavender flowers from winter into spring. Needs no summer water.'},
 sage:{name:'California sagebrush',latin:'Artemisia californica',form:'airy',tall:[.7,1.35],wide:1.25,leaf:['#4d5940','#a6b290'],tint:[[.94,1.06,.86],[1.18,1.02,.82],[1.22,1,.78],[.95,1.05,.9]],full:[1,.72,.62,.95],fine:true,note:'Sheds part of its leaves in summer to save water.'},
 'black-sage':{name:'Black sage',latin:'Salvia mellifera',form:'mound',tall:[.9,1.4],wide:1.25,leaf:['#394a28','#8c9c5f'],tint:DUSTY,full:[1,.75,.65,.95],show:{colour:one('#b7a5d6'),much:[1,.35,0,.3]},note:'One of the main nectar plants of the coast ranges.'},
 buckwheat:{name:'California buckwheat',latin:'Eriogonum fasciculatum',form:'airy',tall:[.6,1.1],wide:1.35,leaf:['#4a5630','#8f9a62'],tint:DUSTY,full:[1,.9,.8,.95],fine:true,show:{colour:['#f1e3dc','#f3e6df','#a4552f','#8a4a2e'],much:[.55,1,.95,.4]},note:'White flowers that turn rust brown in autumn and feed insects for months.'},
 encelia:{name:'Bush sunflower',latin:'Encelia californica',form:'mound',tall:[.7,1.15],wide:1.35,leaf:['#3f5522','#93a953'],tint:[[.95,1.1,.85],[1.4,1.1,.7],[1.45,1.05,.7],[.95,1.08,.85]],full:[1,.42,.3,.9],show:{colour:one('#f2c22e'),much:[1,.12,0,.6]},note:'Yellow flowers in winter and spring; rests through the dry months.'},
 monkeyflower:{name:'Sticky monkeyflower',latin:'Diplacus longiflorus',form:'airy',tall:[.6,1.05],wide:1.2,leaf:['#31491f','#7f9a4c'],tint:[[.95,1.1,.85],[1.25,1.05,.75],[1.3,1.02,.72],[.95,1.05,.9]],full:[1,.6,.5,.9],show:{colour:one('#f0a04b'),much:[1,.3,0,0]},note:'Orange flowers in spring, visited by hummingbirds and bees.'},
 coyote:{name:'Coyote brush',latin:'Baccharis pilularis',form:'mound',tall:[1,1.9],wide:1.2,leaf:['#334920','#84a052'],tint:SAME,full:EVER,show:{colour:one('#eee9d0'),much:[0,0,.8,.55]},note:'Quick to return to open ground. Flowers when little else does, in autumn.'},
 mulefat:{name:'Mulefat',latin:'Baccharis salicifolia',form:'airy',tall:[1.5,2.7],wide:.85,leaf:['#3a5122','#8caa58'],tint:SAME,full:[1,.95,.85,.9],show:{colour:one('#ece5d4'),much:[.6,.4,.3,.25]},note:'Lines stream beds and flowers all year.'},
 mugwort:{name:'Mugwort',latin:'Artemisia douglasiana',form:'tuft',tall:[.7,1.3],wide:.9,leaf:['#3e5427','#92a56c'],tint:[[.95,1.1,.85],[1,1,.95],[1.25,1.05,.75],[1.3,1,.75]],full:[1,1,.7,.25],note:'Damp shade beside streams. Dies back in winter.'},
 yucca:{name:'Chaparral yucca',latin:'Hesperoyucca whipplei',form:'tuft',tall:[.6,.85],wide:1.35,leaf:['#5b6a4a','#a9b594'],tint:SAME,full:EVER,show:{colour:one('#efe8cf'),much:[.3,1,.25,0]},note:'A rosette of stiff leaves. One tall flower stalk, after many years, in summer.'},
 wildrye:{name:'Giant wild rye',latin:'Elymus condensatus',form:'tuft',tall:[1,1.7],wide:.8,leaf:['#4c6229','#a3b25f'],tint:[[.95,1.08,.8],[1.45,1.15,.7],[1.5,1.12,.68],[1,1.05,.8]],full:EVER,note:'A tall bunch grass whose roots hold banks and slopes.'},
 needlegrass:{name:'Purple needlegrass',latin:'Stipa pulchra',form:'tuft',tall:[.4,.75],wide:1,leaf:['#5c6b30','#a9b061'],tint:[[.95,1.05,.8],[1.6,1.2,.7],[1.6,1.15,.65],[.95,1.08,.75]],full:EVER,show:{colour:['#9a6f8c','#c9ad7c','#c9ad7c','#c9ad7c'],much:[.9,.5,.2,0]},note:'The state grass of California. It can live a century or more.'},
 rush:{name:'Basket rush',latin:'Juncus textilis',form:'tuft',tall:[.8,1.5],wide:.7,leaf:['#32501f','#7fa04a'],tint:SAME,full:EVER,note:'Evergreen stems at the water’s edge.'},
 rock:{name:'Sandstone',latin:'',form:'stone',tall:[.4,1.6],wide:1.2,leaf:['#716b5e','#b3ab98'],tint:SAME,full:EVER,note:'The Ojai soils weather from sandstone (USDA soil series).'},
};
