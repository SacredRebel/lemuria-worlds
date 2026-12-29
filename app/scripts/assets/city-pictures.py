"""The surfaces and leaves of the Sanctuary city, all drawn here from numbers: no photograph, no model, no foreign file.
Usage: python3 scripts/assets/city-pictures.py [out] [stone leaves …]   (needs numpy and Pillow; the results are committed, so a build does not need it)
stone, paving, grass, bark: seamless colour (sRGB) and relief (normal x, normal y, height); leaves: sixteen cards with cut-out edges."""
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '../../../assets/export/worlds/city')
os.makedirs(OUT, exist_ok=True)
N = 1024
def rng(s): return np.random.default_rng(s)
def noise(n, cells, seed):
    """Smooth seamless value noise."""
    g = rng(seed).random((cells, cells)); t = np.arange(n) / n * cells; i = t.astype(int); f = t - i; f = f * f * f * (f * (f * 6 - 15) + 10); a, b = i % cells, (i + 1) % cells
    r = lambda y: g[y][:, a] * (1 - f) + g[y][:, b] * f
    return r(a) * (1 - f)[:, None] + r(b) * f[:, None]
def fbm(n, cells, seed, octaves=5, fall=.5):
    out, amp, tot = np.zeros((n, n)), 1, 0
    for k in range(octaves):
        c = cells * 2 ** k
        if c > n // 2: break
        out += amp * noise(n, c, seed + k * 17); tot += amp; amp *= fall
    return out / tot
def warp(img, dx, dy):
    n = img.shape[0]; y, x = np.mgrid[0:n, 0:n]; X, Y = (x + dx) % n, (y + dy) % n; i, j = X.astype(int), Y.astype(int); fx, fy = X - i, Y - j
    p = lambda a, b: img[b % n, a % n]
    return (p(i, j) * (1 - fx) + p(i + 1, j) * fx) * (1 - fy) + (p(i, j + 1) * (1 - fx) + p(i + 1, j + 1) * fx) * fy
def worley(n, cells, seed):
    r = rng(seed); px = (np.arange(cells)[None, :] + r.random((cells, cells))) / cells; py = (np.arange(cells)[:, None] + r.random((cells, cells))) / cells; y, x = np.mgrid[0:n, 0:n] / n
    pts = np.stack([px.ravel(), py.ravel()], 1); best = np.full((n, n), 9.); second = best.copy(); who = np.zeros((n, n), int)
    for k, (a, b) in enumerate(pts):
        dx = np.abs(x - a); dx = np.minimum(dx, 1 - dx); dy = np.abs(y - b); dy = np.minimum(dy, 1 - dy); d = np.hypot(dx, dy) * cells; m = d < best; second = np.where(m, best, np.minimum(second, d)); who = np.where(m, k, who); best = np.minimum(best, d)
    return best, second, who
S = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
def ramp(v, stops):
    xs = [s[0] for s in stops]; return np.stack([np.interp(v, xs, [s[1][c] for s in stops]) for c in range(3)], -1)
def mixc(a, b, t): return a * (1 - t[..., None]) + b * t[..., None]
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def save(name, colour, height, strength, q=84):
    Image.fromarray(np.clip(colour, 0, 255).astype('uint8')).save(f'{OUT}/{name}.webp', quality=q, method=6)
    gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength; gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength; l = np.sqrt(gx * gx + gy * gy + 1)
    h = (height - height.min()) / (np.ptp(height) or 1)
    Image.fromarray(np.clip(np.stack([-gx / l * .5 + .5, gy / l * .5 + .5, h], -1) * 255, 0, 255).astype('uint8')).save(f'{OUT}/{name}-relief.webp', quality=88, method=6)

