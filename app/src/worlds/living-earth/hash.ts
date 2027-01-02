/** Repeatable noise, 0 to 1, for a pair of whole numbers and a seed. */
export function hash(a:number,b:number,c=0){let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(c|0,2147483647-1))|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
