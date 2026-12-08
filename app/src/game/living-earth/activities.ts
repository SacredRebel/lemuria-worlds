// Living Earth (V17): the six design activities and their elements.
// Every land is generated from a seed: replaying a seed rebuilds it exactly, a new seed gives a new land.
// Conceptual practice only — not a survey, engineering design, permit or verified contribution.
import {cellsWith, count, kinds, missingLink, n4, n8, rng, simulateFlow, xy, type Base, type Board, type Cell} from './grid';
import {result, spent, type DesignActivity, type Item} from './design';

export const catalog: Record<string, Item> = {
  grass: {id: 'grass', label: 'Native grass', glyph: '🌾', cost: 1, tags: ['living'], soak: 1, note: 'Deep roots hold soil and let rain soak in.'},
  swale: {id: 'swale', label: 'Swale', glyph: '〰️', cost: 2, tags: ['water'], soak: 3, note: 'A shallow ditch on contour that spreads water so it can sink.'},
  raingarden: {id: 'raingarden', label: 'Rain garden', glyph: '🌧️', cost: 3, tags: ['water', 'living'], soak: 5, note: 'A planted hollow that catches runoff on low ground.',
    needs: (b, i) => (xy(b, i).y >= b.h - 3 ? null : 'Rain gardens belong on low ground, near the bottom of the slope.')},
  tree: {id: 'tree', label: 'Native tree', glyph: '🌳', cost: 2, tags: ['living', 'shelter'], soak: 2, note: 'Canopy and leaf litter slow rain before it reaches the ground.'},

  wildflowers: {id: 'wildflowers', label: 'Wildflowers', glyph: '🌼', cost: 1, tags: ['living'], note: 'Nectar for pollinators through the seasons.'},
  shrub: {id: 'shrub', label: 'Native shrub', glyph: '🌲', cost: 2, tags: ['living', 'shelter'], note: 'Cover and berries for birds and small animals.'},
  logs: {id: 'logs', label: 'Log pile', glyph: '🪵', cost: 1, tags: ['shelter'], note: 'Decaying wood shelters beetles, fungi and frogs.'},
  pond: {id: 'pond', label: 'Wildlife pond', glyph: '💧', cost: 3, max: 1, tags: ['water', 'living'], note: 'Still water draws insects, birds and amphibians.'},
  nestbox: {id: 'nestbox', label: 'Nest box', glyph: '🐦', cost: 1, tags: ['shelter'], note: 'A safe place to raise young.',
    needs: (b, i) => (n8(b, i).some(j => ['shrub', 'oak', 'tree', 'shadetree'].includes(b.cells[j].item ?? '')) ? null : 'A nest box needs a shrub or tree right beside it.')},

  canopy: {id: 'canopy', label: 'Nut tree (canopy)', glyph: '🌰', cost: 3, max: 2, tags: ['food', 'living', 'shelter'], note: 'The tallest layer: shade, nuts and leaf litter.'},
  fruit: {id: 'fruit', label: 'Fruit tree', glyph: '🍎', cost: 2, tags: ['food', 'living'], note: 'The low tree layer under and between the canopy.'},
  fixer: {id: 'fixer', label: 'Nitrogen fixer', glyph: '☘️', cost: 1, tags: ['living'], note: 'Partners with soil bacteria to feed its neighbours.'},
  berry: {id: 'berry', label: 'Berry shrub', glyph: '🍓', cost: 1, tags: ['food', 'living'], note: 'The shrub layer: fruit at hand height.'},
  herb: {id: 'herb', label: 'Herbs', glyph: '🌿', cost: 1, tags: ['food', 'living'], note: 'Aromatic herbs draw helpful insects.'},
  groundcover: {id: 'groundcover', label: 'Groundcover', glyph: '🍀', cost: 1, tags: ['living'], note: 'A living mulch that keeps soil cool and moist.'},
  root: {id: 'root', label: 'Root crops', glyph: '🥕', cost: 1, tags: ['food'], note: 'The underground layer.'},
  vine: {id: 'vine', label: 'Climbing vine', glyph: '🍇', cost: 1, tags: ['food', 'living'], note: 'The vertical layer, climbing a tree.',
    needs: (b, i) => (n4(b, i).some(j => ['canopy', 'fruit'].includes(b.cells[j].item ?? '')) ? null : 'A vine needs a tree right beside it to climb.')},

  home: {id: 'home', label: 'Small home', glyph: '🏡', cost: 4, max: 1, tags: ['shelter', 'rest'], note: 'A compact home: less to heat, cool and build.'},
  shadetree: {id: 'shadetree', label: 'Shade tree', glyph: '🌳', cost: 2, tags: ['living', 'shelter', 'rest'], note: 'Leafy shade in summer, light through bare branches in winter.'},
  raintank: {id: 'raintank', label: 'Rain tank', glyph: '🛢️', cost: 1, tags: ['water'], note: 'Stores roof water for the garden.',
    needs: (b, i) => (n4(b, i).some(j => b.cells[j].item === 'home') ? null : 'A rain tank sits right beside the home, under the roof.')},
  solar: {id: 'solar', label: 'Solar panels', glyph: '☀️', cost: 1, tags: ['energy'], note: 'Power from sunlight.',
    needs: (b, i) => (n4(b, i).some(j => b.cells[j].item === 'home') ? null : 'Solar panels go right beside the home.')},
  garden: {id: 'garden', label: 'Kitchen garden', glyph: '🥬', cost: 1, tags: ['food', 'living'], note: 'Food a few steps from the door.'},
  compost: {id: 'compost', label: 'Compost', glyph: '♻️', cost: 1, tags: ['living'], note: 'Kitchen scraps back into soil.'},
  path: {id: 'path', label: 'Level path', glyph: '▫️', cost: 1, tags: ['access'], note: 'Firm, level and step-free.'},

  bench: {id: 'bench', label: 'Bench', glyph: '🪑', cost: 1, tags: ['rest', 'gathering'], note: 'A place to sit together.'},
  fountain: {id: 'fountain', label: 'Drinking fountain', glyph: '⛲', cost: 2, max: 1, tags: ['water', 'gathering'], note: 'Water for everyone who gathers.'},
  flowerbed: {id: 'flowerbed', label: 'Flower bed', glyph: '🌷', cost: 1, tags: ['living'], note: 'Colour and pollinators by the seats.'},

  rubble: {id: 'rubble', label: 'Rubble', glyph: '🧱', cost: 0, tags: [], note: 'Broken stone left from neglect. Clear it to make room.'},
  oak: {id: 'oak', label: 'Old oak', glyph: '🌳', cost: 0, tags: ['living', 'shelter'], note: 'An old tree that was here long before you. It stays.'},
};

