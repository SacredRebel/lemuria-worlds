"""AUREKHET, the golden capital of Aurelia. Every building of the city, its rooms and its streets, from kit.py.
Frame: x east, y up, z south, metres. The great axis runs north along x 0: gates, avenue, river, pylons, dial, pyramid.
`BUILD` maps a name to (function, x, z, yaw); the runtime reads the same table as plan.json."""
import math
import numpy as np
from kit import *

PI = math.pi
E_, W_ = -PI / 2, PI / 2  # turned to look west, turned to look east
DEEP = -15.0
river = lambda x: 36 + 9 * math.sin(x / 62)
RIVER_HALF = 12.0


def floor_plate(w, d, m='floor', y=.0, h=.45):
    """Raised floor with two shallow steps round it, so a walker climbs in on every side."""
    return join([grid_box(w + 1.6, h * .34, d + 1.6, 'smooth', 4), grid_box(w + .8, h * .67, d + .8, 'smooth', 4), grid_box(w, h, d, m, 3)])


def roof(w, d, y, t=.9, hole=None, m='smooth', under='stars'):
    """Flat stone roof with a painted night sky underneath. `hole` = (cx, cz, w, d) light well."""
    if not hole: spans = [(0, 0, w, d)]
    else:
        cx, cz, a, b = hole; x0, x1, z0, z1 = cx - a / 2, cx + a / 2, cz - b / 2, cz + b / 2
        spans = [((-w / 2 + x0) / 2, 0, x0 + w / 2, d), ((x1 + w / 2) / 2, 0, w / 2 - x1, d), (cx, (-d / 2 + z0) / 2, a, z0 + d / 2), (cx, (z1 + d / 2) / 2, a, d / 2 - z1)]
    out = []
    for x, z, a, b in spans:
        if a < .05 or b < .05: continue
        out.append(grid_box(a, t, b, m, 4, faces='xXzZY').at(x, y, z)); out.append(grid_box(a, .02, b, under, 3, faces='y').at(x, y - .005, z))
    return join(out)


def temple(w, d, h=9, door=4, cols=(4, 5), kind='papyrus', r=.7, well=None, pylons=True, m='stone', trim='gold', back=False, deep=0, court=0):
    """The parts most houses of Aurekhet share: carved walls, crown, columned hall, painted ceiling, gateway to +z."""
    out = [floor_plate(w, d)]; y = .45; W, D = w / 2, d / 2; t = 1.1
    dh = min(h * .68, door * 1.7)
    front = [(w / 2, door, 0, dh)]
    side = [(d * k, 1.1, h * .62, h * .86) for k in (.2, .4, .6, .8)]
    out += [wall(-W, D, W, D, h, t, m, front, face=(1, h * .55), y=y), wall(W, -D, -W, -D, h, t, m, front if back else [], face=(1, h * .55), y=y),
            wall(W, D, W, -D, h, t, m, side, face=(1, h * .55), y=y), wall(-W, -D, -W, D, h, t, m, side, face=(1, h * .55), y=y)]
    out.append(roof(w - .2, d - .2, y + h, .9, well)); out.append(cornice(rect(w + t - .1, d + t - .1), y + h - .5, 1.2, 'smooth', trim))
    nx, nz = cols
    if nx:
        for i in range(nx):
            for j in range(nz):
                x, z = -W + w * (i + .5) / nx, -D + (d) * (j + .5) / nz
                if abs(x) < door / 2 + r and True: continue
                if well and abs(x - well[0]) < well[2] / 2 + r and abs(z - well[1]) < well[3] / 2 + r: continue
                out.append(column(h, r, kind).at(x, y, z))
    if pylons:
        pw, ph, pd = w * .42, h * 1.75, 4.6
        for s in (-1, 1): out.append(pylon(pw, ph, pd, m).at(s * (pw / 2 + door * .62), 0, D + 2.6))
        out.append(grid_box(door * 1.3 + 1.5, 2.4, 3.2, 'smooth').at(0, dh + 1.2, D + 2.6)); out.append(cornice(rect(door * 1.3 + 1.4, 3.2), dh + 3.4, .9))
        out.append(winged_disc(door * .62).at(0, dh + 2.45, D + 4.32)); out.append(grid_box(door * 1.24 + .4, .45, 5.6, 'floor').at(0, 0, D + 2.9)); out.append(stairs(door * 1.24, .45, 1.1, 'smooth', 3, False).at(0, 0, D + 6.8))
    return out


def winged_disc(s=2, m='gold'):
    """The gateway sign of Aurekhet: a seven-rayed star between two feathered wings. An own emblem, not a sacred one."""
    out = [lathe([(s * .3, 0), (s * .3, .1), (s * .2, .2)], 28, m).at(pitch=PI / 2), torus(s * .4, s * .045, 'lapis', 36, 8).at(0, 0, .06)]
    for i in range(7): out.append(loft([np.array([[-.05 * s, s * .43, 0], [.05 * s, s * .43, 0], [0, s * .6, 0]]) + [0, 0, k] for k in (.0, .1)], m).at(roll=i / 7 * TAU))
    for sg in (-1, 1):
        for row in range(3):
            for i in range(9 - row):
                L = s * (1.15 - .1 * i * .6 - row * .28); x0 = s * (.42 + i * .13); a = .1 + i * .055
                v = np.array([[0, 0, 0], [L, -.02 * s, 0], [L * .98, -.1 * s, 0], [0, -.11 * s, 0]]) * [1, 1, 1]
                p = loft([v[::-1] + [0, 0, .03 + row * .05], v[::-1] + [0, 0, .07 + row * .05]], ['gold', 'turquoise', 'lapis'][row] if m == 'gold' else m)
                p = p.at(roll=-a - .25).at(x0 * .55 + i * .02 * s, s * (.2 - row * .1) - i * .035 * s, 0)
                out.append(p if sg > 0 else p.mirror())
    return join(out)


# ---- 1 The Grand Pyramid of Celestial Origins ----------------------------------------------------------------------------------
PYR = dict(half=60.0, h=76.0, hall=(0, 0, 24, 24, 15), sun=(27, 0, 15, 15, 9), moon=(-27, 0, 15, 15, 9), star=(0, -30, 20, 18, 14))


def pyramid():
    """Stepped casing courses with a gold cap that floats over a ring of light; true rooms inside, walked into from the south."""
    H, h = PYR['half'], PYR['h']; out = []; n = 38; dw, dh = 4.6, 6.4; k = lambda y: H * (1 - y / h)
    top = 62.0
    for i in range(n):
        y0, y1 = top * i / n, top * (i + 1) / n; a, b = k(y0), k(y1) + (.42 if i < n - 1 else 0)
        for s in range(4):
            # The south face opens for the portico (z +, first courses).
            gap = 7.0 if s == 0 and y0 < 15 else 0
            xs = [(-a, -gap, -b, -gap), (gap, a, gap, b)] if gap else [(-a, a, -b, b)]
            for x0, x1, u0, u1 in xs:
                m = max(1, int((x1 - x0) / 6)); t = np.linspace(0, 1, m + 1); lo = x0 + (x1 - x0) * t; hi = u0 + (u1 - u0) * t
                v = [(x, y0, a) for x in lo] + [(x, y1 - .1, b + .06) for x in hi] + [(x, y1, b - .08) for x in hi] + [(x, y1, b - .5) for x in hi]
                q = [(r * (m + 1) + j, r * (m + 1) + j + 1, (r + 1) * (m + 1) + j + 1, (r + 1) * (m + 1) + j) for r in range(3) for j in range(m)]
                out.append(Part(v, q, None, 'gold' if i in (12, 25) else 'smooth').at(yaw=s * PI / 2))
    b = k(top); out.append(grid_box(2 * b, .6, 2 * b, 'gold').at(0, top - .3, 0)); out.append(torus(b * 1.18, .22, 'glow', 48, 8, plane='xz').at(0, top + 1.6, 0))
    out.append(loft([ring(rect(2 * b * .92, 2 * b * .92), top + 3.2), ring(rect(.05, .05), h + 3.6)], 'gold')); out.append(loft([ring(rect(.05, .05), top + 1.9), ring(rect(2 * b * .92, 2 * b * .92), top + 3.2)], 'crystal'))
    # Four ridge lines of light
    for s in range(4): out.append(rod((k(2) + .1, 2, k(2) + .1), (k(top - 1) + .1, top - 1, k(top - 1) + .1), .13, 'glow', 6).at(yaw=s * PI / 2))
    # Portico in the south face: leaning jambs, giant order, gable of stone beams, the star above
    z = H - 1
    out.append(grid_box(15, .3, 10, 'floor').at(0, 0, z - 2)); out.append(floor_plate(13, 9).at(0, 0, z - 1))
    for s in (-1, 1):
        out.append(grid_box(2.6, 15.2, 13, 'stone', 2.4).at(s * 7.6, 0, z - 6)); out.append(column(11, .85, 'papyrus').at(s * 4.4, .45, z + 1.6)); out.append(colossus(9.5).at(s * 13.4, 0, z + 5.2))
    out.append(grid_box(17.8, 2.6, 14, 'smooth', 3, faces='xXzZYy').at(0, 12.2, z - 5.5)); out.append(cornice(rect(17.8, 14), 14.6, 1.3).at(0, 0, z - 5.5)); out.append(winged_disc(2.9).at(0, 13.5, z + 1.6))
    # Passage: carved, painted, with a lit floor line, 5 m wide
    y = .45; z1 = z - 3; z0 = PYR['hall'][3] / 2; L = z1 - z0; mid = (z0 + z1) / 2
    out.append(wall(-2.6, z1, -2.6, z0, 6, .6, 'stone', face=(.8, 4.4), y=y)); out.append(wall(2.6, z0, 2.6, z1, 6, .6, 'stone', face=(.8, 4.4), y=y))
    out.append(grid_box(5.2, .45, L + 1, 'floor', 2.5).at(0, 0, mid)); out.append(grid_box(5.4, .1, L, 'stars', 2.5, faces='y').at(0, y + 6, mid)); out.append(grid_box(6.6, .8, L, 'dark', 9, faces='Y').at(0, y + 6, mid))
    for s in (-1, 1): out.append(grid_box(.12, .03, L - 1, 'glow', 9).at(s * 1.9, .45, mid))
    for i in range(5):
        for s in (-1, 1): out.append(lamp().at(s * 2.2, y + 3.4, z0 + 4 + i * (L - 7) / 4, -s * PI / 2))
    out.append(grid_box(dw + 3.4, 9.4, .5, 'stone').at(0, 6.4 + y, z1 + .1))
    out += pyramid_rooms(y)
    return join(out)


