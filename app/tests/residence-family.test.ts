import {describe, it, expect} from 'vitest';
import {readFileSync} from 'node:fs';
// @ts-expect-error plain ES module build script
import {CONCEPTS, ENVELOPE, BUDGET, writeGlb, footprint, buildResidence} from '../scripts/assets/residence-family-generator.mjs';
// @ts-expect-error plain ES module build script
import {auditGlb, parseGlb} from '../scripts/assets/glb-audit.mjs';
// @ts-expect-error plain ES module build script
import {doorwayRays} from '../scripts/assets/doorway-rays.mjs';

const canon = JSON.parse(readFileSync(new URL('../../assets/canon.v1.json', import.meta.url), 'utf8'));
type Box = {min: number[]; max: number[]; kind: string};
const inside = (p: number[], b: Box, pad = 0) => p.every((x, i) => x >= b.min[i] - pad && x <= b.max[i] + pad);

describe('founding residence family', () => {
  it('has ten distinct concepts with unique ids and ideas', () => {
    expect(CONCEPTS).toHaveLength(10);
    expect(new Set(CONCEPTS.map((c: {id: string}) => c.id)).size).toBe(10);
    expect(new Set(CONCEPTS.map((c: {idea: string}) => c.idea)).size).toBe(10);
  });

  it('is reproducible byte for byte', () => {
    for (const c of CONCEPTS) for (const lod of [0, 1]) expect(Buffer.from(writeGlb(c, lod).bytes).equals(Buffer.from(writeGlb(c, lod).bytes))).toBe(true);
  });

  it('fits the Black Mountain twin estate_home envelope', () => {
    for (const c of CONCEPTS) {
      const f = footprint(c);
      expect(f.width, c.id).toBeLessThanOrEqual(ENVELOPE.width);
      expect(f.depth, c.id).toBeLessThanOrEqual(ENVELOPE.depth);
      expect(f.height, c.id).toBeLessThanOrEqual(ENVELOPE.height);
    }
  });

  it('passes the structural audit and canon budgets at both levels of detail', () => {
    for (const c of CONCEPTS) for (const lod of [0, 1]) {
      const {bytes} = writeGlb(c, lod), r = auditGlb(bytes, canon.budgets[lod ? 'building-lod1' : 'building-lod0']);
      expect(r.errors, `${c.id} lod${lod}`).toEqual([]);
      expect(r.footprint.centre).toEqual([0, 0]);
      expect(r.uvPrimitives).toBe(r.drawCalls);
      expect(r.triangles).toBeLessThanOrEqual(lod ? BUDGET.lod1.triangles : BUDGET.lod0.triangles);
    }
  });

  it('LOD1 is at most a fifth of LOD0 and keeps two draw calls', () => {
    for (const c of CONCEPTS) {
      const a = writeGlb(c, 0), b = writeGlb(c, 1);
      expect(b.triangles * 5, c.id).toBeLessThanOrEqual(a.triangles);
      expect(b.drawCalls).toBe(2);
    }
  });

  it('labels every file as a conceptual study in metres, +Y up, +Z front', () => {
    const {json} = parseGlb(writeGlb(CONCEPTS[0], 0).bytes);
    expect(json.asset.extras.status).toMatch(/conceptual/);
    expect(json.asset.extras.status).toMatch(/not surveyed, engineered or entitled/);
    expect(json.asset.extras).toMatchObject({units: 'metre', up: '+Y', front: '+Z'});
  });

  it('every house can be entered through an open doorway and left through the exit', () => {
    for (const c of CONCEPTS) {
      const {json} = parseGlb(writeGlb(c, 0).bytes);
      const {markers, doors, colliders} = json.nodes.find((n: {extras?: {markers?: unknown}}) => n.extras?.markers).extras;
      // One front door (the arrival); further doors join rooms, courts and terraces (residence-navigation.test.ts).
      expect(doors.filter((d: {interaction: string}) => d.interaction === 'enter'), c.id).toHaveLength(1);
      expect(doors[0].interaction, c.id).toBe('enter');
      const [dx, , dz] = doors[0].position;
      // Walk from 1.5 m outside the door to 1.5 m inside at chest height: no collider in the way.
      for (let t = 0; t <= 1; t += 0.05) {
        const p = [dx, 1.2, dz + 1.5 - 3 * t];
        expect(colliders.some((b: Box) => inside(p, b, 0.25)), `${c.id} blocked at ${p}`).toBe(false);
      }
      for (const k of ['entry', 'exit', 'insideSpawn']) expect(colliders.some((b: Box) => inside([markers[k][0], 1, markers[k][2]], b)), `${c.id} ${k}`).toBe(false);
    }
  });

  it('every rendered doorway is open too: no glass, leaf, mullion, furniture or massing across any door at either LOD', () => {
    // Collider metadata alone passed while a closed leaf and continuous glass blocked the view and
    // the walk (PR #31 QA, 7591276338). Cast 3 lateral x 3 height segments through the rendered triangles,
    // along each door's own normal, for the front door and every inner, court and terrace door.
    let doors = 0;
    for (const c of CONCEPTS) for (const lod of [0, 1]) {
      const bytes = writeGlb(c, lod).bytes, r = doorwayRays(bytes);
      expect(r, `${c.id} lod${lod}`).toHaveLength(parseGlb(bytes).json.nodes[1].extras.doors.length);
      for (const d of r) {
        expect(d.rays).toHaveLength(9);
        expect(d.rays.filter((x: {blockedBy: string[]}) => x.blockedBy.length), `${c.id} lod${lod} ${d.door}`).toEqual([]);
      }
      doors += r.length;
    }
    expect(doors).toBeGreaterThan(40);
  });

  it('keeps a transom above the glazed entries, so the opening is a door and not a missing wall', () => {
    let glazedEntries = 0;
    for (const c of CONCEPTS) for (const lod of [0, 1]) {
      const {json, bin} = parseGlb(writeGlb(c, lod).bytes);
      const door = json.nodes[1].extras.doors[0];
      const glassPrim = json.meshes[0].primitives.find((p: {material: number}) => json.materials[p.material].name === 'glass');
      type V = {x: number; z: number; w: number; d: number; base?: number; glass?: string[]};
      const front = (c.volumes as V[]).filter((v) => !v.base && Math.abs(c.entry[0] - v.x) <= v.w / 2 - 0.8).sort((a, b) => (b.z + b.d / 2) - (a.z + a.d / 2))[0];
      if (!(front.glass || []).includes('s')) continue; // solid front wall: the opening is cut in the wall itself
      glazedEntries++;
      const a = json.accessors[glassPrim.attributes.POSITION], v = json.bufferViews[a.bufferView];
      const f = new Float32Array(bin.buffer.slice(bin.byteOffset + v.byteOffset, bin.byteOffset + v.byteOffset + a.count * 12));
      let over = false;
      // A transom triangle lies wholly over the opening and wholly above the door head.
      for (let i = 0; i < f.length && !over; i += 9) {
        let ok = true;
        for (let k = i; k < i + 9; k += 3) ok &&= Math.abs(f[k] - door.position[0]) <= 0.61 && f[k + 1] >= door.position[1] + 2.29 && Math.abs(f[k + 2] - door.position[2]) < 0.5;
        over ||= ok;
      }
      expect(over, `${c.id} lod${lod} transom`).toBe(true);
    }
    expect(glazedEntries).toBeGreaterThan(0);
  });

  it('keeps landscape out of the walls: no tree trunk inside the architecture', () => {
    for (const c of CONCEPTS) for (const [x, z] of c.trees) {
      const {colliders} = buildResidence(c, 0);
      expect(colliders.some((b: Box) => inside([x, 1, z], b, 0.5)), `${c.id} tree at ${x},${z}`).toBe(false);
    }
  });
});