const cell = (base: Base, elev = 1, item: string | null = null, fixed = false): Cell => ({base, elev, item, fixed});
const W = 6, H = 6;
const pick = (r: () => number, from: number[], n: number) => {
  const pool = [...from], out: number[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
};
const all = (b: Board, f: (c: Cell, i: number) => boolean) => b.cells.flatMap((c, i) => (f(c, i) ? [i] : []));

// ── 2. Explore a watershed ────────────────────────────────────────────────────────────────────
export const WATERSHED_RAIN = 1;
export const soakOf = (c: Cell) => (c.item ? catalog[c.item]?.soak ?? 0 : 0);
export const flowOf = (b: Board) => simulateFlow(b, soakOf, WATERSHED_RAIN);
export const ERODES_AT = 4;
export const eroding = (b: Board) => {
  const f = flowOf(b);
  return all(b, (c, i) => c.base === 'soil' && !c.item && f.passing[i] >= ERODES_AT);
};

const watershed: DesignActivity = {
  id: 'watershed', title: 'Read the watershed', theme: 'Water movement', minutes: '5–10 min',
  brief: () => 'Rain is coming to a bare hillside above a creek. Watch where the water runs, then slow it, spread it and let it sink in.',
  missionId: 'water-01', missionTitle: 'Observe your watershed',
  w: W, h: H, budget: 16, palette: ['grass', 'swale', 'raingarden', 'tree'],
  generate: seed => {
    const r = rng(seed);
    // A hillside falling to the creek, folded into a shallow valley the water gathers in.
    const valley = 1 + Math.floor(r() * (W - 2));
    const cells: Cell[] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++)
      cells.push(y === H - 1 ? cell('creek', 0, null, true) : cell('soil', (H - 1 - y) * 10 + Math.abs(x - valley) * 11 + Math.floor(r() * 4)));
    const b = {w: W, h: H, cells};
    for (const i of pick(r, all(b, (_, i) => xy(b, i).y < H - 2), 3)) b.cells[i] = {...b.cells[i], base: 'rock'};
    return b;
  },
  objectives: [
    {id: 'trace', label: 'Trace the water', action: 'observe', hint: 'Switch to Look and tap any cell to see which way its water runs.',
      check: (_b, c) => result(c.flags.has('observed') ? 0 : 1, c.flags.has('observed') ? 'You followed the water downhill.' : 'Look closely at the land first.')},
    {id: 'hold', label: 'Stop the soil washing away', hint: 'Cover every bare cell where 4 or more units run through. Grass is enough.',
      check: b => { const e = eroding(b).length; return result(e, e ? e + ' bare cell' + (e > 1 ? 's are' : ' is') + ' washing away.' : 'No bare soil is washing away.'); }},
    {id: 'slow', label: 'Halve the water reaching the creek', hint: 'Rain gardens and swales soak up the most. Put them where the arrows gather.',
      check: b => { const f = flowOf(b), goal = Math.floor(f.rain / 2); return result(f.runoff - goal, f.runoff + ' of ' + f.rain + ' units reach the creek (goal: ' + goal + ' or fewer).'); }},
  ],
  mastery: {label: 'Mastery: only a quarter of the rain or less reaches the creek', check: b => { const f = flowOf(b); return f.runoff <= Math.floor(f.rain / 4); }},
  discoveries: [
    {card: 'contour', check: b => all(b, (c, i) => c.item === 'swale' && xy(b, i).x + 1 < b.w && b.cells[i + 1].item === 'swale').length > 0},
    {card: 'slow-spread-sink', check: b => all(b, (c, i) => c.item === 'swale' && i + b.w < b.cells.length && b.cells[i + b.w].item === 'raingarden').length > 0},
  ],
  landmark: {id: 'hidden-spring', label: 'a hidden spring', clue: 'A spring is hidden somewhere on this hillside. Look closely, or plant beside it.'},
  readouts: b => { const f = flowOf(b), e = eroding(b).length; return ['Water reaching the creek: ' + f.runoff + ' of ' + f.rain, 'Soaked into the land: ' + f.retained, 'Bare cells washing away: ' + e]; },
};

