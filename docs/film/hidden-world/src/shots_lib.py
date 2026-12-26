"""Shared set-up: look, sun, haze, people, grass, cameras."""
import bpy,math,json,os,numpy as np,world as w
from mathutils import Vector,Euler
EXPA='/home/user/lemuria-worlds/assets/export/assets'
P={p['model']:p for p in json.load(open('/home/user/film/placements-used.json'))} if os.path.exists('/home/user/film/placements-used.json') else {}
for p in P.values(): w.RECTS.append((p['x'],p['y'],*p['rect'],p['z'])) if 'rect' in p else w.PADS.append((p['x'],p['y'],p['r'],p['z']))
def g(x,y): return float(w.height(x,y))
def rel(model,x,y,z=0,ground=False):
    """A point in a building's own frame (x right, y back, metres, z above its floor) as pack coordinates."""
    p=P[model]; c,s=math.cos(p['yaw']),math.sin(p['yaw']); X=p['x']+x*c-y*s; Y=p['y']+x*s+y*c; return (X,Y,(g(X,Y) if ground else p['z'])+z)
def quality(W_,H,spp,dn=True):
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=False; c.use_denoising=dn; c.denoiser='OPENIMAGEDENOISE'; c.denoising_quality='BALANCED'; c.denoising_input_passes='RGB_ALBEDO_NORMAL'; c.max_bounces=4; c.diffuse_bounces=2; c.glossy_bounces=2; c.transmission_bounces=4; c.transparent_max_bounces=6; c.caustics_reflective=False; c.caustics_refractive=False; c.sample_clamp_indirect=4; c.use_light_tree=False; c.blur_glossy=1
    s.world.cycles.sampling_method='MANUAL'; s.world.cycles.sample_map_resolution=512; s.render.use_persistent_data=True; s.render.resolution_x=W_; s.render.resolution_y=H; s.render.resolution_percentage=100; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.render.image_settings.file_format='JPEG'; s.render.image_settings.quality=95
def light(elev,compass,ev=-.6,haze=6500,clouds=(.5,.72),drift=0.,air=(.36,.46,.60),glow=(1.,.70,.42)):
    """compass: degrees clockwise from north where the sun stands."""
    s=bpy.context.scene; t=s.world.node_tree; k=t.nodes['Sky']; k.sun_elevation=math.radians(elev); k.sun_rotation=math.radians(compass); s.view_settings.exposure=ev
    c=t.nodes['CloudCover']; c.inputs['From Min'].default_value,c.inputs['From Max'].default_value=clouds; t.nodes['CloudDrift'].outputs[0].default_value=drift
    a=bpy.data.node_groups['Air'].nodes; a['Density'].outputs[0].default_value=1/haze; e,q=math.radians(elev),math.radians(compass); d=(math.sin(q)*math.cos(e),math.cos(q)*math.cos(e),math.sin(e))
    for i in range(3): a['SunDir'].inputs[i].default_value=d[i]
    m=[q for q in a['AirColour'].inputs if q.enabled]; m[1].default_value=(*air,1); m[2].default_value=(*glow,1); return d
def lens_sky(k=.42):
    """The sky is far brighter than the land; a graduated filter, as a film crew would use, holds it back for the lens only."""
    t=bpy.context.scene.world.node_tree
    if 'Sky for the lens' in t.nodes: return
    bg=next(n for n in t.nodes if n.type=='BACKGROUND'); lp=t.nodes.new('ShaderNodeLightPath'); m=t.nodes.new('ShaderNodeMix'); m.name='Sky for the lens'; m.data_type='FLOAT'; m.inputs[2].default_value=bg.inputs[1].default_value; m.inputs[3].default_value=bg.inputs[1].default_value*k; t.links.new(lp.outputs['Is Camera Ray'],m.inputs[0]); t.links.new(m.outputs[0],bg.inputs[1])
