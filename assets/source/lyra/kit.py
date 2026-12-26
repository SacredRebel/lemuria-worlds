"""LYRA geometry kit. Pure numpy: every part is authored in the game's own frame (x east, y up, z south, metres) and
handed to Blender only at the end. Original work for Lemuria Worlds; the forms study documented Egyptian building
(battered walls, torus and cavetto cornice, papyrus and lotus columns, pylons, clerestory halls) and copy no monument."""
import math
import numpy as np

MATS = ['stone', 'smooth', 'relief', 'gold', 'bronze', 'lapis', 'turquoise', 'crystal', 'violet', 'glow', 'floor',
        'cloth', 'stars', 'silver', 'dark', 'leaf', 'plaster', 'wood', 'glass', 'ground']
TAU = math.tau


class Part:
    """Vertices, quads and triangles, each face with a material, a smooth flag and optional own UVs."""

    def __init__(s, v=None, q=None, t=None, m='stone', smooth=False, uvq=None):
        s.v = np.zeros((0, 3)) if v is None else np.asarray(v, float).reshape(-1, 3)
        s.q = np.zeros((0, 4), int) if q is None else np.asarray(q, int).reshape(-1, 4)
        s.t = np.zeros((0, 3), int) if t is None else np.asarray(t, int).reshape(-1, 3)
        i = MATS.index(m)
        s.qm, s.tm = np.full(len(s.q), i), np.full(len(s.t), i)
        s.qs, s.ts = np.full(len(s.q), smooth), np.full(len(s.t), smooth)
        s.uq = np.full((len(s.q), 4, 2), np.nan) if uvq is None else np.asarray(uvq, float)

    def add(s, *parts):
        for p in parts:
            if p is None: continue
            n = len(s.v)
            s.v = np.vstack([s.v, p.v]); s.q = np.vstack([s.q, p.q + n]); s.t = np.vstack([s.t, p.t + n])
            s.qm = np.concatenate([s.qm, p.qm]); s.tm = np.concatenate([s.tm, p.tm])
            s.qs = np.concatenate([s.qs, p.qs]); s.ts = np.concatenate([s.ts, p.ts])
            s.uq = np.concatenate([s.uq, p.uq])
        return s

    def copy(s):
        return Part().add(s)

    def at(s, x=0, y=0, z=0, yaw=0, scale=1, pitch=0, roll=0):
        r = s.copy(); v = r.v * np.asarray(scale, float)
        for a, (i, j) in ((roll, (0, 1)), (pitch, (2, 1)), (yaw, (2, 0))):
            if a:
                c, k = math.cos(a), math.sin(a); p, w = v[:, i].copy(), v[:, j].copy()
                v[:, i], v[:, j] = p * c - w * k, p * k + w * c
        r.v = v + np.array([x, y, z]); return r

    def mirror(s, axis=0):
        r = s.copy(); r.v[:, axis] *= -1; r.q = r.q[:, ::-1]; r.t = r.t[:, ::-1]; r.uq = r.uq[:, ::-1]; return r

    def paint(s, m):
        s.qm[:] = MATS.index(m); s.tm[:] = MATS.index(m); return s


def join(parts):
    """Fast merge of many parts."""
    parts = [p for p in parts if p is not None and len(p.v)]
    r = Part()
    if not parts: return r
    off = np.cumsum([0] + [len(p.v) for p in parts])
    r.v = np.vstack([p.v for p in parts])
    r.q = np.vstack([p.q + o for p, o in zip(parts, off)]); r.t = np.vstack([p.t + o for p, o in zip(parts, off)])
    for k in ('qm', 'tm', 'qs', 'ts', 'uq'): setattr(r, k, np.concatenate([getattr(p, k) for p in parts]))
    return r


def ring(poly, y): return np.column_stack([poly[:, 0], np.full(len(poly), y), poly[:, 1]])


def loft(rings, m='stone', smooth=False, cap=(True, True), closed=True):
    """Skin over rings of equal point count, outward facing when the rings run counter-clockwise seen from above."""
    n, k = len(rings[0]), len(rings); v = np.vstack(rings); q = []
    for i in range(k - 1):
        for j in range(n if closed else n - 1):
            a, b = i * n + j, i * n + (j + 1) % n; q.append((a, b, b + n, a + n))
    p = Part(v, q, None, m, smooth)
    for end, on in ((0, cap[0]), (k - 1, cap[1])):
        if on:
            base = end * n; c = v[base:base + n].mean(0); vv = np.vstack([v[base:base + n], c])
            tri = [(j, (j + 1) % n, n) if end else ((j + 1) % n, j, n) for j in range(n)]
            p.add(Part(vv, None, tri, m))
    return p