// ── 4. Design a small regenerative habitat ─────────────────────────────────────────────────────
const vegetated = ['wildflowers', 'shrub', 'oak'];
const habitatKinds = ['wildflowers', 'shrub', 'logs', 'pond', 'nestbox'];
const corridor = (b: Board) => missingLink(b, all(b, (_, i) => xy(b, i).x === 0), new Set(all(b, (_, i) => xy(b, i).x === b.w - 1)),
  c => vegetated.includes(c.item ?? ''), c => c.base === 'soil' && !c.item);

const habitat: DesignActivity = {
  id: 'habitat', title: 'Grow a small habitat', theme: 'Regenerative habitat', minutes: '8–12 min',
  brief: () => 'A mown meadow with two old oaks. Give wildlife water, shelter and a green corridor to move through.',
  missionId: 'biodiversity-01', missionTitle: 'Record native species',
  w: W, h: H, budget: 14, palette: ['wildflowers', 'shrub', 'logs', 'pond', 'nestbox'],
  generate: seed => {
    const r = rng(seed);
    const b: Board = {w: W, h: H, cells: Array.from({length: W * H}, () => cell('soil'))};
    for (const i of pick(r, all(b, (_, i) => { const {x} = xy(b, i); return x > 0 && x < W - 1; }), 2)) b.cells[i] = cell('soil', 1, 'oak', true);
    return b;
  },
  objectives: [
    {id: 'variety', label: 'Four kinds of habitat', hint: 'Mix flowers, shrubs, logs, water and nest boxes.',
      check: b => { const k = kinds(b, habitatKinds); return result(4 - k, k + ' of 4 kinds placed.'); }},
    {id: 'water', label: 'Add still water', hint: 'A wildlife pond brings the meadow to life.',
      check: b => result(count(b, ['pond']) ? 0 : 1, count(b, ['pond']) ? 'The pond is in.' : 'No water yet.')},
    {id: 'corridor', label: 'Join a green corridor edge to edge', hint: 'Link the left edge to the right edge with flowers, shrubs or the oaks.',
      check: b => { const m = corridor(b); return result(m, m ? m + ' more planted cell' + (m > 1 ? 's' : '') + ' to join both edges.' : 'Wildlife can cross the whole meadow.'); }},
    {id: 'shelter', label: 'Shelter: a log pile and a nest box', hint: 'Nest boxes go beside a shrub or an oak.',
      check: b => { const d = (count(b, ['logs']) ? 0 : 1) + (count(b, ['nestbox']) ? 0 : 1); return result(d, d ? d + ' shelter still to add.' : 'Shelter for creatures large and small.'); }},
  ],
  mastery: {label: 'Mastery: leave at least half the meadow wild (unplanted)', check: b => all(b, c => !c.item).length >= (b.w * b.h) / 2},
  discoveries: [
    {card: 'amphibian-refuge', check: b => cellsWith(b, ['logs']).some(i => n4(b, i).some(j => b.cells[j].item === 'pond'))},
    {card: 'hedgerow', check: b => cellsWith(b, ['shrub']).some(i => { const {x, y} = xy(b, i);
      const is = (dx: number, dy: number) => { const xx = x + dx, yy = y + dy; return xx >= 0 && yy >= 0 && xx < b.w && yy < b.h && b.cells[yy * b.w + xx].item === 'shrub'; };
      return (is(1, 0) && is(2, 0)) || (is(0, 1) && is(0, 2)); })},
  ],
  landmark: {id: 'heron-stone', label: 'the heron stone', clue: 'An old carved stone lies somewhere in the grass. Look closely, or plant beside it.'},
  readouts: b => ['Kinds of habitat: ' + kinds(b, habitatKinds) + ' of 5', 'Wild, unplanted cells: ' + all(b, c => !c.item).length],
};

