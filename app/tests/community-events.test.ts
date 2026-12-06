import {describe, expect, it} from 'vitest';

const now = Date.parse('2026-12-05T12:00:00Z');
const ev = (o: Record<string, unknown> = {}) => ({id: 'e1', title: 'Circle', status: 'published', startsAt: '2026-12-10T18:00:00Z',
  endsAt: '2026-12-10T19:00:00Z', format: 'in_world', url: null, ...o});
const parse = async (rows: unknown[]) => (await import('../src/plugs/community-card')).parsePublishedEvents(rows, now);

describe('community events parser: strict contract (issue #18)', () => {
  it('keeps a valid event and its matching link', async () => {
    expect(await parse([ev({url: '/events/e1'})])).toEqual([expect.objectContaining({id: 'e1', url: '/events/e1'})]);
  });
  it('drops zero-length events', async () => {
    expect(await parse([ev({endsAt: '2026-12-10T18:00:00Z'})])).toEqual([]);
  });
  it('drops malformed ids', async () => {
    expect(await parse([ev({id: ''}), ev({id: 'a b'}), ev({id: 'x'.repeat(65)}), ev({id: 7}), ev({id: '../e'})])).toEqual([]);
  });
  it('drops every copy of a duplicated id', async () => {
    expect((await parse([ev(), ev({title: 'Other'}), ev({id: 'e2'})])).map(e => e.id)).toEqual(['e2']);
  });
  it('drops a link that names another event', async () => {
    expect((await parse([ev({url: '/events/e2'})]))[0].url).toBeNull();
  });
  it('refuses timestamps without a time zone', async () => {
    expect(await parse([ev({startsAt: '2026-12-10T18:00:00', endsAt: '2026-12-10T19:00:00'})])).toEqual([]);
    expect(await parse([ev({startsAt: '2026-12-10', endsAt: '2026-12-11'})])).toEqual([]);
    expect(await parse([ev({startsAt: '2026-12-10T18:00:00+00:00', endsAt: '2026-12-10T19:00:00.123456+00:00'})])).toHaveLength(1);
  });
  it('refuses impossible calendar times instead of rolling them over', async () => {
    for (const startsAt of ['2026-12-31T24:00:00Z', '2026-12-10T18:60:00Z', '2026-13-01T18:00:00Z', '2026-12-00T18:00:00Z'])
      expect(await parse([ev({startsAt})])).toEqual([]);
    expect(await parse([ev({startsAt: '2027-02-29T18:00:00Z', endsAt: '2027-03-01T19:00:00Z'})])).toEqual([]);
    expect(await parse([ev({startsAt: '2026-12-10T18:00:00Z', endsAt: '2026-12-31T25:00:00Z'})])).toEqual([]);
    expect(await parse([ev({startsAt: '2026-12-10T18:00:00+16:00'})])).toEqual([]);
    expect(await parse([ev({startsAt: '2028-02-29T18:00:00Z', endsAt: '2028-02-29T19:00:00Z'})])).toHaveLength(1);
    expect(await parse([ev({startsAt: '2026-12-10T18:00:00-08:00', endsAt: '2026-12-10T19:00:00-0800'})])).toHaveLength(1);
  });
  it('orders tied starts by id, and keeps microsecond order', async () => {
    const rows = await parse([ev({id: 'b'}), ev({id: 'a'}), ev({id: 'c', startsAt: '2026-12-10T17:59:59.999002Z'}),
      ev({id: 'd', startsAt: '2026-12-10T17:59:59.999001Z'})]);
    expect(rows.map(r => r.id)).toEqual(['d', 'c', 'a', 'b']);
  });
});

describe('community events parser: Unicode limits match PostgreSQL char_length (issue #18)', () => {
  it('keeps a 140-emoji title and a 400-emoji summary whole', async () => {
    const [e] = await parse([ev({title: '🌱'.repeat(140), summary: '🌱'.repeat(400), locationLabel: '🌱'.repeat(80)})]);
    expect([...e.title]).toHaveLength(140);
    expect([...e.summary]).toHaveLength(400);
    expect([...e.locationLabel]).toHaveLength(80);
  });
  it('never splits a surrogate pair: 139 letters + one emoji stays intact', async () => {
    const [e] = await parse([ev({title: 'A'.repeat(139) + '🌱'})]);
    expect(e.title.endsWith('🌱')).toBe(true);
    expect(/[\uD800-\uDBFF]$/.test(e.title)).toBe(false);
  });
  it('rejects over-limit or broken text instead of truncating it', async () => {
    expect(await parse([ev({title: '🌱'.repeat(141)})])).toEqual([]);
    expect(await parse([ev({summary: 'x'.repeat(401)})])).toEqual([]);
    expect(await parse([ev({title: 'Half \uD83C'})])).toEqual([]);
    expect(await parse([ev({title: '\uDF31 stray'})])).toEqual([]);
  });
  it('still passes the ASCII 140-character control', async () => {
    expect((await parse([ev({title: 'A'.repeat(140)})]))[0].title).toHaveLength(140);
  });
});