def stone():
    a = fbm(N, 4, 1, 7, .55); b = fbm(N, 16, 2, 5, .6); pits, _, _ = worley(N, 46, 5); pits = warp(pits, (fbm(N, 50, 91, 3) - .5) * 46, (fbm(N, 50, 92, 3) - .5) * 46); pits = S(.17, .03, pits + (b - .5) * .7) * S(.5, .75, fbm(N, 6, 9, 3))
    streak = np.asarray(Image.fromarray((fbm(N, 24, 12, 4) * 255).astype('uint8')).resize((N, N))).astype(float) / 255
    veins = 1 - S(0, .035, np.abs(warp(fbm(N, 5, 31, 5), (a - .5) * 90, (b - .5) * 90) - .5))
    c = ramp(np.clip((a - .5) * 1.5 + .5 + (b - .5) * .35, 0, 1), [(0, rgb('#b9a98c')), (.35, rgb('#d6c9ad')), (.6, rgb('#e8dec7')), (1, rgb('#f6efdf'))])
    c = mixc(c, np.broadcast_to(rgb('#b59b72'), c.shape), veins * .28); c = mixc(c, np.broadcast_to(rgb('#84755c'), c.shape), pits * .5); c = mixc(c, np.broadcast_to(rgb('#a8a48c'), c.shape), S(.55, .8, streak) * .3)
    c *= (1 + (rng(3).random((N, N)) - .5) * .05)[..., None]
    save('stone', c, a * .5 + b * .35 - pits * .5 - veins * .06, 9)

def paving():
    """Large old slabs in courses, worn round, with moss and grass in the joints. One tile is four metres."""
    r = rng(8); y, x = np.mgrid[0:N, 0:N] / N; wx = (fbm(N, 6, 41, 4) - .5) * .03; wy = (fbm(N, 6, 43, 4) - .5) * .03; X, Y = (x + wx) % 1, (y + wy) % 1
    rows = np.array([0, .13, .29, .42, .57, .70, .86, 1.0]); edge = np.full((N, N), 9.); tone = np.zeros((N, N)); tilt = np.zeros((N, N))
    for k in range(len(rows) - 1):
        m = (Y >= rows[k]) & (Y < rows[k + 1]); cuts = np.sort((np.arange(4 + k % 2) + r.uniform(-.24, .24, 4 + k % 2)) / (4 + k % 2) + r.random() * .2) % 1; cuts = np.sort(cuts); n = len(cuts)
        for i in range(n):
            a, b = cuts[i], cuts[(i + 1) % n]; w = (b - a) % 1; u = (X - a) % 1; q = m & (u < w); d = np.minimum(np.minimum(u, w - u), np.minimum(Y - rows[k], rows[k + 1] - Y)); c = np.minimum(np.maximum(u, 0) + np.maximum(Y - rows[k], 0), 9)
            corner = np.minimum.reduce([np.hypot(np.maximum(.03 - u, 0), np.maximum(.03 - (Y - rows[k]), 0)), np.full((N, N), 9.)]); edge = np.where(q, d - corner * .55, edge); t = r.random(); tone = np.where(q, t, tone); s1, s2 = r.uniform(-1, 1, 2); tilt = np.where(q, (u / w - .5) * s1 + ((Y - rows[k]) / (rows[k + 1] - rows[k]) - .5) * s2, tilt)
    rough = fbm(N, 20, 51, 5, .6); big = fbm(N, 4, 52, 5); slab = S(-.001, .0075, edge + (rough - .5) * .012); chips, _, _ = worley(N, 40, 54); chips = warp(chips, (rough - .5) * 60, (fbm(N, 30, 59, 4) - .5) * 60); chips = S(.18, .03, chips) * S(.55, .8, fbm(N, 7, 55, 3))
    c = ramp(np.clip(tone * .55 + big * .35 + (rough - .5) * .5 + .08, 0, 1), [(0, rgb('#a8977a')), (.4, rgb('#c9baa0')), (.7, rgb('#ddd0b6')), (1, rgb('#ece2cc'))])
    c = mixc(c, np.broadcast_to(rgb('#8d7d62'), c.shape), chips * .35); worn = S(.004, .026, edge); c = c * (.80 + .20 * worn)[..., None]
    joint = ramp(np.clip(fbm(N, 40, 56, 4, .7) * 1.3 - .15, 0, 1), [(0, rgb('#3c3a22')), (.45, rgb('#5c6330')), (1, rgb('#8c9446'))]); moss = S(.52, .74, fbm(N, 6, 57, 5) + (.03 - np.minimum(edge, .03)) * 6)
    c = mixc(c, ramp(rough, [(0, rgb('#6f7440')), (1, rgb('#a3a060'))]), moss * .42); c = mixc(joint, c, slab)
    save('paving', c, slab * .85 + tilt * .10 * slab + rough * .10 - chips * .12 + (1 - slab) * fbm(N, 60, 58, 3) * .4, 7)