def lamp(): return join([block(.24, .5, .12, 'gold', .03), lathe([(.02, 0), (.2, .1), (.24, .28), (.16, .3)], 10, 'gold').at(0, .3, .22), lathe([(.17, .28), (.12, .42), (.01, .62)], 8, 'glow').at(0, .3, .22)])


def room(cx, cz, w, d, h, doors, y=.45, m='stone', face=True, ceiling='stars', floor='floor', dh=4.2, dw=3.2, open_top=False):
    """Four carved walls seen from inside; doors: list of 'n','s','e','w'."""
    g = lambda k, L: [(L / 2, dw, 0, dh)] if k in doors else []
    f = (.8, min(h * .62, 6)) if face else None; W, D = w / 2, d / 2; t = .8
    out = [grid_box(w + .1, y, d + .1, floor, 2.5), wall(-W, D, W, D, h, t, m, g('s', w), face=f, y=y), wall(W, -D, -W, -D, h, t, m, g('n', w), face=f, y=y),
           wall(W, D, W, -D, h, t, m, g('e', d), face=f, y=y), wall(-W, -D, -W, D, h, t, m, g('w', d), face=f, y=y)]
    if not open_top: out += [grid_box(w, .05, d, ceiling, 2.5, faces='y').at(0, y + h, 0), sweep(rect(w - .8, d - .8), [(0, y + h - .9), (-.35, y + h - .45), (-.4, y + h)], 'gold')]
    r = out[-1]; r.q = r.q[:, ::-1] if not open_top else r.q
    return join(out).at(cx, 0, cz)


def passage(x0, z0, x1, z1, w=3.2, h=4.4, y=.45):
    L = math.hypot(x1 - x0, z1 - z0); yaw = math.atan2(x1 - x0, z1 - z0)
    p = [grid_box(w, y, L, 'floor', 2), grid_box(w, .05, L, 'stars', 2, faces='y').at(0, y + h, 0), grid_box(.4, h, L, 'stone', 2).at(-w / 2 - .2, y, 0), grid_box(.4, h, L, 'stone', 2).at(w / 2 + .2, y, 0)]
    p += [grid_box(.1, .03, L, 'glow', 9).at(s * (w / 2 - .25), y, 0) for s in (-1, 1)]
    return join(p).at((x0 + x1) / 2, 0, (z0 + z1) / 2, yaw)


def pyramid_rooms(y):
    out = []; cx, cz, w, d, h = PYR['hall']
    out.append(room(cx, cz, w, d, h, 'snew', dw=4.4, dh=5.4))
    for sx in (-1, 1):
        for sz in (-1, 1): out.append(column(h, 1.05, 'lotus').at(sx * 6.4, y, sz * 6.4)); out.append(brazier(1.5).at(sx * 10, y, sz * 10))
    out += [disc(4.6, 'lapis', 48, y + .03), star(12, 5, 4.4, .1, 'gold', y + .05), torus(4.65, .07, 'gold', 64, 6, plane='xz').at(0, y + .04, 0)]
    out.append(passage(12.4, 0, 19.5, 0)); out.append(passage(-12.4, 0, -19.5, 0)); out.append(passage(0, -12.4, 0, -21, 4.4, 5.6))
    # Chamber of the sun: a gold well under a great disc; chamber of the moon: silver over still water
    for (x, z, w, d, h), dr, a, b in ((PYR['sun'], 'w', 'gold', 'glow'), (PYR['moon'], 'e', 'silver', 'crystal')):
        out.append(room(x, z, w, d, h, dr)); out.append(join([disc(3.4, a, 40, y + .04), disc(2.2, 'dark', 40, y + .06)]).at(x, 0, z))
        out.append(torus(2.3, .16, a, 48, 10).at(x + (5.6 if x > 0 else -5.6), y + 4.2, z, PI / 2)); out.append(lathe([(1.7, 0), (1.72, .08), (1.5, .16)], 40, b).at(x + (5.9 if x > 0 else -5.9), y + 4.2, z, 0, 1, 0, PI / 2 if x > 0 else -PI / 2))
        out.append(lathe([(.9, 0), (.95, .1), (.5, .3), (.42, .95), (.7, 1.1), (.72, 1.2)], 24, a).at(x, y, z)); out.append(crystal(.9, .26, 6, 'glow' if x > 0 else 'crystal').at(x, y + 1.35, z))
        for i in range(4): out.append(column(h, .55, 'papyrus').at(x + (5.4 if i % 2 else -5.4) * 1, y, z + (5.4 if i > 1 else -5.4)))
    # Star chamber: the map of seven worlds on the floor, a gate of rings at its end
    x, z, w, d, h = PYR['star']; out.append(room(x, z, w, d, h, 's', dw=4.4, dh=5.4))
    out += [disc(6.4, 'stars', 56, y + .03).at(0, 0, z + 1), torus(6.45, .1, 'gold', 72, 6, plane='xz').at(0, y + .05, z + 1)]
    for i in range(7): a = i / 7 * TAU + .3; R = 5.2 if i else 0; out.append(lathe([(.42, 0), (.44, .06), (.3, .16), (.05, .2)], 18, 'gold').at(math.cos(a) * R, y, z + 1 + math.sin(a) * R))
    out.append(join([torus(3.2, .28, 'gold', 64, 10), torus(2.85, .1, 'glow', 64, 8)] + [crystal(.9, .2, 6, 'crystal', i).at(0, 3.3, 0).at(roll=i / 7 * TAU) for i in range(7)]).at(0, y + 3.6, z - 7.6)); out.append(block(8, .5, 2.4, 'gold', .08).at(0, y, z - 7.6))
    return out


# ---- 3 Guardians, statues ------------------------------------------------------------------------------------------------------
SCULPT = {}


def sculpture(name):
    if name not in SCULPT:
        import sculpt; SCULPT[name] = sculpt.STATUES[name]()
    return SCULPT[name]


def sphinx(s=1.0):
    """Winged feline guardian on a plinth, facing +z. About 7 m long at s 1."""
    return join([block(3.4, 1.3, 8.2, 'smooth', .1), panel(7.4, .8, tile=2).at(1.72, .25, 0, -PI / 2), panel(7.4, .8, tile=2).at(-1.72, .25, 0, PI / 2), sculpture('sphinx').at(0, 1.3, 0)]).at(scale=s)


def colossus(h=9):
    """Seated Lyran ruler with hands on knees, on a carved throne."""
    k = h / 7.2; return join([block(3.6, .9, 5.2, 'dark', .1), sculpture('seated').at(0, .9, 0)]).at(scale=k)


