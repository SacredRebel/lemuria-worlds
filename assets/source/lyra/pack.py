"""The ground, the land-use map and plan.json for the game.   python pack.py <raw folder>"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from PIL import Image
import city, land, place, build
from kit import *

if __name__ == '__main__':
    raw = sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); ob = to_object(build.ground_part(), 'ground', .125); bpy.context.scene.collection.objects.link(ob); build.export(ob, f'{raw}/ground.glb')
    n = 1024; a = -264 + (np.arange(n) + .5) * 528 / n; X, Z = np.meshgrid(a, a); G, R, P = land.kind(X, Z); Image.fromarray((np.stack([G, R, P], -1) * 255).astype(np.uint8)).save(f'{raw}/land.webp', quality=92, method=6)
    r2 = lambda *v: [round(float(q), 3) for q in v]
    lay = [[m, *r2(x, y, z, yaw, s), n] for m, x, y, z, yaw, s, n in place.layout()]; pl = {}
    for k, x, y, z, r, s in place.plants(): pl.setdefault(k, []).extend(r2(x, y, z, r, s))
    walk = json.load(open(f'{raw}/walk.json')); json.dump(dict(version=1, walk=walk, layout=lay, plants=pl, land=dict(from_=-264, to=264)), open(f'{raw}/plan.json', 'w'), separators=(',', ':')); print(len(lay), {k: len(v) // 5 for k, v in pl.items()})