def grass():
    a = fbm(N, 5, 61, 6); fine = fbm(N, 64, 62, 4, .75); r = rng(63); im = Image.new('RGB', (N, N), (92, 104, 46)); d = ImageDraw.Draw(im); cols = ['#5d6f2c', '#6f8236', '#86953f', '#9aa54c', '#4e6128', '#a9a859', '#75883a', '#7f9440']
    for _ in range(26000):
        x, y = r.random(2) * N; l = r.uniform(9, 26); g = r.uniform(-.9, .9) + (r.random() < .5) * math.pi; c = cols[r.integers(len(cols))]; e = (x + l * math.sin(g), y - l * math.cos(g))
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if -40 < x + ox < N + 40 and -40 < y + oy < N + 40: d.line([(x + ox, y + oy), (e[0] + ox, e[1] + oy)], fill=c, width=2)
    g = np.asarray(im.filter(ImageFilter.GaussianBlur(.6))).astype(float); g = g * (.72 + .5 * a)[..., None] * (.9 + .25 * fine)[..., None]; g = mixc(g, np.broadcast_to(rgb('#8c8048'), g.shape), S(.6, .85, fbm(N, 7, 64, 4)) * .35)
    save('grass', g, g.sum(-1) / 765, 5)

def bark():
    y, x = np.mgrid[0:N, 0:N] / N; w = (fbm(N, 4, 71, 5) - .5); ridge = np.zeros((N, N))
    for k, c in enumerate((9, 17, 34)): v = np.sin(2 * np.pi * (x * c + (fbm(N, 3 + k, 72 + k, 5) - .5) * 5 + k * .3)); ridge += (1 - np.abs(v)) * (.6, .3, .18)[k]
    ridge = ridge * (.7 + .6 * fbm(N, 10, 77, 4)); cracks = S(.35, .0, ridge); f = fbm(N, 40, 78, 4, .7); c = ramp(np.clip(ridge * .8 + (f - .5) * .5, 0, 1), [(0, rgb('#241a12')), (.35, rgb('#4b3a29')), (.7, rgb('#75604a')), (1, rgb('#9a866b'))])
    m = S(.46, .66, fbm(N, 5, 79, 6) + (f - .5) * .25); c = mixc(c, ramp(f, [(0, rgb('#39461d')), (.5, rgb('#66752f')), (1, rgb('#97a04a'))]), m * .85); save('bark', c, ridge - cracks * .2 + m * .35 * f, 8)

