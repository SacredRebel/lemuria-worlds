"""Stills of the peoples.  python portrait.py <folder of people> <out.png> <w> <h> <samples> full|face name ..."""
import bpy, sys, math, os
from mathutils import Vector
def being():
    m = bpy.data.materials.new('being'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; b = N['Principled BSDF']; c = N.new('ShaderNodeVertexColor'); 
    def uv(name): u = N.new('ShaderNodeUVMap'); u.uv_map = name; s = N.new('ShaderNodeSeparateXYZ'); L.new(u.outputs[0], s.inputs[0]); f = N.new('ShaderNodeMath'); f.operation = 'SUBTRACT'; f.inputs[0].default_value = 1; L.new(s.outputs[1], f.inputs[1]); return s.outputs[0], f.outputs[0]
    g, _ = uv('UVMap'); r, me = uv('UVMap.001'); L.new(c.outputs[0], b.inputs['Base Color']); L.new(c.outputs[0], b.inputs['Emission Color']); L.new(g, b.inputs['Emission Strength']); L.new(r, b.inputs['Roughness']); L.new(me, b.inputs['Metallic']); b.inputs['Subsurface Weight'].default_value = .08; b.inputs['Subsurface Radius'].default_value = (.02, .008, .004); return m
if __name__ == '__main__':
    raw, out, w, h, n, how, *names = sys.argv[1:]; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; m = being(); gap = 1.15 if how == 'full' else .62; eye = 1.62
    for i, k in enumerate(names):
        bpy.ops.import_scene.gltf(filepath=f'{raw}/{k}.glb'); top = [o for o in bpy.context.selected_objects if o.parent is None][0]; top.location.x = (i - (len(names) - 1) / 2) * gap
        for o in bpy.context.selected_objects:
            if o.type == 'MESH': o.data.materials.clear(); o.data.materials.append(m)
        top.rotation_mode = 'XYZ'; top.rotation_euler.z = .35
    bpy.ops.mesh.primitive_plane_add(size=60); f = bpy.data.materials.new('f'); f.use_nodes = True; f.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.32, .25, .18, 1); bpy.context.object.data.materials.append(f)
    W = bpy.data.worlds.new('w'); sc.world = W; W.use_nodes = True; W.node_tree.nodes['Background'].inputs[0].default_value = (.3, .36, .5, 1); W.node_tree.nodes['Background'].inputs[1].default_value = .55
    for p, e, c, s in (((2.5, -4, 4), 420, (1, .85, .65), 1.5), ((-4, -2, 2.5), 160, (.6, .7, 1), 2), ((0, 4, 4), 260, (1, .75, .5), 2)):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = c; l.size = s; o = bpy.data.objects.new('l', l); o.location = p; o.rotation_euler = (Vector((0, 0, 1.2)) - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; t = Vector((0, 0, 1.0 if how == 'full' else 1.66)); cam.location = (0, -7.5 if how == 'full' else -4.2, 1.35 if how == 'full' else 1.7); cam.rotation_euler = (t - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.sensor_width = 36; span = len(names) * gap + (.4 if how == 'full' else 0); cam.data.lens = 36 * abs(cam.location.y) / span
    sc.render.engine = 'CYCLES'; sc.cycles.samples = int(n); sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.render.resolution_x = int(w); sc.render.resolution_y = int(h); sc.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
