"""Builds the capital of Aurelia with Blender's Python module: per-building GLBs with baked ambient light, an editable
.blend master, the walk grid and plan.json.   python build.py <out folder> [name ...]"""
import json, math, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import city, land
from kit import *

OUT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.abspath('out'); only = sys.argv[2:]


def ground_part():
    ax, az = land.mesh(); X, Z = np.meshgrid(ax, az); Y = land.height(X, Z); n = len(ax); k = len(az); v = np.stack([X, Y, Z], -1).reshape(-1, 3)
    i = (np.arange(k - 1)[:, None] * n + np.arange(n - 1)[None]); cx, cz = (X[:-1, :-1] + X[1:, 1:]) / 2, (Z[:-1, :-1] + Z[1:, 1:]) / 2; keep = np.ones_like(cx, bool)
    for x0, z0, x1, z1 in land.HOLES: keep &= ~((cx > x0) & (cx < x1) & (cz > z0) & (cz < z1))
    q = np.stack([i, i + n, i + n + 1, i + 1], -1)[keep].reshape(-1, 4); return Part(v, q, None, 'ground', True)


def bake(ob, samples=24, dist=7.0):
    """Ambient occlusion into the vertex colours, with the ground under it. Cycles, on the processor."""
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.world = bpy.data.worlds.get('w') or bpy.data.worlds.new('w'); sc.world.light_settings.distance = dist
    c = ob.data.color_attributes.new('Color', 'BYTE_COLOR', 'CORNER'); ob.data.color_attributes.active_color = c; ob.data.color_attributes.render_color_index = 0
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')


def export(ob, path):
    for o in bpy.context.selected_objects: o.select_set(False)
    ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_texcoords=True, export_normals=True)


def main():
    t0 = time.time(); os.makedirs(OUT, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; report = {}
    under = to_object(grid_box(400, .02, 400, 'ground', 400, faces='Y').at(0, -.021, 0), 'under'); 
    jobs = {n: b[0] for n, b in city.BUILD.items() if n not in ('bridge-west', 'bridge-east')}
    for k in ('lyran', 'sirian', 'arcturian', 'pleiadian', 'avian'):
        for s in (0, 1): jobs[f'home-{k}-{s}'] = (lambda k=k, s=s: city.house(k, s + 1))
    jobs |= {'stairs-sanctuary': lambda: join([stairs(9, 16.3, 27.2), grid_box(11, .1, 4, 'floor').at(0, 0, 2)]), 'stairs-observatory': lambda: stairs(6, 9, 13), 'sphinx': lambda: city.sphinx(1.0), 'obelisk': lambda: obelisk(20, 2.0), 'skypyramid': city.sky_pyramid, 'palm-0': lambda: palm_tree(8, 1), 'palm-1': lambda: palm_tree(6.2, 2), 'bush': lambda: bush(.9, 3), 'barque': city.barque, 'bench': lambda: bench(2.4), 'brazier': lambda: brazier(1.5), 'planter': lambda: planter(3, 1.3, 2), 'crystals': lambda: cluster(8, 2.6, .4, 'crystal', 7), 'gate': lambda: city.gate(3.4, 'gold', 'glow', True), 'throne': lambda: city.throne(0), 'bowl': lambda: city.bowl(1), 'column': lambda: column(7, .55), 'awning': lambda: awning(4, 3), 'armillary': lambda: city.armillary(1.4), 'pyramid-small': lambda: city.small_pyramid(4, 5.5)}
    for n, f in jobs.items():
        if only and n not in only: continue
        ob = to_object(f(), n); sc.collection.objects.link(ob); open_ = n not in ('below', 'sanctuary', 'stairhouse', 'bridge', 'skypyramid', 'barque')
        if open_: sc.collection.objects.link(under)
        bake(ob, 24 if len(ob.data.polygons) < 60000 else 12, 5 if n.startswith('home') else 8); 
        if open_: sc.collection.objects.unlink(under)
        export(ob, f'{OUT}/{n}.glb'); report[n] = dict(faces=len(ob.data.polygons), verts=len(ob.data.vertices), kb=os.path.getsize(f'{OUT}/{n}.glb') // 1024); print(f'{n:14} {report[n]} {time.time() - t0:.0f}s', flush=True)
        sc.collection.objects.unlink(ob)
    if not only: json.dump(report, open(f'{OUT}/report.json', 'w'), indent=1)


if __name__ == '__main__': main()