# ---- leaves and flowers: drawn large, then made small ------------------------------------------------------------------------------
CELL = 1024
def card(): im = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0)); return im, ImageDraw.Draw(im)
def shade(h, k): c = rgb(h) if isinstance(h, str) else np.array(h, float); return tuple(int(v) for v in np.clip(c * k, 0, 255)) + (255,)
def turned(pts, x, y, a, s): ca, sa = math.cos(a), math.sin(a); return [(x + (px * ca - py * sa) * s, y + (px * sa + py * ca) * s) for px, py in pts]
# outlines point up (0,-1), one long, the stem at the origin
OVATE = [(0, 0), (.16, -.12), (.27, -.32), (.29, -.5), (.22, -.7), (.1, -.88), (0, -1)]
MAPLE = [(0, 0), (.1, -.13), (.34, -.08), (.3, -.2), (.52, -.32), (.38, -.42), (.44, -.6), (.24, -.55), (.2, -.72), (.12, -.68), (0, -1)]
IVY = [(0, 0), (.16, .02), (.36, -.1), (.42, -.28), (.24, -.4), (.26, -.56), (.12, -.68), (0, -.95)]
LONG = [(0, 0), (.06, -.2), (.09, -.5), (.06, -.8), (0, -1)]
def leaf(d, shape, x, y, a, s, colour, rib=True):
    right = turned(shape, x, y, a, s); left = turned([(-px, py) for px, py in shape], x, y, a, s); k = 1 + .16 * math.sin(a); d.polygon(right, fill=shade(colour, 1.08 * k)); d.polygon(left, fill=shade(colour, .84 * k))
    if rib:
        tip = turned([(0, 0), (0, -.92)], x, y, a, s); d.line(tip, fill=shade(colour, 1.38), width=max(1, int(s * .022)))
        for q in (.3, .5, .7): d.line(turned([(0, -q), (.19, -q - .13)], x, y, a, s), fill=shade(colour, 1.25), width=1); d.line(turned([(0, -q), (-.19, -q - .13)], x, y, a, s), fill=shade(colour, 1.05), width=1)
def pick(r, l): return l[r.integers(len(l))]
OAKS = ['#6f8a2b', '#86a035', '#5a7624', '#9db544', '#4d6720', '#b4bd4f']
def spray(seed, shape, cols, n=46, size=(120, 190), wood='#4a3924'):
    im, d = card(); r = rng(seed); tips = []
    def twig(x, y, a, l, w, depth):
        for _ in range(9):
            nx, ny = x + math.sin(a) * l / 9, y - math.cos(a) * l / 9; d.line([(x, y), (nx, ny)], fill=shade(wood, r.uniform(.8, 1.2)), width=max(2, int(w))); x, y = nx, ny; a += r.uniform(-.12, .12); w *= .93; tips.append((x, y, a))
            if depth and r.random() < .42: twig(x, y, a + r.choice([-1, 1]) * r.uniform(.5, 1), l * .5, w * .6, depth - 1)
    twig(CELL * .5, CELL * .985, r.uniform(-.1, .1), CELL * .74, 15, 2); order = [tips[i] for i in r.permutation(len(tips))[:n]]
    for k, (x, y, a) in enumerate(order):
        s = r.uniform(*size); b = a + r.choice([-1, 1]) * r.uniform(.3, 1.35); m = 40
        ex, ey = x + math.sin(b) * s, y - math.cos(b) * s
        if not (m < ex < CELL - m and m < ey < CELL - 8): continue
        leaf(d, shape, x, y, b, s, tuple(rgb(pick(r, cols)) * (.62 + .5 * k / n)))
    return im
def strand(seed, shape, cols, flowers=None):
    """Hangs from the top edge."""
    im, d = card(); r = rng(seed)
    for v in range(5):
        x, y, a = CELL * (.2 + .15 * v) + r.uniform(-30, 30), 0, math.pi + r.uniform(-.1, .1); l = r.uniform(.55, .97) * CELL
        while y < l:
            nx, ny = x + math.sin(a) * 26, y - math.cos(a) * 26; d.line([(x, y), (nx, ny)], fill=shade('#4c4326', 1), width=6); x, y = nx, ny; a = math.pi + (a - math.pi) * .8 + r.uniform(-.2, .2)
            for sd in (-1, 1):
                if r.random() < .8: s = r.uniform(62, 112) * (1 - .4 * y / CELL); leaf(d, shape, x, y, math.pi + sd * r.uniform(.4, 1.5), s, tuple(rgb(pick(r, cols)) * r.uniform(.65, 1.15)))
            if flowers and r.random() < .3: blossom(d, x + r.uniform(-40, 40), y, r.uniform(20, 32), pick(r, flowers), r)
    return im
