"""Assembles the city in one Blender scene: the editable master, and stills of it with Cycles.
python master.py <raw folder> save <file.blend> | shot <name> <out.png> <w> <h> <samples>"""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from mathutils import Matrix, Vector, Euler
import city, land, place, build
from kit import *

g = lambda p: Vector((p[0], -p[2], p[1]))
SHOTS = {  # camera, look at, lens
    'axis': ((46, 26, 262), (-4, 16, 60), 30), 'over': ((250, 150, 250), (0, 0, -40), 32), 'plaza': ((18, 3.2, 2), (-2, 24, -110), 24), 'avenue': ((-5, 2.4, 190), (0, 14, 0), 28), 'river': ((-70, 9, 50), (30, 8, 10), 28),
    'hall': ((-9.5, 3.2, -150.5), (4, 6, -166), 20), 'starroom': ((0, 3, -182), (0, 5, -198), 20), 'suntemple': ((-60, 3.4, -36), (-74, 6, -39), 18), 'below': ((-125, -11.5, -214), (-160, -10, -217), 20), 'market': ((-80, 3, 121), (-40, 3, 119), 24), 'sanctuary': ((14, 24, -262), (0, 22, -292), 26), 'palace': ((60, 8, -150), (110, 9, -150), 28), 'council': ((97, 3.4, -146), (118, 5, -152), 18), 'library': ((-92, 3.4, -147), (-130, 5, -151), 20), 'resonance': ((-133, 3, -50), (-145, 4, -53), 17), 'pyramid': ((60, 22, -40), (0, 28, -160), 28)}

WARM, COOL = (1, .72, .42), (.55, .75, 1)
LAMPS = [(0, 9, -152, 1600, WARM), (0, 9, -168, 1600, WARM), (0, 5, -128, 300, WARM), (27, 6, -160, 700, WARM), (-27, 6, -160, 700, COOL), (0, 7, -188, 700, COOL), (0, 4.5, -197, 300, COOL), (0, 4, -100, 200, WARM),
         (-150, -7, -216, 1500, (.5, .85, 1)), (-134, -9, -216, 500, WARM), (-105, -3, -216, 200, WARM), (0, 21, -300, 500, WARM), (0, 20, -314, 350, COOL), (112, 7, -150, 900, WARM), (112, 6, -128, 400, WARM), (112, 6, -172, 400, WARM),
         (-110, 7, -150, 800, WARM), (-134, 6, -150, 400, COOL), (-140, 7, -52, 600, WARM), (140, 6, -48, 500, WARM), (-72, 7, -38, 400, WARM), (76, 7, -38, 400, COOL)]


def world(raw):
    sc = bpy.context.scene; lib = {}
    def get(n):
        if n not in lib:
            bpy.ops.import_scene.gltf(filepath=f'{raw}/{n}.glb'); o = bpy.context.selected_objects[0]; lib[n] = o.data; bpy.data.objects.remove(o)
        return lib[n]
    def put(n, name, x, y, z, yaw, s, col):
        o = bpy.data.objects.new(name, get(n)); o.matrix_world = Matrix.Translation(g((x, y, z))) @ Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Scale(s, 4); col.objects.link(o)
    cols = {}
    for k in ('Great houses', 'Homes', 'Guardians and sky', 'Planting'): cols[k] = bpy.data.collections.new(k); sc.collection.children.link(cols[k])
    for m, x, y, z, yaw, s, n in place.layout(): put(m, n, x, y, z, yaw, s, cols['Homes' if m.startswith('home') else 'Guardians and sky' if m in ('sphinx', 'obelisk', 'skypyramid') else 'Great houses'])
    for i, (k, x, y, z, r, s) in enumerate(place.plants()): put(k, f'{k}.{i}', x, y, z, r, s, cols['Planting'])
    ob = to_object(build.ground_part(), 'ground', .1); sc.collection.objects.link(ob); me = ob.data; v = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3); G, R, P = land.kind(v[:, 0], -v[:, 1])
    c = np.array([.62, .44, .25]) * np.ones((len(v), 1)); mix = lambda c, t, k: c * (1 - k[:, None]) + np.array(t) * k[:, None]; c = mix(c, (.12, .22, .06), G); c = mix(c, (.42, .27, .16), R); c = mix(c, (.70, .56, .38), P)
    a = me.color_attributes.new('land', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([c, np.ones(len(c))]).ravel()); m = bpy.data.materials['ground'].copy(); m.name = 'land'; me.materials[0] = m; n = m.node_tree.nodes.new('ShaderNodeVertexColor'); n.layer_name = 'land'; m.node_tree.links.new(n.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    k = np.linspace(-900, 900, 120); w = []
    for x in k: w += [(x, -1.4, city.river(x) - 12.5), (x, -1.4, city.river(x) + 12.5)]
    r = to_object(Part(w, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(119)], None, 'glass'), 'River of Light'); wm = bpy.data.materials.new('river'); wm.use_nodes = True; b = wm.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.0, .13, .15, 1); b.inputs['Roughness'].default_value = .06; r.data.materials[0] = wm
    nn = wm.node_tree.nodes.new('ShaderNodeTexNoise'); nn.inputs['Scale'].default_value = 1.4; nn.inputs['Detail'].default_value = 5; bu = wm.node_tree.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .25; bu.inputs['Distance'].default_value = .2; tc = wm.node_tree.nodes.new('ShaderNodeNewGeometry'); wm.node_tree.links.new(tc.outputs['Position'], nn.inputs['Vector']); wm.node_tree.links.new(nn.outputs[0], bu.inputs['Height']); wm.node_tree.links.new(bu.outputs[0], b.inputs['Normal']); sc.collection.objects.link(r)
    for x, y, z, e, c in LAMPS:
        l = bpy.data.lights.new('lamp', 'POINT'); l.energy = e; l.color = c; l.shadow_soft_size = .5; o = bpy.data.objects.new('lamp', l); o.location = g((x, y, z)); cols['Great houses'].objects.link(o)
    sky(); return sc


