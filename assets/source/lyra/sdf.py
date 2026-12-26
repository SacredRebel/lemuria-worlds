"""A small sculpting engine: rounded primitives blended with smooth unions on a grid, then skinned with marching cubes.
Every primitive can carry a colour and a bone, so paint and weights come from the same description as the shape."""
import math
import numpy as np


class Sculpt:
    def __init__(s): s.p = []

    def _add(s, f, lo, hi, k, op, col, bone): s.p.append((f, np.asarray(lo, float), np.asarray(hi, float), k, op, col, bone)); return s

    def cone(s, a, b, r0, r1=None, k=.03, col=None, bone=None, op='add', flat=(1, 1, 1)):
        """A capsule from a to b whose radius runs from r0 to r1. `flat` squashes it along the axes."""
        a, b, fl = np.asarray(a, float), np.asarray(b, float), np.asarray(flat, float); r1 = r0 if r1 is None else r1; R = max(r0, r1)
        def f(P):
            q = (P - a) / fl; d = (b - a) / fl; t = np.clip((q @ d) / max(d @ d, 1e-9), 0, 1); return (np.linalg.norm(q - t[..., None] * d, axis=-1) - (r0 + (r1 - r0) * t)) * fl.min()
        m = R * fl.max(); return s._add(f, np.minimum(a, b) - m, np.maximum(a, b) + m, k, op, col, bone)

    def path(s, pts, rs, **kw):
        for i in range(len(pts) - 1): s.cone(pts[i], pts[i + 1], rs[i], rs[i + 1], **kw)
        return s

    def ball(s, c, r, k=.03, col=None, bone=None, op='add', rot=None):
        """An ellipsoid with radii r (number or three), turned by rot = (pitch, yaw, roll)."""
        c = np.asarray(c, float); r = np.broadcast_to(np.asarray(r, float), 3); M = _rot(rot) if rot else None
        def f(P):
            q = P - c
            if M is not None: q = q @ M
            k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1); return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())
        return s._add(f, c - r.max(), c + r.max(), k, op, col, bone)

    def box(s, c, h, rnd=.02, k=.02, col=None, bone=None, op='add', rot=None):
        c = np.asarray(c, float); h = np.asarray(h, float); M = _rot(rot) if rot else None
        def f(P):
            q = P - c
            if M is not None: q = q @ M
            d = np.abs(q) - (h - rnd); return np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0) - rnd
        m = np.linalg.norm(h); return s._add(f, c - m, c + m, k, op, col, bone)

    def both(s, name, *a, **kw):
        """The same primitive on the left and, mirrored in x, on the right (bone names Left… become Right…)."""
        getattr(s, name)(*a, **kw)
        flip = lambda v: [-v[0], v[1], v[2]]
        if name == 'path': a = ([flip(p) for p in a[0]], *a[1:])
        elif name == 'cone': a = (flip(a[0]), flip(a[1]), *a[2:])
        else: a = (flip(a[0]), *a[1:])
        if kw.get('rot'): kw = {**kw, 'rot': (kw['rot'][0], -kw['rot'][1], -kw['rot'][2])}
        if kw.get('bone'): kw = {**kw, 'bone': kw['bone'].replace('Left', 'Right')}
        getattr(s, name)(*a, **kw); return s

    def field(s, lo, hi, h):
        n = np.ceil((np.asarray(hi) - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; D = np.full(n, .25)
        for f, a, b, k, op, *_ in s.p:
            m = k * 1.5 + 2 * h; i0 = np.maximum(np.floor((a - m - lo) / h).astype(int), 0); i1 = np.minimum(np.ceil((b + m - lo) / h).astype(int) + 1, n)
            if (i1 <= i0).any(): continue
            sl = tuple(slice(i0[j], i1[j]) for j in range(3)); P = np.stack(np.meshgrid(*[ax[j][sl[j]] for j in range(3)], indexing='ij'), -1); d = f(P); o = D[sl]
            if op == 'add': g = np.clip(k - np.abs(o - d), 0, None); D[sl] = np.minimum(o, d) - g * g / (4 * k)
            elif op == 'cut': d = -d; g = np.clip(k - np.abs(o - d), 0, None); D[sl] = np.maximum(o, d) + g * g / (4 * k)
        return D

    def mesh(s, h=.01, pad=.03, lo=None, hi=None):
        """(vertices, triangles) wound outward."""
        from skimage.measure import marching_cubes
        A = [p for p in s.p if p[4] == 'add']; lo = np.min([p[1] for p in A], 0) - pad if lo is None else np.asarray(lo, float); hi = np.max([p[2] for p in A], 0) + pad if hi is None else np.asarray(hi, float)
        v, t, *_ = marching_cubes(s.field(lo, hi, h).astype(np.float32), 0, spacing=(h, h, h)); v = v + lo
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
        if (np.cross(b - a, c - a) * a).sum() < 0: t = t[:, ::-1]
        return v, t

    def colours(s, v, base=(.7, .7, .7), sharp=60.0):
        """Paint each vertex with the colours of the nearest primitives that have one."""
        W = np.full(len(v), 1e-6); C = np.tile(np.asarray(base, float), (len(v), 1)) * 1e-6
        for f, a, b, k, op, col, _ in s.p:
            if col is None: continue
            near = ((v > a - .06) & (v < b + .06)).all(1)
            if near.any(): w = np.exp(-sharp * np.maximum(f(v[near]) if op == 'add' else np.abs(f(v[near])), 0)); W[near] += w; C[near] += w[:, None] * np.asarray(col)
        return C / W[:, None]


def _rot(r):
    x, y, z = r; cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])


def thin(v, t, faces):
    """Fewer triangles, same form (Blender's quadric collapse)."""
    import bpy
    if len(t) <= faces: return v, t
    me = bpy.data.meshes.new('thin'); me.from_pydata(v.tolist(), [], t.tolist()); ob = bpy.data.objects.new('thin', me); bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('d', 'DECIMATE'); m.ratio = faces / len(t); e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); e.calc_loop_triangles()
    V = np.zeros(len(e.vertices) * 3); e.vertices.foreach_get('co', V); T = np.zeros(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('vertices', T); bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
    return V.reshape(-1, 3), T.reshape(-1, 3)