def blossom(d, x, y, s, colour, r, n=5):
    a0 = r.random() * 6
    for k in range(n): a = a0 + k / n * 2 * math.pi; cx, cy = x + math.sin(a) * s * .55, y - math.cos(a) * s * .55; q = s * .52; d.ellipse([cx - q, cy - q, cx + q, cy + q], fill=shade(colour, .86 + .22 * (k % 2) + .08 * math.cos(a)))
    q = s * .2; d.ellipse([x - q, y - q, x + q, y + q], fill=shade('#f3cf62', 1))
def lilies(seed):
    im, d = card(); r = rng(seed)
    for k in range(26): leaf(d, LONG, CELL * r.uniform(.25, .75), CELL * .99, r.uniform(-.75, .75), r.uniform(380, 680), tuple(rgb(pick(r, ['#4f7a2f', '#6a9238', '#3e6428', '#83a347'])) * r.uniform(.7, 1.1)))
    for x, y in [(300, 300), (520, 170), (720, 330), (420, 480), (640, 540), (850, 520), (180, 520)]:
        d.line([(CELL * .5 + (x - 512) * .25, CELL * .98), (x, y)], fill=shade('#567d33', 1), width=12); a = r.uniform(-.7, .7) + (x - 512) / 700; s = r.uniform(150, 195)
        for q in (-1.5, 1.5, -.85, .85, -.35, .35): leaf(d, [(0, 0), (.1, -.2), (.19, -.5), (.14, -.8), (0, -1.02)], x, y, a + q, s, (246 - abs(q) * 14, 241 - abs(q) * 16, 224 - abs(q) * 22), False); d.line(turned([(0, 0), (0, -.85)], x, y, a + q, s), fill=(214, 214, 180, 255), width=3)
        for q in (-.3, -.1, .1, .3): p = turned([(0, 0), (q, -.62)], x, y, a, s); d.line(p, fill=(222, 190, 90, 255), width=4); d.ellipse([p[1][0] - 7, p[1][1] - 7, p[1][0] + 7, p[1][1] + 7], fill=(196, 120, 40, 255))
    return im
def spikes(seed, cols, green=('#54782f', '#6d9039', '#3f5f27'), n=7, blob=(17, 30)):
    im, d = card(); r = rng(seed)
    for k in range(34): leaf(d, OVATE, CELL * r.uniform(.2, .8), CELL * r.uniform(.72, .99), r.uniform(-1.3, 1.3), r.uniform(110, 210), tuple(rgb(pick(r, green)) * r.uniform(.6, 1.1)))
    for k in range(n):
        x, top = CELL * (.14 + .72 * (k + .5) / n) + r.uniform(-40, 40), CELL * r.uniform(.04, .34); bx = CELL * .5 + (x - CELL * .5) * .5; d.line([(bx, CELL * .98), (x, top)], fill=shade('#59773a', 1), width=8); c = pick(r, cols)
        for q in np.linspace(0, .62, 30): w = 14 + q * 92; blossom(d, x + (bx - x) * q + r.uniform(-w, w) * .55, top + (CELL * .98 - top) * q, r.uniform(*blob) * (.55 + q), tuple(rgb(c) * r.uniform(.8, 1.12)), r, 5)
    return im
def heads(seed, cols):
    im, d = card(); r = rng(seed)
    for k in range(70): leaf(d, OVATE, CELL * r.uniform(.1, .9), CELL * r.uniform(.5, .99), r.uniform(-1.5, 1.5), r.uniform(120, 200), tuple(rgb(pick(r, ['#54782f', '#6d9039', '#3f5f27', '#83a040'])) * r.uniform(.55, 1.1)))
    for k in range(9):
        x, y, c = CELL * r.uniform(.15, .85), CELL * r.uniform(.14, .62), pick(r, cols)
        for q in range(34): a, z = r.random() * 6.3, math.sqrt(r.random()) * 105; blossom(d, x + math.cos(a) * z, y + math.sin(a) * z * .8, r.uniform(24, 36), tuple(rgb(c) * (.78 + .3 * (1 - z / 105) + r.uniform(-.05, .05))), r)
    return im