def camera(n='Film camera',lens=28,dof=None,f=2.8):
    c=bpy.data.objects.get(n)
    if not c: c=bpy.data.objects.new(n,bpy.data.cameras.new(n)); bpy.data.collections['Cameras'].objects.link(c); c.data.clip_start=.05; c.data.clip_end=70000
    c.data.lens=lens; c.rotation_mode='QUATERNION'; bpy.context.scene.camera=c; c.data.dof.use_dof=bool(dof)
    if dof: c.data.dof.focus_distance=dof; c.data.dof.aperture_fstop=f
    return c
def aim(c,eye,look): e=Vector(w.W(*eye)); l=Vector(w.W(*look)); c.location=e; c.rotation_quaternion=(l-e).to_track_quat('-Z','Y')
# ---------- people: Microsoft Rocketbox bodies (MIT) as shipped in the game, with the game's own movement clips ----------
_body={}
def _load(kind):
    if kind in _body: return _body[kind]
    f={'f':'avatars/lemurian-linen-feminine.glb','m':'avatars/lemurian-linen-masculine.glb','a':'avatars/ananya.glb','r':'avatars/aarav.glb'}.get(kind) or 'life/'+kind+'.glb'
    A=set(bpy.data.actions); B=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=EXPA+'/'+f); new=[o for o in bpy.data.objects if o not in B]; rig=next(o for o in new if o.type=='ARMATURE'); skin=[o for o in new if o.type=='MESH' and any(m.type=='ARMATURE' for m in o.modifiers)]
    acts={a.name.split('.')[0]:a for a in bpy.data.actions if a not in A}
    for o in new:
        for u in list(o.users_collection): u.objects.unlink(o)
        if o is rig or o in skin: bpy.data.collections['Assets'].objects.link(o)
        else: bpy.data.objects.remove(o)
    if rig.animation_data:
        for t in list(rig.animation_data.nla_tracks): rig.animation_data.nla_tracks.remove(t)
        rig.animation_data.action=None
    air=bpy.data.node_groups['Air']
    for o in skin:
        for sl in o.material_slots:
            t=sl.material.node_tree; u=next((n for n in t.nodes if n.type=='OUTPUT_MATERIAL'),None)
            if u.inputs[0].links and not any(n.type=='GROUP' and n.node_tree==air for n in t.nodes): s=u.inputs[0].links[0].from_socket; n=t.nodes.new('ShaderNodeGroup'); n.node_tree=air; t.links.new(s,n.inputs[0]); t.links.new(n.outputs[0],u.inputs[0])
            sl.material.cycles.emission_sampling='NONE'
    if kind in'ar': acts=_load({'a':'f','r':'m'}[kind])[2]
    _body[kind]=(rig,skin,acts); return _body[kind]
TINT={'white':(1,1,1),'sage':(.55,.72,.5),'clay':(.85,.5,.34),'indigo':(.38,.46,.72),'ochre':(.92,.72,.36),'plum':(.6,.4,.55)}
_n=0
T0=0   # first frame of the shot on a shared timeline
def being(kind,act,path,start=None,end=None,phase=0,rate=1.,yaw=None,z=None,scale=1.,fps=24,tint=None,stride=1.32):
    """path: one point to stay at, or two points to walk between, in pack coordinates. Feet follow the ground."""
    global _n; _n+=1; start=T0+1 if start is None else start; end=T0+130 if end is None else end; rig,skin,acts=_load(kind); h=bpy.data.objects.new(f'Being {_n} {kind} {act}',None); c=bpy.data.collections['Animals' if len(kind)>1 else 'People']; c.objects.link(h)
    r=rig.copy(); r.name=h.name+' rig'; c.objects.link(r); r.parent=h
    for o in skin:
        q=o.copy(); c.objects.link(q); q.parent=r
        for m in q.modifiers:
            if m.type=='ARMATURE': m.object=r
        if tint and len(kind)==1:
            for sl in q.material_slots:
                pass
    r.animation_data_create(); a=acts[act]; t=r.animation_data.nla_tracks.new(); L=a.frame_range[1]-a.frame_range[0]; s=t.strips.new(act,int(start-phase*L-L),a); s.scale=1/rate; s.repeat=(end-start)/L*rate+3
    if a.slots and hasattr(s,'action_slot'): s.action_slot=next((k for k in a.slots if k.target_id_type=='OBJECT'),a.slots[0])
    h.scale=(scale,)*3
    if len(path)==1:
        x,y=path[0][:2]; h.location=w.W(x,y,z if z is not None else g(x,y)); h.rotation_euler=(0,0,math.radians(yaw or 0))
    else:
        d=np.array(path[1][:2])-np.array(path[0][:2]); u=d/np.linalg.norm(d); h.rotation_euler=(0,0,math.atan2(u[1],u[0])+math.pi/2)
        for f in range(start,end+1,6): p=np.array(path[0][:2])+u*stride*rate*scale*(f-start)/fps; h.location=w.W(p[0],p[1],z if z is not None else g(*p)); h.keyframe_insert('location',frame=f)
        for l in h.animation_data.action.layers:
            for k in l.strips:
                for b in k.channelbags:
                    for fc in b.fcurves:
                        for kp in fc.keyframe_points: kp.interpolation='LINEAR'
    return h