// ── 9. Develop a personal food forest ──────────────────────────────────────────────────────────
const layers = ['canopy', 'fruit', 'berry', 'herb', 'groundcover', 'root', 'vine'];
const cover = ['herb', 'groundcover', 'root'];
export const SOIL_COVER = 8;
const unpartnered = (b: Board) => cellsWith(b, ['canopy', 'fruit']).filter(i => !n8(b, i).some(j => b.cells[j].item === 'fixer'));
const crowded = (b: Board) => cellsWith(b, ['canopy']).filter(i => n8(b, i).some(j => j > i && b.cells[j].item === 'canopy')).length;

const foodForest: DesignActivity = {
  id: 'food-forest', title: 'Plant your food forest', theme: 'Food forest', minutes: '10–15 min',
  brief: seed => ['A sunny back plot, ready for a forest garden that feeds you for decades.', 'A gentle slope by the village, waiting for layers of food.', 'An old lawn you are turning into a forest you can eat from.'][seed % 3],
  missionId: 'soil-01', missionTitle: 'Document a soil baseline',
  w: W, h: H, budget: 20, palette: ['canopy', 'fruit', 'fixer', 'berry', 'herb', 'groundcover', 'root', 'vine'],
  generate: seed => {
    const r = rng(seed);
    const b: Board = {w: W, h: H, cells: Array.from({length: W * H}, () => cell('soil'))};
    for (const i of pick(r, all(b, (_, i) => { const {x, y} = xy(b, i); return x === 0 || y === 0 || x === W - 1 || y === H - 1; }), 2)) b.cells[i] = cell('rock');
    return b;
  },
  objectives: [
    {id: 'layers', label: 'All seven layers', hint: 'Canopy, fruit tree, berry shrub, herbs, groundcover, roots and a vine on a tree.',
      check: b => { const k = kinds(b, layers); return result(7 - k, k + ' of 7 layers growing.'); }},
    {id: 'partners', label: 'A nitrogen fixer beside every tree', hint: 'Put a nitrogen fixer in one of the eight cells around each tree.',
      check: b => { const n = unpartnered(b).length; return result(n, n ? n + ' tree' + (n > 1 ? 's need' : ' needs') + ' a partner.' : 'Every tree has a partner feeding its soil.'); }},
    {id: 'room', label: 'Room for the canopy', hint: 'Keep nut trees from touching each other, even corner to corner.',
      check: b => { const n = crowded(b); return result(n, n ? 'Two nut trees are crowding each other.' : 'Each canopy tree has room to spread.'); }},
    {id: 'soil', label: 'Cover the soil (' + SOIL_COVER + ' cells)', hint: 'Herbs, groundcover and root crops all keep the soil alive.',
      check: b => { const n = count(b, cover); return result(SOIL_COVER - n, n + ' of ' + SOIL_COVER + ' cells of living soil.'); }},
    {id: 'name', label: 'Name your food forest', action: 'title', hint: 'Give your forest a name of your own.',
      check: (_b, c) => result(c.title ? 0 : 1, c.title ? '“' + c.title + '”' : 'Not named yet.')},
  ],
  mastery: {label: 'Mastery: a full guild — a fruit tree with a fixer, berry, herbs, groundcover and a vine around it', check: b =>
    cellsWith(b, ['fruit']).some(i => ['fixer', 'berry', 'herb', 'groundcover', 'vine'].every(k => n8(b, i).some(j => b.cells[j].item === k)))},
  discoveries: [
    {card: 'guild', check: b => cellsWith(b, ['fruit']).some(i => ['fixer', 'herb'].every(k => n8(b, i).some(j => b.cells[j].item === k)))},
    {card: 'living-mulch', check: b => count(b, cover) >= SOIL_COVER},
  ],
  landmark: {id: 'seed-keeper', label: 'the seed keeper’s jar', clue: 'Someone buried a jar of old seeds here. Look closely, or plant beside it.'},
  readouts: b => ['Layers: ' + kinds(b, layers) + ' of 7', 'Living soil: ' + count(b, cover) + ' cells'],
};