def bush(seed, cols, shape=OVATE, n=330, s=(90, 150)):
    im, d = card(); r = rng(seed)
    for k in range(n):
        a, z = r.random() * 6.3, math.sqrt(r.random()); x, y = CELL * .5 + math.cos(a) * z * CELL * .40, CELL * .56 + math.sin(a) * z * CELL * .40; leaf(d, shape, x, y, math.atan2(math.cos(a) * z, -math.sin(a) * z + .5) + r.uniform(-.8, .8), r.uniform(*s) * (1.1 - .35 * z), tuple(rgb(pick(r, cols)) * (.5 + .62 * k / n)), False)
    return im
def fern(seed):
    im, d = card(); r = rng(seed)
    for f in range(9):
        x, y, a, l = CELL * .5, CELL * .98, (f - 4) * .27 + r.uniform(-.08, .08), r.uniform(.9, 1) * CELL * (.92 - .40 * abs(f - 4) / 4); c = rgb(pick(r, ['#56802f', '#6f9a3b', '#426526']))
        for k in range(24):
            nx, ny = x + math.sin(a) * l / 24, y - math.cos(a) * l / 24; d.line([(x, y), (nx, ny)], fill=shade('#5a5a2c', 1), width=5); x, y = nx, ny; a += (f - 4) * .012; s = 128 * math.sin(math.pi * min(1, (k + 3) / 27)) + 12
            for sd in (-1, 1): leaf(d, LONG, x, y, a + sd * 1.15, s, tuple(c * r.uniform(.75, 1.15)), False)
    return im
def tuft(seed, cols):
    im, d = card(); r = rng(seed)
    for k in range(150): b, a, l, w = CELL * (.5 + r.uniform(-.3, .3)), r.uniform(-.42, .42), r.uniform(.35, .97) * CELL, r.uniform(9, 17); c = rgb(pick(r, cols)) * r.uniform(.6, 1.15); a = np.clip(a, (.05 - b / CELL) * .55 * CELL / l, (.95 - b / CELL) * .55 * CELL / l); m = (b + math.sin(a) * l * .5, CELL - math.cos(a) * l * .55); e = (b + math.sin(a * 1.9) * l * .95, CELL - math.cos(a * 1.4) * l); d.polygon([(b - w, CELL), (m[0] - w * .8, m[1]), e, (m[0] + w * .8, m[1]), (b + w, CELL)], fill=shade(tuple(c), 1))
    return im
def pad(seed):
    """Seen from above: a round water-lily leaf with its cut."""
    im, d = card(); r = rng(seed); q = CELL * .46; d.pieslice([CELL * .5 - q, CELL * .5 - q, CELL * .5 + q, CELL * .5 + q], -68, 262, fill=shade('#5f8f3f', 1), outline=shade('#a3b45c', 1), width=14)
    for k in range(17): a = math.radians(-60 + k * 19.4); d.line([(CELL * .5, CELL * .5), (CELL * .5 + math.cos(a) * q * .95, CELL * .5 + math.sin(a) * q * .95)], fill=shade('#86aa54', 1), width=7)
    n = Image.fromarray((np.clip(.72 + .5 * fbm(CELL, 5, seed, 5), 0, 1.25)[..., None] * np.asarray(im)[..., :3]).clip(0, 255).astype('uint8')); n.putalpha(im.getchannel('A')); return n
def lotus(seed, c):
    im, d = card(); r = rng(seed); x, y = CELL * .5, CELL * .86
    for ring, (n, s, spread, k) in enumerate([(9, 620, 1.42, .82), (8, 640, 1.02, .94), (6, 620, .6, 1.02), (4, 540, .26, 1.08)]):
        for i in range(n): a = (i / (n - 1) * 2 - 1) * spread; q = [(0, 0), (.12, -.2), (.2, -.5), (.15, -.8), (0, -1)]; leaf(d, q, x, y - ring * 14, a, s * r.uniform(.92, 1.04), tuple(np.clip(rgb(c) * (k - abs(a) * .06), 0, 255)), False)
    d.ellipse([x - 60, y - 330, x + 60, y - 250], fill=shade('#e9b84a', 1)); return im