_trees={}
def _tree(model):
    if model not in _trees:
        from mathutils.bvhtree import BVHTree; V,F=[],[]
        for o in bpy.data.collections['src '+model].objects:
            if o.type!='MESH' or o.name.startswith('Oak'): continue
            n=len(V); M=o.matrix_world; V+=[tuple(M@v.co) for v in o.data.vertices]; F+=[tuple(n+i for i in q.vertices) for q in o.data.polygons]
        _trees[model]=BVHTree.FromPolygons(V,F)
    return _trees[model]
def grass(cx,cy,r,n,size=1.,avoid=(),seed=5):
    """Dry grass around the lens only; kept off floors, paths and water by a drop test from above."""
    sc=bpy.context.scene; R=np.random.default_rng(seed); a=R.uniform(0,6.283,n); q=r*np.sqrt(R.random(n)); x=cx+q*np.cos(a); y=cy+q*np.sin(a); z=w.height(x,y); keep=np.ones(n,bool)
    near=[p for p in P.values() if math.hypot(p['x']-cx,p['y']-cy)<r+p['r']*2]
    for p in near:
        T=_tree(p['model']); c_,s_=math.cos(-p['yaw']),math.sin(-p['yaw']); dx,dy=x-p['x'],y-p['y']; lx,ly=dx*c_-dy*s_,dx*s_+dy*c_
        for i in np.nonzero(np.hypot(dx,dy)<p['r']*1.5)[0]:
            if T.ray_cast((lx[i],ly[i],30.),(0,0,-1.))[0] is not None: keep[i]=False
    x,y,z=x[keep],y[keep],z[keep]; me=bpy.data.meshes.new('grass'); me.vertices.add(len(x)); me.vertices.foreach_set('co',np.stack([x-w.OX,y-w.OY,z-w.OZ-.02],1).astype(np.float32).ravel()); k=R.uniform(.6,1.25,len(x))*size
    t=me.attributes.new('size','FLOAT_VECTOR','POINT'); t.data.foreach_set('vector',np.stack([k,k,k],1).astype(np.float32).ravel()); t=me.attributes.new('turn','FLOAT_VECTOR','POINT'); v=np.zeros((len(x),3),np.float32); v[:,2]=R.uniform(0,6.283,len(x)); t.data.foreach_set('vector',v.ravel())
    o=bpy.data.objects.new('Grass near lens',me); bpy.data.collections['Plants'].objects.link(o); m=o.modifiers.new('Scatter','NODES'); gr=bpy.data.node_groups['Scatter measured crowns']; m.node_group=gr; i=next(q for q in gr.interface.items_tree if q.name=='Plants'); getattr(m.properties.inputs,i.identifier).value=bpy.data.collections['Grass']; return len(x)