def ngon(n, r, phase=0, rz=None):
    a = -np.arange(n) / n * TAU + phase; return np.column_stack([np.cos(a) * r, np.sin(a) * (rz or r)])


def rect(w, d): return np.array([[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]])


def rrect(w, d, c):
    """A rectangle with cut corners."""
    x, z = w / 2, d / 2
    return np.array([[-x + c, z], [x - c, z], [x, z - c], [x, -z + c], [x - c, -z], [-x + c, -z], [-x, -z + c], [-x, z - c]])


def grid_box(w, h, d, m='stone', step=3.0, top=None, taper=0.0, faces='xXzZY', bev=0.0):
    """A block standing on y 0, split into faces of about `step` m so baked light has somewhere to sit. `taper` leans the walls in."""
    out = []; tw, td = (top or (w - 2 * taper, d - 2 * taper))
    def side(p0, p1, q0, q1):
        n = max(1, int(np.hypot(*(np.subtract(p1, p0))) / step + .5)); k = max(1, int(h / step + .5))
        U, V = np.meshgrid(np.linspace(0, 1, n + 1), np.linspace(0, 1, k + 1))
        lo = np.array(p0)[None, None] * (1 - U[..., None]) + np.array(p1)[None, None] * U[..., None]
        hi = np.array(q0)[None, None] * (1 - U[..., None]) + np.array(q1)[None, None] * U[..., None]
        xz = lo * (1 - V[..., None]) + hi * V[..., None]
        v = np.stack([xz[..., 0], V * h, xz[..., 1]], -1).reshape(-1, 3)
        i = np.arange(k)[:, None] * (n + 1) + np.arange(n)[None]
        return Part(v, np.stack([i, i + 1, i + n + 2, i + n + 1], -1).reshape(-1, 4), None, m)
    b, t = rect(w, d), rect(tw, td)
    for key, i in (('Z', 0), ('X', 1), ('z', 2), ('x', 3)):
        if key in faces: out.append(side(b[i], b[(i + 1) % 4], t[i], t[(i + 1) % 4]))
    def cap(ww, dd, y, up):
        n, k = max(1, int(ww / step + .5)), max(1, int(dd / step + .5))
        X, Z = np.meshgrid(np.linspace(-ww / 2, ww / 2, n + 1), np.linspace(-dd / 2, dd / 2, k + 1))
        v = np.stack([X, np.full_like(X, y), Z], -1).reshape(-1, 3); i = np.arange(k)[:, None] * (n + 1) + np.arange(n)[None]
        q = np.stack([i, i + n + 1, i + n + 2, i + 1], -1).reshape(-1, 4); return Part(v, q if up else q[:, ::-1], None, m)
    if 'Y' in faces: out.append(cap(tw, td, h, True))
    if 'y' in faces: out.append(cap(w, d, 0, False))
    return join(out)


def block(w, h, d, m='stone', c=.06, taper=0.0):
    """A dressed block with real chamfered edges, so it catches light like cut stone."""
    c = min(c, w / 4, d / 4, h / 4)
    return loft([ring(rrect(w - 2 * c, d - 2 * c, c), 0), ring(rrect(w, d, c), c), ring(rrect(w - 2 * taper, d - 2 * taper, c), h - c),
                 ring(rrect(w - 2 * taper - 2 * c, d - 2 * taper - 2 * c, c), h)], m)


def lathe(profile, n=24, m='stone', smooth=True, phase=0, flute=0, depth=0):
    """profile: (radius, y) from the bottom up. `flute` ribs pressed `depth` of the radius deep."""
    rings = []
    a = -np.arange(n) / n * TAU + phase
    for r, y in profile:
        k = 1 - depth * (.5 - .5 * np.cos(a * flute)) if flute else 1
        rings.append(np.column_stack([np.cos(a) * r * k, np.full(n, y), np.sin(a) * r * k]))
    return loft(rings, m, smooth, (profile[0][0] > .01, profile[-1][0] > .01))