// ── 6. Assemble a conceptual sustainable home ──────────────────────────────────────────────────
const homeAt = (b: Board) => cellsWith(b, ['home'])[0] ?? -1;
const beside = (b: Board, i: number, id: string) => i >= 0 && n4(b, i).some(j => b.cells[j].item === id);
const offset = (b: Board, i: number, dx: number, dy: number) => { if (i < 0) return -1; const {x, y} = xy(b, i), xx = x + dx, yy = y + dy; return xx < 0 || yy < 0 || xx >= b.w || yy >= b.h ? -1 : yy * b.w + xx; };

const home: DesignActivity = {
  id: 'home', title: 'Assemble a sustainable home', theme: 'Sustainable home (concept)', minutes: '8–12 min',
  brief: () => 'A small plot between the road and a seasonal flood zone. Winter sun comes from the south (bottom); hot afternoon sun from the west (left).',
  missionId: 'land-13', missionTitle: 'Compare passive design strategies',
  w: W, h: H, budget: 14, palette: ['home', 'shadetree', 'solar', 'raintank', 'garden', 'compost', 'path'],
  generate: seed => {
    const r = rng(seed);
    const cells: Cell[] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cells.push(y === 0 ? cell('road', 2, null, true) : y === H - 1 ? cell('flood', 0) : cell('soil', 1));
    const b = {w: W, h: H, cells};
    for (const i of pick(r, all(b, (_, i) => xy(b, i).y === H - 2), 2)) b.cells[i] = cell('flood', 0);
    return b;
  },
  objectives: [
    {id: 'site', label: 'Place the home on safe ground', hint: 'Anywhere above the flood zone, with room on every side.',
      check: b => result(homeAt(b) >= 0 ? 0 : 1, homeAt(b) >= 0 ? 'The home is above the flood zone.' : 'No home yet.')},
    {id: 'cool', label: 'Shade the hot west wall', hint: 'A shade tree directly to the left (west) of the home.',
      check: b => { const w = offset(b, homeAt(b), -1, 0); const ok = w >= 0 && b.cells[w].item === 'shadetree'; return result(ok ? 0 : 1, ok ? 'Afternoon sun is shaded.' : 'The west wall bakes in summer.'); }},
    {id: 'sun', label: 'Catch the winter sun', hint: 'Solar panels directly below (south of) the home.',
      check: b => { const s = offset(b, homeAt(b), 0, 1); const ok = s >= 0 && b.cells[s].item === 'solar'; return result(ok ? 0 : 1, ok ? 'Panels face the sun.' : 'No panels in the sun yet.'); }},
    {id: 'water', label: 'Close the water loop', hint: 'Rain tank beside the home, kitchen garden beside the tank.',
      check: b => { const tanks = cellsWith(b, ['raintank']); const d = (tanks.length ? 0 : 1) + (tanks.some(t => beside(b, t, 'garden')) ? 0 : 1); return result(d, d ? 'Roof water is not reaching the garden yet.' : 'Roof → tank → garden.'); }},
    {id: 'soil', label: 'Close the nutrient loop', hint: 'Compost right beside the kitchen garden.',
      check: b => { const ok = cellsWith(b, ['compost']).some(c => beside(b, c, 'garden')); return result(ok ? 0 : 1, ok ? 'Scraps → compost → garden.' : 'No compost beside the garden.'); }},
    {id: 'access', label: 'A level path to the road', hint: 'Join the home to the road with level path cells.',
      check: b => { const h = homeAt(b); if (h < 0) return result(1, 'Place the home first.');
        const m = missingLink(b, [h], new Set(all(b, c => c.base === 'road')), c => ['home', 'path'].includes(c.item ?? '') || c.base === 'road', c => c.base === 'soil' && !c.item);
        return result(m, m ? m + ' more path cell' + (m > 1 ? 's' : '') + ' to reach the road.' : 'Step-free from road to door.'); }},
  ],
  mastery: {label: 'Mastery: a light footprint — use 11 materials or fewer', check: b => spent(catalog, b) <= 11},
  discoveries: [
    {card: 'passive-cooling', check: b => { const w = offset(b, homeAt(b), -1, 0); return w >= 0 && b.cells[w].item === 'shadetree'; }},
    {card: 'closed-loop', check: b => cellsWith(b, ['raintank']).some(t => beside(b, homeAt(b), 'raintank') && n4(b, t).some(g => b.cells[g].item === 'garden' && beside(b, g, 'compost')))},
  ],
  landmark: {id: 'old-well', label: 'the old well', clue: 'An old capped well is hidden on this plot. Look closely, or build beside it.'},
  readouts: b => ['Materials used: ' + spent(catalog, b) + ' of 14', 'A concept for learning — not an engineered or permitted design.'],
};

