"""The peoples of the Lyran system: ten sculpted, skinned bodies with faces that blink, smile and speak.
Bodies stand on the same skeletons as Lemuria's motion library (skeleton.json, taken from its rest poses), so every walk,
dance and gesture there plays on them unchanged; tails, wings and ears have bones of their own.
One mesh, one material each: COLOR_0 paint x ambient shade, TEXCOORD_0 = (glow, dye mask), TEXCOORD_1 = (roughness, metal).
python people.py <out folder> [name ...]"""
import json, math, os, struct, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from sdf import Sculpt, thin, _rot

HERE = os.path.dirname(os.path.abspath(__file__)); SKEL = json.load(open(f'{HERE}/skeleton.json')); TAU = math.tau
V = lambda *a: np.array(a, float)
GOLD, LAPIS, TURQ, CARN = (.95, .62, .2), (.05, .11, .42), (.07, .5, .5), (.62, .16, .08)
GOLDM = dict(rough=.28, metal=.9)


def qm(a, b): x, y, z, w = a; X, Y, Z, W = b; return V(w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z)
def qr(q, v): u = q[:3]; t = 2 * np.cross(u, v); return v + q[3] * t + np.cross(u, t)
def qi(q): return V(-q[0], -q[1], -q[2], q[3])


class Rig:
    def __init__(s, sex):
        s.j = [dict(n=j['n'], parent=j['parent'], p=V(*j['p']), q=V(*j['q'])) for j in SKEL[sex]]; s.w = {}; s.sex = sex
        for j in s.j: P, Q = s.w.get(j['parent'], (V(0, 0, 0), V(0, 0, 0, 1))); s.w[j['n']] = (P + qr(Q, j['p']), qm(Q, j['q']))
    def add(s, n, parent, at):
        """An extra bone at a place in the body, turned like the world, not like its parent."""
        P, Q = s.w[parent]; s.j.append(dict(n=n, parent=parent, p=qr(qi(Q), V(*at) - P), q=qi(Q))); s.w[n] = (V(*at), V(0, 0, 0, 1))
    def __getitem__(s, n): return s.w[n][0].copy()
    def index(s, n): return next(i for i, j in enumerate(s.j) if j['n'] == n)


class Body:
    def __init__(s, rig): s.rig = rig; s.parts = []; s.face = None
    def add(s, v, t, col, W, rough=.7, metal=0., glow=0., dye=0., flat=False, morph=None, ao=None, both=False):
        """v, t: mesh. col: one colour or per vertex. W: bone name, or {bone: weights}. morph: {name: offsets}."""
        v = np.asarray(v, float); t = np.asarray(t, int).reshape(-1, 3); n = len(v); col = np.broadcast_to(np.asarray(col, float), (n, 3)).copy()
        w = np.zeros((n, len(s.rig.j)))
        for b, k in ({W: 1.0} if isinstance(W, str) else W).items(): w[:, s.rig.index(b)] += k
        m = {k: np.asarray(o, float) for k, o in (morph or {}).items()}; f = lambda a: np.broadcast_to(np.asarray(a, float), n).copy(); a = [f(rough), f(metal), f(glow), f(dye), f(1. if ao is None else ao)]
        if both: t = np.vstack([t, t[:, ::-1] + n]); v = np.vstack([v, v]); col = np.vstack([col, col]); w = np.vstack([w, w]); a = [np.concatenate([x, x]) for x in a]; m = {k: np.vstack([o, o]) for k, o in m.items()}
        if flat: i = t.ravel(); v, col, w = v[i], col[i], w[i]; a = [x[i] for x in a]; m = {k: o[i] for k, o in m.items()}; t = np.arange(len(i)).reshape(-1, 3)
        fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); N = np.zeros_like(v)
        for k in range(3): np.add.at(N, t[:, k], fn)
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); s.parts.append(dict(v=v, t=t, n=N, c=col, w=w, a=a, m=m)); return s
    def sculpt(s, S, h, faces, base, rough=.7, weights=None, sharp=60, tone=None, **kw):
        """Skins a Sculpt; paint, bone weights and ambient shade come from its own primitives."""
        lo = kw.pop('lo', None); hi = kw.pop('hi', None); v, t = S.mesh(h, lo=lo, hi=hi); v, t = thin(v, t, faces); col = S.colours(v, base, sharp); w = {}
        if weights is None:
            tot = np.full(len(v), 1e-9)
            for f, a, b, k, op, c, bone in S.p:
                if not bone or op != 'add': continue
                d = np.full(len(v), 1.); near = ((v > a - .1) & (v < b + .1)).all(1)
                if near.any(): d[near] = f(v[near])
                g = np.exp(-42 * np.maximum(d, -.03)); w[bone] = np.maximum(w.get(bone, 0), g)
            for g in w.values(): tot = tot + g
            w = {b: g / tot for b, g in w.items()}
        else: w = weights(v)
        fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); N = np.zeros_like(v)
        for k in range(3): np.add.at(N, t[:, k], fn)
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); ao = np.ones(len(v))
        for r in (.012, .035):
            q = v + N * r; d = np.full(len(v), r)
            for f, a, b, k, op, *_ in S.p:
                if op != 'add': continue
                near = ((q > a - .01) & (q < b + .01)).all(1)
                if near.any(): d[near] = np.minimum(d[near], np.maximum(f(q[near]), 0))
            ao *= .62 + .38 * d / r
        if tone is not None: col = tone(v, N, col)
        return s.add(v, t, col, w, rough=rough, ao=ao, morph=s.morphs(v) if s.face and kw.pop('face', False) else None, **{k: q for k, q in kw.items() if k != 'face'})
    def morphs(s, v):
        """smile: the corners of the mouth go up and back. jaw: everything under the mouth line turns about the hinge."""
        F = s.face; r = F['r']; my, mz, mw = F['mouth']; out = {}; o = np.zeros_like(v)
        for sx in (-1, 1): g = np.exp(-((v - V(sx * mw, my, mz - .1 * r)) ** 2).sum(1) / (2 * (.26 * r) ** 2)); o += g[:, None] * V(sx * .1 * r, .2 * r, -.06 * r)
        out['smile'] = o; hy, hz = F['hinge']; a = .3; line = my + (v[:, 2] - mz) * (hy - my) / (hz - mz); k = np.clip((line - v[:, 1]) / (.05 * r), 0, 1) * np.clip((v[:, 2] - hz) / (.45 * r), 0, 1) * np.clip((v[:, 1] - F['chin']) / (.3 * r), 0, 1)
        y, z = v[:, 1] - hy, v[:, 2] - hz; c, q = math.cos(a), math.sin(a); out['jaw'] = np.column_stack([0 * y, (y * c - z * q - y) * k, (y * q + z * c - z) * k]); return out
    def write(s, path, name, extras):
        P = s.parts; off = np.cumsum([0] + [len(p['v']) for p in P]); v = np.vstack([p['v'] for p in P]).astype('f4'); n = np.vstack([p['n'] for p in P]).astype('f4'); t = np.vstack([p['t'] + o for p, o in zip(P, off)]); W = np.vstack([p['w'] for p in P])
        A = [np.concatenate([p['a'][i] for p in P]) for i in range(5)]; col = np.clip(np.vstack([p['c'] for p in P]) * A[4][:, None], 0, 1).astype('f4'); idx = np.argsort(-W, 1)[:, :4]; ww = np.take_along_axis(W, idx, 1); ww /= ww.sum(1, keepdims=True); ww = ww.astype('f4'); idx = np.where(ww > 0, idx, 0).astype('u2')
        names = ['blink', 'smile', 'jaw']; mor = [np.vstack([p['m'].get(k, np.zeros_like(p['v'])) for p in P]).astype('f4') for k in names]; J = s.rig.j; ib = []
        for j in J:
            p, q = s.rig.w[j['n']]; x, y, z, w = q; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]); M = np.eye(4); M[:3, :3] = R.T; M[:3, 3] = -R.T @ p; ib.append(M.T.ravel())
        blob = b''; views, acc = [], []
        def put(a, typ, ct, target=None, mm=False):
            nonlocal blob
            a = np.ascontiguousarray(a); blob += b'\0' * (-len(blob) % 4); views.append(dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes, **({'target': target} if target else {}))); blob += a.tobytes(); d = dict(bufferView=len(views) - 1, componentType=ct, count=len(a) if typ != 'SCALAR' else a.size, type=typ)
            if mm: d |= dict(min=a.min(0).tolist(), max=a.max(0).tolist())
            acc.append(d); return len(acc) - 1
        at = dict(POSITION=put(v, 'VEC3', 5126, 34962, True), NORMAL=put(n, 'VEC3', 5126, 34962), COLOR_0=put(col, 'VEC3', 5126, 34962), TEXCOORD_0=put(np.column_stack([A[2], A[3]]).astype('f4'), 'VEC2', 5126, 34962), TEXCOORD_1=put(np.column_stack([A[0], A[1]]).astype('f4'), 'VEC2', 5126, 34962), JOINTS_0=put(idx, 'VEC4', 5123, 34962), WEIGHTS_0=put(ww, 'VEC4', 5126, 34962))
        prim = dict(attributes=at, indices=put(t.astype('u4').ravel(), 'SCALAR', 5125, 34963), material=0, targets=[dict(POSITION=put(m, 'VEC3', 5126, 34962, True)) for m in mor]); inv = put(np.array(ib, 'f4'), 'MAT4', 5126)
        nodes = [dict(name=j['n'], translation=j['p'].tolist(), rotation=j['q'].tolist()) for j in J]
        for i, j in enumerate(J):
            c = [k for k, q in enumerate(J) if q['parent'] == j['n']]
            if c: nodes[i]['children'] = c
        nodes += [dict(name=name, mesh=0, skin=0), dict(name=name + '-rig', children=[0, len(J)], extras=extras)]
        g = dict(asset=dict(version='2.0', generator='Lemuria Worlds, assets/source/lyra/people.py'), scene=0, scenes=[dict(nodes=[len(nodes) - 1])], nodes=nodes, skins=[dict(joints=list(range(len(J))), inverseBindMatrices=inv, skeleton=0)], materials=[dict(name='being', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=.7))],
                 meshes=[dict(name=name, primitives=[prim], weights=[0, 0, 0], extras=dict(targetNames=names))], accessors=acc, bufferViews=views, buffers=[dict(byteLength=len(blob) + (-len(blob) % 4))])
        j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); blob += b'\0' * (-len(blob) % 4); open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x4E4942) + blob); return len(t), len(v)


