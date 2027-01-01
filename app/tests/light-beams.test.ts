import {readFileSync,readdirSync} from 'node:fs';
import {expect,it} from 'vitest';
/** At the edge of a shape a value can pass 1 by a hair; the power of a negative number is no number, and the glow step spreads it as black blocks. */
it('no light beam can turn the picture black',()=>{const at=new URL('../src/worlds/',import.meta.url),all=(readdirSync(at,{recursive:true}) as string[]).filter(f=>/\.tsx?$/.test(f));expect(all.filter(f=>/pow\(1\.-v[A-Z]\w*(\.[xy])?,/.test(readFileSync(new URL(f.replaceAll('\\','/'),at),'utf8')))).toEqual([])});
