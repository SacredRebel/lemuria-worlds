import type {Portal} from '../worlds/future-earth/global-world';
/** The four gates of the Sanctuary courtyard. */
export const portalDestinations:Portal[]=[
 {id:'living-gardens',title:'Living gardens',category:'soil',description:'Learn about soil restoration and regenerative food systems.',x:-5,z:-4,missionIds:['soil-01']},
 {id:'water-temple',title:'Water sanctuary',category:'water',description:'Observe watersheds and protect the living water cycle.',x:5,z:-4,missionIds:['water-01']},
 {id:'wisdom-temple',title:'House of wisdom',category:'education',description:'Share knowledge and accessible regenerative learning.',x:-5,z:4,missionIds:['education-03']},
 {id:'community-circle',title:'Community circle',category:'community',description:'Meet travelers and find consented ways to support communities.',x:5,z:4,missionIds:['community-04']},
];
