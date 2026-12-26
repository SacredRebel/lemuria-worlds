"""The ground of Aurekhet: a city plate cut by a river, dunes around it, cliffs in the north and mountains beyond."""
import math
import numpy as np
from city import river, RIVER_HALF

HOLES = [(-119.5, -219.5, -83.5, -212.5), (-8.5, -319.0, 8.5, -289.5)]  # x0, z0, x1, z1: the stair down, the rock-cut rooms
HILL = (196, -196, 9.0)  # the observatory's hill


def _s(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def _noise(x, z, f, seed=0):
    r = np.random.default_rng(seed).integers(0, 1 << 30, 4); x, z = x * f, z * f; i, j = np.floor(x).astype(int), np.floor(z).astype(int); u, v = x - i, z - j; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    h = lambda a, b: ((np.sin((a * 127.1 + b * 311.7 + r[0] % 1000) * 1.0) * 43758.5453) % 1)
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v


def height(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float); rx = river(0) + 9 * np.sin(x / 62)
    d = np.hypot(np.maximum(np.abs(x) - 236, 0), np.maximum(np.maximum(z - 236, -262 - z), 0))  # metres outside the city plate
    dunes = (_noise(x, z, 1 / 60, 1) * 9 + _noise(x + z * .5, z, 1 / 22, 2) * 2.4) * _s(0, 70, d)
    m = _s(170, 430, d); mount = m * (90 + 130 * _noise(x, z, 1 / 130, 3) ** 1.3 + 45 * _noise(x, z, 1 / 48, 4) + 9 * _noise(x, z, 1 / 14, 5)) * (1 - .8 * np.exp(-((x - 0) / 90) ** 2) * (z > 0))
    h = dunes + mount
    # northern cliffs behind the pyramid, a terrace 16 m up before the hidden sanctuary
    cl = _s(-291.5, -296, z) * _s(250, 180, np.abs(x)); h = np.where(z < -262, np.maximum(h, cl * (46 + 34 * _noise(x, z, 1 / 26, 6) + 60 * _s(-300, -400, z))), h)
    ter = _s(-277, -279, z) * (np.abs(x) < 26) * (z > -294); h = np.where(ter > 0, np.maximum(ter * 16, np.where(z < -291.5, h, 0)), h)
    a, b, c = HILL; h = h + c * _s(40, 17, np.hypot(x - a, z - b))
    # the river cuts through everything
    bed = -4.2; w = np.abs(z - rx); k = _s(RIVER_HALF + 1.2, RIVER_HALF - .3, w); far = _s(RIVER_HALF + 60, RIVER_HALF, w) * _s(20, 90, d); h = h * (1 - far); return h * (1 - k) + bed * k


def kind(x, z):
    """0..1 green, 0..1 rock, 0..1 paved, for the ground shader."""
    x, z = np.asarray(x, float), np.asarray(z, float); rx = river(0) + 9 * np.sin(x / 62); w = np.abs(z - rx)
    d = np.hypot(np.maximum(np.abs(x) - 236, 0), np.maximum(np.maximum(z - 236, -262 - z), 0))
    green = np.clip(_s(75, 14, w) * .9 + _s(.46, .66, _noise(x, z, 1 / 34, 9)) * _s(30, 0, d) * .85, 0, 1)
    e = .8; sl = np.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e); rock = _s(.5, 1.1, sl)
    road = lambda dd, hw: _s(hw + .8, hw - .4, dd)
    ways = [(0, 0, 200, 58, 9), (0, 0, -100, 20, 8), (-196, 200, -20 * 0 + 64, 64, 4), (-170, 230, -10, -10, 4), (-150, 230, -96, -96, 4), (0, 0, -285, -226, 4)]
    p = np.zeros_like(x)
    p = np.maximum(p, road(np.abs(x), 8.5) * (z < 205) * (z > -102)); p = np.maximum(p, road(np.abs(z - 70), 3.6) * (np.abs(x) < 205)); p = np.maximum(p, road(np.abs(z + 100), 3.6) * (np.abs(x) < 205))
    p = np.maximum(p, road(np.abs(np.abs(x) - 112), 3.4) * (z < 74) * (z > -104)); p = np.maximum(p, road(np.abs(z + 14), 3.2) * (np.abs(x) < 200)); p = np.maximum(p, road(np.abs(np.abs(x) - 76), 3.2) * (z < -96) * (z > -236)); p = np.maximum(p, road(np.abs(z + 236), 3.2) * (np.abs(x) < 80)); p = np.maximum(p, road(np.abs(x), 3.6) * (z < -232))
    p = np.maximum(p, road(np.abs(x - 160), 3) * (z < 160) * (z > 66)); p = np.maximum(p, road(np.abs(x + 156), 3) * (z < 160) * (z > 66)); p = np.maximum(p, road(np.abs(x - 196), 3) * (z < -98) * (z > -182))
    return green * (1 - rock), rock, p * (1 - rock)


def mesh(step=4.0, far=1.0):
    """Fine over the city, coarser outside. Returns (x, z grid axes)."""
    inner = np.arange(-264, 264.1, step); out = []; v = 264.0; s = step
    while v < 900: s = min(s * 1.16, 40); v += s; out.append(v)
    ax = np.concatenate([-np.array(out[::-1]), inner, out]); az = np.concatenate([-np.array(out[::-1]) - 40, np.arange(-304, 264.1, step), out]); return ax, np.unique(az)
