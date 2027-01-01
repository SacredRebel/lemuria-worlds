import {readdirSync,readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
const src=new URL('../src/',import.meta.url);
/** At the edge of a shape a value can pass 1 by a hair; the power of a negative number is no number, and the glow step spreads it as black blocks. */
it('no light beam can turn the picture black',()=>{const all=(readdirSync(src,{recursive:true}) as string[]).filter(f=>/\.(tsx?|mjs)$/.test(f));
 expect(all.length).toBeGreaterThan(300);expect(all.filter(f=>/pow\(1\.-v[A-Z]\w*(\.[xy])?,/.test(readFileSync(new URL(f.replaceAll('\\','/'),src),'utf8')))).toEqual([])});