// ── 5. Restore a village gathering space ───────────────────────────────────────────────────────
const entrance = (b: Board) => all(b, c => c.base === 'road');
const walk = (c: Cell) => c.item === 'path' || c.base === 'road';
const open = (c: Cell) => c.base === 'soil' && !c.item;
const linkTo = (b: Board, i: number) => missingLink(b, entrance(b), new Set(n4(b, i)), walk, open);
const shaded = (b: Board, i: number) => n8(b, i).some(j => b.cells[j].item === 'shadetree');
/** Cells reachable on foot (path, road or open soil) from the entrance if cell i were filled. */
const onFoot = (b: Board, i: number) => {
  const free = (j: number) => j !== i && (walk(b.cells[j]) || open(b.cells[j]));
  const seen = new Set(entrance(b)), queue = [...seen];
  while (queue.length) for (const j of n4(b, queue.shift()!)) if (!seen.has(j) && free(j)) { seen.add(j); queue.push(j); }
  return seen;
};
const keepWayThrough = (b: Board, i: number) => {
  if (n4(b, i).some(j => b.cells[j].base === 'road')) return 'Keep the entrance clear: only path goes right beside it.';
  const before = onFoot(b, -1), seen = onFoot(b, i);
  if (b.cells.some((c, j) => j !== i && open(c) && before.has(j) && !seen.has(j))) return 'That would wall off part of the circle. Leave a way through.';
  if (!n4(b, i).some(j => seen.has(j))) return 'Nobody could walk up to it there.';
  return null;
};