# ---- The great houses ------------------------------------------------------------------------------------------------------------
def sun_temple():
    """4 The Temple of the Central Sun: a round hall under an open eye; twelve columns, one for each note of the scale."""
    out = [lathe([(19.2, 0), (19.2, .15)], 64, 'smooth', False), lathe([(18.6, .15), (18.6, .3)], 64, 'smooth', False), disc(18, 'floor', 72, .45), lathe([(18, .3), (18, .45)], 72, 'smooth', False)]; y = .45; h = 11
    for i in range(24):
        a = i / 24 * TAU
        if min(abs(a - PI / 2), 99) < .2: continue
        out.append(column(h, .72, 'palm').at(math.cos(a) * 16.4, y, math.sin(a) * 16.4))
    n = 48; seg = [i for i in range(n) if not (abs(((i + .5) / n * TAU) - PI / 2) < .24)]
    for i in seg:
        a, b = i / n * TAU, (i + 1) / n * TAU; R = 12.4; p, q = (math.cos(a) * R, math.sin(a) * R), (math.cos(b) * R, math.sin(b) * R)
        out.append(wall(q[0], q[1], p[0], p[1], h, .7, 'stone', y=y)); mx, mz = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2; am = (a + b) / 2
        w = math.hypot(p[0] - q[0], p[1] - q[1])
        for sgn in (1, -1): out.append(panel(w * .98, 6.6).at(math.cos(am) * (R + sgn * .38), y + 1, math.sin(am) * (R + sgn * .38), PI / 2 - am + (0 if sgn > 0 else PI)))
    ringp = ngon(48, 18.2); out.append(loft([ring(ringp, y + h), ring(ringp, y + h + 1.2)], 'smooth', False, (False, False))); out.append(cornice(ringp, y + h + .8, 1.2))
    out.append(disc(18.2, 'smooth', 48, y + h + 1.2, 11.5)); u = disc(18.2, 'stars', 48, y + h, 11.5); u.q = u.q[:, ::-1]; out.append(u)
    dm = dome(12.2, 'gold', 48, 9, 8.5, .28, y + h + 1.1, 'stars'); out.append(dm); out.append(torus(12.2 * math.cos(PI / 2 * .72), .3, 'glow', 48, 8, plane='xz').at(0, y + h + 1.1 + 8.5 * math.sin(PI / 2 * .72), 0))
    out += [star(12, 5, 11, .16, 'gold', y + .03), disc(3.2, 'gold', 48, y + .05), lathe([(2.6, 0), (2.7, .25), (1.8, .5), (.7, 1.2), (.5, 2.2), (1.1, 2.6), (1.15, 2.7)], 32, 'gold').at(0, y, 0)]
    for k, (R, t) in enumerate(((2.2, .5), (2.8, 1.1), (3.4, 1.9))): out.append(torus(R, .07, 'gold', 64, 8).at(0, y + 5.2, 0, t, 1, t * .6))
    for s in (-1, 1): out.append(obelisk(17, 1.7).at(s * 9, 0, 23)); out.append(brazier(1.8).at(s * 4, .0, 20.5))
    out.append(winged_disc(3).at(0, y + h + .2, 18.5)); return join(out)


def moon_temple():
    """5 The Temple of the Moon: silver, blue and quiet, round a still pool open to the sky."""
    out = temple(30, 34, 10, 4.4, (4, 5), 'lotus', .72, (0, -1, 13, 15), True, 'plaster', 'silver'); y = .45
    out += [join([block(12.4, .5, .5, 'silver', .05).at(0, y, s * 7.2 - 1) for s in (-1, 1)] + [block(.5, .5, 14.8, 'silver', .05).at(s * 6.1, y, -1) for s in (-1, 1)]), grid_box(11.8, .3, 14, 'lapis', 2).at(0, y - .1, -1)]
    a = np.linspace(-2.25, 2.25, 30); pts = [(math.sin(t) * 3.4, 3.4 - math.cos(t) * 3.4, 0) for t in a]; out.append(tube(pts, .12 + .42 * np.cos(a / 2.25 * PI / 2), 'silver', 14).at(0, y + 2.6, -13.2)); out.append(block(5, 2.4, 2, 'dark', .1).at(0, y, -13.2))
    for s in (-1, 1):
        for z in (-13, 12): out.append(brazier(1.4, 'silver').at(s * 12, y, z))
    return join(out)


def palace():
    """2, 20, 22 The Golden Palace: forecourt, council chamber with seven thrones in a ring, and the royal rooms beside it."""
    out = temple(58, 40, 12, 5.4, (0, 0), 'papyrus', .8, (0, 2, 12, 12), True); y = .45; h = 12
    out += [wall(-13, -20, -13, 20, h, .9, 'stone', [(20, 3.2, 0, 4.6)], face=(1, 6), y=y), wall(13, 20, 13, -20, h, .9, 'stone', [(20, 3.2, 0, 4.6)], face=(1, 6), y=y)]
    for z in (-15, -8.5, 12.5): 
        for s in (-1, 1): out.append(column(h, .9, 'papyrus').at(s * 9.4, y, z))
    for s in (-1, 1): out.append(column(h, .9, 'papyrus').at(s * 9.4, y, 2))
    out += [disc(7.4, 'lapis', 64, y + .03).at(0, 0, 2), torus(7.4, .09, 'gold', 72, 6, plane='xz').at(0, y + .05, 2), star(7, 3, 7, .14, 'gold', y + .05).at(0, 0, 2)]
    for i in range(7):  # the council of seven: one seat for each world
        a = PI + (i + .5) / 7 * PI; out.append(throne(i).at(math.cos(a) * 6.2, y, 2 + math.sin(a) * 6.2, PI / 2 - a + PI))
    for lv in range(3): out.append(grid_box(10 - lv * 1.6, .36, 5 - lv * 1.2, 'floor').at(0, y + lv * .36, -16.6))
    out.append(throne(7, 1.5).at(0, y + 1.08, -17)); out.append(winged_disc(3.4).at(0, y + 8.4, -19.3))
    # West: chamber of audiences and rest. East: hall of ceremonies
    for i, (x, z) in enumerate(((-21, -12), (-21, 0), (-21, 12), (21, -12), (21, 0), (21, 12))): out += [column(h, .8, 'lotus' if x < 0 else 'palm').at(x, y, z)]
    out += [bed().at(-25, y, -15.5), bench(3).at(-24, y, 8, PI / 2), bench(3).at(-18, y, 16), planter().at(-26, y, 16), join([block(9, .4, 5, 'smooth', .06), grid_box(8.4, .1, 4.4, 'lapis', 2).at(0, .32, 0)]).at(-21, y, 6)]
    for i in range(4): out.append(join([block(5, .12, 1.1, 'gold', .03).at(0, .82, 0), block(.6, .82, .8, 'stone').at(-1.8), block(.6, .82, .8, 'stone').at(1.8)]).at(21, y, -15 + i * 9.5)); 
    for s in (-1, 1): out.append(sphinx(.9).at(s * 9, 0, 33)); out.append(planter(5, 2, s + 4).at(s * 20, 0, 31))
    # Upper storey set back, with a golden roof garden
    out += [grid_box(30, 7, 22, 'stone', 3, taper=.5).at(0, y + h + .9, -5) if False else None]
    for s in (-1, 1): out += [grid_box(17, 7, 26, 'stone', 3, taper=.5).at(s * 20, y + h + .9, -4), cornice(rect(16, 25), y + h + 7.9, 1.1).at(s * 20, 0, -4), dome(5.4, 'gold', 32, 7, 6).at(s * 20, y + h + 9.3, -4)]
    return join(out)


def throne(i=0, s=1.0):
    acc = ['gold', 'violet', 'turquoise', 'lapis', 'leaf', 'silver', 'gold', 'gold'][i]
    return join([block(1.5, .5, 1.5, 'smooth', .05), block(1.1, .1, 1.0, acc, .02).at(0, .5, .05), block(1.3, 2.2, .22, 'gold', .05).at(0, .4, -.62), block(.95, 1.5, .06, acc, .02).at(0, .85, -.48),
                 block(.18, .5, 1.1, 'gold', .03).at(-.62, .5, 0), block(.18, .5, 1.1, 'gold', .03).at(.62, .5, 0), crystal(.5, .13, 6, 'crystal', i).at(0, 2.6, -.62)]).at(scale=s)


def bed(): return join([block(2.4, .35, 3.6, 'gold', .05).at(0, .2, 0), block(2.2, .25, 3.4, 'cloth', .1).at(0, .55, 0), block(2.4, 1.3, .16, 'gold', .04).at(0, .2, -1.8), block(1.8, .2, .5, 'plaster', .08).at(0, .8, -1.35)])


