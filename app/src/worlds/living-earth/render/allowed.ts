/** Scripts may drive the picture only on this computer, with ?film=1 in the address. */
export const filmingAllowed=(l:Pick<Location,'hostname'|'search'>)=>(l.hostname==='localhost'||l.hostname==='127.0.0.1')&&new URLSearchParams(l.search).get('film')==='1';