def sky():
    """A warm low sun, a teal and violet sky, and the sister worlds hanging in it."""
    sc = bpy.context.scene; w = bpy.data.worlds.new('Aurelia'); sc.world = w; w.use_nodes = True; t = w.node_tree; N, L = t.nodes, t.links; bg = N['Background']; tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Generated'], sep.inputs[0]); r = N.new('ShaderNodeValToRGB'); L.new(sep.outputs[2], r.inputs[0]); e = r.color_ramp.elements
    e[0].position = 0; e[0].color = (1.0, .55, .25, 1); e[1].position = 1; e[1].color = (.02, .05, .22, 1)
    for p, c in ((.06, (.95, .55, .32, 1)), (.18, (.42, .42, .62, 1)), (.42, (.09, .22, .46, 1))): q = e.new(p); q.color = c
    no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 8; no.inputs['Distortion'].default_value = 1.2; L.new(tc.outputs['Generated'], no.inputs[0]); r2 = N.new('ShaderNodeValToRGB'); L.new(no.outputs[0], r2.inputs[0]); r2.color_ramp.elements[0].position = .5; r2.color_ramp.elements[0].color = (0, 0, 0, 1); r2.color_ramp.elements[1].position = .78; r2.color_ramp.elements[1].color = (.5, .22, .55, 1)
    ad = N.new('ShaderNodeMixRGB'); ad.blend_type = 'ADD'; ad.inputs[0].default_value = .55; L.new(r.outputs[0], ad.inputs[1]); L.new(r2.outputs[0], ad.inputs[2]); L.new(ad.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .8
    l = bpy.data.lights.new('Vega', 'SUN'); l.energy = 4.6; l.color = (1, .82, .58); l.angle = .012; o = bpy.data.objects.new('Vega', l); d = Vector((.55, .5, -.62)); o.rotation_euler = (-(-d)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    for n, p, R, c in (('Arcturian realm', (-900, 900, -2600), 330, (.35, .3, .85)), ('Sirian waters', (1500, 1250, -2400), 170, (.1, .5, .6)), ('Lost moon', (300, 1500, -2600), 90, (.7, .68, .66))):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=R, location=g(p)); s = bpy.context.object; s.name = n; m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; x = m.node_tree.nodes.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = .006; x.inputs['Detail'].default_value = 9; gg = m.node_tree.nodes.new('ShaderNodeNewGeometry'); m.node_tree.links.new(gg.outputs['Position'], x.inputs[0]); cr = m.node_tree.nodes.new('ShaderNodeValToRGB'); m.node_tree.links.new(x.outputs[0], cr.inputs[0]); cr.color_ramp.elements[0].position = .35; cr.color_ramp.elements[0].color = (*[q * .35 for q in c], 1); cr.color_ramp.elements[1].position = .7; cr.color_ramp.elements[1].color = (*[min(1, q * 1.5) for q in c], 1); m.node_tree.links.new(cr.outputs[0], b.inputs['Base Color']); s.data.materials.append(m)
        for f in s.data.polygons: f.use_smooth = True
        if n.startswith('Arc'):
            rg = to_object(disc(R * 2.2, 'cloth', 128, 0, R * 1.35, 3).at(pitch=.5, roll=.25), 'ring'); rg.location = g(p); sc.collection.objects.link(rg)


def shoot(name, out, w, h, samples):
    sc = bpy.context.scene; cam, to, lens = SHOTS[name]; c = bpy.data.objects.get('Camera') or bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera'))
    if c.name not in sc.collection.objects: sc.collection.objects.link(c)
    c.location = g(cam); c.rotation_euler = (g(to) - g(cam)).to_track_quat('-Z', 'Y').to_euler(); c.data.lens = lens; c.data.clip_end = 9000; sc.camera = c
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .5 if name in ('hall', 'starroom', 'suntemple', 'below', 'council', 'library', 'resonance') else 0
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100; sc.render.filepath = out; bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    raw, do, *a = sys.argv[1:]; bpy.ops.wm.read_factory_settings(use_empty=True); world(raw)
    if do == 'save': bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a[0]), compress=True)
    else:
        for n in a[0].split(','): shoot(n, a[1].replace('%', n), int(a[2]), int(a[3]), int(a[4]))