def sweep(poly, profile, m='smooth', smooth=False, closed=True):
    """A moulding: profile (out, y) carried round a polygon with mitred corners."""
    p = np.asarray(poly, float); n = len(p); rings = []
    d = np.roll(p, -1, 0) - p; d /= np.linalg.norm(d, axis=1)[:, None]; nrm = np.column_stack([-d[:, 1], d[:, 0]])
    if (nrm[0] @ (p[0] + d[0] * .01 - p.mean(0))) < 0: nrm = -nrm
    b = nrm + np.roll(nrm, 1, 0); b /= (1 + (nrm * np.roll(nrm, 1, 0)).sum(1))[:, None]
    for o, y in profile: rings.append(ring(p + b * o, y))
    return loft(rings, m, smooth, (False, False), closed)


def cornice(poly, y, s=1.0, m='smooth', trim='gold'):
    """Torus roll, then the flaring cavetto and its flat fillet: the crown of an Egyptian wall."""
    a = np.linspace(-math.pi / 2, math.pi / 2, 7); tor = [(.16 * s * math.cos(t), y + .16 * s * math.sin(t) + .16 * s) for t in a]
    k = np.linspace(0, 1, 7); cav = [(.05 * s + .62 * s * (1 - math.cos(t * math.pi / 2)), y + .32 * s + .95 * s * math.sin(t * math.pi / 2) ** 1.0) for t in k]
    top = cav[-1]
    return join([sweep(poly, tor, trim, True), sweep(poly, cav, m, True),
                 sweep(poly, [top, (top[0] + .02, top[1] + .3 * s), (-.3 * s, top[1] + .3 * s)], m)])


def wall(x0, z0, x1, z1, h, t=1.0, m='stone', gaps=(), base=None, face=None, y=0, taper=0.0):
    """A straight wall from one point to another. gaps: (centre along, width, sill, head) openings."""
    L = math.hypot(x1 - x0, z1 - z0); yaw = math.atan2(-(z1 - z0), x1 - x0); out = []; at = 0.0
    def piece(a, b, lo, hi, mm=m):
        if b - a > .01 and hi - lo > .01: out.append(grid_box(b - a, hi - lo, t, mm, 2.2, faces='xXzZYy').at((a + b) / 2 - L / 2, lo, 0))
    for c, w, sill, head in sorted(gaps):
        piece(at, c - w / 2, 0, h); piece(c - w / 2, c + w / 2, 0, sill); piece(c - w / 2, c + w / 2, head, h); at = c + w / 2
        # a raised, gilded frame round every opening
        for sgn in (1, -1):
            zf = sgn * (t / 2 + .06)
            for dx in (-1, 1): out.append(block(.32, head - sill + .3, .16, 'gold', .03).at(c - L / 2 + dx * (w / 2 + .16), sill, zf))
            out.append(block(w + .95, .4, .2, 'gold', .04).at(c - L / 2, head, zf))
    piece(at, L, 0, h)
    if face:  # carved panels on both faces between the openings
        spans, at = [], .6
        for c, w, *_ in sorted(gaps): spans.append((at, c - w / 2 - .7)); at = c + w / 2 + .7
        spans.append((at, L - .6))
        lo, hi = face
        for a, b in spans:
            if b - a > 1.2:
                for sgn in (1, -1): out.append(panel(b - a, hi - lo).at((a + b) / 2 - L / 2, lo, sgn * (t / 2 + .02), 0 if sgn > 0 else math.pi))
    return join(out).at((x0 + x1) / 2, y, (z0 + z1) / 2, yaw)


def panel(w, h, m='relief', tile=4.0):
    """A carved panel facing +z. The carving tiles every `tile` m along and once over its height."""
    n = max(1, round(w / 2)); xs = np.linspace(-w / 2, w / 2, n + 1); v = [(x, y, 0) for y in (0, h) for x in xs]; k = w / (tile * h / 2.0 if h < 3 else tile * max(1, round(h / 4)) * .75)
    k = max(1, round(k)); u = np.linspace(0, k, n + 1); q = [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)]
    return Part(v, q, None, m, uvq=[[(u[i], 0), (u[i + 1], 0), (u[i + 1], 1), (u[i], 1)] for i in range(n)])


def slab(w, d, h=.3, m='floor', y=0, c=.04): return block(w, h, d, m, c).at(0, y, 0)