def leaves():
    ROSE, WHITE, VIOLET = ['#eab0c4', '#e18fae', '#f4d3dc', '#d9799f'], ['#f7f2e6', '#fbf7ee', '#efe6d2'], ['#8a6fc4', '#6e56ad', '#a58bd6', '#b99be0']; G = ['#5f8230', '#76983a', '#48692a', '#8fae48', '#3c5a24']
    cards = [spray(101, MAPLE, OAKS), spray(102, MAPLE, OAKS, 54), strand(103, IVY, G), strand(104, IVY, G + ['#9ab14e'], WHITE), lilies(105), spikes(106, ROSE), spikes(107, VIOLET, n=6), heads(108, ROSE + WHITE),
             bush(109, G), bush(110, ['#456a2c', '#5a7f35', '#37562a', '#6d9240'], LONG, 520, (90, 160)), fern(111), tuft(112, ['#6f8a34', '#8ca243', '#55702a', '#a7b155']), pad(113), lotus(114, '#fbf4ee'), spray(115, OVATE, G, 90, (80, 130)), heads(116, WHITE + ['#f1e3b4'])]
    n = 512; sheet = Image.new('RGBA', (4 * n, 4 * n))
    for i, c in enumerate(cards): sheet.paste(c.resize((n, n), Image.LANCZOS), (i % 4 * n, i // 4 * n))
    # colour runs on under the cut edge, so no dark seam shows when it is drawn small
    a = np.asarray(sheet).astype(float); col, al = a[..., :3].copy(), a[..., 3] / 255; acc, w = col * al[..., None], al.copy()
    for k in range(5):
        s = 2 ** (k + 1); f = lambda v: np.asarray(Image.fromarray(v.astype('float32')).resize((2048 // s, 2048 // s), Image.BOX).resize((2048, 2048), Image.BILINEAR)); b = np.stack([f(acc[..., c]) for c in range(3)], -1); bw = f(w); m = (w < .02) & (bw > 1e-4); acc[m] = b[m] / bw[m][:, None]; w[m] = 1
    col = np.where((al > .02)[..., None], col, acc); col[w < .02] = rgb('#5a6e30'); out = Image.fromarray(np.dstack([np.clip(col, 0, 255), al * 255]).astype('uint8')); out.save(f'{OUT}/leaves.webp', quality=82, alpha_quality=92, method=6, exact=True); out.resize((1024, 1024), Image.LANCZOS).save(f'{OUT}/leaves-small.webp', quality=80, alpha_quality=90, method=6, exact=True)
def sky():
    """Clouds only, as how much there is of them (red) and how lit they are (green); the colours are the shader's."""
    w, h = 2048, 512; base = fbm(2048, 6, 201, 8, .56)[:h] ; det = fbm(2048, 24, 202, 6, .6)[:h]; y = np.linspace(0, 1, h)[:, None]; v = warp(np.vstack([base] * 4)[:2048, :2048], (fbm(2048, 8, 203, 4) - .5) * 160, (fbm(2048, 8, 204, 4) - .5) * 60)[:h]; m = S(.52, .72, v + (det - .5) * .22 - np.abs(y - .62) * .22); lit = np.clip(.55 + (v - np.roll(np.roll(v, 26, 0), 40, 1)) * 3.2 + (det - .5) * .6, 0, 1)
    Image.fromarray((np.dstack([m, lit, m * 0]) * 255).astype('uint8')).save(f'{OUT}/clouds.webp', quality=80, method=6)
if __name__ == '__main__':
    from multiprocessing import Process
    jobs = [Process(target=f) for f in (stone, paving, grass, bark, leaves, sky) if len(sys.argv) < 3 or f.__name__ in sys.argv[2:]]
    [j.start() for j in jobs]; [j.join() for j in jobs]
    print({f: os.path.getsize(os.path.join(OUT, f)) // 1024 for f in sorted(os.listdir(OUT))}, 'KB')
