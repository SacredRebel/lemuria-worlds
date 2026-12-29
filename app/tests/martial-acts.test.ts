import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {describe, expect, it} from 'vitest';
import {ACTS} from '../src/avatar-pack/acts';
import {MARTIAL} from '../src/avatar-pack/acts-martial';

describe('practice moves for the classes', () => {
  it('each has its built move file', () => {
    const dir = fileURLToPath(new URL('../../assets/source/moves-2026-12-28/acts/', import.meta.url));
    expect(MARTIAL.filter((a) => a.file && !existsSync(`${dir}${a.file}.move`)).map((a) => a.id)).toEqual([]);
  });
  it('no two activities share a name in the list', () => {
    expect(ACTS.map((a) => a.id).filter((id, i, all) => all.indexOf(id) !== i)).toEqual([]);
  });
});