def stairs(w, rise, run, m='smooth', n=None, cheek=True):
    """Climbs `rise` over `run` towards -z, its foot at z 0."""
    n = n or max(1, round(rise / .17)); out = []
    for i in range(n): out.append(block(w, rise * (i + 1) / n, run / n + .02, m, .025).at(0, 0, -run * (i + .5) / n))
    if cheek:
        for s in (-1, 1):
            k = rise + .35
            v = [(0, 0, .2), (0, .45, .2), (0, k, -run), (0, 0, -run)]
            a = Part([(x, y, z) for dx in (-.28, .28) for (x, y, z) in [(p[0] + dx, p[1], p[2]) for p in v]], [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2)], None, m)
            out.append(a.at(s * (w / 2 + .28)))
    return join(out)


def column(h=9, r=.75, kind='papyrus', m='smooth', n=20, bands=True):
    """Shaft on a round base, painted bands, and a capital: open papyrus, lotus bud, palm, or crystal."""
    out = [lathe([(r * 1.55, 0), (r * 1.6, .12), (r * 1.5, .42), (r * 1.1, .46)], n, 'dark')]
    ch = min(h * .24, r * 2.7); y = h - ch - .5
    if kind == 'papyrus':
        out.append(lathe([(r * .86, .44), (r * 1.02, 1.1), (r * .98, y * .5), (r * .8, y)], n, m))
        out.append(lathe([(r * .82, y), (r * .86, y + ch * .3), (r * 1.1, y + ch * .62), (r * 1.62, y + ch * .92), (r * 1.72, y + ch)], n, 'turquoise', True, 0, 10, .07))
        out.append(lathe([(r * 1.73, y + ch - .02), (r * 1.74, y + ch + .07), (r * .8, y + ch + .08)], n, 'gold'))
    elif kind == 'lotus':
        out.append(lathe([(r * .95, .44), (r * .98, y * .5), (r * .82, y)], n + 4, m, True, 0, 8, .14))
        out.append(lathe([(r * .84, y), (r * 1.22, y + ch * .2), (r * 1.18, y + ch * .5), (r * .78, y + ch)], n + 4, 'lapis', True, 0, 8, .16))
    elif kind == 'palm':
        out.append(lathe([(r * .95, .44), (r * .92, y * .5), (r * .78, y)], n, m))
        for i in range(9):
            a = i / 9 * TAU; q = []
            pts = [(r * .74, 0, .2), (r * .95, ch * .4, .26), (r * 1.3, ch * .8, .25), (r * 1.62, ch * .98, .13), (r * 1.72, ch * .86, .02)]
            v = [(p[0], y + p[1], s * p[2] * r * 1.6) for p in pts for s in (-1, 1)]
            q = [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(4)]
            leaf = Part(v, q, None, 'gold', True); back = leaf.copy(); back.v[:, 1] -= .05; back.q = back.q[:, ::-1]
            out.append(join([leaf, back]).at(yaw=a))
        out.append(lathe([(r * .78, y), (r * .85, y + ch)], n, m))
    else:
        out.append(lathe([(r * .9, .44), (r * .8, y)], 6, m, False))
        out.append(lathe([(r * .82, y), (r * 1.4, y + ch * .7), (r * .6, y + ch)], 6, 'crystal', False))
    if bands:
        for k, mm in ((.0, 'gold'), (.32, 'lapis'), (.62, 'gold')): out.append(lathe([(r * .9, y - .2 - k * 1.2), (r * .95, y - .14 - k * 1.2), (r * .95, y - .02 - k * 1.2), (r * .9, y + .02 - k * 1.2)], n, mm))
    out.append(block(r * 2.0, .5, r * 2.0, m, .04).at(0, h - .5, 0))
    return join(out)


def obelisk(h=22, w=2.2):
    b = block(w * 1.9, 1.3, w * 1.9, 'dark', .1); t = w * .66
    shaft = grid_box(w, h - 1.3 - w, w, 'smooth', 3, top=(t, t)).at(0, 1.3, 0); y = h - w
    out = [b, shaft, loft([ring(rect(t, t), y), ring(rect(.02, .02), h + .4)], 'gold', False, (False, False))]
    for i in range(4): out.append(panel(w * .5, (h - w) * .82, tile=1.0).at(0, 2.2, w * .485, 0, 1, -(w - t) / 2 / (h - 1.3 - w)).at(yaw=i * math.pi / 2))
    return join(out)


