"""Open a Higher Self GLB in Blender as an editable scene and save a .blend next to it.

blender --background --python assets-src/higher-self/import_to_blender.py -- public/assets/avatars/higher-self/higher-self-feminine.glb out.blend

Keeps the 80-joint armature, 67 shape keys, all 13 actions (pushed to NLA tracks so none are lost),
the linen material and the bone-parented pendant, cord and cuff. Local only; nothing is uploaded.
Not executed in the build environment (no Blender runtime there); verify in Blender 4.x before relying on it.
"""
import sys
import bpy

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
if len(args) != 2:
    raise SystemExit('usage: blender --background --python import_to_blender.py -- <in.glb> <out.blend>')
src, dst = args
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src, import_shading='NORMALS', bone_heuristic='TEMPERANCE')
arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
arm.animation_data_create()
for action in bpy.data.actions:
    action.use_fake_user = True
    track = arm.animation_data.nla_tracks.new()
    track.name = action.name
    track.strips.new(action.name, int(action.frame_range[0]), action)
    track.mute = True
for name in ('HigherSelf_Pendant', 'HigherSelf_PendantCord', 'HigherSelf_Cuff'):
    if name not in bpy.data.objects:
        raise SystemExit('missing accessory ' + name)
bpy.ops.wm.save_as_mainfile(filepath=dst)
print('saved', dst, 'actions', len(bpy.data.actions))
