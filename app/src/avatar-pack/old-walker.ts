// Every world walks with the movement kit (src/movement). `?walker=old` in the address brings back the walkers of before, to compare.
let old:boolean|undefined;
export const oldWalker=()=>old??=typeof location!=='undefined'&&new URLSearchParams(location.search).get('walker')==='old';
