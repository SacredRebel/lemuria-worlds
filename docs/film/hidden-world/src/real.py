"""Second version of the look: scanned surfaces, living ground, photographed skies, motion-captured people."""
import bpy,math,glob,os,json,numpy as np,cv2,world as w,shots_lib as L
from mathutils import Matrix,Vector
PH='/home/user/film/lib/ph'; RB='/home/user/film/lib/rocketbox/Assets'
def img(p,data=False):
    n=os.path.basename(p); i=bpy.data.images.get(n) or bpy.data.images.load(p); i.name=n; i.colorspace_settings.name='Non-Color' if data else 'sRGB'; return i
_mean={}
def mean(p):
    if p not in _mean: a=cv2.resize(cv2.imread(p),(64,64),interpolation=cv2.INTER_AREA)[...,::-1]/255.; _mean[p]=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4).mean((0,1))
    return _mean[p]
# ---------- surfaces ----------
SURF=[(('plaster','render','limewash','white_plaster'),'white_stucco_02',2.2,.5,.9),(('rammed_earth',),'concrete_wall_008',3.0,.75,1.),(('limestone','concrete'),'concrete_wall_008',2.6,.6,.8),(('fieldstone','stacked_stone'),'stone_wall_04',2.4,.95,1.6),(('travertine','slate','paving','tile'),'monastery_stone_floor',2.6,.7,.9),
 (('oak_floor','ceiling-oak','smoked_oak'),'oak_wood_planks',1.8,.85,.6),(('timber','cedar','oak'),'japanese_cedar_planks',1.8,.8,.7),(('roof_metal','seam'),'box_profile_metal_sheet',2.4,.5,1.),(('roof_sod','sedum','meadow'),'aerial_grass_rock',5.,.9,2.),(('gravel','dg'),'gravel_ground_01',2.2,.9,1.5),(('soil',),'brown_mud_leaves_01',2.4,.9,1.5),(('linen','white_linen','wool','sand_wool'),'rough_linen',.5,.6,.3),(('bark','Bark'),'bark_brown_02',1.2,.9,1.5)]