const gathering: DesignActivity = {
  id: 'gathering', title: 'Restore the gathering place', theme: 'Village gathering space', minutes: '8–12 min',
  brief: () => 'The old village circle is overgrown with rubble. Clear it and make a shaded, step-free place where everyone can sit together.',
  missionId: 'land-09', missionTitle: 'Prepare a site accessibility concept',
  w: W, h: H, budget: 18, palette: ['path', 'bench', 'shadetree', 'fountain', 'flowerbed'],
  rules: {bench: keepWayThrough, shadetree: keepWayThrough, fountain: keepWayThrough, flowerbed: keepWayThrough},
  generate: seed => {
    const r = rng(seed);
    const cells: Cell[] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cells.push(y === H - 1 && (x === 2 || x === 3) ? cell('road', 1, null, true) : cell('soil'));
    const b = {w: W, h: H, cells};
    for (const i of pick(r, all(b, (_, i) => { const {y} = xy(b, i); return y >= 1 && y <= 3; }), 3)) b.cells[i] = cell('steps');
    for (const i of pick(r, all(b, c => c.base === 'soil'), 5)) b.cells[i] = cell('soil', 1, 'rubble');
    return b;
  },
  objectives: [
    {id: 'clear', label: 'Clear the rubble', hint: 'Select Clear, then tap each pile of rubble.',
      check: b => { const n = count(b, ['rubble']); return result(n, n ? n + ' pile' + (n > 1 ? 's' : '') + ' of rubble left.' : 'The circle is clear.'); }},
    {id: 'seats', label: 'Seats for at least four', hint: 'Place four benches.',
      check: b => { const n = count(b, ['bench']); return result(4 - n, n + ' of 4 benches.'); }},
    {id: 'access', label: 'Every bench reachable step-free', hint: 'Lay level path from the entrance (bottom) to a cell beside each bench. The old steps cannot be used.',
      check: b => { const benches = cellsWith(b, ['bench']); if (!benches.length) return result(1, 'Place benches first.');
        const m = benches.reduce((s, i) => s + Math.min(linkTo(b, i), 99), 0); return result(m, m ? m + ' path cell' + (m > 1 ? 's' : '') + ' still missing.' : 'Everyone can reach a seat without steps.'); }},
    {id: 'shade', label: 'Shade over half the benches', hint: 'A shade tree touching a bench (corners count) shades it.',
      check: b => { const benches = cellsWith(b, ['bench']); if (!benches.length) return result(1, 'Place benches first.');
        const need = Math.ceil(benches.length / 2), have = benches.filter(i => shaded(b, i)).length; return result(need - have, have + ' of ' + benches.length + ' benches shaded.'); }},
    {id: 'water', label: 'Water for everyone', hint: 'A drinking fountain beside the path network.',
      check: b => { const f = cellsWith(b, ['fountain'])[0]; if (f === undefined) return result(100, 'No fountain yet.'); const m = linkTo(b, f); return result(m, m ? 'The fountain is not on a path yet.' : 'Water within reach of everyone.'); }},
  ],
  mastery: {label: 'Mastery: every bench shaded, and two flower beds', check: b => { const benches = cellsWith(b, ['bench']); return benches.length > 0 && benches.every(i => shaded(b, i)) && count(b, ['flowerbed']) >= 2; }},
  discoveries: [
    {card: 'shade-circle', check: b => cellsWith(b, ['shadetree']).some(t => n8(b, t).filter(j => b.cells[j].item === 'bench').length >= 3)},
    {card: 'universal-access', check: b => { const benches = cellsWith(b, ['bench']); return benches.length >= 4 && benches.every(i => linkTo(b, i) === 0); }},
  ],
  landmark: {id: 'hearth-stone', label: 'the first hearth stone', clue: 'The circle’s first hearth stone is buried here. Look closely, or build beside it.'},
  readouts: b => ['Rubble left: ' + count(b, ['rubble']), 'Benches: ' + count(b, ['bench'])],
};

