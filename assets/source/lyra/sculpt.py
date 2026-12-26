"""The statues of Aurekhet. Own figures: a winged feline guardian and the seated and standing rulers of the Lyran house."""
import math
import numpy as np
from sdf import Sculpt, thin
from kit import Part, join, lathe, torus, block, loft, tube


def feline_head(s, c, r, mane=True, col=None):
    """A carved lion-like head looking along +z. c is the middle of the skull, r its half width."""
    x, y, z = c; P = lambda a, b, d: (x + a * r, y + b * r, z + d * r)
    s.ball(P(0, .1, 0), (r * .95, r * 1.0, r * 1.05), k=.2 * r); s.ball(P(0, -.28, .72), (r * .52, r * .42, r * .55), k=.25 * r)
    s.cone(P(0, .35, .75), P(0, -.12, 1.2), .2 * r, .19 * r, k=.2 * r); s.both('ball', P(.24, -.34, 1.08), (r * .26, r * .22, r * .24), k=.1 * r); s.ball(P(0, -.62, .85), (r * .27, r * .17, r * .3), k=.12 * r)
    s.ball(P(0, -.1, 1.26), (r * .2, r * .12, r * .1), k=.05 * r); s.both('ball', P(.42, .18, .86), (r * .2, r * .14, r * .16), k=.05 * r, op='cut', rot=(0, .3, .25)); s.both('ball', P(.41, .17, .78), (r * .17, r * .12, r * .13), k=.03 * r)
    s.both('cone', P(.2, .42, .9), P(.66, .52, .62), .1 * r, .08 * r, k=.12 * r); s.both('ball', P(.62, -.12, .5), (r * .3, r * .34, r * .4), k=.25 * r)
    s.both('cone', P(.62, .75, -.02), P(.9, 1.28, -.05), .32 * r, .1 * r, k=.12 * r, flat=(1, 1, .6)); s.both('ball', P(.78, 1.0, .16), (r * .16, r * .24, r * .12), k=.04 * r, op='cut', rot=(0, 0, -.5))
    s.both('cone', P(.1, -.5, 1.24), P(.42, -.44, 1.08), .035 * r, .02 * r, k=.03 * r, op='cut')
    if mane:  # the striped cloth-like mane falls to the chest in two lappets
        for i in range(9):
            a = -1.15 + i * .2875; s.both('path', [P(.55 * math.sin(max(a, 0)) + .5, 1.0 - .02 * i * i * .4, -.2 - i * .06), P(1.25 + .02 * i, .25, -.1 - i * .1), P(1.32 - .02 * i, -.9, -.05 - i * .13), P(1.1 - i * .02, -1.9, .15 - i * .15)], [.12 * r, .17 * r, .17 * r, .13 * r], k=.05 * r)
        s.ball(P(0, .15, -.55), (r * 1.25, r * 1.1, r * .75), k=.2 * r); s.both('box', P(1.0, -.55, -.35), (r * .3, r * 1.25, r * .42), .1 * r, k=.12 * r, rot=(0, 0, -.08)); s.ball(P(0, -1.0, -.6), (r * 1.0, r * 1.2, r * .5), k=.2 * r)


def crown(y, r=.5, z=0):
    """The Lyran crown: a tall flared band, a sun with seven rays, two curved plumes."""
    out = [lathe([(r * .92, 0), (r * 1.02, r * .3), (r * 1.18, r * .95), (r * 1.12, r * .98), (r * .8, r * .4)], 28, 'gold').at(0, y, z), torus(r * .97, r * .06, 'lapis', 32, 6, plane='xz').at(0, y + r * .16, z), lathe([(r * .32, 0), (r * .32, r * .1), (r * .1, r * .16)], 20, 'gold').at(0, y + r * 1.5, z + r * .3, 0, 1, math.pi / 2)]
    out += [tube([(s * r * .35, y + r * .9, z), (s * r * .62, y + r * 1.7, z - .02), (s * r * .5, y + r * 2.5, z), (s * r * .3, y + r * 2.75, z + r * .16)], [r * .1, r * .17, r * .13, r * .03], 'gold', 8) for s in (-1, 1)]
    return join(out)


def solid(s, h, faces, m='smooth'):
    v, t = s.mesh(h); v, t = thin(v, t, faces); return Part(v, None, t, m, True)


def wing(L=3, rows=3, n=11, m=('gold', 'turquoise', 'lapis')):
    """A folded carved wing in the plane x 0, swept back along -z and up."""
    out = []
    for r in range(rows):
        for i in range(n - r):
            a = .28 + i / n * .75; l = L * (1 - .22 * r) * (1 - .3 * i / n); w = .2 * L / 3; v = np.array([[0, 0, 0], [0, w, -l * .1], [0, w * .7, -l], [0, -w * .3, -l * .96]]); c, k = math.cos(a), math.sin(a)
            v = np.column_stack([v[:, 0], v[:, 1] * c - v[:, 2] * k, v[:, 1] * k + v[:, 2] * c]) + [0, .06 * i, .12 * i * .4]; T = .05 + .05 * (rows - r)
            for d in (1, -1): q = v + [T * d, 0, 0]; out.append(Part(q, [(0, 1, 2, 3)] if d > 0 else [(3, 2, 1, 0)], None, m[r]))
            e = np.vstack([v + [T, 0, 0], v - [T, 0, 0]]); out.append(Part(e, [(j, j + 4, (j + 1) % 4 + 4, (j + 1) % 4) for j in range(4)], None, m[r]))
    return join(out)