def base(n): return n.split('.')[0]
def surfaces():
    """Every flat building colour gets a scanned surface at true size. The design colour is kept: the scan only varies around it."""
    done=0
    for m in list(bpy.data.materials):
        if not m.node_tree: continue
        t=m.node_tree; b=next((n for n in t.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if not b: continue
        nm=base(m.name)
        if nm in('glass','window'): glass(m); continue
        s=next((s for s in SURF if nm in s[0]),None)
        if not s or any(n.type=='TEX_IMAGE' for n in t.nodes): continue
        _,tex,size,amt,bump=s; p=f'{PH}/tex/{tex}'; N=t.nodes.new; K=t.links.new
        c=N('ShaderNodeTexCoord'); mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/size,)*3; K(c.outputs['Object'],mp.inputs[0])
        def T(suf,data=False): q=N('ShaderNodeTexImage'); q.image=img(f'{p}_{suf}.jpg',data); q.projection='BOX'; q.projection_blend=.15; K(mp.outputs[0],q.inputs[0]); return q
        d=T('diff'); r=T('rough',True); mu=mean(p+'_diff.jpg')
        div=N('ShaderNodeVectorMath'); div.operation='DIVIDE'; K(d.outputs[0],div.inputs[0]); div.inputs[1].default_value=tuple(np.maximum(mu,.02))
        lerp=N('ShaderNodeMix'); lerp.data_type='VECTOR'; lerp.inputs[0].default_value=amt; lerp.inputs[4].default_value=(1,1,1); bwn=N('ShaderNodeRGBToBW'); K(div.outputs[0],bwn.inputs[0]); ds=N('ShaderNodeMix'); ds.data_type='VECTOR'; ds.inputs[0].default_value=.8; K(div.outputs[0],ds.inputs[4]); K(bwn.outputs[0],ds.inputs[5]); K(ds.outputs[1],lerp.inputs[5])
        # weather: broad stains, and splash from the ground on the lowest half metre
        n1=N('ShaderNodeTexNoise'); n1.inputs['Scale'].default_value=.45; n1.inputs['Detail'].default_value=8; n1.inputs['Roughness'].default_value=.68; K(c.outputs['Object'],n1.inputs[0]); st=N('ShaderNodeMapRange'); K(n1.outputs[0],st.inputs[0]); st.inputs[1].default_value=.32; st.inputs[2].default_value=.62; st.inputs[3].default_value=.89; st.inputs[4].default_value=1.03
        mu2=N('ShaderNodeVectorMath'); mu2.operation='SCALE'; K(lerp.outputs[1],mu2.inputs[0]); K(st.outputs[0],mu2.inputs['Scale']); out=mu2.outputs[0]
        if nm in('plaster','render','limewash','rammed_earth','limestone','concrete'):
            sx=N('ShaderNodeSeparateXYZ'); K(c.outputs['Object'],sx.inputs[0]); a=N('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; K(n1.outputs[0],a.inputs[0]); a.inputs[1].default_value=-1.1; K(sx.outputs[2],a.inputs[2]); sp=N('ShaderNodeMapRange'); K(a.outputs[0],sp.inputs[0]); sp.inputs[1].default_value=-.55; sp.inputs[2].default_value=.35; dm=N('ShaderNodeMix'); dm.data_type='VECTOR'; K(sp.outputs[0],dm.inputs[0]); dm.inputs[4].default_value=(.72,.62,.5); dm.inputs[5].default_value=(1,1,1); q=N('ShaderNodeVectorMath'); q.operation='MULTIPLY'; K(out,q.inputs[0]); K(dm.outputs[1],q.inputs[1]); out=q.outputs[0]
            if nm=='rammed_earth':
                mz=N('ShaderNodeMapping'); mz.inputs['Scale'].default_value=(.18,.18,5.); K(c.outputs['Object'],mz.inputs[0]); wv=N('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value=1.; wv.inputs['Detail'].default_value=5; wv.inputs['Roughness'].default_value=.6; K(mz.outputs[0],wv.inputs[0]); wr=N('ShaderNodeMapRange'); K(wv.outputs[0],wr.inputs[0]); wr.inputs[1].default_value=.36; wr.inputs[2].default_value=.62; lr=N('ShaderNodeMix'); lr.data_type='VECTOR'; K(wr.outputs[0],lr.inputs[0]); lr.inputs[4].default_value=(.76,.68,.6); lr.inputs[5].default_value=(1.1,1.06,1.02); q=N('ShaderNodeVectorMath'); q.operation='MULTIPLY'; K(out,q.inputs[0]); K(lr.outputs[1],q.inputs[1]); out=q.outputs[0]
        i=b.inputs['Base Color']; q=N('ShaderNodeVectorMath'); q.operation='MULTIPLY'; K(out,q.inputs[0])
        if i.links: K(i.links[0].from_socket,q.inputs[1])
        else: q.inputs[1].default_value=tuple(i.default_value)[:3]
        K(q.outputs[0],i); K(r.outputs[0],b.inputs['Roughness']); bu=N('ShaderNodeBump'); bu.inputs['Strength'].default_value=min(1,.55*bump); bu.inputs['Distance'].default_value=.012*bump; K(d.outputs[0],bu.inputs['Height']); K(bu.outputs[0],b.inputs['Normal']); done+=1
    return done
def glass(m):
    """Window glass: mostly clear, mirror-like at a shallow angle, very slightly uneven like a real pane."""
    t=m.node_tree; o=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL'); air=next((n for n in t.nodes if n.type=='GROUP'),None); N=t.nodes.new; K=t.links.new
    tr=N('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.72,.80,.78,1); gl=N('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.015; gl.inputs[0].default_value=(.95,.97,1,1); g=N('ShaderNodeNewGeometry'); dt=N('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; K(g.outputs['Normal'],dt.inputs[0]); K(g.outputs['Incoming'],dt.inputs[1]); ab=N('ShaderNodeMath'); ab.operation='ABSOLUTE'; K(dt.outputs['Value'],ab.inputs[0]); om=N('ShaderNodeMath'); om.operation='SUBTRACT'; om.inputs[0].default_value=1; K(ab.outputs[0],om.inputs[1]); f=N('ShaderNodeMath'); f.operation='POWER'; f.inputs[1].default_value=4.5; K(om.outputs[0],f.inputs[0]); no=N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=.7; no.inputs['Detail'].default_value=1; K(g.outputs['Position'],no.inputs[0]); bu=N('ShaderNodeBump'); bu.inputs['Strength'].default_value=.05; bu.inputs['Distance'].default_value=.05; K(no.outputs[0],bu.inputs['Height']); K(bu.outputs[0],gl.inputs['Normal']); ad=N('ShaderNodeMath'); ad.inputs[1].default_value=.1; K(f.outputs[0],ad.inputs[0]); x=N('ShaderNodeMixShader'); K(ad.outputs[0],x.inputs[0]); K(tr.outputs[0],x.inputs[1]); K(gl.outputs[0],x.inputs[2]); K(x.outputs[0],air.inputs[0] if air else o.inputs[0])
def clear_glass():
    """Clean horticultural glass for a glasshouse: brighter to look through, with a fainter mirror."""
    for m in bpy.data.materials:
        if base(m.name)=='glass' and m.use_nodes:
            for n in m.node_tree.nodes:
                if n.type=='BSDF_TRANSPARENT': n.inputs[0].default_value=(.95,.975,.96,1)
                elif n.type=='BSDF_GLOSSY': n.inputs[0].default_value=(.7,.73,.76,1)
                elif n.type=='MATH' and n.operation=='ADD' and abs(n.inputs[1].default_value-.1)<1e-4: n.inputs[1].default_value=.015
def ground():
    """The land keeps its measured colour; close to the lens it becomes soil, litter and turf with real relief."""
    m=bpy.data.materials['Ground']; t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); N=t.nodes.new; K=t.links.new; g=N('ShaderNodeNewGeometry'); src=b.inputs['Base Color'].links[0].from_socket
    def T(n,size): mp=N('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1/size,)*3; K(g.outputs['Position'],mp.inputs[0]); q=N('ShaderNodeTexImage'); q.image=img(f'{PH}/tex/{n}_diff.jpg'); K(mp.outputs[0],q.inputs[0]); return q.outputs[0]
    a=T('forrest_ground_01',2.6); c=T('dry_ground_01',3.1); e=T('grass_path_2',2.8); n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=.35; n.inputs['Detail'].default_value=6; K(g.outputs['Position'],n.inputs[0])
    def mix(f,p,q): x=N('ShaderNodeMix'); x.data_type='RGBA'; K(f,x.inputs[0]) if hasattr(f,'node') else setattr(x.inputs[0],'default_value',f); K(p,x.inputs[6]); K(q,x.inputs[7]); return x.outputs[2]
    r=N('ShaderNodeMapRange'); K(n.outputs[0],r.inputs[0]); r.inputs[1].default_value=.42; r.inputs[2].default_value=.56; near=mix(r.outputs[0],a,mix(.5,c,e)); near=mix(.35,near,src); cd=N('ShaderNodeCameraData'); d=N('ShaderNodeMapRange'); K(cd.outputs['View Distance'],d.inputs[0]); d.inputs[1].default_value=60; d.inputs[2].default_value=260
    K(mix(d.outputs[0],near,src),b.inputs['Base Color']); bu=N('ShaderNodeBump'); bu.inputs['Strength'].default_value=.8; bu.inputs['Distance'].default_value=.04; K(near,bu.inputs['Height']); K(bu.outputs[0],b.inputs['Normal'])
def dig(model,radius,depth):
    """Lowers the land under a sunken floor, as the real excavation would."""
    o=bpy.data.objects['Black Mountain land (USGS 5 m)']; P=L.P[model]; M=o.matrix_world; I=M.inverted(); n=0
    for v in o.data.vertices:
        p=M@v.co
        if math.hypot(p.x+w.OX-P['x'],p.y+w.OY-P['y'])<radius: v.co=I@(p-Vector((0,0,depth))); n+=1
    o.data.update(); print('dug',model,n,'points'); return []
def hedge_air(mat):
    t=mat.node_tree; air=bpy.data.node_groups['Air']; o=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL'); 
    if o.inputs[0].links and not any(n.type=='GROUP' and n.node_tree==air for n in t.nodes): s=o.inputs[0].links[0].from_socket; n=t.nodes.new('ShaderNodeGroup'); n.node_tree=air; t.links.new(s,n.inputs[0]); t.links.new(n.outputs[0],o.inputs[0])
def gz(x,y):
    """Height of the ground as it is really drawn (pack metres), from a drop test on the land mesh."""
    x,y=np.atleast_1d(x),np.atleast_1d(y); o=bpy.data.objects['Black Mountain land (USGS 5 m)']; M=o.matrix_world; I=M.inverted(); out=np.asarray(w.height(x,y),float).copy(); d=(I.to_3x3()@Vector((0,0,-1))).normalized()
    for i in range(len(x)):
        ok,q,_,_=o.ray_cast(I@Vector((x[i]-w.OX,y[i]-w.OY,out[i]-w.OZ+30)),d)
        if ok: out[i]=(M@q).z+w.OZ
    return out
_floor={}
def floor(model):
    """Everything built in a model that one can stand on, with its surface name."""
    if model not in _floor:
        from mathutils.bvhtree import BVHTree; A,F,N=[],[],[]
        for o in bpy.data.collections['src '+model].objects:
            if o.type!='MESH' or o.name.startswith('Oak'): continue
            k=len(A); M=o.matrix_world; A+=[M@v.co for v in o.data.vertices]; ms=[base(q.material.name) if q.material else '' for q in o.material_slots] or ['']
            for f in o.data.polygons: F.append([k+i for i in f.vertices]); N.append(ms[min(f.material_index,len(ms)-1)])
        _floor[model]=(BVHTree.FromPolygons(A,F),N)
    return _floor[model]
LAWN=('meadow','roof_sod','sedum')
def lawn(model,x,y):
    """Height of a model's own lawn at these points, NaN where there is none or something stands on it."""
    T,N=floor(model); p=L.P[model]; c,s=math.cos(-p['yaw']),math.sin(-p['yaw']); out=np.full(len(x),np.nan)
    for i in range(len(x)):
        dx,dy=x[i]-p['x'],y[i]-p['y']; h=T.ray_cast(Vector((dx*c-dy*s,dx*s+dy*c,30.)),Vector((0,0,-1)))
        if h[0] is not None and h[0].z<1.2 and N[h[2]] in LAWN: out[i]=h[0].z+p['z']
    return out
def stand(x,y):
    """Where a foot rests: the land, or a terrace, lawn or floor up to 1.2 m above it."""
    z=gz(x,y); x,y=np.atleast_1d(x),np.atleast_1d(y)
    for m,p in L.P.items():
        for i in np.nonzero(np.hypot(x-p['x'],y-p['y'])<p['r']*1.5)[0]:
            c,s=math.cos(-p['yaw']),math.sin(-p['yaw']); dx,dy=x[i]-p['x'],y[i]-p['y']; h=floor(m)[0].ray_cast(Vector((dx*c-dy*s,dx*s+dy*c,z[i]-p['z']+1.2)),Vector((0,0,-1)))
            if h[0] is not None: z[i]=max(z[i],h[0].z+p['z'])
    return z
# ---------- plants ----------
def plant(model,pick,coll,scale=1.,dry=0.,tint=None):
    """Brings scanned plants in as the children of one collection, for scattering."""
    f=f'{PH}/models/{model}/{model}.blend'; C=bpy.data.collections.get(coll)
    if not C: C=bpy.data.collections.new(coll); bpy.data.collections['Assets'].children.link(C)
    with bpy.data.libraries.load(f) as (a,b): b.objects=[n for n in a.objects if pick(n)]
    out=[]
    for o in b.objects:
        o.location=(0,0,0); o.rotation_euler=(0,0,0); (o.data.transform(Matrix.Diagonal((*[scale*q for q in o.scale],1))),o.data.update()) if o.type=='MESH' else None; o.scale=(1,1,1); C.objects.link(o); out.append(o)
        for s in o.material_slots:
            m=s.material
            if m and not m.get('ready'):
                m['ready']=1; hedge_air(m); t=m.node_tree; p=next((n for n in t.nodes if n.type=='BSDF_PRINCIPLED'),None)
                if p and p.inputs['Base Color'].links:
                    K=t.links.new; N=t.nodes.new; src=p.inputs['Base Color'].links[0].from_socket; dd=f'{PH}/models/{model}/textures/{model}_dry_diff_1k.jpg'
                    if dry and os.path.exists(dd):
                        q=N('ShaderNodeTexImage'); q.image=img(dd); oi=N('ShaderNodeObjectInfo'); r=N('ShaderNodeMapRange'); K(oi.outputs['Random'],r.inputs[0]); r.inputs[1].default_value=max(0,1-dry-.25); r.inputs[2].default_value=min(1.01,1-dry+.25); x=N('ShaderNodeMix'); x.data_type='RGBA'; K(r.outputs[0],x.inputs[0]); K(src,x.inputs[6]); K(q.outputs[0],x.inputs[7]); src=x.outputs[2]
                    hs=N('ShaderNodeHueSaturation'); oi=N('ShaderNodeObjectInfo'); r=N('ShaderNodeMapRange'); K(oi.outputs['Random'],r.inputs[0]); r.inputs[3].default_value=.75; r.inputs[4].default_value=1.2; K(r.outputs[0],hs.inputs['Value']); hs.inputs['Hue'].default_value=(tint or (.5,1))[0]; hs.inputs['Saturation'].default_value=(tint or (.5,1))[1]; K(src,hs.inputs['Color']); K(hs.outputs[0],p.inputs['Base Color'])
    return out
def _wind_group():
    g=bpy.data.node_groups.get('Meadow in the wind')
    if g: return g
    g=bpy.data.node_groups.new('Meadow in the wind','GeometryNodeTree'); I=g.interface; I.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); I.new_socket('Plants',in_out='INPUT',socket_type='NodeSocketCollection'); I.new_socket('Bend',in_out='INPUT',socket_type='NodeSocketFloat'); I.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry')
    N=g.nodes.new; K=g.links.new; i=N('NodeGroupInput'); o=N('NodeGroupOutput'); ci=N('GeometryNodeCollectionInfo'); ci.inputs['Separate Children'].default_value=True; ci.inputs['Reset Children'].default_value=True; K(i.outputs['Plants'],ci.inputs['Collection']); ip=N('GeometryNodeInstanceOnPoints'); K(i.outputs[0],ip.inputs['Points']); K(ci.outputs[0],ip.inputs['Instance']); ip.inputs['Pick Instance'].default_value=True
    at=lambda n,ty:(lambda q:(setattr(q,'data_type',ty),q.inputs[0].__setattr__('default_value',n),q)[-1])(N('GeometryNodeInputNamedAttribute')); sz=at('size','FLOAT_VECTOR'); tu=at('turn','FLOAT_VECTOR'); K(sz.outputs[0],ip.inputs['Scale']); er=N('FunctionNodeEulerToRotation'); K(tu.outputs[0],er.inputs[0]); K(er.outputs[0],ip.inputs['Rotation'])
    # gusts travel across the field from the west: a slow swell with a quick shiver on top
    ps=N('GeometryNodeInputPosition'); tm=N('GeometryNodeInputSceneTime'); cb=N('ShaderNodeCombineXYZ'); mv=N('ShaderNodeMath'); mv.operation='MULTIPLY'; mv.inputs[1].default_value=-3.2; K(tm.outputs['Seconds'],mv.inputs[0]); K(mv.outputs[0],cb.inputs[0]); ad=N('ShaderNodeVectorMath'); K(ps.outputs[0],ad.inputs[0]); K(cb.outputs[0],ad.inputs[1])
    def noi(sc,amp,off): n=N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=sc; n.inputs['Detail'].default_value=1; K(ad.outputs[0],n.inputs['Vector']); q=N('ShaderNodeMath'); q.operation='MULTIPLY_ADD'; K(n.outputs[0],q.inputs[0]); q.inputs[1].default_value=amp; q.inputs[2].default_value=off; return q.outputs[0]
    s1=noi(.16,1.15,-.38); s2=noi(1.3,.42,-.21); su=N('ShaderNodeMath'); K(s1,su.inputs[0]); K(s2,su.inputs[1]); be=N('ShaderNodeMath'); be.operation='MULTIPLY'; K(su.outputs[0],be.inputs[0]); K(i.outputs['Bend'],be.inputs[1]); s3=noi(1.9,.3,-.15); b2=N('ShaderNodeMath'); b2.operation='MULTIPLY'; K(s3,b2.inputs[0]); K(i.outputs['Bend'],b2.inputs[1]); ce=N('ShaderNodeCombineXYZ'); K(b2.outputs[0],ce.inputs[0]); K(be.outputs[0],ce.inputs[1]); e2=N('FunctionNodeEulerToRotation'); K(ce.outputs[0],e2.inputs[0]); ri=N('GeometryNodeRotateInstances'); K(ip.outputs[0],ri.inputs[0]); K(e2.outputs[0],ri.inputs['Rotation']); ri.inputs['Local Space'].default_value=False; K(ps.outputs[0],ri.inputs['Pivot Point']); K(ri.outputs[0],o.inputs[0]); return g
def scatter(name,coll,xy,size,bend=.35,seed=0,sink=.01,zfix=None):
    R=np.random.default_rng(seed); x,y=xy; z=gz(x,y) if zfix is None else np.broadcast_to(np.asarray(zfix,float),(len(x),)); me=bpy.data.meshes.new(name); me.vertices.add(len(x)); me.vertices.foreach_set('co',np.stack([x-w.OX,y-w.OY,z-w.OZ-sink],1).astype(np.float32).ravel())
    a=me.attributes.new('size','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.stack([size,size,size*R.uniform(.8,1.25,len(x))],1).astype(np.float32).ravel()); a=me.attributes.new('turn','FLOAT_VECTOR','POINT'); v=np.zeros((len(x),3),np.float32); v[:,2]=R.uniform(0,6.283,len(x)); v[:,:2]=R.normal(0,.07,(len(x),2)); a.data.foreach_set('vector',v.ravel())
    o=bpy.data.objects.new(name,me); bpy.data.collections['Plants'].objects.link(o); m=o.modifiers.new('Meadow','NODES'); g=_wind_group(); m.node_group=g; ids={q.name:q.identifier for q in g.interface.items_tree if q.in_out=='INPUT'}; getattr(m.properties.inputs,ids['Plants']).value=bpy.data.collections[coll]; getattr(m.properties.inputs,ids['Bend']).value=bend; return o
def free(x,y,margin=0.):
    """True where nothing built stands: a drop test from above on every building nearby."""
    ok=np.ones(len(x),bool)
    for p in L.P.values():
        d=np.hypot(x-p['x'],y-p['y']); I=np.nonzero(d<p['r']*1.5)[0]
        if not len(I): continue
        T=L._tree(p['model']); c,s=math.cos(-p['yaw']),math.sin(-p['yaw'])
        for i in I:
            for ox,oy in ((0,0),) if not margin else ((0,0),(margin,0),(-margin,0),(0,margin),(0,-margin)):
                dx,dy=x[i]+ox-p['x'],y[i]+oy-p['y']; 
                if T.ray_cast((dx*c-dy*s,dx*s+dy*c,30.),(0,0,-1.))[0] is not None: ok[i]=False; break
    return ok
def meadow_kit():
    if bpy.data.collections.get('kit tall'): return
    g1=lambda *k:(lambda n:n.endswith('LOD1') and 'geonodes' not in n and any(q in n for q in k)); 
    plant('grass_medium_01',g1('large_a','large_b','large_c','medium_a','medium_b','tall','small_a'),'kit tall',1.9,dry=.55,tint=(.49,.9)); plant('grass_medium_02',lambda n:n[-2:] in('_c','_d','_e','_f') ,'kit tall',1.6,dry=.55,tint=(.49,.9))
    plant('grass_medium_02',lambda n:n[-2:] in('_a','_b','_c'),'kit turf',1.,dry=.3); plant('weed_plant_02',lambda n:n.endswith('LOD1'),'kit turf',1.); plant('celandine_01',lambda n:n.endswith('LOD1') and 'geonodes' not in n,'kit turf',.8,tint=(.5,.8))
    plant('grass_medium_02',lambda n:n[-2:] in('_a','_b'),'kit lawn',.85,tint=(.515,1.15)); plant('dandelion_01',lambda n:n.endswith('e_LOD1'),'kit lawn',.5)
    plant('flower_ursinia',lambda n:n.endswith('LOD1'),'kit flowers',1.5); plant('flower_gazania',lambda n:n.endswith('LOD0'),'kit flowers',1.5); plant('dandelion_01',lambda n:n.endswith('LOD1'),'kit flowers',1.6); plant('shrub_04',lambda n:n.endswith('LOD1'),'kit flowers',1.6)
    plant('wild_rooibos_bush',lambda n:n.endswith('LOD1'),'kit shrubs',1.5); plant('shrub_02',lambda n:n.endswith('LOD1'),'kit shrubs',.9); plant('searsia_lucida',lambda n:n.endswith('LOD2'),'kit shrubs',.8)
def noise2(x,y,s,seed):
    R=np.random.default_rng(seed); G=R.random((64,64)); u=(x/s)%63; v=(y/s)%63; i=u.astype(int); j=v.astype(int); f=u-i; h=v-j; f=f*f*(3-2*f); h=h*h*(3-2*h); return (G[i,j]*(1-f)+G[i+1,j]*f)*(1-h)+(G[i,j+1]*(1-f)+G[i+1,j+1]*f)*h
def meadow(eye,look,reach=70,dens=1.,green=.5,paths=(),mown=None,only=None):
    """Mixed meadow in the lens's view: dense and detailed close by, thinning with distance; trodden along the walkers' paths."""
    meadow_kit(); R=np.random.default_rng(7); e=np.array(eye[:2]); d=np.array(look[:2])-e; th=math.atan2(d[1],d[0]); tot=0
    def field(n,near,far,power,half=.85): r=near+(far-near)*R.random(n)**power; a=th+R.uniform(-half,half,n); return e[0]+r*np.cos(a),e[1]+r*np.sin(a),r
    def keep(x,y,extra): 
        k=extra.copy(); 
        for p in paths:
            p=np.array(p)[:,:2]
            for a,b in zip(p[:-1],p[1:]): v=b-a; t=np.clip(((x-a[0])*v[0]+(y-a[1])*v[1])/(v@v+1e-9),0,1); k&=np.hypot(x-a[0]-t*v[0],y-a[1]-t*v[1])>.38+.25*noise2(x,y,.8,3)
        i=np.nonzero(k)[0]; k[i]=free(x[i],y[i]); return k
    for nm,coll,n,near,far,pw,sz,thr,bend in (('Meadow turf','kit turf',95000,.6,reach*.55,1.5,(.8,1.5),0,.25),('Meadow tall grass','kit tall',60000,1.2,reach,1.25,(.7,1.45),.36,.42),('Meadow flowers','kit flowers',3000,1.2,reach*.6,1.3,(.8,1.4),.5,.4),('Meadow shrubs','kit shrubs',170,9,reach*1.3,1.,(.7,1.5),.55,.12)):
        x,y,r=field(int(n*dens),near,far,pw); q=noise2(x,y,5.5,11)*.65+noise2(x,y,1.7,12)*.35; k=keep(x,y,q>thr*R.uniform(.7,1.3,len(x)) if thr else np.ones(len(x),bool)); x,y,q=x[k],y[k],q[k]
        if len(x): scatter(nm,coll,(x,y),R.uniform(*sz,len(x))*(.6+.8*q),bend,seed=len(nm)); tot+=len(x)
        if only and len(bpy.data.collections['Plants'].objects): pass
    if mown:
        # a mown lawn: short dense turf standing on the model's own lawn
        x,y,r=field(int(120000*dens),.6,38,1.25); z=lawn(mown,x,y); k=~np.isnan(z); x,y,z=x[k],y[k],z[k]
        scatter('Mown lawn','kit lawn',(x,y),R.uniform(.8,1.3,len(x)),.15,seed=5,zfix=z); tot+=len(x)
    return tot
def border(model,segs,per_m=26,width=.55):
    """A planted bed along a wall: segs are (x0,y0,x1,y1) in the building's own metres."""
    meadow_kit(); R=np.random.default_rng(3); P=L.P[model]; c,s=math.cos(P['yaw']),math.sin(P['yaw']); X=[]
    for a,b,d,e in segs: n=int(math.hypot(d-a,e-b)*per_m); t=R.random(n); X.append(np.stack([a+(d-a)*t,b+(e-b)*t-R.random(n)*width],1))
    q=np.concatenate(X); x=P['x']+q[:,0]*c-q[:,1]*s; y=P['y']+q[:,0]*s+q[:,1]*c; z=stand(x,y); u=R.random(len(x))
    for nm,k,m,sz in (('Border grass','kit tall',u<.55,(.8,1.3)),('Border flowers','kit flowers',(u>=.55)&(u<.97),(1.,1.7)),('Border shrubs','kit shrubs',u>=.97,(.4,.6))): scatter(nm,k,(x[m],y[m]),R.uniform(*sz,m.sum()),.3,seed=len(nm),zfix=z[m])
def _swap(name,new):
    C=bpy.data.collections[name]; old=list(C.objects); bb=np.array(old[0].bound_box); lo,hi=bb.min(0)*np.array(old[0].scale),bb.max(0)*np.array(old[0].scale)
    for o in old: C.objects.unlink(o)
    for o in new:
        b_=np.array(o.bound_box); a,b=b_.min(0),b_.max(0); a[2]=max(a[2],0); s=(hi-lo)/(b-a); me=o.data; co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=(co.reshape(-1,3)-a)*s+lo; me.vertices.foreach_set('co',co.astype(np.float32).ravel()); me.update(); o.scale=(1,1,1); C.objects.link(o)
    return old,(lo,hi)
def no_stand_ins(model):
    """Takes away the flat placeholder leaves a model was built with, so only scanned plants are seen."""
    for o in bpy.data.collections['src '+model].objects:
        if o.type=='MESH' and o.name.split('.')[0] in('sage','meadow','lavender'): o.hide_render=True; print('hidden',model,o.name)
def beds(model,n,surface=('soil',),r=None):
    """Fills a model's own planting beds: points are kept only where its surface is soil."""
    meadow_kit(); R=np.random.default_rng(9); P=L.P[model]; T,N=floor(model); r=r or P['r']; a=R.uniform(0,6.283,n); q=r*np.sqrt(R.random(n)); X,Y=q*np.cos(a),q*np.sin(a); Z=np.full(n,np.nan)
    for i in range(n):
        h=T.ray_cast(Vector((X[i],Y[i],30.)),Vector((0,0,-1)))
        if h[0] is not None and h[0].z<1.5 and N[h[2]] in surface: Z[i]=h[0].z+P['z']
    k=~np.isnan(Z); c,s=math.cos(P['yaw']),math.sin(P['yaw']); x=(P['x']+X*c-Y*s)[k]; y=(P['y']+X*s+Y*c)[k]; z=Z[k]; u=R.random(len(x)); print('beds',model,len(x))
    for nm,kk,m,sz in (('Bed grass','kit tall',u<.58,(.8,1.6)),('Bed turf','kit turf',(u>=.58)&(u<.82),(1.,1.6)),('Bed flowers','kit flowers',(u>=.82)&(u<.985),(1.,1.7)),('Bed shrubs','kit shrubs',u>=.985,(.3,.55))): scatter(nm,kk,(x[m],y[m]),R.uniform(*sz,m.sum()),.35,seed=len(nm),zfix=z[m])
def crops(model,surface='timber',top=(.8,1.),pitch=.21):
    """Rows of young plants on a glasshouse's own benches: each bench block grows one kind, planted on a grid."""
    plant('celandine_01',lambda n:n.endswith('LOD1') and 'geonodes' not in n,'kit crop a',1.5,tint=(.5,1.1)); plant('fern_02',lambda n:n.endswith('LOD1') or n[-2:] in('_a','_b','_c'),'kit crop b',.8,tint=(.5,1.1)); plant('weed_plant_02',lambda n:n.endswith('LOD1'),'kit crop c',1.7,tint=(.51,1.15)); plant('shrub_04',lambda n:n.endswith('LOD1'),'kit crop d',1.5,tint=(.5,1.1))
    for k in 'abcd': print('crop',k,[(o.name,tuple(round(v,2) for v in o.dimensions)) for o in bpy.data.collections['kit crop '+k].objects][:4])
    R=np.random.default_rng(21); P=L.P[model]; T,N=floor(model); r=P['r']; g=np.arange(-r,r,pitch); X,Y=[q.ravel() for q in np.meshgrid(g,g)]; X=X+R.normal(0,.03,len(X)); Y=Y+R.normal(0,.03,len(Y)); Z=np.full(len(X),np.nan)
    for i in range(len(X)):
        h=T.ray_cast(Vector((X[i],Y[i],1.6)),Vector((0,0,-1)))
        if h[0] is not None and top[0]<h[0].z<top[1] and N[h[2]]==surface: Z[i]=h[0].z+P['z']
    k=~np.isnan(Z); c,s=math.cos(P['yaw']),math.sin(P['yaw']); x=(P['x']+X*c-Y*s)[k]; y=(P['y']+X*s+Y*c)[k]; z=Z[k]; kind=((np.floor(X/2.5)*3+np.floor(Y/3.2)*5).astype(int)%4)[k]; print('crops',model,len(x),np.bincount(kind,minlength=4))
    for i,kk in enumerate('abcd'): m=kind==i; scatter('Crop '+kk,'kit crop '+kk,(x[m],y[m]),R.uniform(1.3,2.1,m.sum())*(1.3 if kk=='c' else 1),.08,seed=i,sink=.0,zfix=z[m])
def garden(model,eye,look,n=90000,reach=34,off=()):
    """A living garden on a model's own lawn: drifts of tall grass and flowers, and a planted bed at the foot of its walls."""
    meadow_kit(); R=np.random.default_rng(12); T,_=floor(model); P=L.P[model]; e=np.array(eye[:2]); d=np.array(look[:2])-e; th=math.atan2(d[1],d[0]); r=.9+reach*R.random(n)**1.15; a=th+R.uniform(-.8,.8,n); x,y=e[0]+r*np.cos(a),e[1]+r*np.sin(a); z=lawn(model,x,y); k=~np.isnan(z); x,y,z,r=x[k],y[k],z[k],r[k]
    for q in off:
        q=np.asarray(q,float); u=np.linspace(0,1,24)[:,None]; w_=q[0]+(q[-1]-q[0])*u; k=np.min(np.hypot(x[:,None]-w_[:,0],y[:,None]-w_[:,1]),1)>.9; x,y,z,r=x[k],y[k],z[k],r[k]
    c,s=math.cos(-P['yaw']),math.sin(-P['yaw']); wall=np.zeros(len(x),bool)
    for i in range(len(x)):
        dx,dy=x[i]-P['x'],y[i]-P['y']; lx,ly=dx*c-dy*s,dx*s+dy*c; v=Vector((-lx,-ly,0)).normalized(); h=T.ray_cast(Vector((lx,ly,z[i]-P['z']+1.)),v,1.15); wall[i]=h[0] is not None
    N=noise2(x,y,3.2,4); u=R.random(len(x)); drift=(N>.6)|wall; print('garden',model,len(x),'drift',int(drift.sum()),'wall bed',int(wall.sum()))
    for nm,kk,m,sz in (('Garden turf','kit turf',(~drift)&(u<.5),(.55,.95)),('Garden lawn','kit lawn',(~drift)&(u>=.5),(1.,1.6)),('Garden grass','kit tall',drift&(u<.5)&(r>2.2),(.55,.95)),('Garden flowers','kit flowers',drift&(u>=.5)&(u<.6),(.7,1.15)),('Garden green','kit turf',drift&(u>=.6)&(u<.985),(.9,1.5)),('Garden shrubs','kit shrubs',wall&(u>=.985),(.4,.7))): scatter(nm,kk,(x[m],y[m]),R.uniform(*sz,m.sum()),.3,seed=len(nm),zfix=z[m])
    return []
def trees():
    """Swaps the drawn trees and shrubs for scanned ones, each stretched to the measured crown's own width and height."""
    pk=lambda m,*n,**k:plant(m,lambda q:q in n,k.pop('to'),1.,**k); T=(.49,.8)
    old,(lo,hi)=_swap('Oak',pk('jacaranda_tree','jacaranda_tree_LOD1',to='kit oak',tint=T)+pk('island_tree_02','island_tree_02_LOD1',to='kit oak',tint=T)); bd={o.data for o in old}
    _swap('Riparian',pk('tree_small_02','tree_small_02_LOD1',to='kit riparian',tint=(.49,.85)))
    _swap('Shrub',pk('searsia_lucida','searsia_lucida_c_LOD2','searsia_lucida_e_LOD2',to='kit scrub',tint=(.49,.7))+pk('shrub_02','shrub_02_a_LOD1','shrub_02_b_LOD1',to='kit scrub',tint=(.49,.8)))
    big=bpy.data.collections['Oak'].objects[0].data; n=0
    for o in bpy.data.objects:
        if o.name.startswith('Oak in model'): m=np.array(o.bound_box); h=np.ptp(m,axis=0); o.data=big; o.scale=(o.scale[0]*1.4,o.scale[1]*1.4,o.scale[2]); n+=1
    print('trees inside the models replaced:',n)
def lamps(pts,power=60,color=(1,.72,.42),size=.5):
    """Warm lamps already implied by the fittings, for rooms the sky alone cannot light."""
    for i,q in enumerate(pts): la=bpy.data.lights.new(f'Lamp {i}','POINT'); la.energy=power; la.color=color; la.shadow_soft_size=size; o=bpy.data.objects.new(f'Lamp {i}',la); o.location=w.W(*q); o.visible_camera=False; o.visible_glossy=False; bpy.data.collections['Cameras'].objects.link(o)
# ---------- sky ----------
def sky(name,compass,strength=1.,sun=1.,ev=0.,haze=8000,air=(.42,.52,.66),glow=(1.,.78,.52),size=.6,lens=1.):
    """A photographed sky lights the scene. Its sun is lifted out of the picture into a lamp in the same place, for clean shadows."""
    p=f'{PH}/hdri/{name}.hdr'; a=cv2.imread(p,cv2.IMREAD_UNCHANGED)[...,::-1].astype(np.float32); H,W=a.shape[:2]; lum=a.mean(2); s=cv2.GaussianBlur(lum,(0,0),6); v,u=np.unravel_index(s[:H//2+40].argmax(),(H//2+40,W)); elev=90-(v+.5)/H*180; az=(u+.5)/W*360-180
    cap=max(12.,float(np.percentile(lum[:H//2],99.5))*1.5); vv=np.sin((np.arange(H)+.5)/H*np.pi)[:,None,None]; dw=(2*np.pi/W)*(np.pi/H)*vv; k=np.minimum(1,cap/np.maximum(lum,1e-6))[...,None]; E=((a-a*k)*dw).sum((0,1)); q=f'/tmp/x/{name}-nosun.hdr'
    if not os.path.exists(q): cv2.imwrite(q,(a*k)[...,::-1])
    sc=bpy.context.scene; wo=bpy.data.worlds.new('Photographed sky'); sc.world=wo; wo.use_nodes=True; t=wo.node_tree; bg=next(n for n in t.nodes if n.type=='BACKGROUND'); N=t.nodes.new; K=t.links.new; tc=N('ShaderNodeTexCoord'); mp=N('ShaderNodeMapping'); en=N('ShaderNodeTexEnvironment'); en.image=bpy.data.images.load(q); K(tc.outputs['Generated'],mp.inputs[0]); K(mp.outputs[0],en.inputs[0]); K(en.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=strength
    if lens<1: lp=N('ShaderNodeLightPath'); mx=N('ShaderNodeMix'); mx.data_type='FLOAT'; mx.inputs[2].default_value=strength; mx.inputs[3].default_value=strength*lens; K(lp.outputs['Is Camera Ray'],mx.inputs[0]); K(mx.outputs[0],bg.inputs[1])   # a graduated filter: the sky is held back for the lens only
    # Blender: picture centre looks to +X... longitude grows clockwise seen from above
    want=math.radians(90-compass); have=math.radians(-az); mp.inputs['Rotation'].default_value=(0,0,have-want)
    e=math.radians(max(elev,1)); d=(math.cos(want)*math.cos(e),math.sin(want)*math.cos(e),math.sin(e)); la=bpy.data.lights.new('Sun','SUN'); o=bpy.data.objects.new('Sun',la); bpy.data.collections['Cameras'].objects.link(o); o.rotation_mode='QUATERNION'; o.rotation_quaternion=Vector(d).to_track_quat('Z','Y'); top=float(E.max()); la.energy=max(top,.4)*sun*strength; la.color=tuple(float(x/top) for x in E) if top>1e-3 else (1,.85,.7); la.angle=math.radians(size)
    sc.view_settings.exposure=ev; n=bpy.data.node_groups['Air'].nodes; n['Density'].outputs[0].default_value=1/haze
    for i in range(3): n['SunDir'].inputs[i].default_value=d[i]
    m=[q for q in n['AirColour'].inputs if q.enabled]; m[1].default_value=(*air,1); m[2].default_value=(*glow,1); print('sky',name,'sun at',round(elev,1),'deg, lamp',round(la.energy,2),[round(c,2) for c in la.color],'mean sky',round(float((lum*k[...,0])[:H//2].mean()),2)); return elev
# ---------- people ----------
_clip={}; _who={}; FPS=24
def qm(a,b): a0,a1,a2,a3=np.moveaxis(a,-1,0); b0,b1,b2,b3=np.moveaxis(b,-1,0); return np.stack([a0*b0-a1*b1-a2*b2-a3*b3,a0*b1+a1*b0+a2*b3-a3*b2,a0*b2-a1*b3+a2*b0+a3*b1,a0*b3+a1*b2-a2*b1+a3*b0],-1)
def qc(a): return a*np.array([1,-1,-1,-1])
def retarget(rig,bones,Q):
    """Absolute bone angles of a clip -> this body's own local angles."""
    ix={b:j for j,b in enumerate(bones)}; out=np.zeros_like(Q); out[...,0]=1; rest={b.name:np.array(b.matrix_local.to_quaternion()) for b in rig.data.bones}
    for b in rig.data.bones:
        if b.name not in ix: continue
        j=ix[b.name]; pa=b.parent
        base_=rest[b.name][None] if pa is None or pa.name not in ix else qm(Q[:,ix[pa.name]],qm(qc(rest[pa.name]),rest[b.name])[None])
        out[:,j]=qm(qc(base_),Q[:,j])
        f=np.cumprod(np.r_[1,np.where((out[1:,j]*out[:-1,j]).sum(-1)<0,-1,1)]); out[:,j]*=f[:,None]
    return out
def clip(name):
    """One motion-capture clip as numbers: every bone's own movement, and how far the body really travels."""
    if name in _clip: return _clip[name]
    f=glob.glob(f'{RB}/Animations/*/{name}.max.fbx')[0]; B=set(bpy.data.objects); A=set(bpy.data.actions); sc=bpy.context.scene; keep=(sc.render.fps,sc.frame_start,sc.frame_end); bpy.ops.import_scene.fbx(filepath=f); new=[o for o in bpy.data.objects if o not in B]; r=next(o for o in new if o.type=='ARMATURE'); a=next(a for a in bpy.data.actions if a not in A and a.name.startswith('Bip01') and 'Footsteps' not in a.name); s,e=map(int,a.frame_range); bones=[b.name for b in r.pose.bones]; Lr=np.zeros((e-s+1,len(bones),7),np.float32); O=np.zeros((e-s+1,7),np.float32)
    for i in range(s,e+1):
        sc.frame_set(i)
        for j,b in enumerate(r.pose.bones): Lr[i-s,j,3:]=b.matrix.to_quaternion()   # absolute angles: a clip's own rest pose is only its first frame
        l,q,_=r.matrix_world.decompose(); O[i-s]=(*l,*q)
    for q in (Lr[...,3:],O[...,None,3:]):
        for i in range(1,len(q)): flip=(q[i]*q[i-1]).sum(-1)<0; q[i][flip]*=-1
    for o in new: bpy.data.objects.remove(o)
    for x in [x for x in bpy.data.actions if x not in A]: bpy.data.actions.remove(x)
    sc.render.fps,sc.frame_start,sc.frame_end=keep; _clip[name]=dict(bones=bones,pose=Lr,root=O,n=e-s,stride=float(np.hypot(*(O[-1,:2]-O[0,:2])))); return _clip[name]
def who(name):
    if name in _who: return _who[name]
    d=f'{RB}/Avatars/Adults/{name}'; B=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=f'{d}/Export/{name}.fbx'); new=[o for o in bpy.data.objects if o not in B]; r=next(o for o in new if o.type=='ARMATURE'); s=next(o for o in new if o.type=='MESH'); r.animation_data_clear()
    for o in new:
        for u in list(o.users_collection): u.objects.unlink(o)
        if o in(r,s): bpy.data.collections['Assets'].objects.link(o)
        else: bpy.data.objects.remove(o)
    for sl in s.material_slots:
        part=next(k for k in('body','head','opacity') if k in base(sl.material.name)); T=lambda k:next(iter(glob.glob(f'{d}/Textures/*_{part}_{k}.tga')),None); m=bpy.data.materials.new(f'{name} {part}'); m.use_nodes=True; t=m.node_tree; b=next(n for n in t.nodes if n.type=='BSDF_PRINCIPLED'); N=t.nodes.new; K=t.links.new; c=N('ShaderNodeTexImage'); c.image=img(T('color')); K(c.outputs[0],b.inputs['Base Color']); b.inputs['Specular IOR Level'].default_value=.4
        if part=='opacity': K(c.outputs[1],b.inputs['Alpha']); b.inputs['Roughness'].default_value=.45
        if T('normal'): q=N('ShaderNodeTexImage'); q.image=img(T('normal'),True); nm=N('ShaderNodeNormalMap'); nm.inputs[0].default_value=1.; K(q.outputs[0],nm.inputs[1]); K(nm.outputs[0],b.inputs['Normal'])
        if T('specular'): q=N('ShaderNodeTexImage'); q.image=img(T('specular'),True); r2=N('ShaderNodeMapRange'); K(q.outputs[0],r2.inputs[0]); r2.inputs[2].default_value=.6; r2.inputs[3].default_value=.82; r2.inputs[4].default_value=.42; K(r2.outputs[0],b.inputs['Roughness'])
        if part=='head': b.inputs['Subsurface Weight'].default_value=.12; b.inputs['Subsurface Radius'].default_value=(1,.35,.2); b.inputs['Subsurface Scale'].default_value=.012
        if part=='body': b.inputs['Sheen Weight'].default_value=.15
        hedge_air(m); sl.material=m
    for p in s.data.polygons: p.use_smooth=True
    _who[name]=(r,s); return _who[name]
CAST=[]
NF=[120]
def person(name,act,path,phase=0.,pause=0.,frames=None,z=None,yaw=None,T0=None):
    """act 'walk...' follows path (list of points) at the capture's own speed, so no foot can slide. Anything else plays on the spot, facing yaw (degrees, pack frame)."""
    frames=frames or NF[0]; T0=L.T0 if T0 is None else T0; sex=name[0].lower(); r0,s0=who(name); c=clip(f'{sex}_{act}'); h=bpy.data.objects.new(f'{name} {act} {len(CAST)}',None); C=bpy.data.collections['People']; C.objects.link(h); r=r0.copy(); r.data=r0.data; C.objects.link(r); r.parent=h; r.matrix_parent_inverse=Matrix(); s=s0.copy(); C.objects.link(s); s.parent=r
    for m in s.modifiers:
        if m.type=='ARMATURE': m.object=r
    walk=act.startswith('walk'); F=np.arange(frames+2); t=(F/FPS*30+phase*c['n']); cyc=np.floor(t/c['n']); u=t-cyc*c['n']; i=np.minimum(u.astype(int),c['n']-1); f=(u-i)[:,None,None].astype(np.float32); P=c['pose'][i]*(1-f)+c['pose'][i+1]*f; O=c['root'][i]*(1-f[...,0])+c['root'][i+1]*f[...,0]; travel=cyc*c['stride']+np.abs(O[:,1]-c['root'][0,1]); travel-=travel[0]
    P[...,3:]/=np.linalg.norm(P[...,3:],axis=-1,keepdims=True); O[:,3:]/=np.linalg.norm(O[:,3:],axis=-1,keepdims=True)
    P[...,3:]=retarget(r,c['bones'],P[...,3:]); q=np.array([p[:2] for p in path],float)
    if walk:
        v=q[-1]-q[-2]; q=np.vstack([q,q[-1]+v/np.linalg.norm(v)*4])   # room to finish the step past the last mark
        # round the corners, then walk by arc length
        for _ in range(3): q=np.concatenate([[q[0]],np.stack([.75*q[:-1]+.25*q[1:],.25*q[:-1]+.75*q[1:]],1).reshape(-1,2),[q[-1]]]) if len(q)>2 else q
        seg=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]; assert travel[-1]<=seg[-1]+.01,f'{name}: path is {seg[-1]:.1f} m, the walk covers {travel[-1]:.1f} m'; X=np.interp(travel,seg,q[:,0]); Y=np.interp(travel,seg,q[:,1]); A=np.unwrap(np.arctan2(np.interp(travel+.35,seg,q[:,1])-np.interp(travel-.35,seg,q[:,1]),np.interp(travel+.35,seg,q[:,0])-np.interp(travel-.35,seg,q[:,0])))+math.pi/2; O[:,1]=c['root'][0,1]
    else: X=np.full(len(F),q[0,0]); Y=np.full(len(F),q[0,1]); A=np.full(len(F),math.radians((yaw or 0)+90))
    Z=stand(X,Y) if z is None else np.full(len(F),z); fr=(T0+F).astype(np.float32)
    def put(ob,act_,path_,vals,interp=1):
        for k in range(vals.shape[1]): fc=act_.fcurve_ensure_for_datablock(ob,path_,index=k); fc.keyframe_points.add(len(fr)); co=np.empty(len(fr)*2,np.float32); co[::2]=fr; co[1::2]=vals[:,k]; fc.keyframe_points.foreach_set('co',co); fc.keyframe_points.foreach_set('interpolation',np.full(len(fr),interp,np.int32)); fc.update()
    a=bpy.data.actions.new(h.name+' path'); h.animation_data_create().action=a; put(h,a,'location',np.stack([X-w.OX,Y-w.OY,Z-w.OZ],1)); put(h,a,'rotation_euler',np.stack([0*A,0*A,A],1)); a=bpy.data.actions.new(h.name+' body'); r.animation_data_create().action=a; r.rotation_mode='QUATERNION'; put(r,a,'location',O[:,:3]); put(r,a,'rotation_quaternion',O[:,3:])
    names=set(b.name for b in r.pose.bones)
    for j,b in enumerate(c['bones']):
        if b in names: r.pose.bones[b].rotation_mode='QUATERNION'; put(r,a,f'pose.bones["{b}"].location',P[:,j,:3]); put(r,a,f'pose.bones["{b}"].rotation_quaternion',P[:,j,3:])
    CAST.append(dict(name=h.name,rig=r,xy=np.stack([X,Y],1),walk=walk,T0=T0,path=path,z=z)); return h
def check_cast():
    """Refuses a shot where anyone walks into a wall, into someone else, stands still while moving, or slides."""
    bad=[]; sc=bpy.context.scene
    for a in CAST:
        for p in L.P.values():
            if np.hypot(a['xy'][:,0]-p['x'],a['xy'][:,1]-p['y']).min()>p['r']*1.5: continue
            T=L._tree(p['model']); c,s=math.cos(-p['yaw']),math.sin(-p['yaw'])
            for k in range(0,len(a['xy']),6):
                dx,dy=a['xy'][k]-(p['x'],p['y']); z=float(stand(*a['xy'][k])[0])-p['z']; o=Vector((dx*c-dy*s,dx*s+dy*c,max(z,0)+1.1)); hit=T.find_nearest(o,.32)
                if hit[0] is not None: bad.append((a['name'],'touches',p['model'],'at frame',k)); break
        for b in CAST:
            if a is not b and a['name']<b['name'] and a['T0']==b['T0']:
                n=min(len(a['xy']),len(b['xy'])); d=np.hypot(*(a['xy'][:n]-b['xy'][:n]).T).min()
                if d<.55: bad.append((a['name'],'meets',b['name'],round(float(d),2)))
        for k in range(0,len(a['xy']),12):
            sc.frame_set(a['T0']+k); M=a['rig'].matrix_world; h={n:M@a['rig'].pose.bones['Bip01 '+n].head for n in('Head','Pelvis','L Foot','R Foot','L Hand','R Hand','L UpperArm','R UpperArm')}; v=h['Head']-h['Pelvis']; lean=math.degrees(math.atan2(math.hypot(v.x,v.y),v.z)); arm=max(math.degrees((h[q+' Hand']-h[q+' UpperArm']).angle(Vector((0,0,-1)))) for q in 'LR'); low=min(h['L Foot'].z,h['R Foot'].z)-float(stand(*a['xy'][k])[0])+w.OZ if not a.get('z') else 0
            a['lean']=max(a.get('lean',0),lean)
            if lean>14: bad.append((a['name'],'leans',round(lean),'deg')); break
            if a['walk'] and arm>50: bad.append((a['name'],'arms out',round(arm))); break
            if not -.05<low<.3: bad.append((a['name'],'feet off the ground',round(low,2))); break
        if a['walk']:
            G=[]
            for k in range(0,40,2): sc.frame_set(a['T0']+k); M=a['rig'].matrix_world; G.append([M@a['rig'].pose.bones[f'Bip01 {q} Foot'].head for q in 'LR'])
            G=np.array(G); v=np.hypot(*(np.diff(G,axis=0)[...,:2]).transpose(2,0,1)); low=v.min(1); swing=np.ptp(G[:,0,:2]-G[:,1,:2],axis=0).max(); a['slip']=float(np.median(low))*12
            if np.median(low)>.045: bad.append((a['name'],'slides',round(a['slip'],2),'m/s'))
            if swing<.5: bad.append((a['name'],'legs do not move'))
    return bad
