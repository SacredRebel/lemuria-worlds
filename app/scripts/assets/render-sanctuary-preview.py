"""Numpy software renderer for inspecting the generated Sanctuary GLB at eye level (W-04 evidence).
Usage: python3 app/scripts/assets/render-sanctuary-preview.py assets/export/worlds/lemurian-sanctuary/sanctuary.glb assets/export/worlds/lemurian-sanctuary/manifest.json OUTDIR [prefix] app/scripts/assets/render-sanctuary-views.json
Inspects asset geometry with flat material colours; it is NOT a render of the web application (no textures, tone mapping or three.js)."""
import json, struct, sys, os, math
import numpy as np
from PIL import Image, ImageDraw

def load(path):
    b = open(path, 'rb').read()
    jl = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    bl = struct.unpack('<I', b[20 + jl:24 + jl])[0]
    return j, b[28 + jl:28 + jl + bl]

def accessor(j, binb, i):
    a = j['accessors'][i]; bv = j['bufferViews'][a['bufferView']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    dt = {5126: '<f4', 5123: '<u2', 5125: '<u4', 5121: 'u1'}[a['componentType']]
    o = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    arr = np.frombuffer(binb, dtype=dt, count=a['count'] * n, offset=o)
    return arr.reshape(-1, n) if n > 1 else arr

def mat_of(node):
    M = np.eye(4)
    if 'matrix' in node: return np.array(node['matrix']).reshape(4, 4).T
    t = node.get('translation', [0, 0, 0]); s = node.get('scale', [1, 1, 1]); q = node.get('rotation', [0, 0, 0, 1])
    x, y, z, w = q
    R = np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
    M[:3, :3] = R * np.array(s); M[:3, 3] = t
    return M

def triangles(path):
    j, binb = load(path)
    tris = []; cols = []; names = []
    def walk(ni, P):
        n = j['nodes'][ni]; M = P @ mat_of(n)
        if 'mesh' in n:
            for prim in j['meshes'][n['mesh']]['primitives']:
                pos = accessor(j, binb, prim['attributes']['POSITION']).astype(float)
                pos = (np.c_[pos, np.ones(len(pos))] @ M.T)[:, :3]
                idx = accessor(j, binb, prim['indices']).astype(int).reshape(-1, 3) if 'indices' in prim else np.arange(len(pos)).reshape(-1, 3)
                mat = j['materials'][prim.get('material', 0)] if 'materials' in j else {}
                c = mat.get('pbrMetallicRoughness', {}).get('baseColorFactor', [.7, .7, .7, 1])[:3]
                tris.append(pos[idx]); cols.append(np.tile(c, (len(idx), 1))); names.extend([mat.get('name', '')] * len(idx))
        for c in n.get('children', []): walk(c, M)
    for r in j['scenes'][j.get('scene', 0)]['nodes']: walk(r, np.eye(4))
    return np.concatenate(tris), np.concatenate(cols), names

def to_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= .0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - .055)

def shade(T, C, sun):
    n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    s = np.array(sun, float); s /= np.linalg.norm(s)
    lam = np.abs(n @ s)  # double-sided
    sky = .45 + .35 * np.abs(n[:, 1])
    return C * (lam[:, None] * 1.55 + sky[:, None] * 0.75)

def raster(S, Z, cols, W, H, bg):
    """S: (N,3,2) screen xy, Z: (N,3) depth (smaller = nearer)."""
    img = np.tile(np.array(bg, float), (H, W, 1)); zb = np.full((H, W), np.inf)
    order = np.argsort(-Z.mean(1))
    for i in order:
        p = S[i]; z = Z[i]
        x0 = max(int(np.floor(p[:, 0].min())), 0); x1 = min(int(np.ceil(p[:, 0].max())), W - 1)
        y0 = max(int(np.floor(p[:, 1].min())), 0); y1 = min(int(np.ceil(p[:, 1].max())), H - 1)
        if x0 > x1 or y0 > y1: continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        (ax, ay), (bx, by), (cx, cy) = p
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9: continue
        w0 = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / d
        w1 = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / d
        w2 = 1 - w0 - w1
        m = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not m.any(): continue
        zz = w0 * z[0] + w1 * z[1] + w2 * z[2]
        sub = zb[y0:y1 + 1, x0:x1 + 1]
        m &= zz < sub
        sub[m] = zz[m]; img[y0:y1 + 1, x0:x1 + 1][m] = cols[i]
    return img

def subdivide(T, C, B, maxe=1.2):
    for _ in range(8):
        e = np.max(np.linalg.norm(T - np.roll(T, 1, axis=1), axis=2), axis=1)
        big = e > maxe
        if not big.any(): break
        t = T[big]; a, b, c = t[:, 0], t[:, 1], t[:, 2]; ab, bc, ca = (a + b) / 2, (b + c) / 2, (c + a) / 2
        new = np.concatenate([np.stack(x, 1) for x in ([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca])])
        T = np.concatenate([T[~big], new]); C = np.concatenate([C[~big]] + [C[big]] * 4); B = np.concatenate([B[~big]] + [B[big]] * 4)
    return T, C, B