def sphinx():
    s = Sculpt(); K = .22
    s.path([(0, 1.0, -2.9), (0, 1.12, -1.4), (0, 1.2, .3), (0, 1.55, 1.5)], [.82, .78, .8, .72], k=K); s.ball((0, 1.05, 1.5), (.85, 1.0, .75), k=K)
    s.both('ball', (.72, .85, -2.5), (.5, .85, 1.0), k=.2); s.both('path', [(.92, .3, -2.9), (1.0, .26, -1.6)], [.3, .25], k=.12); s.both('ball', (1.0, .24, -1.35), (.27, .24, .38), k=.1)
    s.both('path', [(.72, 1.0, 1.4), (.72, .36, 1.7), (.7, .3, 3.3)], [.42, .33, .27], k=.16); s.both('ball', (.7, .27, 3.5), (.31, .27, .42), k=.1)
    for i in (-1, 0, 1): s.both('cone', (.7 + i * .17, .22, 3.6), (.7 + i * .18, .18, 3.86), .12, .1, k=.03)
    s.path([(0, 1.0, -3.5), (.5, .5, -3.9), (1.2, .25, -3.3), (1.45, .22, -2.3)], [.14, .12, .1, .15], k=.08); s.path([(0, 1.6, 1.4), (0, 2.6, 1.72)], [.62, .5], k=.25); feline_head(s, (0, 3.15, 1.75), .62)
    out = [solid(s, .05, 9000), crown(3.72, .55, 1.7)]
    out += [wing(3.4).at(sx * 1.0, 1.35, .9, sx * -.12) for sx in (-1, 1)]; out.append(torus(.78, .13, 'gold', 36, 8, plane='xz').at(0, 0, 0).at(0, 2.05, 1.62, 0, 1, .25)); return join(out)


def body(s, pose, h=6.0):
    """A robed ruler. pose 'seated' or 'standing'; about h metres tall when standing."""
    k = h / 6.0; q = lambda *p: tuple(c * k for c in p); r = lambda *a: [c * k for c in a]
    if pose == 'seated':
        s.box(q(0, 1.2, -.6), q(1.15, 1.2, 1.0), .06 * k, k=.05); s.box(q(0, 2.6, -1.45), q(1.15, 2.2, .16), .05 * k, k=.05); top = 2.4
        s.both('path', [q(.42, top + .3, -.6), q(.46, top + .3, 1.25), q(.46, .3, 1.35)], r(.42, .38, .27), k=.12 * k); s.both('box', q(.46, .14, 1.75), q(.24, .14, .55), .1 * k, k=.08 * k); s.box(q(0, 1.45, .9), q(.7, 1.1, .32), .12 * k, k=.15 * k)
        s.box(q(0, .12, 1.2), q(1.15, .12, 1.3), .03 * k, k=.03)
        s.both('path', [q(.95, top + 2.05, -.75), q(1.08, top + 1.0, -.55), q(.55, top + .72, .95)], r(.27, .22, .16), k=.1 * k); s.both('ball', q(.5, top + .74, 1.15), q(.17, .1, .3), k=.06 * k); z = -.7
    else:
        top = 3.0; s.both('path', [q(.36, top, 0), q(.36, 1.6, .06), q(.36, .25, 0)], r(.42, .3, .2), k=.12 * k); s.both('box', q(.37, .13, .3), q(.2, .13, .5), .08 * k, k=.08 * k)
        s.path([q(0, top + .1, 0), q(0, 1.5, .1)], r(.62, .72), k=.1 * k, flat=(1, 1, .72)); s.both('path', [q(.98, top + 2.0, 0), q(1.05, top + .9, .05), q(.32, top + 1.25, .62)], r(.26, .2, .14), k=.08 * k); s.both('ball', q(.22, top + 1.3, .68), q(.16, .2, .13), k=.05 * k); z = 0
        s.cone(q(.0, .3, .72), q(0, top + 2.3, .72), .07 * k, k=.03)
    s.path([q(0, top + .2, z), q(0, top + 1.0, z), q(0, top + 1.8, z)], r(.6, .55, .72), k=.2 * k, flat=(1.15, 1, .78)); s.both('ball', q(.42, top + 1.62, z + .32), q(.42, .3, .26), k=.15 * k); s.both('ball', q(.9, top + 2.02, z), q(.32, .3, .32), k=.12 * k)
    s.cone(q(0, top + 2.0, z), q(0, top + 2.7, z + .08), .32 * k, .3 * k, k=.15 * k); feline_head(s, q(0, top + 3.05, z + .1), .46 * k); return (top + 3.5) * k, (z + .05) * k


def seated():
    s = Sculpt(); y, z = body(s, 'seated'); c = torus(.72, .17, 'gold', 36, 8, plane='xz').at(0, 4.42, -.62, 0, 1, .3); return join([solid(s, .055, 8000), crown(y - .02, .44, z), c, block(1.7, .16, .1, 'gold', .03).at(0, 2.75, 1.68)])


def standing():
    s = Sculpt(); y, z = body(s, 'standing', 4.4); return join([solid(s, .04, 7000), crown(y, .33, z), torus(.55, .12, 'gold', 32, 8, plane='xz').at(0, 3.55, .04, 0, 1, .3), block(.85, 1.5, .1, 'gold', .03).at(0, .95, .5)])


STATUES = {'sphinx': sphinx, 'seated': seated, 'standing': standing}
