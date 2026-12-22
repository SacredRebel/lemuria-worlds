// Pure helpers for build-living-earth.mjs: reads the Black Mountain geographic pack (no network, no files).
import {inflateSync} from 'node:zlib';

/** Decodes a non-interlaced 16-bit greyscale PNG into rows of uint16, row 0 first. */
export function decodeGrey16(png) {
  if (png.readUInt32BE(0) !== 0x89504e47) throw Error('Not a PNG');
  let at = 8, width = 0, height = 0; const parts = [];
  while (at < png.length) {
    const length = png.readUInt32BE(at), type = png.toString('latin1', at + 4, at + 8), body = png.subarray(at + 8, at + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0); height = body.readUInt32BE(4);
      if (body[8] !== 16 || body[9] !== 0 || body[12] !== 0) throw Error('Expected a 16-bit greyscale PNG without interlace');
    } else if (type === 'IDAT') parts.push(body);
    else if (type === 'IEND') break;
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(parts)), stride = width * 2, out = new Uint16Array(width * height);
  if (raw.length !== (stride + 1) * height) throw Error('Unexpected PNG data length');
  let previous = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)], line = Uint8Array.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= 2 ? line[i - 2] : 0, b = previous[i], c = i >= 2 ? previous[i - 2] : 0;
      let add = 0;
      if (filter === 1) add = a; else if (filter === 2) add = b; else if (filter === 3) add = (a + b) >> 1;
      else if (filter === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      else if (filter !== 0) throw Error('Unknown PNG filter');
      line[i] = (line[i] + add) & 255;
    }
    for (let x = 0; x < width; x++) out[y * width + x] = line[2 * x] << 8 | line[2 * x + 1];
    previous = line;
  }
  return {width, height, data: out};
}

/** One square tile of (cells + 1)² samples as little-endian uint16; samples past the grid repeat its edge. */
export function cutTile(grid, tx, tz, cells) {
  const n = cells + 1, out = Buffer.alloc(n * n * 2);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const col = Math.min(grid.width - 1, tx * cells + c), row = Math.min(grid.height - 1, tz * cells + r);
    out.writeUInt16LE(grid.data[row * grid.width + col], (r * n + c) * 2);
  }
  return out;
}

/** A level, unbuilt spot near a point: the flattest candidate that clears every recorded footprint and earlier pick. */
export function levelSpot({height, footprints, near, min, max, clear, radius, taken = []}) {
  let best = null;
  for (let d = min; d <= max; d += 8) for (let a = 0; a < 360; a += 10) {
    const x = near.x + d * Math.sin(a * Math.PI / 180), z = near.z - d * Math.cos(a * Math.PI / 180);
    if (footprints.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + radius + clear)) continue;
    if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < t.r + radius + clear)) continue;
    let lo = Infinity, hi = -Infinity;
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const h = height(x + i * radius, z + k * radius); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    const cost = (hi - lo) + d * .01;
    if (Number.isFinite(cost) && (!best || cost < best.cost)) best = {x: Math.round(x), z: Math.round(z), r: radius, cost, pad: (lo + hi) / 2};
  }
  if (!best) throw Error('No level spot found');
  return {x: best.x, z: best.z, r: best.r, pad: Math.round(best.pad * 100) / 100};
}