def library():
    """7, 9 The Great Library of the Stars, and behind it the Hall of Cosmic Records with the stair down to the city below."""
    out = temple(44, 50, 12, 4.8, (0, 0), 'papyrus', .8, None, True); y = .45; h = 12
    for x in (-8, 8):
        for i in range(6): out.append(column(h, .85, 'papyrus').at(x, y, 20 - i * 6.0))
    for sx in (-1, 1):
        for i in range(5): out.append(shelf(9.5).at(sx * 15.5, y, 19 - i * 5.8))
    out.append(wall(-22, -12.5, 22, -12.5, h, .9, 'stone', [(22, 4.4, 0, 5.4)], face=(1, 6.6), y=y))
    for i in range(3): out.append(join([block(4.2, .14, 1.6, 'gold', .03).at(0, .85, 0), block(.5, .85, 1.2, 'stone').at(-1.6), block(.5, .85, 1.2, 'stone').at(1.6), crystal(.5, .16, 6, 'crystal', i).at(0, 1.35, 0), block(.8, .06, .5, 'plaster', .01).at(-1.2, .99, .2), block(.8, .06, .5, 'plaster', .01).at(1.1, .99, -.1)]).at(0, y, 15 - i * 9))
    # Records: a ring of seven standing tablets round the stairwell floor
    for i in range(7): x = -15 + i * 5; 
    for i in range(6): x = (-17, -12.5, -8, 8, 12.5, 17)[i]; out.append(join([block(2.2, 4.6, .5, 'dark', .08), panel(1.8, 3.8, 'relief', 2).at(0, .5, .27), torus(.5, .06, 'glow', 24, 6).at(0, 4.9, 0)]).at(x, y, -23.6))
    return join(out)


def shelf(w=9): 
    out = [block(w, 4.4, .16, 'wood', .02), *[block(w, .1, .95, 'wood', .02).at(0, k * .86 + .05, 0) for k in range(6)], *[block(.14, 4.4, .95, 'wood', .02).at(-w / 2 + i * w / 4, 0, 0) for i in range(5)]]
    g = np.random.default_rng(5)
    for k in range(5):
        for s in (-1, 1):
            for i in range(int(w / .55)):
                if g.random() < .75: out.append(rod((0, 0, s * .1), (0, 0, s * .44), .11, ['plaster', 'lapis', 'gold', 'turquoise'][g.integers(4)], 6).at(-w / 2 + .35 + i * .55, k * .86 + .27, 0))
    return join(out)


def resonance():
    """8 The Temple of Harmonic Resonance, massed from sound. See resonance.json: tier heights are phrase lengths, tier widths
    loudness, the seven sides come from the seven-note scale, and the hall is 13.1 m across so that c / 2W = 13.1 Hz, the
    fourth octave below the 209.6 Hz the bowls are tuned to (simulated, not measured)."""
    y = .45; out = [lathe([(17.5, 0), (17.5, .22)], 28, 'smooth', False), lathe([(16.6, .22), (16.6, .45)], 28, 'floor', False)]; n = 7; ph = PI / 2 + PI / 7
    tiers = [(10.6, 0, 8.2), (8.6, 8.2, 5.4), (6.3, 13.6, 4.1), (4.0, 17.7, 3.1), (2.1, 20.8, 2.4)]
    for k, (r, y0, hh) in enumerate(tiers):
        P = ngon(n, r, ph)
        if k == 0:
            for i in range(n):
                a, b = P[i], P[(i + 1) % n]; L = math.hypot(*(b - a)); mid = (a + b) / 2; south = mid[1] > r * .8
                out.append(wall(a[0], a[1], b[0], b[1], hh, .8, 'stone', [(L / 2, 3.4, 0, 5)] if south else [(L / 2, 1.2, 5.6, 7.4)], face=(.9, 5), y=y))
        else: out.append(loft([ring(P, y + y0), ring(P * .96, y + y0 + hh)], 'stone', False, (False, False)))
        out.append(cornice(P, y + y0 + hh - .3, .9 - k * .08)); q = tiers[k + 1][0] if k < 4 else 0
        if k < 4: out.append(loft([ring(P * 1.04, y + y0 + hh + .8), ring(ngon(n, q, ph), y + y0 + hh + .8)], 'smooth', False, (False, False)))
        for i in range(n): c = P[i] * 1.0; out.append(rod((c[0], y + y0, c[1]), (c[0] * .97, y + y0 + hh, c[1] * .97), .16, 'gold'))
    out.append(crystal(4.4, 1.2, 7, 'crystal', 3).at(0, y + 23.6, 0)); 
    up = loft([ring(ngon(n, 10.2, ph), y + 8.6), ring(ngon(n, 6, ph), y + 13), ring(ngon(n, 1.2, ph), y + 17)], 'stars', False, (False, True)); up.q = up.q[:, ::-1]; up.t = up.t[:, ::-1]; out.append(up)
    out += chladni_floor(6.6, y + .03)
    for i in range(7):  # seven bowls in a ring: the playable instrument, open to the door
        a = PI / 2 + (i + 1) / 8 * TAU; s = 1.15 - i * .09; out.append(bowl(s).at(math.cos(a) * 6.4, y, math.sin(a) * 6.4))
    return join(out)


def bowl(s=1): return join([lathe([(.5, 0), (.55, .1), (.22, .3), (.2, .55), (.34, .66)], 20, 'dark'), lathe([(.2, .66), (.52, .78), (.7, 1.02), (.74, 1.3), (.7, 1.32), (.66, 1.05), (.45, .84), (.02, .78)], 28, 'gold')]).at(scale=s)


def chladni_floor(R, y, n=7, k=8.77 + 3.0):
    """Lines of rest of a round plate, J_n(kr)cos(n theta) = 0, laid as gold inlay: n diameters and the rings of J_7."""
    from scipy.special import jn_zeros
    out = [disc(R, 'lapis', 72, y)]; z = jn_zeros(n, 3)
    for r in z[:3] / z[2] * R: out.append(torus(r, .045, 'gold', 72, 5, plane='xz').at(0, y + .01, 0))
    for i in range(2 * n): a = (i + .5) / (2 * n) * TAU; out.append(grid_box(R * .78, .03, .07, 'gold', 9).at(R * .61, y, 0).at(yaw=a))
    return out


def knowledge():
    """6 The Temple of Celestial Knowledge: three naves, a walking floor of the sky, an armillary at its heart."""
    out = temple(30, 38, 11, 4.4, (4, 6), 'papyrus', .75, (0, 0, 8, 8)); y = .45
    out += [disc(5, 'stars', 48, y + .03), torus(5, .1, 'gold', 60, 6, plane='xz').at(0, y + .04, 0), armillary(2.4).at(0, y + 1, 0), lathe([(1.4, 0), (1.5, .2), (.6, .5), (.5, 1.1)], 24, 'gold').at(0, y, 0)]
    for i in range(5): out.append(join([block(2, 3.4, .4, 'dark', .06), panel(1.7, 2.8, 'relief', 2).at(0, .3, .22)]).at(-10 + i * 5, y, -17.6))
    return join(out)


def armillary(r=2.4):
    out = [lathe([(0.01, -.34 * r), (.24 * r, -.24 * r), (.34 * r, 0), (.24 * r, .24 * r), (.01, .34 * r)], 20, 'glow').at(0, r, 0)]
    for k, (a, b) in enumerate(((0, 0), (1.2, .4), (2.1, -.5), (.6, 1.1))): out.append(torus(r * (1 - .1 * k), .06, 'gold' if k % 2 == 0 else 'silver', 64, 8).at(0, r, 0, a, 1, b))
    return join(out)


def observatory():
    """10 The Observatory of Vega on its hill: a split golden dome, a long tube, a ring of sighting stones."""
    out = [lathe([(15, 0), (15, .25)], 48, 'smooth', False), disc(14.4, 'floor', 60, .45), lathe([(14.4, .25), (14.4, .45)], 60, 'smooth', False)]; y = .45; R = 8.6; n = 32
    for i in range(n):
        a, b = i / n * TAU, (i + 1) / n * TAU; am = (a + b) / 2
        if abs(am - PI / 2) < .22: continue
        out.append(wall(math.cos(b) * R, math.sin(b) * R, math.cos(a) * R, math.sin(a) * R, 7, .6, 'stone', y=y)); 
        for g in (1, -1): out.append(panel(2 * R * math.sin(PI / n) * .98, 4.4).at(math.cos(am) * (R + .33 * g), y + 1, math.sin(am) * (R + .33 * g), PI / 2 - am + (0 if g > 0 else PI)))
    out.append(cornice(ngon(48, R + .3), y + 6.6, 1)); k = 40; seg = np.linspace(0, PI / 2, 10)
    for sgn in (0, 1):  # two half shells with a slit between them, looking south
        a = np.linspace(.13, PI - .13, 22) + sgn * PI + PI / 2; rings = [np.column_stack([np.cos(-a) * R * math.cos(t), np.full(22, y + 7.8 + R * .95 * math.sin(t)), np.sin(-a) * R * math.cos(t)]) for t in seg]
        s = loft(rings, 'gold', True, (False, False), False); u = loft([r * .985 for r in rings], 'stars', True, (False, False), False); u.q = u.q[:, ::-1]; out += [s, u]
    tel = join([tube([(0, 0, -2.6), (0, 0, 5.6)], [.5, .62], 'gold', 20), torus(.66, .09, 'lapis', 28, 8).at(0, 0, 5.6), torus(.6, .08, 'lapis', 28, 8).at(0, 0, 1.5), rod((0, 0, -3.4), (0, 0, -2.6), .22, 'silver', 14), lathe([(.55, 0), (.4, .06), (.01, .1)], 20, 'glass').at(0, 0, 5.5, 0, 1, PI / 2)])
    out += [tel.at(0, y + 4.8, 0, 0, 1, .62), lathe([(1.8, 0), (1.9, .3), (.9, .6), (.6, 2), (.75, 4.4)], 24, 'dark').at(0, y, 0), star(12, 5, 6.6, .1, 'gold', y + .02)]
    for i in range(12): a = i / 12 * TAU + PI / 12; out.append(grid_box(.8, 3.2 + (i % 3) * .5, .5, 'smooth', taper=.08).at(math.cos(a) * 12.6, y, math.sin(a) * 12.6, -a))
    return join(out)