# ---- surfaces ---------------------------------------------------------------------------------------------------------------------
def skin_of(rings):
    """Closed rings (k, n, 3) -> vertices, triangles facing out for rings that run counter-clockwise seen from above, top first."""
    R = np.asarray(rings); k, n = R.shape[:2]; i = np.arange(k - 1)[:, None] * n; j = np.arange(n)[None]; a, b = i + j, i + (j + 1) % n; q = np.stack([a, a + n, b + n, b], -1).reshape(-1, 4); return R.reshape(-1, 3), np.vstack([q[:, [0, 2, 1]], q[:, [0, 3, 2]]])[:, ::-1]


def oval(c, rx, rz, n=40, wave=0, amp=0, front=0):
    a = -np.arange(n) / n * TAU + TAU / 4; r = 1 + amp * np.cos(a * wave); return np.column_stack([c[0] + np.cos(a) * rx * r, np.full(n, c[1]) + front * np.sin(a), c[2] + np.sin(a) * rz * r])


def torus(c, rx, rz, r, n=36, m=8, tilt=0):
    a = np.arange(n) / n * TAU; b = np.arange(m) / m * TAU; A, B = np.meshgrid(a, b, indexing='ij'); v = np.stack([c[0] + np.cos(A) * (rx + r * np.cos(B)), c[1] + r * np.sin(B) + tilt * np.sin(A) * rz, c[2] + np.sin(A) * (rz + r * np.cos(B))], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(n), np.arange(m), indexing='ij'); f = lambda x, y: (x % n) * m + y % m; q = np.stack([f(i, j), f(i, j + 1), f(i + 1, j + 1), f(i + 1, j)], -1).reshape(-1, 4); return v, np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def sleeve(a, b, r0, r1, n=20, k=5, bulge=0):
    a, b = V(*a), V(*b); d = b - a; d /= np.linalg.norm(d); u = np.cross(d, V(0, 0, 1)); u /= np.linalg.norm(u); w = np.cross(d, u); th = np.arange(n) / n * TAU; R = []
    for i in range(k + 1): t = i / k; r = r0 + (r1 - r0) * t + bulge * math.sin(t * math.pi); R.append(a + (b - a) * t + r * (np.cos(th)[:, None] * u + np.sin(th)[:, None] * w))
    v, t = skin_of(R); m = v[t].mean(1); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); c = a + np.clip(((m - a) @ d), 0, None)[:, None] * d; return v, (t if ((m - c) * fn).sum() > 0 else t[:, ::-1])


def eye(c, R, yaw, iris, slit=0, white=(.93, .9, .84), n=26, m=16, size=.52):
    """An eyeball looking along +z: pupil, ring of iris, white; slit > 0 makes the pupil tall."""
    th = np.concatenate([np.linspace(0, .75, 11), np.linspace(.9, 2.2, m - 11)]); a = np.arange(n) / n * TAU; v, col = [], []
    for t in th:
        for q in a:
            x, y = math.sin(t) * math.cos(q), math.sin(t) * math.sin(q); v.append((x, y, math.cos(t))); d = math.hypot(x * (1 + 2.2 * slit), y * (1 - .25 * slit)); e = math.hypot(x, y); f = .72 + .28 * math.cos(q * 13)
            col.append((.01, .01, .012) if d < .2 else tuple(i * f * (.7 + .8 * e) for i in iris) if e < size else (.05, .035, .03) if e < size + .06 else white)
    v = np.array(v) * R @ _rot((0, yaw, 0)).T + c; i, j = np.meshgrid(np.arange(len(th) - 1), np.arange(n), indexing='ij'); q = np.stack([i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n], -1).reshape(-1, 4); return v, np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), np.array(col)


def lids(c, R, yaw, slant, open_=.62, n=16, m=7):
    """Upper and lower lid as bands of a slightly larger ball; the blink morph swings them shut."""
    M = _rot((0, yaw, 0)) @ _rot((0, 0, slant)); out = []
    for up in (1, -1):
        def band(edge):
            v = []
            for i in range(m + 1):
                p = (1.75 + (edge - 1.75) * i / m)
                for j in range(n + 1): a = -1.45 + 2.9 * j / n; e = p * math.cos(a * .82) ** .6 if i == m or p < edge * 1.2 else p; v.append((math.sin(a) * math.cos(e * .98), up * math.sin(e), math.cos(a) * math.cos(e * .98)))
            return np.array(v) * R * 1.07 @ M.T + c
        a, b = band(open_ if up > 0 else open_ * 1.05), band(-.12 if up > 0 else .12); i, j = np.meshgrid(np.arange(m), np.arange(n), indexing='ij'); k = n + 1; q = np.stack([i * k + j, (i + 1) * k + j, (i + 1) * k + j + 1, i * k + j + 1], -1).reshape(-1, 4); t = np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); out.append((a, t if up > 0 else t[:, ::-1], b - a))
    return out


def feather(L, w, bend=.1, n=7):
    v = []
    for i in range(n + 1): t = i / n; k = w * (math.sin(min(1, t * 1.6) * math.pi / 2)) * (1 - t ** 5) + .002; y = -bend * t * t; v += [(-k * .35, y, L * t), (0, y + .006, L * t), (k * .65, y, L * t)]
    q = [(3 * i + c, 3 * i + c + 1, 3 * i + c + 4, 3 * i + c + 3) for i in range(n) for c in (0, 1)]; q = np.array(q); return np.array(v), np.vstack([q[:, [0, 2, 1]], q[:, [0, 3, 2]]])


