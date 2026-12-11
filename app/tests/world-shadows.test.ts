import {describe,expect,it} from 'vitest';
import {shadowRole} from '../src/worlds/seven-worlds/world-shadows';

describe('world sun shadows', () => {
  it('ground and water receive shadows without casting them', () => {
    for (const name of ['Meadow grass', 'Terrain', 'Garden soil', 'Pool water']) expect(shadowRole(name)).toEqual({cast: false, receive: true});
  });
  it('architecture, trees, people and unnamed craft details cast shadows', () => {
    for (const name of ['Limestone', 'Cedar roof', 'Foliage', 'Bronze', '']) expect(shadowRole(name).cast).toBe(true);
  });
});