def crystal(h=3, r=.6, n=6, m='crystal', seed=0, lean=.0):
    g = np.random.default_rng(seed); a = ngon(n, r, g.uniform(0, 1)); j = 1 + g.uniform(-.14, .14, (n, 1)); a = a * j
    return loft([ring(a * .72, 0), ring(a, h * .16), ring(a * .92, h * .7), ring(a * .06 + g.uniform(-.1, .1, 2) * r, h)], m, False, (True, True)).at(roll=lean)


def cluster(k=7, h=3, r=.5, m='crystal', seed=0):
    g = np.random.default_rng(seed)
    return join([crystal(h * g.uniform(.35, 1), r * g.uniform(.5, 1), 6, m, seed + i, g.uniform(.1, .6) if i else 0).at(yaw=i * 2.4).at(math.cos(i * 2.4) * r * .8 * (i > 0), -.1, math.sin(i * 2.4) * r * .8 * (i > 0)) for i in range(k)])


def pylon(w=16, h=22, d=6, m='stone'):
    """One tower of a gateway, leaning walls, corner rolls, carved face and crown, standing on y 0 and facing +z."""
    t = h * .075; out = [grid_box(w, h, d, m, 2.4, taper=t)]
    for sx in (-1, 1):
        for sz in (-1, 1):
            v0, v1 = np.array([sx * w / 2, 0, sz * d / 2]), np.array([sx * (w / 2 - t), h, sz * (d / 2 - t)]); out.append(rod(v0, v1, .24, 'smooth'))
    out.append(cornice(rect(w - 2 * t, d - 2 * t), h, 1.5))
    for sgn in (1, -1):
        for lo, hi in ((1.6, h * .42), (h * .48, h * .86)):
            zz = d / 2 - t * (lo / h) + .03
            out.append(panel(w * .76 - t, hi - lo, tile=4).at(0, 0, 0, 0, 1, -t / h).at(0, lo, zz).at(yaw=0 if sgn > 0 else math.pi))
    return join(out)


def rod(a, b, r=.1, m='gold', n=8, r2=None):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; L = np.linalg.norm(d); d /= L
    u = np.cross(d, [0, 0, 1] if abs(d[2]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(d, u); t = np.arange(n) / n * TAU
    c = np.cos(t)[:, None] * u + np.sin(t)[:, None] * w
    p = loft([a + c * r, b + c * (r if r2 is None else r2)], m, True); 
    return p


def tube(pts, r=.1, m='gold', n=8, closed=False):
    P = np.asarray(pts, float); k = len(P); rings = []; T = np.roll(P, -1, 0) - np.roll(P, 1, 0) if closed else np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]; u = np.cross(T[0], [0, 1, 0.01]); u /= np.linalg.norm(u); a = np.arange(n) / n * TAU
    rr = np.broadcast_to(r, k)
    for i in range(k):
        u = u - T[i] * (u @ T[i]); u /= np.linalg.norm(u); w = np.cross(T[i], u)
        rings.append(P[i] + rr[i] * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w))
    if closed: rings.append(rings[0])
    return loft(rings, m, True, (not closed, not closed))


def torus(R, r=.1, m='gold', n=64, k=10, arc=(0, TAU), plane='xy'):
    a = np.linspace(arc[0], arc[1], n, endpoint=arc[1] - arc[0] < TAU - 1e-6)
    c, s = np.cos(a) * R, np.sin(a) * R; z = np.zeros_like(a)
    return tube(np.column_stack([c, s, z] if plane == 'xy' else [c, z, s]), r, m, k, closed=arc[1] - arc[0] >= TAU - 1e-6)


def disc(r, m='floor', n=48, y=0, inner=0, rings=None):
    """A flat round floor, looking up; a hair above whatever cap it lies on."""
    y = y + .012
    rr = np.linspace(inner, r, (rings or max(2, int((r - inner) / 2.5))) + 1); a = -np.arange(n) / n * TAU; v = []; q = []; t = []
    for i, k in enumerate(rr): v += [(math.cos(b) * k, y, math.sin(b) * k) for b in a]
    for i in range(len(rr) - 1):
        for j in range(n): q.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)[::-1])
    return Part(v, q, t, m)