describe('GLB audit', () => {
  const good = writeGlb(CONCEPTS[1], 1).bytes;
  const reencode = (json: unknown, bin: Uint8Array) => {
    const text = new TextEncoder().encode(JSON.stringify(json)), n = (text.length + 3) & ~3;
    const out = new Uint8Array(28 + n + bin.length), v = new DataView(out.buffer);
    v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, out.length, true); v.setUint32(12, n, true); v.setUint32(16, 0x4e4f534a, true);
    out.fill(32, 20, 20 + n); out.set(text, 20); v.setUint32(20 + n, bin.length, true); v.setUint32(24 + n, 0x004e4942, true); out.set(bin, 28 + n);
    return out;
  };
  it('accepts the unmodified file', () => {
    expect(auditGlb(reencode(parseGlb(good).json, parseGlb(good).bin), {groundOrigin: true}).errors).toEqual([]);
  });
  it('rejects a truncated file', () => {
    expect(auditGlb(good.slice(0, good.length - 8)).ok).toBe(false);
  });
  it('rejects POSITION bounds that do not match the data', () => {
    const {json, bin} = parseGlb(good);
    json.accessors[json.meshes[0].primitives[0].attributes.POSITION].max[1] += 3;
    expect(auditGlb(reencode(json, bin)).errors.join()).toMatch(/bounds do not match/);
  });
  it('rejects a building whose origin is off the footprint centre', () => {
    const {json, bin} = parseGlb(good);
    for (const b of json.nodes[1].extras.colliders) { b.min[0] += 2; b.max[0] += 2; }
    expect(auditGlb(reencode(json, bin), {groundOrigin: true}).errors.join()).toMatch(/origin not centred/);
  });
  it('rejects a building with no exit marker', () => {
    const {json, bin} = parseGlb(good);
    delete json.nodes[1].extras.markers.exit;
    expect(auditGlb(reencode(json, bin), {groundOrigin: true}).errors.join()).toMatch(/missing exit marker/);
  });
});

describe('canonical library', () => {
  it('covers all 18 Black Mountain program territories, A to R', () => {
    expect(Object.keys(canon.territories).filter((k) => k.length === 1).sort().join('')).toBe('ABCDEFGHIJKLMNOPQR');
  });
  it('keeps the Indigenous wisdom territory gated with no asset family', () => {
    expect(canon.territories.G.status).toBe('gated');
    expect(canon.territories.G.family).toBeNull();
  });
  it('points every produced territory at a real asset group', () => {
    const ids = new Set(canon.groups.map((g: {id: string}) => g.id));
    for (const t of Object.values(canon.territories) as {status?: string; family?: string}[]) if (t.status === 'produced') expect(ids.has(t.family)).toBe(true);
  });
  it('registers every residence file', () => {
    const g = canon.groups.find((x: {id: string}) => x.id === 'founding-residences');
    expect(g.files).toEqual(CONCEPTS.map((c: {id: string}) => c.id));
  });
});