def academy():
    """18 The Academies: two courts of study round a shaded pool, one for makers, one for measurers."""
    out = []; y = 0
    for s in (-1, 1):
        out.append(join(temple(22, 26, 8, 3.6, (4, 4), 'palm' if s < 0 else 'lotus', .55, (0, 0, 7, 7), False)).at(s * 17, 0, 0)); out.append(winged_disc(1.6).at(s * 17, 7.4, 13.7))
        for i in range(3): out.append(join([block(2.2, .1, 1, 'wood', .02).at(0, .75, 0), block(.3, .75, .8, 'stone').at(-.8), block(.3, .75, .8, 'stone').at(.8)]).at(s * 17 - 5 + i * 5, .45, -9.5))
        out.append(cluster(5, 1.4, .3, 'violet' if s < 0 else 'crystal', 9).at(s * 17, .45, 0))
    out += [join([block(9, .5, 18, 'smooth', .06), grid_box(8.2, .1, 17.2, 'lapis', 3).at(0, .42, 0)])] + [palm_tree(7, i).at((i % 2 - .5) * 11, 0, -9 + (i // 2) * 9) for i in range(6)]
    return join(out)


def workshop():
    """23 The Crystal Workshops: open forges of light under a saw-tooth roof of violet glass."""
    out = [floor_plate(34, 20)]; y = .45; h = 7
    out += [wall(17, -10, -17, -10, h, 1, 'stone', face=(1, 4.5), y=y), wall(17, 10, 17, -10, h, 1, 'stone', y=y), wall(-17, -10, -17, 10, h, 1, 'stone', y=y)]
    for i in range(6): out.append(column(h, .55, 'crystal', 'dark').at(-15 + i * 6, y, 9))
    for i in range(5):
        x = -13.6 + i * 6.8; v = [(-3.4, h + y, 10.6), (3.4, h + y, 10.6), (3.4, h + y, -10.6), (-3.4, h + y, -10.6), (-3.2, h + y + 3.4, 10.4), (-3.2, h + y + 3.4, -10.4)]
        out.append(Part(v, [(1, 2, 5, 4), (0, 4, 5, 3)], [(0, 1, 4), (2, 3, 5)], 'bronze').at(x)); g = Part(v, [(0, 3, 5, 4)], None, 'violet').at(x - .03); out.append(g); u = Part(v[:4], [(0, 3, 2, 1)], None, 'stone').at(x); out.append(u)
    for i in range(4): x = -12 + i * 8; out += [join([block(2.6, .9, 1.5, 'dark', .06), cluster(4, 1.2, .22, 'violet' if i % 2 else 'crystal', i).at(.5, .9, 0), torus(.8, .06, 'gold', 32, 8).at(.5, 1.7, 0)]).at(x, y, -4)]
    out.append(cluster(9, 4.6, .8, 'violet', 2).at(13.4, y, 5)); return join(out)


def market():
    """15 The Celestial Market: two streets of awnings round a well, under strings of lamps."""
    out = [grid_box(46, .12, 40, 'floor', 4)]; g = np.random.default_rng(11); y = .12; cl = ['cloth', 'turquoise', 'plaster', 'lapis']
    for i in range(14):
        row = i // 7; x = -19 + (i % 7) * 6.3; z = -10 if row == 0 else 10; out.append(stall(cl[i % 4], i).at(x, y, z, 0 if row == 0 else PI))
        if i % 7 < 6: out.append(tube([(x, 4.6, -7), (x + 1, 3.9, 0), (x, 4.6, 7)], .025, 'dark', 4)); out += [lathe([(.02, -.16), (.13, 0), (.02, .16)], 8, 'glow').at(x + .5, 4.05 + abs(k) * .16, k * 2.2) for k in (-1, 0, 1)]
    out += [lathe([(2.4, 0), (2.5, .15), (2.3, .75), (2.0, .75), (2.0, .5)], 28, 'smooth').at(0, y, 0), disc(2.02, 'lapis', 28, y + .5)]
    for i in range(6): out.append(palm_tree(6 + i % 3, i + 20).at(-20 + i * 8, 0, 18.6 if i % 2 else -18.6))
    return join(out)


def stall(m, seed):
    g = np.random.default_rng(seed); out = [awning(4.6, 3.2, 2.7, m), block(4.2, .9, 1, 'wood', .03).at(0, 0, .8)]
    for i in range(7):
        x = -1.8 + i * .6; k = (seed + i) % 4
        out.append((lathe([(.1, 0), (.2, .15), (.16, .32), (.08, .4), (.12, .46)], 10, ['turquoise', 'bronze', 'plaster', 'lapis'][seed % 4]) if k < 2 else crystal(.45, .1, 6, 'crystal' if i % 2 else 'violet', i) if k == 2 else lathe([(.2, 0), (.24, .1), (.05, .3)], 10, 'gold')).at(x, .9, .8))
    for i in range(3): out.append(lathe([(.25, 0), (.42, .35), (.36, .8), (.2, .95), (.25, 1.02)], 12, 'bronze').at(-1.6 + i * 1.1, 0, -.9))
    return join(out)


def house(kind='lyran', seed=0):
    """16 Homes. Lyran: terraced sandstone with roof gardens. Arcturian: hexagons of violet crystal. Sirian: basins and lapis
    domes. Pleiadian: rounded, planted. Avian: tall, with landing ledges. One room below is always open."""
    g = np.random.default_rng(seed); out = []; y = .3; w, d = 9 + g.uniform(-1, 2), 9 + g.uniform(-1, 1.5); W, D = w / 2, d / 2
    if kind in ('lyran', 'sirian', 'avian'):
        h = 3.8; wm = {'lyran': 'plaster', 'sirian': 'smooth', 'avian': 'stone'}[kind]; out.append(grid_box(w + .8, .15, d + .8, 'smooth', 4)); out.append(grid_box(w, y, d, 'floor', 3))
        win = lambda L: [(L * .25, 1, 1.4, 2.7), (L * .75, 1, 1.4, 2.7)]
        out += [wall(-W, D, W, D, h, .5, wm, [(w / 2, 1.7, 0, 2.7)], y=y), wall(W, -D, -W, -D, h, .5, wm, win(w), y=y), wall(W, D, W, -D, h, .5, wm, win(d), y=y), wall(-W, -D, -W, D, h, .5, wm, win(d), y=y)]
        out += [roof(w, d, y + h, .4, under='wood'), cornice(rect(w + .5, d + .5), y + h - .2, .55, wm, 'turquoise' if kind != 'avian' else 'gold')]; top = y + h + .4
        w2, d2 = w * .62, d * .6; ox = (g.integers(0, 2) * 2 - 1) * (w - w2) / 2 * .8
        if kind == 'avian':
            for k in range(3): out += [grid_box(w2 * (1 - k * .15), 3.4, d2 * (1 - k * .15), wm, 2.5, taper=.1).at(0, top + k * 3.8, 0), grid_box(w2 * (1 - k * .15) + 1.8, .25, d2 * (1 - k * .15) + 1.8, 'gold', 4, faces='xXzZYy').at(0, top + 3.4 + k * 3.8, 0)]
            out.append(loft([ring(rect(w2 * .6, d2 * .6), top + 11.4), ring(rect(.05, .05), top + 14.6)], 'gold'))
        else:
            out += [grid_box(w2, 3, d2, wm, 2.5, taper=.05).at(ox, top, -D + d2 / 2 + .4), cornice(rect(w2, d2), top + 2.8, .45, wm, 'gold').at(ox, 0, -D + d2 / 2 + .4)]
            for s in (-1, 1): out.append(join([block(1, .06, .1, 'gold', .01).at(0, 2.2, 0), grid_box(.9, 1.2, .06, 'dark').at(0, 1, 0)]).at(ox + s * w2 * .22, top, -D + d2 + .45))
            if kind == 'sirian': out.append(dome(w2 * .42, 'lapis', 24, 6, w2 * .46).at(ox, top + 3.5, -D + d2 / 2 + .4))
            out.append(awning(3, 2.4, 2.3, ['cloth', 'turquoise', 'lapis'][seed % 3]).at(-ox * .9, top, D - 2)); out.append(planter(2, .8, seed).at(-ox, top, -D + 1.4))
        out += [bench(2).at(-W + 1, y, 0, PI / 2), block(1.6, .5, 2.4, 'cloth', .1).at(W - 1.4, y, -D + 1.8), lathe([(.25, 0), (.42, .35), (.36, .8), (.2, .95), (.25, 1.02)], 12, 'bronze').at(-W + .9, y, -D + .9), lamp().at(0, y + 1.9, -D + .3)]
        if kind == 'sirian': out += [join([block(3, .4, 1.8, 'smooth', .05), grid_box(2.6, .1, 1.4, 'lapis').at(0, .34, 0)]).at(W + 1.9, 0, 0, PI / 2)]
    elif kind == 'arcturian':
        for k, (r, h) in enumerate(((5, 4.2), (3.6, 3.8), (2.2, 3.4))):
            P, Q = ngon(6, r, PI / 6 + k * PI / 6), ngon(6, r * .9, PI / 6 + k * PI / 6); y0 = .3 + sum((4.5, 4.1)[:k])
            if k == 0:
                for i in range(6): a, b = P[i], P[(i + 1) % 6]; L = math.hypot(*(b - a)); out.append(wall(a[0], a[1], b[0], b[1], h, .35, 'silver', [(L / 2, 1.7, 0, 2.7)] if (a + b)[1] / 2 > r * .8 else [(L / 2, 1.4, 1.1, 3.2)], y=y0))
            else: out.append(loft([ring(P, y0), ring(Q, y0 + h)], 'violet' if k == 1 else 'crystal'))
            out.append(loft([ring(ngon(6, r * 1.12, PI / 6 + k * PI / 6), y0 + h), ring(ngon(6, r * 1.12, PI / 6 + k * PI / 6), y0 + h + .3)], 'silver'))
        out += [loft([ring(ngon(6, 5.4, PI / 6), 0), ring(ngon(6, 5.4, PI / 6), .3)], 'floor'), crystal(3.4, .7, 6, 'violet', seed).at(0, 11.6, 0), torus(3.4, .08, 'glow', 48, 6, plane='xz').at(0, 9.4, 0)]
    else:
        R = 4.6; n = 20; out.append(loft([ring(ngon(24, R + .6), 0), ring(ngon(24, R + .4), .3)], 'floor'))
        prof = [(1, 0), (1.06, 1.2), (1, 2.6), (.82, 3.9), (.5, 4.9), (.16, 5.4)]
        rows = [np.column_stack([np.cos(-(np.arange(n + 1) / n * (TAU - .5) + PI * 1.5 + .25)) * R * p, np.full(n + 1, .3 + yy), np.sin(-(np.arange(n + 1) / n * (TAU - .5) + PI * 1.5 + .25)) * R * p]) for p, yy in prof]
        s = loft(rows, 'plaster', True, (False, False), False); u = loft([r * [.95, 1, .95] for r in rows], 'plaster', True, (False, False), False); u.q = u.q[:, ::-1]; out += [s, u]
        out += [torus(R * .3, .3, 'leaf', 24, 8, plane='xz').at(0, 5.4, 0), dome(R * .2, 'glass', 16, 4, .8).at(0, 5.4, 0)] + [bush(.9, seed + i).at(math.cos(i * .9 - .7) * (R + .5) * (1), .1, -abs(math.sin(i * .9 - .7)) * (R + .5)) for i in range(5)]
        out += [tube([(math.sin(t) * 1.3, .3 + 2.9 * math.cos(t) ** .6 if math.cos(t) > 0 else .3, R * .985) for t in np.linspace(-PI / 2, PI / 2, 13)], .16, 'wood', 8)]
    return join(out)


def gardens():
    """17 Botanical gardens: four beds and a cross of water round a pavilion of light."""
    out = [grid_box(56, .1, 50, 'floor', 5)]; g = np.random.default_rng(3)
    for sx in (-1, 1):
        out.append(join([block(18, .5, 3.4, 'smooth', .06), grid_box(17.4, .1, 2.8, 'lapis', 3).at(0, .42, 0)]).at(sx * 17, .1, 0)); out.append(join([block(3.4, .5, 15, 'smooth', .06), grid_box(2.8, .1, 14.4, 'lapis', 3).at(0, .42, 0)]).at(0, .1, sx * 15.5))
        for sz in (-1, 1):
            out += [block(18, .45, 15.5, 'smooth', .05).at(sx * 16, .1, sz * 14), grid_box(17.4, .08, 14.9, 'ground', 3).at(sx * 16, .5, sz * 14)]
            for i in range(26): p = (sx * 16 + g.uniform(-8, 8), .55, sz * 14 + g.uniform(-7, 7)); out.append(bush(g.uniform(.5, 1.1), i).at(*p) if i % 4 else cluster(4, 1.3, .16, 'crystal' if i % 8 else 'violet', i).at(*p))
            out += [palm_tree(8, 20 + 7 * sx + sz).at(sx * 16, .5, sz * 14), palm_tree(6.4, 40 + 3 * sx + sz).at(sx * 23, .5, sz * 19)]
    out += [lathe([(5.2, 0), (5.2, .2)], 32, 'smooth', False), lathe([(4.8, .2), (4.8, .4)], 32, 'floor', False)] + [column(5, .35, 'palm', n=12).at(math.cos(i / 8 * TAU + PI / 8) * 4.2, .4, math.sin(i / 8 * TAU + PI / 8) * 4.2) for i in range(8)]
    out += [lathe([(4.9, 5.4), (4.9, 5.8), (4.6, 5.9)], 32, 'gold'), dome(4.6, 'glass', 32, 7, 3.4, y=5.8)]; return join(out)


def gate(R=7, m='gold', core='glow', small=False):
    """14, 25 A standing ring that opens to another world. Seven crystals mark its seven sisters."""
    out = [torus(R, R * .075, m, 80, 12), torus(R * .9, R * .022, core, 80, 8), torus(R * 1.09, R * .02, 'lapis', 80, 6)]
    for i in range(14): out.append(block(R * .16, R * .14, R * .2, m if i % 2 else 'lapis', .04).at(0, R * .99, 0).at(roll=i / 14 * TAU))
    for i in range(7): out.append(crystal(R * .26, R * .05, 6, 'crystal', i).at(0, R * 1.08, 0).at(roll=i / 7 * TAU))
    up = R * .98; base = [block(R * 1.5, .5, R * .8, 'smooth', .08), block(R * .9, up * .12 + .3, R * .5, 'dark', .08).at(0, .5, 0) if small else None]
    return join([join(out).at(0, up, 0)] + base)


def arrivals():
    """14, 25 The Court of Seven Gates: the Grand Portal of Lemuria, and six ways to the sister worlds."""
    out = [lathe([(31, 0), (31, .15)], 72, 'smooth', False), disc(30.4, 'floor', 72, .3), lathe([(30.4, .15), (30.4, .3)], 72, 'smooth', False), star(7, 3, 29, .35, 'gold', .33), star(7, 2, 29, .18, 'lapis', .335), disc(6, 'lapis', 48, .345), star(12, 5, 5.8, .1, 'gold', .36)]
    out.append(gate(7.2).at(0, .3, 24)); cols = ['violet', 'turquoise', 'gold', 'leaf', 'silver', 'gold']
    for i, a in enumerate((205, 175, 145, 35, 5, -25)): t = math.radians(a); out.append(gate(3.4, cols[i] if cols[i] != 'leaf' else 'bronze', 'glow', True).at(math.cos(t) * 25, .3, math.sin(t) * 25, PI / 2 - t + PI))
    for i in range(7): t = math.radians(20 + i * 23.3 + (0 if i < 3 else 0)); 
    for s in (-1, 1): out += [obelisk(24, 2.3).at(s * 13, 0, -27), brazier(2).at(s * 6, .3, 19)]
    return join(out)


def docks():
    """21 The Spaceship platforms, with two sky-barques at rest."""
    out = [];
    for i, (x, z) in enumerate(((0, 0), (0, 42))):
        out += [lathe([(16, 0), (16, .2), (15.4, .2)], 48, 'smooth', False), disc(15.4, 'floor', 48, .2), torus(14.4, .12, 'glow', 64, 6, plane='xz').at(0, .24, 0), torus(10, .08, 'lapis', 64, 6, plane='xz').at(0, .24, 0), star(12, 5, 9.8, .14, 'gold', .23)]
        out = [join(out).at(0, 0, 0)] if i == 0 else [out[0], join(out[1:]).at(x, 0, z)]
    out += [barque().at(0, 2.2, 0, .5), barque().at(0, 2.2, 42, -.4)]
    for k in range(4): out.append(obelisk(9, 1).at((-1) ** k * 17.5, 0, k // 2 * 42 + 0))
    return join(out)


def barque(m='gold'):
    """A sky-barque: the long curved hull of a river boat, winged, with a crystal where the shrine would stand."""
    k = 30; t = np.linspace(-1, 1, k); rings = []; n = 16
    for s in t:
        w = 1.9 * (1 - abs(s) ** 2.4) ** .8 + .04; hh = .95 * (1 - abs(s) ** 3) ** .7 + .05; yy = 3.0 * abs(s) ** 3.2; a = np.arange(n) / n * TAU
        rings.append(np.column_stack([np.cos(a) * w, yy + np.where(np.sin(a) > 0, .35, 1.0) * np.sin(a) * hh, np.full(n, s * 9)]))
    out = [loft(rings, m, True)]
    for s in (-1, 1): out += [tube([(s * (1.92 * (1 - abs(q) ** 2.4) ** .8 + .06), 3.0 * abs(q) ** 3.2 + .22, q * 9) for q in np.linspace(-.97, .97, 30)], .09, 'lapis', 6), tube([(0, 3 + i * .0, 0) for i in ()] or [(0, 3.0 * abs(s * .99) ** 3.2, s * 8.9), (0, 4.3, s * 9.6), (0, 5.1, s * 9.1), (0, 4.9, s * 8.3)], [.14, .16, .12, .05], m, 8)]
    for s in (-1, 1):
        for i in range(7):
            L = 6.6 - i * .55; v = np.array([[0, 0, 0], [L, .7 + i * .12, 1.0 + i * .25], [L * .95, .7 + i * .12, 1.7 + i * .25], [0, 0, .85]])
            f = loft([v[::-1] + [0, h, 0] for h in (0, .07)], ['gold', 'turquoise', 'lapis'][i % 3]).at(1.7, .3 - i * .05, -2.8 + i * .62); f2 = loft([v[::-1] + [0, h, 0] for h in (0, .07)], ['gold', 'turquoise', 'lapis'][i % 3]).at(1.7, .3 - i * .05, -2.8 + i * .62); out.append(f if s > 0 else f2.mirror())
    out += [column(2.4, .13, 'lotus', 'gold', 10, False).at(sx * .9, .25, sz * 1.2) for sx in (-1, 1) for sz in (-1, 1)]; out += [grid_box(2.6, .16, 3.2, 'lapis').at(0, 2.65, 0), loft([ring(rect(2.4, 3), 2.8), ring(rect(.1, .1), 3.8)], 'gold'), crystal(1.4, .3, 6, 'crystal', 1).at(0, .5, 0)]
    return join(out)


def below():
    """13 The city beneath: a cavern of terraced houses round a lake of light, 15 m under the Hall of Records. Floor at y 0."""
    out = []; g = np.random.default_rng(8); n = 40; W, D = 34, 26
    rows = []
    for t, hh in ((1.0, 0), (1.08, 3), (1.04, 7), (.85, 11), (.5, 13.4), (.1, 14.2)):
        a = -np.arange(n) / n * TAU; j = 1 + g.uniform(-.035, .035, n) if hh else np.ones(n); rows.append(np.column_stack([np.cos(a) * W * t * j, np.full(n, hh * 1.0), np.sin(a) * D * t * j]))
    cave = loft(rows, 'ground', True, (False, False)); cave.q = cave.q[:, ::-1]
    keep = np.array([not (r < 2 and j in (0, 1, n - 1, n - 2)) for r in range(5) for j in range(n)]); cave = Part(cave.v, cave.q[keep], None, 'ground', True)  # the way in from the east
    out.append(cave); fl = loft([np.column_stack([rows[0][:, 0] * k, np.zeros(n), rows[0][:, 2] * k]) for k in (1, .66, .33, .05)], 'floor', False, (False, True)); out.append(fl)
    out += [lathe([(7.2, 0), (7.3, .5), (6.8, .5)], 40, 'smooth'), disc(6.9, 'crystal', 40, .32), cluster(9, 5.6, .8, 'crystal', 4).at(0, .2, 0)]
    for i in range(9):
        a = i / 9 * TAU + .35; x, z = math.cos(a) * 24.5, math.sin(a) * 17.5
        if z > 12: continue
        out.append(grid_box(6, 3.4, 5, 'stone', 2.2, taper=.15).at(x, 0, z, PI / 2 - a + PI)); out.append(join([cornice(rect(5.7, 4.7), 3.2, .5), grid_box(1.5, 2.4, .1, 'dark').at(0, 0, 2.47), block(2.1, .25, .3, 'gold', .03).at(0, 2.4, 2.5), grid_box(3.6, 2.4, 3, 'plaster', 2).at(0, 4, -.6), lamp().at(1.5, 1.6, 2.45)]).at(x, 0, z, PI / 2 - a + PI))
    for i in range(16): a = g.uniform(0, TAU); r = g.uniform(.5, .95); out.append(cluster(4, g.uniform(1, 2.6), .3, 'violet' if i % 3 else 'crystal', i).at(math.cos(a) * W * .93, 0, math.sin(a) * D * .93))
    out.append(loft([ring(rect(9, 9), 0), ring(rect(7.4, 7.4), 1.2)], 'smooth').at(0, 0, 0) if False else None); out.append(small_pyramid(4.2, 5.4).at(-15, 0, 9))
    return join(out)


def stairhouse():
    """The Stair of Echoes: a gatehouse beside the pyramid, and the long flight west into the city below."""
    out = []; n = 84; rise = -DEEP; run = 26.0; w = 5.0; x0 = -3.0
    out += [grid_box(12.2, .1, 9, 'floor', 3).at(2.95, 0, 0)]
    for i in range(n): out.append(block(run / n + .04, .6, w, 'smooth', .02).at(x0 - run * (i + .5) / n, -rise * (i + 1) / n - .6 + .1 * (1 - i / n), 0))
    L = 31.0
    for s in (-1, 1):  # side walls follow the flight
        k = 12; v = []
        for i in range(k + 1): t = i / k; x = x0 + 1 - (L + 1) * t; y = -rise * min(1, max(0, (x0 - x) / run)); v += [(x, y - .4, s * w / 2), (x, y + 5.2, s * w / 2)]
        q = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(k)]; u = [[(i, 0), (i, 1), (i + 1, 1), (i + 1, 0)] for i in range(k)]
        out.append(Part(v, q if s > 0 else [f[::-1] for f in q], None, 'relief', uvq=u if s > 0 else [f[::-1] for f in u]))
        out += [lamp().at(x0 - 3 - i * 5.6, -rise * (3 + i * 5.6) / run + 2.6, s * (w / 2 - .05), PI if s > 0 else 0) for i in range(5)]
    k = 12; v = []
    for i in range(k + 1): t = i / k; x = x0 + 1 - (L + 1) * t; y = -rise * min(1, max(0, (x0 - x) / run)) + 5.2; v += [(x, y, -w / 2), (x, y, w / 2)]
    out.append(Part(v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1)[::-1] for i in range(k)], None, 'stars')); out.append(grid_box(L - run + 8, .1, w, 'floor', 3).at(x0 - run - (L - run + 8) / 2 + .2, -rise - .1 + .02, 0))
    out += [grid_box(13, 7.4, 1.2, 'stone', 2.4, taper=.1).at(-3.4, 0, s * 3.2) for s in (-1, 1)] + [grid_box(1.2, 7.4, 6.4, 'stone', 2.4).at(-10.2, 0, 0), grid_box(13.6, .9, 7.6, 'smooth', 3, faces='xXzZYy').at(-3.6, 7.3, 0), cornice(rect(13.6, 7.6), 8, .9).at(-3.6, 0, 0), winged_disc(1.9).at(3.3, 6.6, 0, W_)]
    out += [sphinx(.6).at(8.5, 0, s * 4.6, W_) for s in (-1, 1)]; return join(out)


def small_pyramid(half=4, h=5.5): return join([loft([ring(rect(2 * half, 2 * half), 0), ring(rect(.6, .6), h * .86)], 'smooth'), loft([ring(rect(.9, .9), h * .86), ring(rect(.04, .04), h + .4)], 'gold')])


def sanctuary():
    """24 The hidden sanctuary in the northern cliffs: a rock-cut front, three rooms deep."""
    out = [grid_box(30, .3, 14, 'floor', 3).at(0, 0, 7), grid_box(3.6, .3, 2.6, 'floor', 3).at(0, 0, -1), grid_box(3.6, .3, 1.8, 'floor', 3).at(0, 0, -16)]; y = .3
    out.append(wall(-15, 0, 15, 0, 15, 2.4, 'stone', [(15, 3.4, 0, 5.2)], face=None, y=y)); out.append(cornice(rect(31, 2.6), 14.9, 1.3))
    for x in (-10.5, -5.4, 5.4, 10.5): out.append(sculpture('standing').at(x, y, 2.6, 0, 1.55))
    out += [room(0, -8.6, 14, 14, 7, 'sn', y=y, dw=3.4, dh=4.6), room(0, -20.6, 10, 9, 6, 's', y=y, dw=3.2, dh=4.2), winged_disc(2.6).at(0, 7.2, 1.4)]
    for s in (-1, 1): out += [column(7, .6, 'lotus').at(s * 3.8, y, -5.4), column(7, .6, 'lotus').at(s * 3.8, y, -11.8), brazier(1.3).at(s * 3.6, y, -23.6)]
    out += [cluster(9, 3.2, .5, 'crystal', 6).at(0, y, -22.6), disc(2.6, 'lapis', 32, y + .02).at(0, 0, -19)]; return join(out)


def great_pylons():
    """The gate between river and dial, 27 m high, with four masts and their long banners."""
    out = [pylon(24, 27, 7).at(-17, 0, 0), pylon(24, 27, 7).at(17, 0, 0), grid_box(12, 3, 5, 'smooth').at(0, 12.5, 0), cornice(rect(12, 5), 15.3, 1.2), winged_disc(4).at(0, 14, 2.7), winged_disc(4).at(0, 14, -2.7, PI)]
    for x in (-24, -11, 11, 24):
        out += [rod((x, 0, 4.4), (x, 34, 4.4), .24, 'wood', 10, .14), lathe([(.3, 0), (.1, .8), (.01, 1.2)], 10, 'gold').at(x, 34, 4.4)]; k = 12; v = []
        for i in range(k + 1): t = i / k; zz = 4.6 + .5 * math.sin(t * 5) * t; v += [(x, 33 - t * 13, zz), (x + 2.2 * (1 - .25 * t), 33 - t * 13, zz + .3 * math.sin(t * 7 + 1))]
        b = Part(v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(k)], None, 'cloth', True); c = b.copy(); c.q = c.q[:, ::-1]; c.v[:, 2] -= .02; out += [b, c]
    return join(out)


def dial():
    """The Plaza of the Dial: the seven worlds and their paths inlaid round a gnomon of crystal."""
    out = [disc(33, 'floor', 80, .12), torus(33, .16, 'gold', 90, 6, plane='xz').at(0, .1, 0)]
    for i, r in enumerate((9, 13, 17, 21, 25, 29)): a = i * 2.2 + .5; out += [torus(r, .05, 'gold', 80, 5, plane='xz').at(0, .13, 0), lathe([(.9, 0), (.95, .08), (.6, .2), (.05, .26)], 20, ['violet', 'turquoise', 'silver', 'gold', 'lapis', 'crystal'][i]).at(math.cos(a) * r, .12, math.sin(a) * r)]
    out += [star(12, 5, 8, .16, 'lapis', .15), lathe([(3.4, 0), (3.4, .3), (3, .3), (3, .6), (2.4, .6), (2.3, 1)], 28, 'smooth', False).at(0, .12, 0), crystal(9, 1.0, 7, 'crystal', 12).at(0, 1.1, 0), torus(2.5, .1, 'gold', 48, 8, plane='xz').at(0, 4.6, 0), torus(3.1, .07, 'gold', 48, 8, plane='xz').at(0, 6.4, 0, 0, 1, .3)]
    return join(out)


def bridge(w=11, L=34, rise=1.7):
    """A low arch over the River of Light."""
    k = 24; z = np.linspace(-L / 2, L / 2, k + 1); f = lambda t: rise * math.cos(t / L * PI) ** .8 if abs(t) < L / 2 - .01 else 0; out = []; v = []
    for s in z: v += [(x, f(s) + .14, s) for x in np.linspace(-w / 2, w / 2, 5)]
    out.append(Part(v, [(5 * i + j, 5 * i + 5 + j, 5 * i + 6 + j, 5 * i + 1 + j) for i in range(k) for j in range(4)], None, 'floor'))
    for s in (-1, 1):
        face = [(s * w / 2, f(q) + .14, q) for q in z] + [(s * w / 2, f(q) - .9 if abs(q) < 10.5 else -4.5, q) for q in z]; q = [(i, i + 1, k + 2 + i, k + 1 + i) for i in range(k)]
        out.append(Part(face, q if s < 0 else [x[::-1] for x in q], None, 'smooth')); out.append(tube([(s * w / 2, f(q) + 1.15, q) for q in z], .16, 'smooth', 8))
        for i in range(0, k + 1, 2): out.append(lathe([(.12, 0), (.16, .2), (.08, .5), (.13, .85), (.1, 1)], 8, 'gold').at(s * w / 2, f(z[i]) + .1, z[i]))
        for e in (-1, 1): out.append(sphinx(.55).at(s * (w / 2 + 1.7), 0, e * (L / 2 + 1), 0 if e > 0 else PI))
    u = Part([(x, f(s) - .9 if abs(s) < 10.5 else -4.5, s) for s in z for x in (-w / 2, w / 2)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(k)], None, 'stone'); out.append(u)
    return join(out)


def sky_pyramid(s=1.0):
    """12 A pyramid of crystal hung in the air, its mirror below it and a ring of light between."""
    return join([loft([ring(rect(18, 18), 0), ring(rect(.1, .1), 13)], 'crystal'), loft([ring(rect(.1, .1), -8), ring(rect(17, 17), -.6)], 'violet'), torus(14.5, .3, 'gold', 72, 8, plane='xz').at(0, -.3, 0), torus(17, .14, 'glow', 72, 6, plane='xz').at(0, -.3, 0, 0, 1, .16)] +
                [rod((sx * 9, 0, sz * 9), (0, 13, 0), .16, 'gold', 6) for sx in (-1, 1) for sz in (-1, 1)]).at(scale=s)


BUILD = {
    'arrivals': (arrivals, 0, 214, 0), 'pylons': (great_pylons, 0, 6, 0), 'dial': (dial, 0, -38, 0), 'pyramid': (pyramid, 0, -160, 0),
    'sun': (sun_temple, -70, -38, W_), 'moon': (moon_temple, 74, -38, E_), 'palace': (palace, 112, -150, E_), 'library': (library, -114, -150, W_),
    'resonance': (resonance, -140, -52, W_), 'knowledge': (knowledge, 140, -48, E_), 'observatory': (observatory, 196, -196, E_), 'academy': (academy, -186, -10, W_),
    'workshop': (workshop, -176, 100, W_), 'market': (market, -58, 120, 0), 'gardens': (gardens, 62, 122, 0), 'docks': (docks, 196, 96, 0),
    'bridge': (bridge, 0, 36, 0), 'bridge-west': (bridge, -112, river(-112), 0), 'bridge-east': (bridge, 112, river(112), 0), 'below': (below, -150, -216, 0), 'stairhouse': (stairhouse, -86, -216, 0), 'sanctuary': (sanctuary, 0, -292, 0),
}
# Homes: kind, x, z, yaw. Five quarters, each a neighbourhood with its own street.
HOMES = []
for i in range(6): HOMES += [('lyran', 104 + (i % 3) * 15, 92 + (i // 3) * 30, 0 if i // 3 else 0)]
for i in range(4): HOMES += [('lyran', -116 + (i % 2) * 16, 82 + (i // 2) * 74, 0)]
for i in range(6): HOMES += [('sirian', 58 + i * 17 if i < 3 else 128 + (i - 3) * 17, 8 if i < 3 else 0, 0)]
for i in range(5): HOMES += [('arcturian', -140 + (i % 3) * 17, 128 + (i // 3) * 24, 0)]
for i in range(5): HOMES += [('pleiadian', 100 + (i % 3) * 16, 152 + (i // 3) * 18, 0)]
for i in range(4): HOMES += [('avian', 168 + (i % 2) * 20, -128 - (i // 2) * 26, E_)]
SPHINXES = [(s * 13, 172 - i * 21, -s * PI / 2) for i in range(6) for s in (-1, 1)]
OBELISKS = [(s * 24, -14, 20) for s in (-1, 1)] + [(s * 24, -78, 26) for s in (-1, 1)]
SKY = [(-78, 74, 40, 1.0), (92, 88, 10, 1.25), (-170, 100, -150, 1.5), (0, 118, -330, 2.4), (210, 70, -30, .9)]