// ── 7. Complete a creative learning challenge ─────────────────────────────────────────────────
export const creativeBriefs: {text: string; tags: ('living' | 'water' | 'rest' | 'gathering' | 'food' | 'shelter' | 'access')[]}[] = [
  {text: 'Design a corner where an elder and a child would both like to spend an afternoon.', tags: ['rest', 'living', 'access']},
  {text: 'Design a small place that feeds people and wildlife at the same time.', tags: ['food', 'living', 'shelter']},
  {text: 'Design somewhere to cool down on the hottest day of the year.', tags: ['water', 'rest', 'living']},
  {text: 'Design a spot where neighbours who have never met might start talking.', tags: ['gathering', 'rest', 'food']},
  {text: 'Design a resting place for travellers — people, birds and insects.', tags: ['rest', 'water', 'shelter']},
  {text: 'Design a place to celebrate the first harvest together.', tags: ['food', 'gathering', 'water']},
];
export const briefFor = (seed: number) => creativeBriefs[seed % creativeBriefs.length];
const creativePalette = ['wildflowers', 'shrub', 'shadetree', 'pond', 'logs', 'nestbox', 'garden', 'berry', 'bench', 'fountain', 'flowerbed', 'path'];
const tagsOn = (b: Board) => new Set(b.cells.flatMap(c => (c.item ? catalog[c.item]?.tags ?? [] : [])));
const kindsUsed = (b: Board) => kinds(b, creativePalette);
const oneGroup = (b: Board) => {
  const placed = all(b, c => !!c.item && !c.fixed);
  if (!placed.length) return false;
  const seen = new Set([placed[0]]), queue = [placed[0]];
  while (queue.length) for (const j of n4(b, queue.shift()!)) if (b.cells[j].item && !seen.has(j)) { seen.add(j); queue.push(j); }
  return placed.every(i => seen.has(i));
};

const creative: DesignActivity = {
  id: 'creative', title: 'Creative challenge', theme: 'Creative learning', minutes: '5–15 min',
  brief: seed => briefFor(seed).text,
  missionId: 'education-03', missionTitle: 'Translate an approved learning resource',
  w: W, h: H, budget: 20, palette: creativePalette,
  generate: () => ({w: W, h: H, cells: Array.from({length: W * H}, () => cell('soil'))}),
  objectives: [
    {id: 'brief', label: 'Answer the brief', hint: 'Each element is tagged (living, water, rest…). Cover the three tags the brief asks for.',
      check: (b, c) => { const have = tagsOn(b), missing = briefFor(c.seed).tags.filter(t => !have.has(t));
        return result(missing.length, missing.length ? 'Still to cover: ' + missing.join(', ') + '.' : 'The brief is answered: ' + briefFor(c.seed).tags.join(', ') + '.'); }},
    {id: 'variety', label: 'Use five kinds of element', hint: 'Variety makes a place work for more people and creatures.',
      check: b => { const k = kindsUsed(b); return result(5 - k, k + ' of 5 kinds.'); }},
    {id: 'name', label: 'Give your design a title', action: 'title', hint: 'Name it — the title is part of the idea.',
      check: (_b, c) => result(c.title ? 0 : 1, c.title ? '“' + c.title + '”' : 'Untitled so far.')},
  ],
  mastery: {label: 'Mastery: one connected design of at least eight elements', check: b => all(b, c => !!c.item).length >= 8 && oneGroup(b)},
  discoveries: [
    {card: 'water-rest', check: b => all(b, c => !!c.item && catalog[c.item].tags.includes('water')).some(i => n4(b, i).some(j => !!b.cells[j].item && catalog[b.cells[j].item!].tags.includes('rest')))},
    {card: 'many-hands', check: b => kindsUsed(b) >= 7},
  ],
  landmark: {id: 'star-tile', label: 'the star tile', clue: 'A tile with a star carved in it lies under this ground. Look closely, or build beside it.'},
  readouts: b => ['Tags covered: ' + ([...tagsOn(b)].sort().join(', ') || 'none yet'), 'Kinds used: ' + kindsUsed(b)],
};

export const designActivities: DesignActivity[] = [watershed, habitat, foodForest, home, gathering, creative];
export const designActivity = (id: string) => designActivities.find(a => a.id === id);