/** The walk-in data a building model carries (residence-walk.ts `readInteraction`). */
export function readExtras(glb) {
  const json = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const ix = json.nodes?.find((n) => n.extras && 'markers' in n.extras && 'levels' in n.extras)?.extras;
  if (!ix) throw Error('A building model has no walk-in data');
  return ix;
}
/** The ground a building needs for itself, in its own frame. The same rule as world-walk.ts `coreOf`. */
export function coreRect(ix, margin = .95) {
  const b = [...ix.raised, ...ix.colliders.filter((c) => c.kind !== 'tree').map((c) => ({x0: c.min[0], x1: c.max[0], z0: c.min[2], z1: c.max[2]}))];
  return {x0: Math.min(...b.map((q) => q.x0)) - margin, x1: Math.max(...b.map((q) => q.x1)) + margin, z0: Math.min(...b.map((q) => q.z0)) - margin, z1: Math.max(...b.map((q) => q.z1)) + margin};
}
const turn = (o, x, z) => ({x: o.x + Math.cos(o.yaw) * x + Math.sin(o.yaw) * z, z: o.z - Math.sin(o.yaw) * x + Math.cos(o.yaw) * z});
const corners = ({core: c, ...o}) => [[c.x0, c.z0], [c.x1, c.z0], [c.x1, c.z1], [c.x0, c.z1]].map(([x, z]) => turn(o, x, z));
/** Whether two turned rectangles come closer than `gap` metres (separating axes, so a little cautious at corners). */
export function boxesMeet(a, b, gap = 0) {
  const p = corners(a), q = corners(b);
  return ![a.yaw, b.yaw].flatMap((y) => [[Math.cos(y), -Math.sin(y)], [Math.sin(y), Math.cos(y)]]).some(([ux, uz]) => {
    const u = p.map((v) => v.x * ux + v.z * uz), v = q.map((w) => w.x * ux + w.z * uz);
    return Math.min(...u) - Math.max(...v) >= gap || Math.min(...v) - Math.max(...u) >= gap;
  });
}
/** Lowest and highest recorded ground under a turned rectangle. */
export function padFit(height, o) {
  let low = Infinity, high = -Infinity;
  for (let i = 0; i <= 8; i++) for (let k = 0; k <= 8; k++) { const p = turn(o, (i / 4 - 1) * o.hx, (k / 4 - 1) * o.hz), h = height(p.x, p.z); if (!Number.isFinite(h)) return {low: NaN, high: NaN}; low = Math.min(low, h); high = Math.max(high, h); }
  return {low, high};
}

/** Signed metres to a closed ring of [x, z] points: above 0 inside. */
export function insideBy(ring, x, z) {
  let best = Infinity, inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j], [bx, bz] = ring[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
  }
  return inside ? best : -best;
}
/** The deepest the illustrative bottom goes, and how it falls away from the shore. */
export const DEEPEST = 3.2;
export const bottomAt = (d) => d <= 0 ? 0 : DEEPEST * (1 - Math.exp(-((d / 11) ** 1.25)));
/**
 * The elevation data records a pond as its flat surface. This lowers the samples inside the shoreline to an illustrative
 * bottom, so there is something under the water. Nothing outside the ring changes. `recorded` is that surface in grid units.
 */
export function carveWater(grid, {ring, x0, z0, cell, recorded, unit, slack = .9}) {
  const data = Uint16Array.from(grid.data); let carved = 0;
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  for (let r = Math.floor((Math.min(...zs) - z0) / cell); r <= Math.ceil((Math.max(...zs) - z0) / cell); r++) for (let c = Math.floor((Math.min(...xs) - x0) / cell); c <= Math.ceil((Math.max(...xs) - x0) / cell); c++) {
    if (r < 0 || c < 0 || r >= grid.height || c >= grid.width) continue;
    const d = insideBy(ring, x0 + c * cell, z0 + r * cell); if (d <= 0) continue;
    const at = r * grid.width + c;
    // A sample inside the outline that stands above the level surface is bank, not water: the outline is drawn, the heights are measured.
    if ((data[at] - recorded) * unit > slack) continue;
    data[at] = Math.max(0, Math.round(recorded - bottomAt(d) / unit)); carved++;
  }
  return {width: grid.width, height: grid.height, data, carved};
}
/** Open, gentle ground a few metres from the shore, looking at the widest water. */
export function openBank({ring, height, level, clear = () => true}) {
  const mx = ring.reduce((a, p) => a + p[0], 0) / ring.length, mz = ring.reduce((a, p) => a + p[1], 0) / ring.length; let best = null;
  for (let a = 0; a < 360; a += 5) {
    const dx = Math.sin(a * Math.PI / 180), dz = Math.cos(a * Math.PI / 180); let d = 0; while (d < 400 && insideBy(ring, mx + dx * d, mz + dz * d) > -7) d++;
    const x = mx + dx * d, z = mz + dz * d, h = height(x, z), up = h - level, steep = Math.hypot(height(x + 3, z) - height(x - 3, z), height(x, z + 3) - height(x, z - 3)) / 6;
    if (!Number.isFinite(h) || up < .3 || up > 3 || steep > .5 || !clear(x, z)) continue;
    const cost = steep * 4 + up * .5; if (!best || cost < best.cost) best = {x, z, yaw: Math.atan2(dx, dz), cost};
  }
  if (!best) throw Error('No open bank beside the water');
  return {x: Math.round(best.x * 10) / 10, z: Math.round(best.z * 10) / 10, yaw: Math.round(best.yaw * 1000) / 1000};
}
