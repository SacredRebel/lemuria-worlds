"""Where everything stands: buildings, homes and the planted, repeated pieces. The same list feeds the .blend master, the walk
grid, the offline renders and plan.json, so what is drawn, walked and filmed is one city."""
import math
import numpy as np
import city, land
from city import BUILD, HOMES, SPHINXES, SKY, river

PI = math.pi


def layout():
    out = []
    for n, (f, x, z, yaw) in BUILD.items():
        y = float(land.height(x, z)); y = 0.0 if n.startswith('bridge') else city.DEEP if n == 'below' else 16.0 if n == 'sanctuary' else y
        out.append((('bridge' if n.startswith('bridge') else n), x, y, z, yaw, 1.0, n))
    out.append(('stairs-sanctuary', 0, 0, -251, 0, 1.0, 'stairs-sanctuary')); out.append(('stairs-observatory', 175, 0, -196, -PI / 2, 1.0, 'stairs-observatory'))
    for i, (k, x, z, yaw) in enumerate(HOMES): out.append((f'home-{k}-{i % 2}', x, float(land.height(x, z)), z, yaw, 1.0, f'home-{i}'))
    for i, (x, z, yaw) in enumerate(SPHINXES): out.append(('sphinx', x, 0, z, yaw, .85, f'guardian-{i}'))
    for i, (x, z, h) in enumerate(city.OBELISKS): out.append(('obelisk', x, 0, z, 0, h / 20, f'obelisk-{i}'))
    for i, (x, y, z, s) in enumerate(SKY): out.append(('skypyramid', x, y, z, i * .7, s, f'sky-{i}'))
    return out


BLOCK = [(0, 214, 34), (0, 6, 34), (0, -38, 36), (-70, -38, 24), (74, -38, 27), (112, -150, 42), (-114, -150, 36), (-140, -52, 21), (140, -48, 27), (196, -196, 24), (-186, -10, 33), (-176, 100, 22), (-58, 120, 33), (62, 122, 37),
         (196, 96, 20), (196, 138, 20), (0, -160, 88), (-86, -216, 14), (0, -262, 32)]


def plants(seed=4):
    """Palms, shrubs and lamps: along the avenue, on both banks, and in the squares; clear of buildings and roads."""
    g = np.random.default_rng(seed); out = []
    ok = lambda x, z, r=2.0: all(math.hypot(x - a, z - b) > c * .98 for a, b, c in BLOCK) and all(math.hypot(x - h[1], z - h[2]) > 8.5 + r * .3 for h in HOMES) and float(land.kind(x, z)[2]) < .1 and abs(z - river(x)) > 13.4 + r * .3 and all(abs(x - b) > 11 or abs(z - river(b)) > 24 for b in (0, -112, 112)) and not (-184 < x < -78 and -244 < z < -188 and False)
    for i in range(11):
        for s in (-1, 1): z = 182 - i * 10.5; out.append(('palm-0', s * 20.5, z, g.uniform(0, 6), g.uniform(.9, 1.2)))
    for i in range(420):
        x = g.uniform(-232, 232); side = 1 if g.random() < .5 else -1; z = river(x) + side * (13.8 + abs(g.normal(0, 7)))
        if ok(x, z): out.append((('palm-0', 'palm-1', 'bush', 'bush')[g.integers(4)], x, z, g.uniform(0, 6), g.uniform(.75, 1.3)))
    for i in range(1500):
        x, z = g.uniform(-230, 230), g.uniform(-246, 230)
        if ok(x, z) and float(land.kind(x, z)[0]) > .35: out.append((('palm-0', 'palm-1', 'bush', 'bush', 'bush')[g.integers(5)], x, z, g.uniform(0, 6), g.uniform(.7, 1.25)))
    for z in (190, 165, 144, 123, 102, 81): out += [('brazier', s * 9.4, z, 0, 1.0) for s in (-1, 1)]
    for a in range(8): t = a / 8 * 2 * PI + PI / 8; out.append(('bench', math.cos(t) * 31, -38 + math.sin(t) * 31, PI / 2 - t + PI, 1.0)); out.append(('brazier', math.cos(t + .39) * 31.5, -38 + math.sin(t + .39) * 31.5, 0, 1.1))
    for i in range(26):
        x, z = g.uniform(-225, 225), g.uniform(-235, 220)
        if ok(x, z, 4): out.append(('crystals', x, z, g.uniform(0, 6), g.uniform(.6, 1.3)))
    return [(k, x, float(land.height(x, z)) + (.12 if k in ('bench', 'brazier') and math.hypot(x, z + 38) < 34 else 0), z, r, s) for k, x, z, r, s in out]