# ---- heads: every one in units of r, the half width of the skull, from its centre -----------------------------------------------------
def head(kind, s, c, r, P):
    """Adds a head to the Sculpt. Returns eye and mouth places."""
    at = lambda a, b, d: (c[0] + a * r, c[1] + b * r, c[2] + d * r); f = lambda *a: tuple(x * r for x in a); kw = dict(bone='Head'); A, B, D = P['skin'], P['pale'], P['deep']; dark = tuple(x * .22 for x in A)
    if kind == 'lyran':
        s.ball(at(0, .12, -.02), f(.98, 1.02, 1.08), k=.2 * r, col=A, **kw); s.ball(at(0, -.3, .62), f(.58, .46, .6), k=.28 * r, col=A, **kw); s.cone(at(0, .42, .72), at(0, -.08, 1.12), .2 * r, .17 * r, k=.2 * r, col=A, **kw)
        s.both('ball', at(.23, -.33, 1.0), f(.27, .23, .25), k=.09 * r, col=B, **kw); s.ball(at(0, -.6, .82), f(.27, .17, .28), k=.12 * r, col=B, **kw); s.ball(at(0, -.07, 1.2), f(.2, .12, .1), k=.05 * r, col=(.16, .06, .05), **kw)
        s.both('cone', at(.2, .48, .82), at(.66, .56, .55), .1 * r, .07 * r, k=.13 * r, col=D, **kw); s.both('ball', at(.62, -.12, .42), f(.32, .36, .42), k=.25 * r, col=A, **kw); s.both('ball', at(.4, .2, .78), f(.23, .15, .2), k=.05 * r, op='cut', rot=(0, .3, .25))
        s.both('cone', at(.66, .78, -.02), at(.94, 1.28, -.05), .32 * r, .1 * r, k=.12 * r, flat=(1, 1, .6), col=A, **kw); s.both('ball', at(.82, 1.02, .16), f(.16, .24, .12), k=.05 * r, op='cut', rot=(0, 0, -.5), col=(.45, .2, .16))
        s.both('path', [at(0, -.3, 1.3), at(.1, -.46, 1.22), at(.34, -.5, 1.02), at(.5, -.42, .82)], f(.03, .035, .035, .02), k=.03 * r, op='cut', col=dark); return dict(eye=(.4, .2, .7), R=.205, yaw=.24, slant=.24, slit=.35, mouth=(-.47, 1.05, .42), hinge=(-.15, .05), chin=-1.0, size=.6)
    if kind == 'jackal':
        s.ball(at(0, .12, -.05), f(.9, .95, 1.05), k=.2 * r, col=A, **kw); s.path([at(0, -.02, .6), at(0, -.2, 1.2), at(0, -.28, 1.72)], f(.5, .34, .22), k=.22 * r, col=A, **kw); s.path([at(0, -.45, .6), at(0, -.52, 1.55)], f(.28, .14), k=.1 * r, col=D, **kw); s.ball(at(0, -.18, 1.9), f(.14, .11, .09), k=.05 * r, col=(.02, .02, .03), **kw)
        s.both('cone', at(.2, .42, .72), at(.6, .52, .5), .1 * r, .06 * r, k=.13 * r, col=A, **kw); s.both('ball', at(.55, -.12, .4), f(.3, .32, .42), k=.25 * r, col=A, **kw); s.both('ball', at(.4, .18, .74), f(.21, .13, .2), k=.05 * r, op='cut', rot=(0, .45, .3))
        s.both('path', [at(.5, .75, -.1), at(.66, 1.6, -.12), at(.7, 2.35, -.08)], f(.3, .26, .05), k=.12 * r, flat=(1, 1, .55), col=A, **kw); s.both('path', [at(.55, .95, .1), at(.68, 1.6, .06), at(.7, 2.1, .02)], f(.12, .15, .03), k=.05 * r, op='cut', col=(.35, .2, .25))
        s.both('path', [at(0, -.42, 1.95), at(.17, -.42, 1.6), at(.33, -.36, 1.0), at(.42, -.26, .8)], f(.03, .035, .035, .02), k=.03 * r, op='cut', col=dark); return dict(eye=(.4, .18, .66), R=.19, yaw=.4, slant=.3, slit=0, mouth=(-.38, 1.35, .3), hinge=(-.15, .05), chin=-.95, size=.62)
    if kind == 'avian':
        s.ball(at(0, .12, -.05), f(.92, .98, 1.08), k=.2 * r, col=A, **kw); s.ball(at(0, -.3, .3), f(.66, .55, .65), k=.25 * r, col=B, **kw); s.path([at(0, .1, .75), at(0, .06, 1.2), at(0, -.12, 1.52), at(0, -.42, 1.62)], f(.3, .25, .15, .03), k=.1 * r, col=(.85, .55, .12), **kw); s.path([at(0, -.22, .75), at(0, -.28, 1.18), at(0, -.3, 1.36)], f(.2, .13, .05), k=.05 * r, col=(.7, .42, .1), **kw)
        s.both('cone', at(.22, .5, .72), at(.74, .52, .35), .11 * r, .06 * r, k=.12 * r, col=D, **kw); s.both('ball', at(.5, .2, .66), f(.22, .18, .2), k=.05 * r, op='cut', rot=(0, .6, .1)); s.both('path', [at(.62, .0, .6), at(.72, -.3, .45), at(.62, -.62, .3)], f(.1, .13, .04), k=.05 * r, col=D, **kw)
        for i in range(5): s.path([at(0, .95 - i * .1, .3 - i * .22), at(0, 1.35 - i * .12, -.35 - i * .24), at(0, 1.32 - i * .2, -.9 - i * .2)], f(.12, .11, .02), k=.05 * r, col=D if i % 2 else A, **kw)
        s.both('path', [at(0, -.17, 1.42), at(.2, -.13, 1.05), at(.4, -.05, .72)], f(.02, .03, .02), k=.02 * r, op='cut', col=dark); return dict(eye=(.52, .19, .55), R=.2, yaw=.62, slant=.08, slit=0, mouth=(-.16, 1.05, .22), hinge=(-.1, .2), chin=-.9, size=.74)
    if kind == 'dragon':
        s.ball(at(0, .1, -.1), f(.95, .88, 1.1), k=.2 * r, col=A, **kw); s.path([at(0, 0, .55), at(0, -.1, 1.15), at(0, -.12, 1.6)], f(.6, .48, .36), k=.25 * r, flat=(1, .75, 1), col=A, **kw); s.path([at(0, -.5, .4), at(0, -.48, 1.5)], f(.46, .25), k=.1 * r, flat=(1, .6, 1), col=B, **kw)
        s.both('ball', at(.2, .1, 1.72), f(.1, .08, .12), k=.08 * r, col=A, **kw); s.both('cone', at(.22, .48, .85), at(.78, .56, .3), .14 * r, .1 * r, k=.1 * r, col=D, **kw); s.both('ball', at(.5, .22, .66), f(.2, .14, .2), k=.05 * r, op='cut', rot=(0, .55, .25))
        s.both('path', [at(.48, .72, -.1), at(.72, 1.15, -.7), at(.74, 1.3, -1.4), at(.6, 1.65, -1.85)], f(.22, .19, .12, .02), k=.08 * r, col=(.72, .62, .42), **kw); s.both('path', [at(.85, .1, -.2), at(1.15, .12, -.75)], f(.2, .03), k=.08 * r, col=D, **kw); s.both('path', [at(.8, -.3, -.1), at(1.02, -.4, -.65)], f(.17, .03), k=.08 * r, col=D, **kw)
        for i in range(5): s.cone(at(0, .3 + .5 * min(1, i / 2), 1.0 - i * .4), at(0, .55 + .62 * min(1, i / 2), .86 - i * .46), .1 * r, .015 * r, k=.04 * r, col=D, **kw)
        s.both('path', [at(0, -.34, 1.95), at(.3, -.32, 1.6), at(.5, -.28, 1.0), at(.58, -.18, .7)], f(.03, .035, .035, .02), k=.03 * r, op='cut', col=dark); return dict(eye=(.52, .2, .54), R=.19, yaw=.6, slant=.28, slit=.9, mouth=(-.3, 1.4, .4), hinge=(-.15, .05), chin=-.95, size=.85)
    # The four with human-like faces: longer skull for Arcturians, fins for the people of the Sirian water.
    tall = 1.18 if kind == 'arcturian' else 1.0; e = .3 if kind == 'arcturian' else .22; lip = P.get('lip', tuple(a * b for a, b in zip(A, (1, .62, .6))))
    s.ball(at(0, .3 * tall, -.12), f(.94, 1.02 * tall, 1.1), k=.2 * r, col=A, **kw); s.ball(at(0, -.28, .3), f(.7, .84, .66), k=.25 * r, col=A, **kw); s.ball(at(0, -.98, .62), f(.25, .19, .2), k=.22 * r, col=A, **kw); s.both('cone', at(.62, -.42, .1), at(.24, -.92, .58), .2 * r, .16 * r, k=.2 * r, col=A, **kw)
    s.both('ball', at(.44, -.2, .66), f(.24, .22, .18), k=.2 * r, col=A, **kw); s.both('ball', at(.38, .1, .9), f(e * 1.02, e * .7, .17), k=.09 * r, op='cut', rot=(0, .25, .08)); s.both('cone', at(.14, .3, .86), at(.6, .3, .64), .07 * r, .05 * r, k=.12 * r, col=A, **kw)
    nose = .55 if kind == 'arcturian' else 1; s.path([at(0, .18, .9), at(0, -.12, 1.0 + .08 * nose), at(0, -.3, 1.02 + .16 * nose)], f(.075, .085, .1 * nose + .02), k=.09 * r, col=A, **kw); s.both('ball', at(.1 * nose, -.35, 1.0 + .05 * nose), f(.085, .065, .08), k=.05 * r, col=A, **kw)
    s.path([at(-.24, -.6, .84), at(0, -.55, .97), at(.24, -.6, .84)], f(.035, .062, .035), k=.03 * r, col=lip, **kw); s.path([at(-.21, -.66, .84), at(0, -.7, .95), at(.21, -.66, .84)], f(.035, .068, .035), k=.03 * r, col=lip, **kw); s.both('path', [at(0, -.625, 1.04), at(.15, -.63, .98), at(.28, -.625, .84)], f(.014, .014, .014), k=.012 * r, op='cut', col=tuple(x * .3 for x in lip))
    if kind == 'pleiadian': s.both('ball', at(.95, -.02, -.02), f(.09, .24, .16), k=.05 * r, col=A, rot=(.15, .35, 0), **kw)
    elif kind == 'tide':
        for i in range(3): s.both('path', [at(.85, .05 - i * .18, -.05), at(1.25 - i * .08, .25 - i * .2, -.5), at(1.4 - i * .12, .45 - i * .28, -.85)], f(.12, .09, .015), k=.06 * r, flat=(.6, 1, 1), col=D, **kw)
        for i in range(6): t = i / 5; s.path([at(0, 1.2 - .1 * t - .5 * t * t, .45 - 1.4 * t), at(0, 1.75 - .2 * t - .6 * t * t, .1 - 1.75 * t)], f(.12, .02), k=.12 * r, flat=(.7, 1, 1), col=D, **kw)
    else: s.both('ball', at(.93, 0, -.1), f(.06, .16, .13), k=.05 * r, col=A, **kw); s.both('path', [at(.3, 1.15, .4), at(.42, 1.42, -.2), at(.35, 1.2, -.8)], f(.06, .09, .04), k=.08 * r, col=D, **kw)
    return dict(eye=(.375, .1, .72), R=e, yaw=.17, slant=.07 if kind != 'arcturian' else .22, slit=0, mouth=(-.625, .9, .27), hinge=(-.3, .0), chin=-1.35, size=.8 if kind == 'arcturian' else .5, open=.46 if kind == 'arcturian' else .33)