def perspective(T, C, eye, target, W, H, fov=62, bg=(0.62, 0.74, 0.86), bias=None):
    eye = np.array(eye, float); f = np.array(target, float) - eye; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f)
    rel = T - eye
    cx, cy, cz = rel @ r, rel @ u, rel @ f
    if bias is not None: cz = cz * (1 + bias[:, None])
    keep = (cz > .15).all(1)
    fl = (H / 2) / math.tan(math.radians(fov) / 2)
    sx = W / 2 + fl * cx / np.maximum(cz, 1e-3); sy = H / 2 - fl * cy / np.maximum(cz, 1e-3)
    S = np.stack([sx, sy], -1)[keep]; Z = cz[keep]; col = C[keep]
    # cull far off-screen
    vis = ~(((S[:, :, 0] < -W) | (S[:, :, 0] > 2 * W)).all(1) | ((S[:, :, 1] < -H) | (S[:, :, 1] > 2 * H)).all(1))
    # simple distance fog toward sky
    fog = np.clip((Z[vis].mean(1) - 25) / 90, 0, .55)[:, None]
    col = col[vis] * (1 - fog) + np.array(bg) * fog
    # sky gradient
    img = raster(S[vis], Z[vis], col, W, H, bg)
    return img

def save(img, path):
    Image.fromarray((to_srgb(img) * 255).astype(np.uint8)).save(path)

if __name__ == '__main__':
    glb, man, out = sys.argv[1:4]; prefix = sys.argv[4] if len(sys.argv) > 4 else ''
    os.makedirs(out, exist_ok=True)
    m = json.load(open(man))
    T, C, names = triangles(glb)
    L = shade(T, C, m['lighting']['sun']['position'])
    # plan view
    b = m['bounds']; pad = 6; W = 1100
    sc = W / (b['maxX'] - b['minX'] + 2 * pad); H = int((b['maxZ'] - b['minZ'] + 2 * pad) * sc)
    S = np.stack([(T[:, :, 0] - b['minX'] + pad) * sc, (T[:, :, 2] - b['minZ'] + pad) * sc], -1)
    img = raster(S, -T[:, :, 1], L, W, H, (.2, .2, .2))
    im = Image.fromarray((to_srgb(img) * 255).astype(np.uint8)); im.save(f'{out}/{prefix}plan.png')
    d = ImageDraw.Draw(im, 'RGBA'); P = lambda x, z: ((x - b['minX'] + pad) * sc, (z - b['minZ'] + pad) * sc)
    if os.environ.get('REACH_JSON') and os.path.exists(os.environ['REACH_JSON']):
        for x, z in json.load(open(os.environ['REACH_JSON']))[::1]:
            X, Z = P(x, z); d.point((X, Z), fill=(80, 160, 255, 90))
    for c in m['colliders']:
        if c['kind'] == 'circle':
            X, Z = P(c['x'], c['z']); R = c['r'] * sc; d.ellipse([X - R, Z - R, X + R, Z + R], outline=(255, 40, 40, 255), width=2)
        else:
            X0, Z0 = P(c['x'] - c['w'] / 2, c['z'] - c['d'] / 2); X1, Z1 = P(c['x'] + c['w'] / 2, c['z'] + c['d'] / 2)
            d.rectangle([X0, Z0, X1, Z1], outline=(255, 40, 40, 255), width=2)
    for p in m['portals']: X, Z = P(p['x'], p['z']); d.ellipse([X - 6, Z - 6, X + 6, Z + 6], fill=(255, 220, 0, 255)); d.text((X + 8, Z - 6), p['title'], fill=(255, 255, 255, 255))
    for p in m.get('districts', []): X, Z = P(p['x'], p['z']); d.text((X - 20, Z), p['label'], fill=(255, 255, 160, 255))
    X, Z = P(m['spawn']['x'], m['spawn']['z']); d.ellipse([X - 7, Z - 7, X + 7, Z + 7], fill=(0, 255, 120, 255))
    im.save(f'{out}/{prefix}plan-colliders.png')
    views = json.load(open(sys.argv[5])) if len(sys.argv) > 5 else []
    for v in views:
        for tag, (w, h, fov) in {'desktop': (1280, 720, 62), 'mobile': (390, 844, 75)}.items():
            if tag == 'mobile' and not v.get('mobile'): continue
            near = np.linalg.norm(T.mean(1) - np.array(v['eye']), axis=1) < 14
            Bf = np.array([.004 if 'meadow' in n else 0 for n in names])
            Ts, Cs, Bs = subdivide(T[near], L[near], Bf[near])
            save(perspective(np.concatenate([Ts, T[~near]]), np.concatenate([Cs, L[~near]]), v['eye'], v['target'], w, h, fov, bias=np.concatenate([Bs, Bf[~near]])), f"{out}/{prefix}{v['id']}-{tag}.png")

    print('tris', len(T))
