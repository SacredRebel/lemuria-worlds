"""Rocketbox (MIT) bodies plus their own motion clips to small GLBs. people.py FBXDIR OUTDIR"""
import bpy,sys,os
D,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
CLIPS=dict(idle='idle_neutral_01',walk='walk_neutral',run='run_neutral',talk='gestic_talk_neutral_01',wave='wave_01')
WHO=dict(playerA=('Male_Adult_05','m009','m'),playerB=('Female_Adult_04','f004','f'),scholarA=('Female_Adult_09','f009','f'),scholarB=('Male_Adult_14','m012','m'),scholarC=('Female_Adult_07','f007','f'))
def load(p): b=set(bpy.data.objects);bpy.ops.wm.fbx_import(filepath=p);return [o for o in bpy.data.objects if o not in b]
for w,(f,t,g) in ((k,v) for k,v in WHO.items() if len(sys.argv)<4 or k in sys.argv[3].split(',')):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.context.scene.render.fps=30;o=load(f'{D}/{f}.fbx');arm=next(q for q in o if q.type=='ARMATURE');ms=[q for q in o if q.type=='MESH']
    for m in ms: print(w,m.name,len(m.data.polygons),[s.name for s in m.data.materials],[round(v,2) for v in m.dimensions])
    for mt in bpy.data.materials:
        mt.use_nodes=True;T=mt.node_tree;T.nodes.clear();b=T.nodes.new('ShaderNodeBsdfPrincipled');u=T.nodes.new('ShaderNodeOutputMaterial');T.links.new(b.outputs[0],u.inputs[0]);k=next((q for q in('opacity','head','body') if q in mt.name.lower()),'body');b.inputs['Roughness'].default_value=.78
        def im(n,s,data=False):
            p=f'{D}/{t}_{n}.tga'
            if not os.path.exists(p): return None
            i=bpy.data.images.load(p,check_existing=True)
            if max(i.size)>s: i.scale(s,s)
            if data:i.colorspace_settings.name='Non-Color'
            q=T.nodes.new('ShaderNodeTexImage');q.image=i;return q
        c=im(k+'_color',1024 if k!='opacity' else 512)
        if c:
            T.links.new(c.outputs[0],b.inputs['Base Color'])
            if k=='opacity': T.links.new(c.outputs[1],b.inputs['Alpha']);mt.surface_render_method='DITHERED'
        n=im(k+'_normal',512,True) if k!='opacity' else None
        if n: nm=T.nodes.new('ShaderNodeNormalMap');T.links.new(n.outputs[0],nm.inputs['Color']);T.links.new(nm.outputs[0],b.inputs['Normal'])
    # Each clip file has its own rest pose, so its curves cannot be reused: read where every bone really is, frame by
    # frame, and write that relative to this body's own rest pose.
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    arm.animation_data_create();sc=bpy.context.scene;rest={b.name:(b.parent.matrix_local.inverted()@b.matrix_local if b.parent else b.matrix_local.copy()).inverted() for b in arm.data.bones};tr=[];arm.rotation_mode='QUATERNION'
    for c,n in CLIPS.items():
        q=load(f'{D}/{g}_{n}.max.fbx');src=next(z for z in q if z.type=='ARMATURE');sa=src.animation_data.action;f0,f1=map(int,sa.frame_range);act=bpy.data.actions.new(c);act.use_fake_user=True;sl=act.slots.new('OBJECT','body');arm.animation_data.action=act;arm.animation_data.action_slot=sl;prev={}
        names=[b.name for b in arm.pose.bones if b.name in src.pose.bones];frames=[*range(f0,f1,3 if f1-f0>90 else 1),f1]
        for f in frames:
            sc.frame_set(f);t=f-f0+1;rows=[(b,(src.pose.bones[b].parent.matrix.inverted()@src.pose.bones[b].matrix if src.pose.bones[b].parent else src.pose.bones[b].matrix.copy())) for b in names];mw=src.matrix_world.copy()
            for b,m in rows:
                p=arm.pose.bones[b];r=(rest[b]@m).to_quaternion();r=-r if b in prev and prev[b].dot(r)<0 else r;prev[b]=r;p.rotation_mode='QUATERNION';p.rotation_quaternion=r;p.keyframe_insert('rotation_quaternion',frame=t)
            l,r,_=mw.decompose();r=-r if '' in prev and prev[''].dot(r)<0 else r;prev['']=r;arm.location=l;arm.rotation_quaternion=r;arm.keyframe_insert('location',frame=t);arm.keyframe_insert('rotation_quaternion',frame=t)
        for z in q: bpy.data.objects.remove(z)
        for a in list(bpy.data.actions):
            if a not in tr+[act]: bpy.data.actions.remove(a)
        tr.append(act);print(' ',c,len(frames),'frames',len(names),'bones')
    bpy.ops.object.select_all(action='DESELECT');[q.select_set(True) for q in [arm]+ms];p=f'{OUT}/{w}.glb'
    bpy.ops.export_scene.gltf(filepath=p,use_selection=True,export_image_format='WEBP',export_image_quality=82,export_animation_mode='ACTIONS',export_frame_step=2,export_optimize_animation_size=True,export_force_sampling=True);print(w,os.path.getsize(p)//1024,'KB')
