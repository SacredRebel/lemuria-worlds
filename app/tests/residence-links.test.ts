import {describe, expect, it} from 'vitest';
import {readFileSync} from 'node:fs';
import {PLAYGROUND_RESIDENCE_ALIASES, RESIDENCE_SHORT_IDS, resolveResidence, residencePath, shortResidenceId} from '../src/worlds/residences/residence-links';

// The ten canonical ids, read from the generator that writes the manifest, so links and models cannot drift apart.
const generator = readFileSync(new URL('../scripts/assets/residence-family-generator.mjs', import.meta.url), 'utf8');
const ids = [...generator.matchAll(/\{id: '(residence-\d+-[a-z-]+)'/g)].map((m) => m[1]);

describe('residence deep links', () => {
  it('covers exactly the ten generated residences', () => {
    expect(ids).toHaveLength(10);
    expect(ids.map(shortResidenceId)).toEqual([...RESIDENCE_SHORT_IDS]);
  });
  it('resolves every canonical, full, numbered and mixed-case form', () => {
    ids.forEach((id, i) => {
      const short = shortResidenceId(id), num = String(i + 1).padStart(2, '0');
      for (const raw of [short, id, num, String(i + 1), short.toUpperCase(), ' ' + short + ' ']) expect(resolveResidence(raw, ids)).toBe(short);
      expect(residencePath(short)).toBe('/worlds/residences?residence=' + short);
    });
  });
  it('opens all ten Playground template slugs (playground-app #104 mapping)', () => {
    const playground = ['oak-court', 'long-bench', 'twin-pavilions', 'hillside-terraces', 'butterfly-ridge', 'stone-tower', 'l-house-pergola', 'cloister', 'earth-sheltered', 'timber-loft'];
    expect(playground.map((slug) => resolveResidence(slug, ids))).toEqual(ids.map(shortResidenceId));
    for (const id of Object.values(PLAYGROUND_RESIDENCE_ALIASES)) expect(ids.includes(id)).toBe(true);
  });
  it('rejects unknown, empty, oversized and unsafe values', () => {
    for (const raw of [null, '', 'oak', '11', '0', 'residence-11-x', '../oak-court', 'oak-court?x=1', 'a'.repeat(65), '<script>']) expect(resolveResidence(raw, ids)).toBeNull();
  });
});