# ---- the figure ----------------------------------------------------------------------------------------------------------------------
PEOPLE = dict(
    lyran_king=dict(kind='lyran', sex='masculine', skin=(.44, .21, .07), pale=(.68, .47, .27), deep=(.3, .13, .05), iris=(.85, .55, .08), mane=(.34, .13, .04), outfit='kilt', cloth=(.5, .045, .025), tail='tuft', crown=1, bulk=1.12),
    lyran=dict(kind='lyran', sex='feminine', skin=(.52, .28, .11), pale=(.74, .56, .37), deep=(.27, .11, .04), iris=(.35, .6, .2), outfit='robe', cloth=(.015, .19, .21), tail='tuft', circlet=1),
    sirian_guard=dict(kind='jackal', sex='masculine', skin=(.022, .028, .05), pale=(.1, .12, .16), deep=(.012, .015, .025), iris=(.95, .7, .2), outfit='kilt', cloth=(.02, .06, .28), tail='brush', bulk=1.04, armour=1),
    sirian_tide=dict(kind='tide', sex='feminine', skin=(.06, .27, .32), pale=(.3, .62, .58), deep=(.02, .1, .24), iris=(.1, .75, .85), white=(.72, .88, .9), outfit='robe', cloth=(.03, .12, .34), tail='fin', lip=(.1, .28, .4)),
    arcturian=dict(kind='arcturian', sex='feminine', skin=(.15, .16, .50), pale=(.32, .36, .75), deep=(.08, .05, .28), iris=(.12, .3, .95), white=(.02, .02, .09), outfit='robe', cloth=(.07, .035, .22), lines=(.45, .75, 1.0), lip=(.25, .2, .5)),
    pleiadian=dict(kind='pleiadian', sex='feminine', skin=(.44, .215, .12), pale=(.62, .37, .24), deep=(.12, .06, .04), iris=(.2, .45, .55), outfit='robe', cloth=(.72, .5, .24), hair=(.10, .045, .025), garland=1),
    pleiadian_man=dict(kind='pleiadian', sex='masculine', skin=(.19, .085, .045), pale=(.32, .17, .1), deep=(.06, .035, .03), iris=(.35, .25, .1), outfit='tunic', cloth=(.07, .22, .1), hair=(.03, .02, .018)),
    avian=dict(kind='avian', sex='masculine', skin=(.24, .13, .06), pale=(.76, .64, .46), deep=(.10, .10, .16), iris=(.95, .6, .05), white=(.95, .6, .05), outfit='kilt', cloth=(.85, .8, .68), wings=((.10, .13, .3), (.5, .32, .16), (.9, .8, .6)), tail='feathers'),
    crystal=dict(kind='arcturian', sex='masculine', skin=(.10, .42, .62), pale=(.5, .85, 1.), deep=(.12, .2, .65), iris=(.8, 1, 1), white=(.8, 1, 1), outfit=None, crystal=1),
    dragon=dict(kind='dragon', sex='masculine', skin=(.035, .16, .10), pale=(.52, .42, .2), deep=(.05, .14, .12), iris=(.95, .45, .05), white=(.95, .5, .08), outfit='tunic', cloth=(.27, .035, .03), tail='long', bulk=1.16),
)


