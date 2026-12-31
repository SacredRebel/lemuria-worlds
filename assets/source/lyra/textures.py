"""Tiling surfaces of Aurekhet, drawn by arithmetic: ashlar, sunk relief, polished floor, star ceiling, sand, water ripples.
The signs in the relief are invented for Lyra and spell nothing; they are not hieroglyphs.   python textures.py <out folder>"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
N = 1024


def noise(n, cells, seed, octaves=5):
    r = np.random.default_rng(seed); out = np.zeros((n, n)); amp = 1
    for o in range(octaves):
        c = cells * 2 ** o
        if c > n: break
        g = r.random((c, c)); t = np.arange(n) / n * c; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f); j = (i + 1) % c
        out += amp * ((g[i][:, i] * (1 - f)[None] + g[i][:, j] * f[None]) * (1 - f)[:, None] + (g[j][:, i] * (1 - f)[None] + g[j][:, j] * f[None]) * f[:, None]); amp *= .5
    return out / 2 - .5


def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.stack([-dx, dy, np.ones_like(h)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return n * .5 + .5


def save(d, name, a, size=N, q=88):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); im = im if size == N else im.resize((size, size), Image.LANCZOS); im.save(f'{d}/{name}.webp', quality=q, method=6)


def ashlar(d):
    h = noise(N, 8, 1) * .25 + noise(N, 64, 2, 4) * .12; shade = np.ones((N, N)); r = np.random.default_rng(3); rows = 6; y = np.arange(N); H = N // rows + 1
    for i in range(rows):
        a, b = i * N // rows, (i + 1) * N // rows; cuts = sorted(((np.arange(4) + (.5 if i % 2 else 0) + r.uniform(-.14, .14, 4)) * N / 4 % N).astype(int)); h[a:a + 4] -= .5; h[a + 4:a + 8] -= .18
        for k, c in enumerate(cuts):
            e = cuts[(k + 1) % 4]; x = np.arange(c, e if e > c else e + N) % N; tone = r.uniform(.86, 1.08); shade[a:b, x] *= tone; h[a:b, x] += r.uniform(-.06, .06)
            for w in range(4): h[a:b, (c + w) % N] -= .5
    pit = np.clip(noise(N, 90, 5, 3) - .2, 0, 1); h -= pit * .8; save(d, 'ashlar-n', normal(h, 5)); g = np.clip(.93 * shade + .22 * noise(N, 5, 6) + .16 * noise(N, 120, 7, 3) - pit * .6 + np.clip(h, -.5, 0) * .35, 0, 1); save(d, 'ashlar', np.stack([g, g * .985, g * .96], -1))


def sign(dr, k, x, y, s, r):
    """One invented sign in a cell of side s."""
    c = lambda a, b: (x + a * s, y + b * s); w = max(2, int(s * .07)); box = lambda a, b, e, f: [*c(a, b), *c(e, f)]
    if k == 0: dr.ellipse(box(.2, .2, .8, .8), fill=1); dr.ellipse(box(.38, .38, .62, .62), fill=0)
    elif k == 1: [dr.line([c(.1 + i * .1, .3 + .3 * (i % 2)) , c(.2 + i * .1, .3 + .3 * ((i + 1) % 2))], fill=1, width=w) for i in range(8)]
    elif k == 2: dr.polygon([c(.5, .12), c(.88, .85), c(.12, .85)], fill=1); dr.polygon([c(.5, .42), c(.68, .75), c(.32, .75)], fill=0)
    elif k == 3: dr.arc(box(.1, .25, .9, 1.05), 180, 360, fill=1, width=w); dr.line([c(.5, .15), c(.5, .85)], fill=1, width=w)
    elif k == 4: [dr.line([c(.5, .5), c(.5 + .4 * math.cos(a), .5 + .4 * math.sin(a))], fill=1, width=w) for a in np.arange(7) / 7 * math.tau]; dr.ellipse(box(.38, .38, .62, .62), fill=1)
    elif k == 5: dr.polygon([c(.1, .5), c(.5, .25), c(.9, .5), c(.5, .75)], fill=1); dr.ellipse(box(.4, .4, .6, .6), fill=0)
    elif k == 6: dr.rectangle(box(.2, .15, .35, .85), fill=1); dr.rectangle(box(.45, .4, .6, .85), fill=1); dr.rectangle(box(.7, .15, .85, .85), fill=1)
    elif k == 7: dr.arc(box(.2, .15, .8, .75), 60, 330, fill=1, width=w); dr.arc(box(.36, .3, .66, .6), 200, 480, fill=1, width=w)
    elif k == 8: dr.polygon([c(.12, .3), c(.6, .2), c(.9, .45), c(.55, .5), c(.75, .82), c(.4, .55)], fill=1)
    else: dr.rectangle(box(.15, .2, .85, .32), fill=1); dr.rectangle(box(.43, .32, .57, .85), fill=1)


def figure(dr, x, y, h, kind):
    """A walking figure in profile, feline, winged or crowned: Lyra's own people."""
    p = lambda a, b: (x + a * h, y + b * h); w = int(h * .05); dr.polygon([p(-.1, .3), p(.12, .3), p(.08, .52), p(-.06, .52)], fill=1); dr.polygon([p(-.09, .5), p(.1, .5), p(.17, .72), p(-.12, .72)], fill=1); [dr.line([p(a, .7), p(b, .98), p(b + .1, .98)], fill=1, width=w) for a, b in ((-.05, -.13), (.08, .12))]
    dr.ellipse([*p(-.07, .1), *p(.09, .26)], fill=1); dr.polygon([p(.06, .15), p(.17, .2), p(.07, .24)], fill=1); dr.polygon([p(-.06, .13), p(-.05, .02), p(.02, .11)], fill=1); dr.line([p(.08, .33), p(.26, .42), p(.36, .3)], fill=1, width=w); dr.line([p(-.08, .33), p(-.16, .5), p(-.06, .56)], fill=1, width=w); dr.line([p(.36, .08), p(.36, .98)], fill=1, width=max(2, w // 2))
    if kind == 1: dr.polygon([p(-.08, .32), p(-.42, .1), p(-.38, .5), p(-.1, .5)], fill=1); [dr.line([p(-.1, .36 + i * .04), p(-.4, .16 + i * .09)], fill=0, width=2) for i in range(4)]
    if kind == 2: dr.ellipse([*p(.27, -.02), *p(.45, .16)], fill=1)
    if kind == 0: dr.arc([*p(-.34, .4), *p(-.06, .8)], 90, 260, fill=1, width=w // 2 + 1)


def relief(d):
    im = Image.new('L', (N * 2, N * 2), 0); dr = ImageDraw.Draw(im); r = np.random.default_rng(12); M = N * 2; u = M // 16
    for i in range(16):
        for y in (u * 0 + 8, M - u + 8): sign(dr, (0, 4)[i % 2] if y < u else 1, i * u, y, u - 8, r)
    for y in (u + 6, 5 * u, 5 * u + 14, 14 * u - 10, 15 * u - 10): dr.rectangle([0, y, M, y + 5], fill=1)
    for i in range(16):
        for j in range(3): sign(dr, int(r.integers(10)), i * u + 6, (1.35 + j * 1.18) * u, u - 14, r)
        if i % 2 == 0: dr.rectangle([i * u - 2, u * 1.3, i * u + 2, u * 4.9], fill=1)
    for i in range(5): figure(dr, (i + .45) * M / 5, 5.6 * u, 8.2 * u, i % 3); sign(dr, int(r.integers(10)), (i + .86) * M / 5 - u * .3, 6 * u, u * .8, r); sign(dr, int(r.integers(10)), (i + .86) * M / 5 - u * .3, 7.2 * u, u * .8, r)
    mask = np.asarray(im.filter(ImageFilter.GaussianBlur(1.2)).resize((N, N), Image.BOX), float); sharp = np.asarray(im, float).reshape(N, 2, N, 2).mean((1, 3)); mask = np.clip(np.asarray(Image.fromarray((sharp * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)), float) / 255, 0, 1); dome = np.asarray(Image.fromarray((sharp * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)), float) / 255
    h = -mask * .9 + mask * dome * .7 + noise(N, 40, 13, 4) * .16; save(d, 'relief-n', normal(h, 5)); base = .95 + .14 * noise(N, 6, 14) + .1 * noise(N, 100, 15, 3); col = np.stack([base, base * .985, base * .96], -1); pal = np.array([(.16, .33, .62), (.12, .52, .5), (.78, .27, .14), (.92, .66, .22)]); x = (np.arange(N) * 20 // N)[None] + (np.arange(N) * 13 // N)[:, None]; paint = pal[x % 4]; yy = np.arange(N)[:, None] / N; low = (yy > .345) & (yy < .88); kilt = (yy > .6) & (yy < .74); paint = np.where((low & ~kilt)[..., None], np.array((.62, .3, .16)), np.where((low & kilt)[..., None], np.array((.2, .34, .55)), paint)); wear = np.clip(.75 + 1.4 * noise(N, 10, 16), .1, .95); a = (mask * wear * np.where(low, .62, .9))[..., None]; col = col * (1 - a) + paint * a; col *= (1 - .35 * np.clip(dome - mask, 0, 1))[..., None]; save(d, 'relief', col)


def floor(d):
    r = np.random.default_rng(20); k = 4; T = N // k; h = np.zeros((N, N)); g = np.ones((N, N)) * .92
    for i in range(k):
        for j in range(k): g[i * T:(i + 1) * T, j * T:(j + 1) * T] *= r.uniform(.88, 1.06)
    for i in range(k): h[i * T:i * T + 3] = h[:, i * T:i * T + 3] = -1; g[i * T:i * T + 3] *= .55; g[:, i * T:i * T + 3] *= .55
    vein = np.abs(noise(N, 5, 21, 6)); g *= 1 - .1 * np.exp(-(vein / .011) ** 2) - .05 * np.exp(-(vein / .06) ** 2); g += .08 * noise(N, 30, 22, 4); save(d, 'floor-n', normal(h * .5 + noise(N, 10, 23, 3) * .05, 3), 512); save(d, 'floor', np.stack([g, g * .985, g * .955], -1))


def stars(d):
    im = Image.new('RGB', (N, N), (10, 18, 62)); dr = ImageDraw.Draw(im); k = 8; T = N / k
    for i in range(k):
        for j in range(k):
            x, y = (j + .5 + (.5 if i % 2 else 0)) * T, (i + .5) * T
            for ox in (0, -N): dr.polygon([(x + ox + math.sin(a * math.pi / 5) * (T * .34 if a % 2 == 0 else T * .1), y - math.cos(a * math.pi / 5) * (T * .34 if a % 2 == 0 else T * .1)) for a in range(10)], fill=(236, 190, 88))
    a = np.asarray(im, float) / 255; save(d, 'stars', a * (1 + .5 * noise(N, 12, 31))[..., None], 512)


def sand(d):
    y, x = np.mgrid[0:N, 0:N] / N; w = noise(N, 4, 40); rip = np.sin((y * 26 + w * 5) * math.tau) * .5 + np.sin((y * 26 + x * 3 + w * 6) * math.tau) * .3; g = .93 + .2 * noise(N, 6, 41) + .14 * noise(N, 200, 42, 2) + .05 * rip; save(d, 'sand-n', normal(rip * .35 + noise(N, 60, 43, 4) * .7, 3)); save(d, 'sand', np.stack([g, g * .985, g * .95], -1))


def ripples(d):
    h = noise(N, 6, 50, 6) + .5 * np.abs(noise(N, 12, 51, 5)); save(d, 'ripples-n', normal(h, 12), 512)


if __name__ == '__main__':
    d = sys.argv[1]; os.makedirs(d, exist_ok=True); [f(d) for f in (ashlar, relief, floor, stars, sand, ripples)]; print(sum(os.path.getsize(f'{d}/{f}') for f in os.listdir(d)) // 1024, 'KB', os.listdir(d))
