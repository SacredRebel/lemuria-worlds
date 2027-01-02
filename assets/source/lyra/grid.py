"""The walk grid: every floor a person can stand on, several storeys deep, found by dropping rays through the real models.
Cells are half a metre. A cell holds the floor height in 1/64 m and whether the way east and south is open at knee and chest."""
import math, sys, os, json, zlib, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from kit import *

CELL = .5; STEP = .52; HEAD = 1.95
LIP = .35  # a rim or kerb this low is stepped on, however round or steep its edge is


def triangles(p, x=0, y=0, z=0, yaw=0, s=1.0):
    q = p.at(x, y, z, yaw, s); skip = {MATS.index('cloth')}; a = q.q[~np.isin(q.qm, list(skip))]; return q.v, np.vstack([a[:, [0, 1, 2]], a[:, [0, 2, 3]], q.t[~np.isin(q.tm, list(skip))]])


def scan(tree, x0, z0, nx, nz, top, bottom, rows):
    from mathutils import Vector
    down = Vector((0, -1, 0)); ray = tree.ray_cast; out = []
    for j in rows:
        z = z0 + (j + .5) * CELL + .013
        for i in range(nx):
            x = x0 + (i + .5) * CELL + .017; y = top; roof = 1e9; n = 0; lid = clear = 1e9; stood = False
            while n < 24:
                loc, nor, _, d = ray(Vector((x, y, z)), down)
                if loc is None or loc.y < bottom: break
                if lid - loc.y > LIP: lid, clear, stood = loc.y, roof - loc.y, False  # open air above: a new top
                if nor.y > .55 and roof - loc.y >= HEAD: out.append((j, i, loc.y)); stood = True
                elif nor.y > .55 and not stood and clear >= HEAD: out.append((j, i, lid)); stood = True  # the floor under a low rim: stand on the rim
                if nor.y < -.02 or nor.y > .02: roof = loc.y
                y = loc.y - (.012 if stood or nor.y > 0 else .0005); n += 1  # the underside of a rim can all but touch the ground
    return out


def work(a):
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector
    V, T, x0, z0, nx, nz, top, bottom, rows = a; tree = BVHTree.FromPolygons(V.tolist(), T.tolist(), all_triangles=True); hits = scan(tree, x0, z0, nx, nz, top, bottom, rows); out = []
    for j, i, y in hits:  # is the way open to the east and south?
        x, z = x0 + (i + .5) * CELL + .017, z0 + (j + .5) * CELL + .013; b = 0
        for k, d in ((1, Vector((1, 0, 0))), (2, Vector((0, 0, 1)))):
            if all(tree.ray_cast(Vector((x, y + h, z)), d, CELL)[0] is None for h in (.75, 1.45)): b |= k
        out.append((j, i, y, b))
    return out


def make(parts, box, starts, top=130.0, bottom=-60.0, jobs=4, solid=None):
    """parts: [(Part, x, y, z, yaw, scale)]. Returns the reachable floors as {(j, i): [(y, bits)]}."""
    from concurrent.futures import ProcessPoolExecutor
    x0, z0, x1, z1 = box; nx, nz = int((x1 - x0) / CELL), int((z1 - z0) / CELL); V, T, n = [], [], 0
    for p, *w in parts: v, t = triangles(p, *w); V.append(v); T.append(t + n); n += len(v)
    V, T = np.vstack(V), np.vstack(T); k = jobs * 3; sets = [list(range(a, nz, k)) for a in range(k)]
    with ProcessPoolExecutor(jobs) as ex: res = [h for r in ex.map(work, [(V, T, x0, z0, nx, nz, top, bottom, s) for s in sets]) for h in r]
    C = {}
    for j, i, y, b in res:
        if solid is None or not solid(x0 + (i + .5) * CELL, y, z0 + (j + .5) * CELL): C.setdefault((j, i), []).append([y, b, 0])
    def at(j, i, y): return min((f for f in C.get((j, i), ()) if abs(f[0] - y) <= STEP), key=lambda f: abs(f[0] - y), default=None)
    def way(j, i, f, dj, di):
        g = at(j + dj, i + di, f[0])
        if not g: return None
        bit = 1 if di else 2; src = f if dj + di > 0 else g; return g if src[1] & bit else None
    # keep half a metre from walls and edges, then flood from the arrival
    D = ((0, 1), (0, -1), (1, 0), (-1, 0)); wide = {}
    for (j, i), fs in C.items(): wide[(j, i)] = [f for f in fs if sum(way(j, i, f, a, b) is not None for a, b in D) >= 4]
    C = {k: v for k, v in wide.items() if v}; stack = []
    for x, y, z in starts:
        j, i = int((z - z0) / CELL), int((x - x0) / CELL); f = min((q for q in C.get((j, i), ())), key=lambda q: abs(q[0] - y), default=None)
        if f and not f[2]: f[2] = 1; stack.append((j, i, f))
    while stack:
        j, i, f = stack.pop()
        for a, b in D:
            g = way(j, i, f, a, b)
            if g and not g[2]: g[2] = 1; stack.append((j + a, i + b, g))
    return {k: [(f[0], f[1]) for f in v if f[2]] for k, v in C.items() if any(f[2] for f in v)}, (x0, z0, nx, nz)


def pack(C, frame, path):
    """layer 0 dense, the rest as (cell, value) pairs; 14 bits of height + 2 of openings; deflated."""
    x0, z0, nx, nz = frame; base = np.zeros(nx * nz, np.uint16); extra = []; lo = min(f[0] for v in C.values() for f in v) - 1
    code = lambda f: (min(16383, max(1, round((f[0] - lo) * 64))) << 2) | f[1]
    for (j, i), v in C.items():
        base[j * nx + i] = code(v[0]); extra += [(j * nx + i, code(f)) for f in v[1:]]
    e = np.array(sorted(extra) or np.zeros((0, 2)), np.int64).reshape(-1, 2); raw = base.tobytes() + e[:, 0].astype(np.uint32).tobytes() + e[:, 1].astype(np.uint16).tobytes(); open(path, 'wb').write(zlib.compress(raw, 9))
    return dict(x0=x0, z0=z0, nx=nx, nz=nz, cell=CELL, low=round(lo, 4), extra=len(e), bytes=os.path.getsize(path), cells=len(C))


def reach(C, frame, x, y, z, r=1.5):
    """Distance from a wished-for spot to the nearest floor that can really be reached, or None."""
    x0, z0, nx, nz = frame; best = None; k = int(r / CELL) + 1; j0, i0 = int((z - z0) / CELL), int((x - x0) / CELL)
    for j in range(j0 - k, j0 + k + 1):
        for i in range(i0 - k, i0 + k + 1):
            for f, _ in C.get((j, i), ()):
                if abs(f - y) < 1.2:
                    d = math.hypot(x0 + (i + .5) * CELL - x, z0 + (j + .5) * CELL - z)
                    if d <= r and (best is None or d < best): best = d
    return best