def figure(name, lite=False):
    P = PEOPLE[name]; rig = Rig(P['sex']); fem = P['sex'] == 'feminine'; b = P.get('bulk', 1.0); A, B, D = P['skin'], P['pale'], P['deep']; k = .035; Q = 4 if lite else 1; body = Body(rig); J = rig
    fur = P['kind'] in ('lyran', 'jackal', 'avian', 'dragon'); g = np.random.default_rng(len(name) * 7); cry = P.get('crystal'); hip, nk, hd = J['Hips'], J['Neck'], J['Head']; zc = J['Spine2'][2]
    if P.get('tail'):
        z0 = -.1 * b; pts = dict(tuft=[(0, .02, z0), (0, -.12, z0 - .16), (0, -.36, z0 - .22), (0, -.55, z0 - .34), (0, -.54, z0 - .52)], brush=[(0, .02, z0), (0, -.08, z0 - .14), (0, -.3, z0 - .2), (0, -.48, z0 - .22), (0, -.62, z0 - .2)], fin=[(0, .02, z0), (0, -.14, z0 - .14), (0, -.38, z0 - .22), (0, -.58, z0 - .3), (0, -.72, z0 - .42)], feathers=[(0, .02, z0), (0, -.1, z0 - .1), (0, -.26, z0 - .18), (0, -.36, z0 - .24), (0, -.46, z0 - .3)], long=[(0, .02, z0), (0, -.2, z0 - .2), (0, -.52, z0 - .42), (0, -.74, z0 - .78), (0, -.78, z0 - 1.2)])[P['tail']]; pts = [tuple(hip + V(*p)) for p in pts]
        for i in range(4): rig.add(f'Tail{i + 1}', 'Hips' if i == 0 else f'Tail{i}', pts[i])
    if P.get('wings'):
        for s, sx in (('Left', 1), ('Right', -1)): c = V(sx * .1, J['Spine2'][1] + .06, zc - .12); rig.add(s + 'Wing1', 'Spine2', c); rig.add(s + 'Wing2', s + 'Wing1', c + V(sx * .34, .3, -.12)); rig.add(s + 'Wing3', s + 'Wing2', c + V(sx * .46, -.1, -.2))
    # -- torso and limbs
    s = Sculpt(); hw = .168 if fem else .15 * b; ww = .112 if fem else .13 * b; cw = .142 if fem else .172 * b; cy = J['Spine2'][1]
    s.ball(hip + V(0, .03, -.01), (hw, .125, .12 * b), k=.06, col=A, bone='Hips'); s.ball(J['Spine1'] + V(0, -.03, .005), (ww, .14, .09 * b), k=.08, col=A, bone='Spine1'); s.ball(V(0, J['Spine'][1], 0), (ww * 1.05, .1, .095 * b), k=.08, col=A, bone='Spine'); s.ball(V(0, cy - .015, zc + .02 - .035 * fem), (cw, .175, .118 * b), k=.08, col=A, bone='Spine2')
    s.both('ball', V(.078 * b, cy + .02 - .05 * fem, zc + .115 * b - .048 * fem), (.076 * b, .06 + .004 * fem, .045 + .006 * fem), k=.05, col=B if fur else A, bone='Spine2'); s.cone(J['Neck'] + V(0, -.07, -.005), J['Head'] + V(0, .06, -.01), .062 * b + (.012 if P['kind'] in ('lyran', 'dragon') else 0), .052 * b, k=.05, col=A, bone='Neck')
    s.both('cone', J['Neck'] + V(.03, -.02, -.02), J['LeftArm'] + V(-.03, .012, 0), .042 * b, .045 * b, k=.05, col=A, bone='LeftShoulder'); s.both('ball', J['LeftArm'] + V(-.004, -.006, .003), .062 * b if not fem else .05, k=.04, col=A, bone='LeftArm'); s.ball(V(0, cy + .05, zc - .06), (cw * .85, .11, .06), k=.06, col=A, bone='Spine2')
    ar = .72 if fem else b; s.both('path', [J['LeftArm'], J['LeftArm'] * .5 + J['LeftForeArm'] * .5 + V(0, 0, .008), J['LeftForeArm']], (.05 * ar, .049 * ar, .037 * ar), k=.02, col=A, bone='LeftArm'); f1, f2 = J['LeftForeArm'], J['LeftHand']; s.both('path', [f1, f1 * .7 + f2 * .3, f2], (.038 * ar, .042 * ar, .025 * (ar + .15)), k=.02, col=A, bone='LeftForeArm')
    lr = .92 if fem else b; h, kn, ft, toe = J['LeftUpLeg'], J['LeftLeg'], J['LeftFoot'], J['LeftToeBase']; s.both('path', [h + V(.012, -.02, 0), h * .5 + kn * .5 + V(.004, 0, .012), kn], (.092 * lr, .076 * lr, .053 * lr), k=.03, col=A, bone='LeftUpLeg'); s.both('path', [kn, kn * .7 + ft * .3 + V(0, 0, -.018), ft], (.052 * lr, .056 * lr, .034 * lr), k=.025, col=A, bone='LeftLeg')
    d = (toe - ft) * V(1, 0, 1); d = d / np.linalg.norm(d); fl = V(ft[0], .034, ft[2]); s.both('path', [ft, fl - d * .045 + V(0, .0, 0)], (.034 * lr, .034), k=.02, col=A, bone='LeftFoot'); s.both('path', [fl - d * .04, fl + d * .06 + V(0, .012, 0), V(toe[0], .026, toe[2])], (.034, .037, .03), k=.03, col=A, bone='LeftFoot'); side = V(d[2], 0, -d[0])
    for i in range(5): o = V(toe[0], .018, toe[2]) + side * (.032 - i * .0165); s.both('cone', o, o + d * (.052 - .0045 * i), .0145 - .001 * i, .012 - .001 * i, k=.008, col=D if P['kind'] in ('dragon', 'avian') else A, bone='LeftToeBase')
    if P.get('tail') and P['tail'] != 'feathers':
        R = dict(tuft=(.026, .02, .017, .016, .014), brush=(.03, .04, .055, .05, .012), fin=(.05, .04, .03, .02, .01), long=(.1, .085, .06, .038, .012))[P['tail']]
        for i in range(4): s.cone(pts[i], pts[i + 1], R[i], R[i + 1], k=.03, col=A, bone=f'Tail{i + 1}')
        if P['tail'] == 'tuft': s.ball(pts[4], (.03, .03, .06), k=.03, col=P.get('mane', D), bone='Tail4')
        if P['tail'] == 'fin': s.both('path', [pts[4], V(*pts[4]) + V(.14, -.05, -.12)], (.02, .004), k=.03, col=D, bone='Tail4')
        if P['tail'] == 'long':
            for i in range(9): t = i / 9 * 4; a = int(t); q = V(*pts[a]) * (1 - t + a) + V(*pts[a + 1]) * (t - a); s.cone(q + V(0, R[a] * .6, 0), q + V(0, R[a] + .05, -.04), .02, .003, k=.015, col=D, bone=f'Tail{a + 1}')
    freq = 260 if P['kind'] == 'dragon' else 90
    def tone(v, N, c):
        n = np.sin(v[:, 0] * freq + np.sin(v[:, 1] * freq * .7) * 1.3) * np.sin(v[:, 1] * freq * 1.1 + v[:, 2] * freq * .8); c = c * (1 + (.16 if fur else .05) * n)[:, None]; belly = np.clip(N[:, 2] * 1.4, 0, 1) * (np.abs(v[:, 0]) < .13) * (v[:, 1] > .8) * (v[:, 1] < cy + .15)
        if P['kind'] in ('lyran', 'avian', 'dragon', 'tide'): c = c * (1 - .65 * belly[:, None]) + np.array(B) * .65 * belly[:, None]
        if P['kind'] in ('tide', 'dragon', 'avian'): kf = np.clip((np.abs(v[:, 0]) - .3) * 3, 0, .8); c = c * (1 - kf[:, None]) + np.array(D) * kf[:, None]
        return c
    glowy = {}
    if cry: glowy = dict(glow=.35, flat=True)
    rough = .16 if cry else .42 if P['kind'] in ('tide', 'arcturian', 'dragon') else .55 if P['kind'] == 'pleiadian' else .82; body.sculpt(s, .0105, (700 if cry else 7000) // Q, A, rough=rough, tone=tone, **glowy)
    # -- hands, finer
    for sd, sx in (('Left', 1), ('Right', -1)):
        s = Sculpt(); w = J[sd + 'Hand']; mid = J[sd + 'HandMiddle1']; s.cone(J[sd + 'ForeArm'] * .25 + w * .75, w, .027 * (ar + .1), .022 * (ar + .15), k=.015, col=A, bone=sd + 'ForeArm'); kc = [J[f'{sd}Hand{f}1'] for f in ('Index', 'Middle', 'Ring', 'Pinky')]
        for q in kc: s.cone(w + (q - w) * .2, q, .0155 if not fem else .013, .0125 if not fem else .0105, k=.022, col=A, bone=sd + 'Hand')
        for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'):
            p = [J[f'{sd}Hand{f}{i}'] for i in (1, 2, 3)]; tip = p[2] + (p[2] - p[1]) * .85; r = (.0125 if f == 'Thumb' else .0098 if f != 'Pinky' else .0085) * (1.0 if not fem else .84) * (1.12 if fur else 1)
            for i, (a, c) in enumerate(((p[0], p[1]), (p[1], p[2]), (p[2], tip))): s.cone(a, c, r * (1 - .07 * i), r * (.93 - .07 * i), k=.006, col=A, bone=f'{sd}Hand{f}{i + 1}')
            if fur: s.cone(tip, tip + (tip - p[2]) * .4, r * .5, .001, k=.004, col=D, bone=f'{sd}Hand{f}3')
        body.sculpt(s, .0042, (240 if cry else 1500) // Q, A, rough=rough, tone=tone, **glowy)
    # -- head
    r = (.096 if fem else .104) * (1.05 if P['kind'] in ('lyran', 'dragon') else 1); c = V(0, hd[1] + .102, hd[2] + .032); s = Sculpt(); s.cone(nk + V(0, .0, 0), c + V(0, -.3 * r, -.25 * r), .052 * b, .058 * b, k=.04, col=A, bone='Head'); E = head(P['kind'], s, c, r, P)
    body.face = dict(r=r, mouth=(c[1] + E['mouth'][0] * r, c[2] + E['mouth'][1] * r, E['mouth'][2] * r), hinge=(c[1] + E['hinge'][0] * r, c[2] + E['hinge'][1] * r), chin=c[1] + E['chin'] * r); mark = (.02, .025, .06)
    def face(v, N, col):
        q = (v - c) / r; n = np.sin(q[:, 0] * 17 + np.sin(q[:, 1] * 13)) * np.sin(q[:, 1] * 19 + q[:, 2] * 15); col = col * (1 + (.12 if fur else .025) * n)[:, None]
        if P['kind'] in ('pleiadian',): cheek = np.exp(-(((np.abs(q[:, 0]) - .5) / .25) ** 2 + ((q[:, 1] + .2) / .25) ** 2)) * (q[:, 2] > .3); col = col * (1 + cheek[:, None] * V(.22, -.02, -.02))
        ex, ey, ez = E['eye']; R = E['R']; a = np.abs(q[:, 0]) - ex; bb = q[:, 1] - ey; line = np.exp(-((np.hypot(a / 1.25, bb) - R * 1.02) / (.17 * R)) ** 2) * (q[:, 2] > ez - .35); tail_ = np.exp(-((bb + .05 + a * .12) / .035) ** 2) * (a > R) * (a < R + .36) * (q[:, 2] > -.1)  # the painted eye line of the Lyran lands
        L = np.clip(line + tail_, 0, .92) * (0 if P['kind'] in ('arcturian', 'tide') else 1); col = col * (1 - L[:, None]) + np.array(mark) * L[:, None]
        if P['kind'] == 'lyran': st = np.exp(-((np.abs(q[:, 0]) - .16 - .06 * np.sin(q[:, 1] * 6)) / .035) ** 2) * (q[:, 1] > .55) * (q[:, 2] > 0) * .55; col = col * (1 - st[:, None]) + np.array(D) * st[:, None]
        if P['kind'] == 'tide': sp = (np.sin(q[:, 0] * 11) * np.sin(q[:, 1] * 11 + q[:, 2] * 6) > .55) * (q[:, 1] > .45) * .5; col = col * (1 - sp[:, None]) + np.array(D) * sp[:, None]
        return col
    body.sculpt(s, .0036, (560 if cry else 9000) // Q, A, rough=rough * .95, sharp=260, tone=None if cry else face, face=True, **glowy)
    for sx in (1, -1):
        ex, ey, ez = E['eye']; R = E['R'] * r; R *= .62 if cry else 1; ec = c + V(sx * ex * r, ey * r, (ez + (.1 if cry else .02)) * r); v, t, col = eye(ec, R, sx * E['yaw'], P['iris'], E['slit'], P.get('white', (.86, .83, .78)), size=E['size']); body.add(v, t, (1., .95, .7) if cry else col, 'Head', rough=.08, glow=1.6 if cry else .0)
        if not cry:
            for v, t, o in lids(ec, R, sx * E['yaw'], sx * E['slant'], E.get('open', .4)): body.add(v, t, np.array(A) * .72 if P['kind'] != 'jackal' else V(.03, .04, .06), 'Head', rough=rough, morph=dict(blink=o), both=True)
    H = lambda a, bb, d: c + V(a, bb, d) * r
    if P.get('mane'):
        s = Sculpt(); m = V(*P['mane'])
        for i in range(150):
            u = g.uniform(-2.55, 2.55); lay = g.uniform(0, 1); y = 1.02 * math.cos(u) ; x = 1.02 * math.sin(u); o = H(x * (1.0 + .1 * lay), y * 1.0 + .08, .1 - .75 * lay); out = V(x * .75, y * .55 - .5, -.35 - .5 * lay); L = g.uniform(.6, 1.05) * (1 + .5 * (y < 0)); q = o + out * r * L; tip = q + V(x * .12, -.62 * L, .1) * r; s.path([o, q, tip], (.17 * r, .15 * r, .02 * r), k=.03 * r, col=m * g.uniform(.7, 1.7), bone='Head')
        s.ball(H(0, .1, -.45), (1.15 * r, 1.2 * r, .8 * r), k=.1 * r, col=m, bone='Head'); s.ball(H(0, -1.1, -.4), (1.0 * r, .8 * r, .62 * r), k=.2 * r, col=m, bone='Neck'); body.sculpt(s, .0062, 9000 // Q, m, rough=.8, sharp=200)
    if P.get('hair'):
        s = Sculpt(); m = V(*P['hair']); s.ball(H(0, .42, -.22), (1.02 * r, 1.03 * r, 1.1 * r), k=.08 * r, col=m, bone='Head'); s.ball(H(0, -.05, 1.0), (.68 * r, .98 * r, .72 * r), k=.12 * r, op='cut', col=m)
        n = 70 if fem else 46
        for i in range(n):
            a = -2.35 + 4.7 * i / (n - 1); x, z = math.sin(a), -math.cos(a) * -1; bk = .5 - .5 * math.cos(abs(a) / 2.35 * math.pi)
            y0 = .95 - .25 * abs(z); L = (g.uniform(1.9, 2.4) if fem else g.uniform(.55, .75)); a2 = math.pi - a; x, z = math.sin(a2), math.cos(a2); s.path([H(.25 * x, 1.36, -.25 + .25 * z), H(x * .98, .75, -.2 + z * .98), H(x * 1.08, -.1, -.24 + z * 1.05), H(x * (1.05 if fem else .85), -.1 - L * .55, -.22 + z * 1.02), H(x * .85, -.1 - L, -.18 + z * .95)] if fem else [H(.25 * x, 1.36, -.25 + .25 * z), H(x * .98, .75, -.2 + z * .98), H(x * 1.02, .25 - L * .5, -.24 + z * 1.05)], [.1 * r, .13 * r, .13 * r, .12 * r, .05 * r] if fem else [.1 * r, .13 * r, .07 * r], k=.03 * r, col=m * g.uniform(.8, 1.9), bone='Head')
        body.sculpt(s, .0055, 7000 // Q, m, rough=.42, sharp=200)
        if fem:
            for i in range(20): a = i / 20 * TAU; body.add(*torus(c + V(math.sin(a) * 1.07 * r, .88 * r + .012, (-.2 + math.cos(a) * 1.13) * r), .011, .011, .007, 8, 5), [(.9, .35, .45), (.95, .8, .3), (.8, .5, .9)][i % 3], 'Head', rough=.6, dye=0)
    # -- what they wear
    cl = V(*P.get('cloth', (.5, .5, .5))); fit = P.get('outfit'); up = lambda v: np.clip((hip[1] - .02 - v[:, 1]) / .16, 0, 1)
    def hang(v):  # cloth follows the hips, then each thigh and shin on its own side
        t = up(v); l = np.clip(.5 + v[:, 0] / .13, 0, 1); l = l * l * (3 - 2 * l); sh = np.clip((kn[1] + .06 - v[:, 1]) / .2, 0, 1) * .75; return dict(Hips=1 - t * .88, LeftUpLeg=t * .88 * l * (1 - sh), RightUpLeg=t * .88 * (1 - l) * (1 - sh), LeftLeg=t * .88 * l * sh, RightLeg=t * .88 * (1 - l) * sh)
    if fit:
        top = hip[1] + .1; end = .5 if fit == 'kilt' else .56 if fit == 'tunic' else .1; n = 72; rings = []; m = 22 // (2 if lite else 1); cols = []; dye = []
        for i in range(m + 1):
            t = i / m; y = top + (end - top) * t; w = (hw + .034) + (.055 + .05 * (fit == 'robe')) * t ** .8 + .025 * math.sin(min(1, t * 3) * math.pi) * (.5 if not fem else 1); rings.append(oval((0, y, -.005), w, .122 * b + .03 + .05 * t, n, 36, .022 * min(1, t * 3))); hem = t > .93; band = .84 < t < .88; cols.append(np.tile(V(*GOLD) if hem or band else cl * (1 - .12 * t), (n, 1))); dye.append(np.full(n, 0. if hem or band else 1.))
        v, t = skin_of(rings); cc = np.vstack(cols); dd = np.concatenate(dye); fold = .8 + .2 * np.cos(np.tile(np.arange(n), m + 1) * TAU / 2); body.add(v, t, cc * fold[:, None], hang(v), rough=.78, dye=dd, both=True, ao=.62 + .38 * np.repeat(np.linspace(1, .8, m + 1), n))
        v, t = skin_of([oval((0, top + .032, -.004), hw * .9 + .01, .118 * b + .01, 48), oval((0, top + .02, -.004), hw * .92 + .026, .118 * b + .026, 48), oval((0, top - .02, -.004), hw * .95 + .026, .12 * b + .026, 48), oval((0, top - .034, -.004), hw * .96 + .01, .12 * b + .01, 48)]); body.add(v, t, GOLD, 'Hips', **GOLDM)
        pw = .058; ys = np.linspace(top - .02, end + (.06 if fit != 'robe' else .12), 12); z = [.122 * b + .044 + .055 * ((top - y) / max(top - end, .01)) for y in ys]; v = np.array([(x * pw * (1 + .35 * i / 11), y, zz + .004 - abs(x) * .008) for i, (y, zz) in enumerate(zip(ys, z)) for x in (-1, -.8, 0, .8, 1)]); q = np.array([(i * 5 + j, (i + 1) * 5 + j, (i + 1) * 5 + j + 1, i * 5 + j + 1) for i in range(11) for j in range(4)]); body.add(v, np.vstack([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]), [GOLD if j in (0, 1, 3, 4) or i % 4 == 0 else (LAPIS, TURQ, CARN)[i % 3] for i in range(12) for j in range(5)], hang(v), rough=.45, metal=.25, both=True)
        if fit in ('robe', 'tunic'):
            s = Sculpt(); e = .011; s.ball(hip + V(0, .04, -.01), (hw + e, .12, .12 * b + e), k=.06, bone='Hips', col=cl); s.ball(J['Spine1'] + V(0, -.03, .005), (ww + e, .14, .09 * b + e), k=.08, bone='Spine1', col=cl); s.ball(V(0, J['Spine'][1], 0), (ww * 1.05 + e, .1, .095 * b + e), k=.08, bone='Spine', col=cl); s.ball(V(0, cy - .015, zc + .02 - .035 * fem), (cw + e, .175 + e, .118 * b + e), k=.08, bone='Spine2', col=cl); s.both('ball', V(.075 * b, cy + .02 - .05 * fem, zc + .115 * b - .048 * fem), (.076 * b + e, .06 + .004 * fem + e, .045 + .006 * fem + e), k=.06, bone='Spine2', col=cl); s.ball(V(0, cy + .05, zc - .06), (cw * .85 + e, .11 + e, .06 + e), k=.06, bone='Spine2', col=cl)
            s.both('cone', J['Neck'] + V(.03, -.03, -.02), J['LeftArm'] + V(-.03, .012, 0), .044 * b + e, .047 * b + e, k=.05, bone='LeftShoulder', col=cl); s.both('ball', J['LeftArm'] + V(-.004, -.006, .003), (.062 * b if not fem else .05) + e, k=.04, bone='LeftArm', col=cl); s.both('path', [J['LeftArm'], J['LeftArm'] * .5 + J['LeftForeArm'] * .5], (.05 * ar + e, .05 * ar + e), k=.02, bone='LeftArm', col=cl); s.ball(nk + V(0, .03, .01), (.085, .07, .085), k=.03, op='cut'); body.sculpt(s, .0105, 5000 // Q, cl, rough=.78, dye=1.)
        # the broad collar, five bands of stones between gold wires
        ny = nk[1] - .012 + (.012 if fit != 'kilt' else 0); sh = .024 if fit != 'kilt' else 0; RX = [.078, .1, .124, .148, .172, .196, .206]; f = (1.0 if not fem else .88) * (b * .6 + .4) + (.05 if fit != 'kilt' else 0); rings = []; cols = []; n = 60
        for i, rx in enumerate(RX):
            a = -np.arange(n) / n * TAU + TAU / 4; X, Z = np.cos(a), np.sin(a); y = ny + .012 - .011 * i - (.0052 * i * i) * np.abs(Z) ** 1.2 * 1.0 - .0018 * i * i * np.abs(X) ** 3 + .016; rings.append(np.column_stack([X * rx * f, y, nk[2] + .012 + Z * (.074 + i * .0165) * f + (.0045 * i + sh * min(1, i / 3)) * np.where(Z > 0, 1, -.4)]))
        for i in range(6): v, t = skin_of([rings[i], rings[i + 1]]); w = np.clip((np.abs(v[:, 0]) - .13) / .1, 0, .45); L = v[:, 0] > 0; body.add(v, t, (GOLD, LAPIS, CARN, TURQ, LAPIS, GOLD)[i], dict(Spine2=1 - w, LeftShoulder=w * L, RightShoulder=w * ~L), **(GOLDM if i in (0, 5) else dict(rough=.3, metal=.15)), both=True)
        for sd in ('Left', 'Right'):
            a, w = J[sd + 'ForeArm'], J[sd + 'Hand']; body.add(*sleeve(a * .42 + w * .58, a * .1 + w * .9, .04 * ar + .006, .029 * (ar + .15) + .005), GOLD, sd + 'ForeArm', both=True, **GOLDM); body.add(*sleeve(a * .33 + w * .67, a * .27 + w * .73, .039 * ar + .009, .038 * ar + .009), TURQ, sd + 'ForeArm', rough=.25)
            a, w = J[sd + 'Arm'], J[sd + 'ForeArm']; e = .012 if fit in ('robe', 'tunic') else .004; body.add(*sleeve(a * .5 + w * .5, a * .42 + w * .58, .05 * ar + e, .048 * ar + e), GOLD, sd + 'Arm', both=True, **GOLDM); a, w = J[sd + 'Leg'], J[sd + 'Foot']; body.add(*sleeve(a * .12 + w * .88, a * .02 + w * .98, .042 * lr, .043 * lr), GOLD, sd + 'Leg', both=True, **GOLDM)
    if P.get('armour'):  # a guardian's mantle of overlapping scales
        for row in range(3):
            for i in range(13):
                a = -1.9 + 3.8 * i / 12; y = cy + .1 - row * .07; x, z = math.sin(a) * (cw + .022 + .004 * row), zc + .02 + math.cos(a) * (.118 * b + .034); o = V(x, y, z); u = V(math.cos(a), 0, -math.sin(a)) * .03; q = V(math.sin(a), 0, math.cos(a)) * .006; v = [o - u, o + u, o + u + V(0, -.055, 0) + q, o + V(0, -.085, 0) + q * 2, o - u + V(0, -.055, 0) + q]; body.add(v, [(0, 2, 1), (0, 3, 2), (0, 4, 3)], GOLD if row % 2 == 0 else LAPIS, 'Spine2', rough=.3, metal=.8, both=True)
    if P.get('crown') or P.get('circlet') or P.get('armour'):
        y = c[1] + .62 * r; body.add(*torus((0, y, c[2] - .05 * r), 1.0 * r, 1.12 * r, .009, 40, 8, .12), GOLD, 'Head', **GOLDM); v, t, _ = eye(H(0, .78, 1.08), .19 * r, 0, TURQ); body.add(v, t, TURQ, 'Head', rough=.1, glow=.35)
        if P.get('crown'):
            for i in range(9): a = (i - 4) * .3; body.add(*sleeve(H(math.sin(a) * 1.0, .7, math.cos(a) * 1.1 - .05), H(math.sin(a) * 1.35, 1.75 - .11 * abs(i - 4), math.cos(a) * 1.05 - .1), .013, .003, 8, 2), GOLD, 'Head', **GOLDM)
    if P.get('lines'):
        gl = P['lines']
        for i, rr in enumerate((.052, .036)): v, t = torus((0, 0, 0), rr, rr, .0028, 6 if i else 40, 6); v = v[:, [0, 2, 1]] + V(0, cy - .13, zc + .135); body.add(v, t[:, ::-1], gl, 'Spine2', glow=2.2)
        for sx in (1, -1):
            for t0 in (0, 1): pts2 = [V(sx * (.04 + .035 * t0), hip[1] + .05 - i * .13, .165 + .012 * i) for i in range(6)]; [body.add(*sleeve(p, q, .0022, .0022, 6, 1), gl, hang(np.array([p] * 6 + [q] * 6)), glow=1.8) for p, q in zip(pts2[:-1], pts2[1:])]
        body.add(*torus(H(0, 1.62, -.25), .95 * r, .95 * r, .0035, 48, 6), gl, 'Head', glow=2.4)
    if cry:
        for i in range(26):
            a, z = g.uniform(0, TAU), g.uniform(-.2, 1); bn = ('Spine2', 'LeftShoulder', 'RightShoulder', 'Head')[i % 4]; o = dict(Spine2=V(math.sin(a) * .1, cy + .05, zc - .08), LeftShoulder=J['LeftArm'] + V(g.uniform(-.05, .01), .03, g.uniform(-.04, .04)), RightShoulder=J['RightArm'] + V(g.uniform(-.01, .05), .03, g.uniform(-.04, .04)), Head=H(g.uniform(-.5, .5), .95, g.uniform(-.8, .3)))[bn]; d = V(math.sin(a) * .5 + o[0] * 2, 1.1, -.5 + g.uniform(-.3, .3)); d /= np.linalg.norm(d); L = g.uniform(.08, .2); v, t = sleeve(o - d * .02, o + d * L * .7, .017, .02, 6, 1); vv = np.vstack([v, [o + d * L]]); tt = np.vstack([t, [(6 + j, 6 + (j + 1) % 6, 12) for j in range(6)], [(6 + (j + 1) % 6, 6 + j, 12) for j in range(6)]]); body.add(vv, tt, [(.45, .9, 1), (.6, .5, 1), (.8, .95, 1)][i % 3], bn, rough=.08, glow=.8, flat=True)
        body.add(*torus((0, cy - .02, zc + .13), .03, .03, .012, 8, 5), (1, .9, .6), 'Spine2', glow=3., flat=True)
    if P.get('wings') or P.get('tail') == 'feathers':
        W3 = P['wings']
        for sd, sx in (('Left', 1), ('Right', -1)):
            a, e, w = J[sd + 'Wing1'], J[sd + 'Wing2'], J[sd + 'Wing3']; s = Sculpt(); s.path([a, e], (.045, .035), k=.03, col=W3[1], bone=sd + 'Wing1'); s.path([e, w], (.036, .022), k=.03, col=W3[1], bone=sd + 'Wing2'); s.cone(w, w + V(sx * .03, -.18, -.03), .024, .01, k=.02, col=W3[1], bone=sd + 'Wing3'); body.sculpt(s, .009, 1100 // Q, W3[1], rough=.8)
            def fan(p0, p1, bn, n, L0, L1, col, off, splay):
                for i in range(n):
                    t = i / max(1, n - 1); v, f = feather(L0 + (L1 - L0) * t, .055, .05); th = 1.32 + splay * t; v = np.column_stack([v[:, 0], v[:, 1], v[:, 2]]); v = np.column_stack([v[:, 1] * .6 + sx * v[:, 2] * .13 * t, -v[:, 2] * math.sin(th) , -v[:, 2] * math.cos(th) * .6 + v[:, 0]]); o = p0 + (p1 - p0) * t; body.add(v + o + V(sx * off, 0, 0), f, V(*col) * (.85 + .3 * (i % 2)), bn, rough=.75, both=True)
            fan(e, w, sd + 'Wing2', 11 // (2 if lite else 1), .62, .8, W3[0], .0, .12); fan(w, w + V(0, -.18, -.03), sd + 'Wing3', 7 // (2 if lite else 1), .82, .6, W3[0], .004, .1); fan(a + V(sx * .05, .04, 0), e, sd + 'Wing1', 9 // (2 if lite else 1), .42, .62, W3[0], .0, .1); fan(e, w, sd + 'Wing2', 11 // (2 if lite else 1), .3, .4, W3[1], .012, .1); fan(a, e, sd + 'Wing1', 9 // (2 if lite else 1), .24, .32, W3[1], .012, .1); fan(e, w, sd + 'Wing2', 11 // (2 if lite else 1), .13, .18, W3[2], .022, .1); fan(a, e, sd + 'Wing1', 9 // (2 if lite else 1), .1, .15, W3[2], .022, .1)
        for i in range(7): a = (i - 3) * .13; v, f = feather(.42, .06, .02); v = np.column_stack([v[:, 0] * math.cos(a) + v[:, 2] * math.sin(a), -v[:, 2] * .85 * math.cos(a), -v[:, 2] * .45 + v[:, 1]]); body.add(v + V(*pts[0]) + V(0, 0, -.002 * i), f, W3[i % 2], 'Tail1', rough=.75, both=True)
    return body


def main():
    import bpy
    out = sys.argv[1]; only = sys.argv[2:]; os.makedirs(out, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True)
    for n in PEOPLE:
        if only and n not in only: continue
        for lite in (False, True):
            t = time.time(); b = figure(n, lite); f = f'{out}/{n.replace("_", "-")}{"-lite" if lite else ""}.glb'; q = b.write(f, n, dict(people=n, sex=PEOPLE[n]['sex'], eyes=float(b.face['mouth'][0] + .06))); print(f'{n}{" lite" if lite else ""}: {q[0]} triangles, {q[1]} vertices, {os.path.getsize(f) // 1024} KB, {time.time() - t:.0f}s', flush=True)


if __name__ == '__main__': main()