def star(points=12, step=5, r=10, w=.18, m='gold', y=.02):
    """A star polygon {points/step} as flat inlay: the notes of a scale joined in fifths."""
    out = []; p = [(math.cos(i / points * TAU) * r, math.sin(i / points * TAU) * r) for i in range(points)]
    for i in range(points):
        a, b = np.array(p[i]), np.array(p[(i + step) % points]); d = b - a; d /= np.linalg.norm(d); n = np.array([-d[1], d[0]]) * w / 2
        v = [(*(a + n),), (*(b + n),), (*(b - n),), (*(a - n),)]; out.append(Part([(x, y + i * .0006, z) for x, z in v], [(0, 1, 2, 3)], None, m))
    r_ = join(out); return r_


def dome(r, m='lapis', n=40, k=10, h=None, open_=0.0, y=0, inside=None):
    a = np.linspace(0, math.pi / 2 * (1 - open_), k + 1); h = h or r
    prof = [(r * math.cos(t), y + h * math.sin(t)) for t in a]; out = [lathe(prof, n, m, True)]
    if open_: out[0] = loft([np.column_stack([np.cos(-np.arange(n) / n * TAU) * p, np.full(n, yy), np.sin(-np.arange(n) / n * TAU) * p]) for p, yy in prof], m, True, (False, False))
    if inside:
        i = loft([np.column_stack([np.cos(-np.arange(n) / n * TAU) * p * .97, np.full(n, y + (yy - y) * .97), np.sin(-np.arange(n) / n * TAU) * p * .97]) for p, yy in prof], inside, True, (False, not open_)); i.q = i.q[:, ::-1]; i.t = i.t[:, ::-1]; out.append(i)
    return join(out)


def palm_tree(h=8, seed=0):
    g = np.random.default_rng(seed); b = g.uniform(-.8, .8, 2); pts = [(b[0] * t * t, h * t, b[1] * t * t) for t in np.linspace(0, 1, 8)]
    out = [tube(pts, np.linspace(.28, .17, 8), 'wood', 8)]; top = pts[-1]
    for i in range(15):
        a = i * 2.39996 + g.uniform(-.1, .1); up = g.uniform(.1, 1.0); L = g.uniform(2.6, 3.6); v = []; k = 6
        for j in range(k + 1):
            t = j / k; x = L * t * (1 - .15 * up * t); y = up * L * t * .75 - 1.5 * L * .42 * t * t; w = .42 * math.sin(math.pi * min(1, t * .9 + .1)) ** .6
            v += [(x, y - .16 * w, -w), (x, y + .1, 0), (x, y - .16 * w, w)]
        q = [(3 * j + s, 3 * j + s + 1, 3 * j + s + 4, 3 * j + s + 3) for j in range(k) for s in (0, 1)]
        out.append(Part(v, q, None, 'leaf', True).at(yaw=a).at(*top))
    return join(out)


def bush(r=.8, seed=0, m='leaf', n=26):
    g = np.random.default_rng(seed); out = []
    for i in range(n):
        a, e = g.uniform(0, TAU), g.uniform(.15, 1.4); d = np.array([math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e)]); L = r * g.uniform(.7, 1.1)
        s = np.cross(d, [0, 1, 0]); s /= np.linalg.norm(s); w = L * .2; p = d * L * .15
        v = [p, p + d * L * .5 + s * w, p + d * L - [0, L * .12, 0], p + d * L * .5 - s * w]; out.append(Part(v, [(0, 1, 2, 3)], None, m))
    return join(out)


def brazier(h=1.4, m='gold'):
    return join([lathe([(.34, 0), (.36, .06), (.09, .16), (.07, h * .55), (.12, h * .62), (.42, h * .84), (.48, h), (.4, h), (.05, h * .86)], 14, m), lathe([(.36, h * .93), (.2, h * .98), (.02, h * 1.02)], 10, 'glow')])


def bench(w=2.4): return join([block(w, .12, .6, 'smooth', .03).at(0, .4, 0), block(.3, .4, .5, 'stone', .03).at(-w * .36), block(.3, .4, .5, 'stone', .03).at(w * .36)])


def planter(w=2.4, d=1.2, seed=0): return join([block(w, .6, d, 'smooth', .06), block(w - .3, .05, d - .3, 'ground', .01).at(0, .58, 0)] + [bush(.7, seed + i).at((i - 1) * w * .3, .6, 0) for i in range(3)])


