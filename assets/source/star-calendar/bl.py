"""numpy geometry to Blender objects, and the shared material library (Cycles look; glTF export reads the same slots)."""
import bpy,os,numpy as np
TEX=os.environ['TEX'];CARVED=os.environ['CARVE'];FL=os.environ.get('FLTEX','')
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def img(p,data=False):
    im=bpy.data.images.load(p,check_existing=True)
    if data: im.colorspace_settings.name='Non-Color'
    return im
def pbr(n,r='2k'): d=f'{TEX}/{n}';return f'{d}/Diffuse_{r}.jpg',f'{d}/nor_gl_{r}.jpg',f'{d}/arm_{r}.jpg'
STONE=dict(ashlar=('large_sandstone_blocks_01',(1.12,1.08,.98)),rubble=('white_sandstone_bricks',(1.12,1.07,.98)),stucco=('worn_mossy_plasterwall',(1.22,1.17,1.06)),plaster=('worn_mossy_plasterwall',(1.3,1.24,1.1)),red=('red_plaster_weathered',(1.0,.86,.8)),pave=('seaworn_stone_tiles',(1.1,1.06,.97)),sacbe=('cobblestone_large_01',(1.15,1.12,1.05)),cave=('marble_cliff_01',(.62,.68,.68)),bark=('bark_brown_02',(.95,.95,.9)),palmbark=('palm_bark',(1.3,1.25,1.15)),soil=('forest_leaves_03',(1,.95,.9)))
FLAT=dict(wood=((.17,.10,.055),.75,0),clay=((.42,.20,.11),.7,0),jade=((.05,.30,.19),.25,0),gold=((.75,.50,.18),.32,1),leaf=((.10,.24,.05),.55,0),maize=((.80,.58,.16),.5,0),paper=((.80,.71,.52),.85,0),dark=((.01,.01,.01),1,0),mirror=((.62,.60,.55),.12,1),glow=((.25,.95,.8),.4,0),thatch=((.36,.29,.17),.95,0),palmleaf=((.11,.24,.05),.5,0))
def material(name):
    m=bpy.data.materials.get(name)
    if m: return m
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;N=t.nodes;L=t.links;b=N['Principled BSDF']
    def node(k,**kw):
        n=N.new(k)
        for a,v in kw.items(): setattr(n,a,v)
        return n
    def mix(a,c,f,mode='MIX'):
        q=node('ShaderNodeMix',data_type='RGBA',blend_type=mode,clamp_result=False)
        for s,v in((q.inputs[6],a),(q.inputs[7],c),(q.inputs[0],f)):
            if hasattr(v,'node'): L.new(v,s)
            else: s.default_value=v
        return q.outputs[2]
    def math_(op,a,c=0.,d=0.):
        q=node('ShaderNodeMath',operation=op)
        for s,v in zip(q.inputs,(a,c,d)):
            if hasattr(v,'node'): L.new(v,s)
            else: s.default_value=v
        return q.outputs[0]
    def noise(scale,detail=6,co=None):
        q=node('ShaderNodeTexNoise');q.inputs['Scale'].default_value=scale;q.inputs['Detail'].default_value=detail
        g=co or node('ShaderNodeNewGeometry').outputs['Position'];L.new(g,q.inputs['Vector']);return q.outputs[0]
    def moss(col,rough,amt=1.0):
        g=node('ShaderNodeNewGeometry');s=node('ShaderNodeSeparateXYZ');L.new(g.outputs['Normal'],s.inputs[0]);n1=noise(.35);n2=noise(3.1,8)
        k=math_('ADD',math_('MULTIPLY',s.outputs[2],.34),math_('ADD',math_('MULTIPLY',n1,.9),math_('MULTIPLY',n2,.55)));k=math_('MULTIPLY',math_('SMOOTHSTEP' if False else 'SUBTRACT',k,.93),3.0*amt);k=node('ShaderNodeClamp').outputs[0] if False else math_('MINIMUM',math_('MAXIMUM',k,0),.82*min(1,amt))
        streak=node('ShaderNodeMapping');streak.inputs['Scale'].default_value=(1.6,1.6,.12);L.new(g.outputs['Position'],streak.inputs[0]);st=noise(1.0,5,streak.outputs[0]);dk=math_('MULTIPLY',math_('MAXIMUM',math_('SUBTRACT',st,.52),0),2.4)
        c=mix(col,(.10,.095,.085,1),math_('MINIMUM',dk,.62));mc=mix((.055,.085,.018,1),(.17,.20,.05,1),noise(9,4));return mix(c,mc,k),k
    if name in STONE or name=='carved':
        if name=='carved': d,n,a=[f'{CARVED}/carved_{q}.jpg' for q in('color','normal','arm')];tint=(1.0,.97,.9)
        else: q,tint=STONE[name];d,n,a=pbr(q)
        di=node('ShaderNodeTexImage',image=img(d));ni=node('ShaderNodeTexImage',image=img(n,True));ai=node('ShaderNodeTexImage',image=img(a,True));sp=node('ShaderNodeSeparateColor');L.new(ai.outputs[0],sp.inputs[0])
        if os.environ.get('SIMPLE'): L.new(di.outputs[0],b.inputs['Base Color']);L.new(sp.outputs[1],b.inputs['Roughness'])
        else:
            c=mix(di.outputs[0],(*tint,1),1.0,'MULTIPLY')
            if name in('ashlar','rubble','stucco','cave'): 
                hs=node('ShaderNodeHueSaturation');hs.inputs['Saturation'].default_value=.62;L.new(c,hs.inputs['Color']);c=hs.outputs[0]
            v=math_('ADD',math_('MULTIPLY',noise(.11,4),.9),.52);vv=node('ShaderNodeCombineColor');[L.new(v,vv.inputs[i]) for i in range(3)];c=mix(c,vv.outputs[0],.8,'MULTIPLY')
            c=mix(c,ai.outputs[0] if False else c,0.0)
            amt=dict(red=.55,plaster=.5,cave=.25,bark=.5,palmbark=.2,soil=.4,pave=.8,sacbe=.6,carved=.6).get(name,1.0);c,k=moss(c,None,amt);L.new(c,b.inputs['Base Color']);L.new(math_('MINIMUM',math_('ADD',sp.outputs[1],math_('MULTIPLY',k,.2)),1.0),b.inputs['Roughness'])
        nm=node('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=1.3 if name=='carved' else 1.0;L.new(ni.outputs[0],nm.inputs['Color']);L.new(nm.outputs[0],b.inputs['Normal'])
    elif name in('leafA','leafB','frond'):
        di=node('ShaderNodeTexImage',image=img(f'{FL}/{name}.png'));L.new(di.outputs[0],b.inputs['Base Color']);L.new(di.outputs[1],b.inputs['Alpha']);b.inputs['Roughness'].default_value=.55;b.inputs['Subsurface Weight'].default_value=0;b.inputs['Transmission Weight'].default_value=0;m.surface_render_method='DITHERED'
    else:
        c,r,me=FLAT.get(name,((.5,.5,.5),.7,0));b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=me
        if name=='glow': b.inputs['Emission Color'].default_value=(.16,.95,.75,1);b.inputs['Emission Strength'].default_value=5
        if name=='thatch' and not os.environ.get('SIMPLE'):
            mp=node('ShaderNodeMapping');mp.inputs['Scale'].default_value=(34,2.2,1);u=node('ShaderNodeUVMap');L.new(u.outputs[0],mp.inputs[0]);w=noise(1.0,6,mp.outputs[0]);c=mix((.12,.085,.045,1),(.50,.41,.25,1),w);c=mix(c,(.10,.12,.05,1),math_('MAXIMUM',math_('SUBTRACT',noise(.6),.52),0));L.new(c,b.inputs['Base Color']);bp=node('ShaderNodeBump');bp.inputs['Strength'].default_value=1;bp.inputs['Distance'].default_value=.06;L.new(w,bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal'])
        if name in('wood','clay') and not os.environ.get('SIMPLE'):
            w=noise(7,6);L.new(mix((*[q*.55 for q in c],1),(*[q*1.35 for q in c],1),w),b.inputs['Base Color']);bp=node('ShaderNodeBump');bp.inputs['Distance'].default_value=.01;L.new(w,bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal'])
    return m
def obj(name,parts,R=None,o=None,coll=None,smooth=(),normals=False):
    """parts: {material: {v:[..],f:[..],uv:[..]}} with quads (last index repeated for triangles)"""
    V=[];F=[];U=[];M=[];n=0;mats=list(parts);NN=[]
    for i,m in enumerate(mats):
        p=parts[m];v=np.concatenate(p['v']);f=np.concatenate([np.asarray(q)+0 for q in p['f']]);V.append(v);F.append(f+n);U.append(np.concatenate(p['uv']));M.append(np.full(len(f),i));n+=len(v)
        if normals: NN.append(np.concatenate(p['n']))
    V=np.concatenate(V);F=np.concatenate(F);U=np.concatenate(U);M=np.concatenate(M)
    if R is not None: V=V@R.T+o
    return mesh(name,V,F,U,M,[material(m) for m in mats],coll,smooth and [mats.index(s) for s in smooth if s in mats],np.concatenate(NN) if normals else None)
def mesh(name,V,F,U,M,mats,coll=None,smooth=None,N=None):
    F=np.asarray(F)
    if F.shape[1]==4:
        tri=F[:,2]==F[:,3];cnt=np.where(tri,3,4);keep=np.ones(F.shape,bool);keep[tri,3]=False;L=F[keep]
    else: cnt=np.full(len(F),3);L=F.ravel()
    me=bpy.data.meshes.new(name);me.vertices.add(len(V));me.vertices.foreach_set('co',V.astype('f4').ravel());me.loops.add(len(L));me.loops.foreach_set('vertex_index',L.astype('i4'));me.polygons.add(len(F));st=np.concatenate([[0],np.cumsum(cnt)[:-1]]);me.polygons.foreach_set('loop_start',st.astype('i4'))
    if M is not None: me.polygons.foreach_set('material_index',M.astype('i4'))
    if U is not None: uv=me.uv_layers.new(name='UVMap');uv.data.foreach_set('uv',U[L].astype('f4').ravel())
    for m in mats: me.materials.append(m)
    sm=np.zeros(len(F),bool)
    if smooth=='all' or N is not None: sm[:]=True
    elif smooth: sm=np.isin(M,smooth)
    me.polygons.foreach_set('use_smooth',sm);me.update(calc_edges=True);me.validate(verbose=False)
    if N is not None: me.normals_split_custom_set_from_vertices(N.astype('f4').tolist())
    ob=bpy.data.objects.new(name,me);(coll or bpy.context.scene.collection).objects.link(ob);return ob
def collection(n):
    c=bpy.data.collections.get(n)
    if not c: c=bpy.data.collections.new(n);bpy.context.scene.collection.children.link(c)
    return c
