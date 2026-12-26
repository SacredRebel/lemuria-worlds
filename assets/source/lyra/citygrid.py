"""Walk grid of the capital, with a list of spots that must be reachable.  python citygrid.py <out folder>"""
import sys, os, json, time, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import city, land, place, grid, build
from kit import *

if __name__ == '__main__':
    t = time.time(); out = sys.argv[1]; made = {}; parts = [(build.ground_part(), 0, 0, 0, 0, 1.0)]
    extra = {'sphinx': lambda: city.sphinx(1.0), 'obelisk': lambda: obelisk(20, 2.0), 'stairs-sanctuary': lambda: join([stairs(9, 16, 28.6), grid_box(11, .1, 4, 'floor').at(0, 0, 2)]), 'stairs-observatory': lambda: stairs(6, 9, 13), 'bridge': city.bridge}
    for m, x, y, z, yaw, s, n in place.layout():
        if m == 'skypyramid': continue
        if m not in made: made[m] = city.BUILD[m][0]() if m in city.BUILD and m != 'bridge' else extra[m]() if m in extra else city.house(m.split('-')[1], int(m[-1]) + 1)
        parts.append((made[m], x, y, z, yaw, s))
    solid = {'palm-0': grid_box(.7, 3, .7, 'wood'), 'palm-1': grid_box(.6, 3, .6, 'wood'), 'brazier': grid_box(.9, 2.4, .9, 'gold'), 'crystals': grid_box(1.2, 3, 1.2, 'gold')}
    parts += [(solid[k], x, y, z, 0, 1.0) for k, x, y, z, r, s in place.plants() if k in solid]
    print('models', round(time.time() - t)); C, frame = grid.make(parts, (-240, -322, 240, 250), [(0, .4, 205)]); info = grid.pack(C, frame, f'{out}/walk.bin'); print(info, round(time.time() - t))
    spots = dict(portal=(0, .35, 232), avenue=(0, 0, 120), bridge=(0, 1.8, 36), dial=(0, .1, -30), pyramid_hall=(0, .45, -152), sun_chamber=(27, .45, -156), moon_chamber=(-27, .45, -156), star_chamber=(0, .45, -186), sun_temple=(-64, .45, -38), moon_temple=(66, .45, -30), palace=(108, .45, -150),
                 royal=(112, .45, -128), ceremony=(112, .45, -172), library=(-105, .45, -150), records=(-134, .45, -150), resonance=(-137, .45, -52), knowledge=(134, .45, -48), observatory=(192, 9.45, -196), academy=(-184, .45, -27), workshop=(-172, .45, 100), market=(-58, .12, 112), garden=(62, .5, 122), dock=(188, .2, 96), below=(-150, -15, -216), sanctuary=(0, 16.3, -304), deep_sanctuary=(0, 16.3, -309), home=(104, .3, 93))
    r = {n: grid.reach(C, frame, *p, r=3) for n, p in spots.items()}; bad = [n for n, d in r.items() if d is None]; print({n: d if d is None else round(d, 1) for n, d in r.items()}); print('NOT REACHED', bad)
    json.dump(info, open(f'{out}/walk.json', 'w'))