def awning(w=4, d=3, h=2.7, m='cloth'):
    k = 6; v = []; 
    for i in range(k + 1):
        t = i / k; sag = -.25 * math.sin(math.pi * t)
        v += [(-w / 2, h + .5 * (1 - t) + sag, -d / 2 + d * t), (w / 2, h + .5 * (1 - t) + sag, -d / 2 + d * t)]
    q = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(k)]; top = Part(v, q, None, m, True, uvq=[[(0, i / k), (0, (i + 1) / k), (1, (i + 1) / k), (1, i / k)] for i in range(k)]); under = top.copy(); under.v[:, 1] -= .03; under.q = under.q[:, ::-1]; under.uq = under.uq[:, ::-1]
    return join([top, under] + [rod((sx * w / 2, 0, sz * d / 2), (sx * w / 2, h + (.5 if sz < 0 else 0), sz * d / 2), .06, 'wood') for sx in (-1, 1) for sz in (-1, 1)])


# ---- to Blender ------------------------------------------------------------------------------------------------------------
def to_object(part, name, uv_scale=.25):
    """A Blender mesh object: game frame turned to z-up, box-projected UVs in metres where a face brings none of its own."""
    import bpy
    p = part; nq, nt = len(p.q), len(p.t); v = np.column_stack([p.v[:, 0], -p.v[:, 2], p.v[:, 1]])
    me = bpy.data.meshes.new(name); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel())
    loops = np.concatenate([p.q.ravel(), p.t.ravel()]); me.loops.add(len(loops)); me.loops.foreach_set('vertex_index', loops)
    start = np.concatenate([np.arange(nq) * 4, nq * 4 + np.arange(nt) * 3]); me.polygons.add(nq + nt); me.polygons.foreach_set('loop_start', start)
    mats = np.concatenate([p.qm, p.tm]); used = sorted(set(mats.tolist())); remap = {k: i for i, k in enumerate(used)}
    for k in used: me.materials.append(material(MATS[k]))
    me.polygons.foreach_set('material_index', [remap[k] for k in mats.tolist()]); me.polygons.foreach_set('use_smooth', np.concatenate([p.qs, p.ts]).astype(bool))
    # UVs
    g = p.v; uv = np.zeros((len(loops), 2))
    for F, off, own in ((p.q, 0, p.uq), (p.t, nq * 4, None)):
        if not len(F): continue
        k = F.shape[1]; c = g[F]; n = np.cross(c[:, 1] - c[:, 0], c[:, 2] - c[:, 0]) if k == 3 else np.cross(c[:, 2] - c[:, 0], c[:, 3] - c[:, 1])
        ax = np.abs(n).argmax(1); U = np.where(ax[:, None] == 0, c[:, :, 2], c[:, :, 0]) * uv_scale; W = np.where(ax[:, None] == 1, c[:, :, 2], c[:, :, 1]) * uv_scale
        u = np.stack([U, W], -1)
        if own is not None: has = ~np.isnan(own[:, 0, 0]); u[has] = own[has]
        uv[off:off + len(F) * k] = u.reshape(-1, 2)
    me.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.ravel()); me.update(calc_edges=True); me.validate()
    ob = bpy.data.objects.new(name, me); return ob


LOOK = dict(stone=((.70, .50, .30), 0, .85), smooth=((.83, .70, .52), 0, .6), relief=((.80, .62, .40), 0, .7), gold=((1.0, .70, .30), .82, .36), bronze=((.42, .25, .12), 1, .38),
            lapis=((.03, .07, .30), .1, .25), turquoise=((.05, .45, .45), .1, .28), crystal=((.35, .85, 1.0), 0, .05), violet=((.45, .25, .95), 0, .08), glow=((1, .8, .45), 0, .4),
            floor=((.72, .60, .44), 0, .32), cloth=((.75, .25, .16), 0, .9), stars=((.02, .04, .2), .1, .5), silver=((.85, .88, .95), 1, .2), dark=((.13, .11, .10), 0, .4),
            leaf=((.08, .24, .06), 0, .7), plaster=((.86, .76, .60), 0, .9), wood=((.25, .13, .06), 0, .75), glass=((.6, .9, 1), 0, .03), ground=((.55, .42, .26), 0, .95))


def material(name):
    import bpy
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c, metal, rough = LOOK[name]
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if name in ('crystal', 'violet', 'glow'): b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = 6 if name == 'glow' else .7
    if name in ('glass', 'crystal', 'violet'): b.inputs['Transmission Weight'].default_value = .8
    return m
