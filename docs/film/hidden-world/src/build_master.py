"""Builds the editable master scene. python build_master.py OUT.blend"""
import sys, math, os, json, time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, world as w
from world import W,OX,OY,OZ
T0=time.time(); R=np.random.default_rng(1111)
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.name='Lemuria Living Earth'
def col(n,parent=None): c=bpy.data.collections.new(n); (parent or sc.collection).children.link(c); return c
C={n:col(n) for n in['Terrain','Plants','Buildings','People','Animals','Cameras','Assets']}
def lin(h): v=[int(h[i:i+2],16)/255 for i in(1,3,5)]; return(*[c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4 for c in v],1)
def obj(n,me,c): o=bpy.data.objects.new(n,me); c.objects.link(o); return o
def mesh(n,v,f):
    me=bpy.data.meshes.new(n); v=np.asarray(v,np.float32); f=np.asarray(f,np.int32); k=f.shape[1]
    me.vertices.add(len(v)); me.vertices.foreach_set('co',v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index',f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start',np.arange(0,f.size,k)); me.update(calc_edges=True); return me
# ---------- air: distance haze in every material, exact and noise free ----------
hz=bpy.data.node_groups.new('Air','ShaderNodeTree'); I=hz.interface
I.new_socket('Shader',in_out='INPUT',socket_type='NodeSocketShader'); I.new_socket('Shader',in_out='OUTPUT',socket_type='NodeSocketShader')
def N(t,k,**p):
    n=t.nodes.new(k)
    for a,b in p.items(): setattr(n,a,b)
    return n
def math_(t,op,a,b=None,clamp=False):
    n=N(t,'ShaderNodeMath',operation=op,use_clamp=clamp)
    for i,v in enumerate((a,b)):
        if v is None: continue
        if isinstance(v,(int,float)): n.inputs[i].default_value=v
        else: t.links.new(v,n.inputs[i])
    return n.outputs[0]
gi=N(hz,'NodeGroupInput'); go=N(hz,'NodeGroupOutput'); lp=N(hz,'ShaderNodeLightPath'); dens=N(hz,'ShaderNodeValue',name='Density',label='Density per metre'); dens.outputs[0].default_value=1/6500
geo=N(hz,'ShaderNodeNewGeometry'); sep=N(hz,'ShaderNodeSeparateXYZ'); hz.links.new(geo.outputs['Position'],sep.inputs[0])
low=math_(hz,'EXPONENT',math_(hz,'MULTIPLY',math_(hz,'MAXIMUM',sep.outputs['Z'],-150.),-1/420.))            # thicker in the valleys
d=math_(hz,'MULTIPLY',math_(hz,'MULTIPLY',lp.outputs['Ray Length'],dens.outputs[0]),low); f=math_(hz,'SUBTRACT',1.,math_(hz,'EXPONENT',math_(hz,'MULTIPLY',d,-1.)))
f=math_(hz,'MULTIPLY',f,lp.outputs['Is Camera Ray'])
sd=N(hz,'ShaderNodeCombineXYZ',name='SunDir'); dot=N(hz,'ShaderNodeVectorMath',operation='DOT_PRODUCT'); hz.links.new(geo.outputs['Incoming'],dot.inputs[0]); hz.links.new(sd.outputs[0],dot.inputs[1])
glow=math_(hz,'POWER',math_(hz,'MAXIMUM',math_(hz,'MULTIPLY',dot.outputs['Value'],-1.),0.),6.)
mx=N(hz,'ShaderNodeMix',data_type='RGBA'); ins=[q for q in mx.inputs if q.enabled]; hz.links.new(glow,ins[0]); ins[1].default_value=(.36,.46,.60,1); ins[2].default_value=(1.0,.70,.42,1); mx.name='AirColour'
em=N(hz,'ShaderNodeEmission',name='AirLight'); hz.links.new(next(q for q in mx.outputs if q.enabled),em.inputs[0]); ms=N(hz,'ShaderNodeMixShader'); hz.links.new(f,ms.inputs[0]); hz.links.new(gi.outputs[0],ms.inputs[1]); hz.links.new(em.outputs[0],ms.inputs[2]); hz.links.new(ms.outputs[0],go.inputs[0])
def air(m):
    t=m.node_tree; o=next((n for n in t.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output),None)
    if o is None or not o.inputs[0].links: return
    s=o.inputs[0].links[0].from_socket; g=N(t,'ShaderNodeGroup'); g.node_tree=hz; t.links.new(s,g.inputs[0]); t.links.new(g.outputs[0],o.inputs[0])
def mat(n):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=next(q for q in t.nodes if q.type=='BSDF_PRINCIPLED'); return m,t,b
def noise(t,scale,detail=5,vec=None,**k):
    n=N(t,'ShaderNodeTexNoise',**k); n.inputs['Scale'].default_value=scale; n.inputs['Detail'].default_value=detail
    if vec is not None: t.links.new(vec,n.inputs['Vector'])
    return n.outputs[0]
def mixc(t,f,a,b,mode='MIX'):
    x=N(t,'ShaderNodeMix',data_type='RGBA',blend_type=mode); i=[q for q in x.inputs if q.enabled]
    for s,v in zip(i,(f,a,b)):
        if isinstance(v,(int,float)): s.default_value=v
        elif isinstance(v,tuple): s.default_value=v
        else: t.links.new(v,s)
    return next(q for q in x.outputs if q.enabled)
def ramp(t,f,stops):
    r=N(t,'ShaderNodeValToRGB'); e=r.color_ramp.elements
    while len(e)<len(stops): e.new(.5)
    for q,(p,c) in zip(e,stops): q.position=p; q.color=lin(c)
    t.links.new(f,r.inputs[0]); return r.outputs[0]
# ---------- buildings: places first, so the ground can be levelled for them ----------
P=w.placements(); wd=json.load(open(w.EXP+'/living-earth/world.json'))
for b in wd['resort']: P.append(dict(id=b['id'],model=b['model'],name=b['name'],file=w.EXP+'/resort/'+b['model']+'.glb',x=b['x']+5032.5,y=3092.5-b['z'],yaw=b['yaw'],r=max(b['w'],b['d'])*.62))
P=[p for p in P if p['model']!='geometry-trail' and os.path.exists(p['file'])]
lv=[float(np.median(w.height(p['x']+np.array([0,1,-1,0,0])*p['r']*.5,p['y']+np.array([0,0,0,1,-1])*p['r']*.5))) for p in P]
for p,l in zip(P,lv): w.PADS.append((p['x'],p['y'],p['r'],l)); p['z']=l
# ---------- land ----------
def grid(n,xs,ys,zf,drop=None):
    X,Y=np.meshgrid(xs,ys); Z=zf(X,Y); v=np.stack([X-OX,Y-OY,Z-OZ],-1).reshape(-1,3); a,b=len(ys),len(xs); i,j=np.meshgrid(np.arange(a-1),np.arange(b-1),indexing='ij'); q=i*b+j
    f=np.stack([q,q+1,q+b+1,q+b],-1).reshape(-1,4)
    if drop is not None: c=v[f].mean(1); f=f[~drop(c[:,0]+OX,c[:,1]+OY)]
    me=mesh(n,v,f); me.shade_smooth(); return me
land=obj('Black Mountain land (USGS 5 m)',grid('land',np.arange(0,6250.1,5),np.arange(0,4670.1,5),w.height),C['Terrain'])
from PIL import Image
far=np.asarray(Image.open(w.S+'/twin/data/far.png').convert('RGB')).astype(float); fz=(far[...,0]*256+far[...,1])/65535*2200; print('far',fz.min(),fz.max()); fz=fz[::-1]
def farh(X,Y): return w.bil(fz,(X+17822.5),(Y-(23287.5-100*419)),100.)
inn=lambda x,y:(x>60)&(x<6190)&(y>60)&(y<4610)
obj('Country around (USGS 1 arc-second)',grid('far',-17822.5+100*np.arange(420),23287.5-100*419+100*np.arange(420),lambda X,Y:farh(X,Y)-np.where((X>-100)&(X<6350)&(Y>-100)&(Y<4770),25,0),inn),C['Terrain'])
m,t,b=mat('Ground'); g=N(t,'ShaderNodeNewGeometry'); img=N(t,'ShaderNodeTexImage',image=bpy.data.images.load(w.S+'/twin/data/ground.jpg'),extension='EXTEND'); mp=N(t,'ShaderNodeMapping'); t.links.new(g.outputs['Position'],mp.inputs[0]); mp.inputs['Location'].default_value=(OX/6255,OY/4675,0); mp.inputs['Scale'].default_value=(1/6255,1/4675,1); t.links.new(mp.outputs[0],img.inputs[0])
pos=g.outputs['Position']; n1=noise(t,.05,8,pos); n2=noise(t,.9,8,pos)
gold=mixc(t,.55,img.outputs[0],ramp(t,n1,[(.3,'#6f6a38'),(.5,'#a08a4c'),(.68,'#7a8040')])); fine=mixc(t,.9,gold,ramp(t,n2,[(.3,'#6d6a5c'),(.5,'#cfc7ae'),(.72,'#ffffff')]),'MULTIPLY')
t.links.new(fine,b.inputs['Base Color']); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=.05
bp=N(t,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.3; t.links.new(n2,bp.inputs['Height']); t.links.new(bp.outputs[0],b.inputs['Normal']); air(m)
m2,t,b=mat('Ground far'); g=N(t,'ShaderNodeNewGeometry'); t.links.new(ramp(t,noise(t,.0016,10,g.outputs['Position']),[(.35,'#4c4f30'),(.5,'#85784a'),(.65,'#565c37')]),b.inputs['Base Color']); b.inputs['Roughness'].default_value=1; b.inputs['Specular IOR Level'].default_value=.05; air(m2)
C['Terrain'].objects[0].data.materials.append(m); C['Terrain'].objects[1].data.materials.append(m2)
pond=next(q for q in wd['waters']); ring=np.array(pond['ring']).reshape(-1,2); px=ring[:,0]+5032.5; py=3092.5-ring[:,1]; me=bpy.data.meshes.new('pond'); me.from_pydata([(x-OX,y-OY,0) for x,y in zip(px,py)],[],[list(range(len(px)))]); o=obj('The lake',me,C['Terrain']); o.location.z=pond['level']+388.41-OZ+.25
mw,t,b=mat('Water'); b.inputs['Base Color'].default_value=lin('#1d3b3c'); b.inputs['Roughness'].default_value=.06; bp=N(t,'ShaderNodeBump'); bp.inputs['Strength'].default_value=.12; g=N(t,'ShaderNodeNewGeometry'); t.links.new(noise(t,1.4,4,g.outputs['Position']),bp.inputs['Height']); t.links.new(bp.outputs[0],b.inputs['Normal']); air(mw); me.materials.append(mw)
print('land',time.time()-T0)
# ---------- plants: original procedural forms ----------
def leafmat(n,a,b_,dry=0.):
    m,t,b=mat(n); oi=N(t,'ShaderNodeObjectInfo'); g=N(t,'ShaderNodeNewGeometry'); c=mixc(t,oi.outputs['Random'],lin(a),lin(b_)); c=mixc(t,.35,c,ramp(t,g.outputs['Random Per Island'],[(0,'#56662c'),(1,'#a3a958')]),'OVERLAY'); t.links.new(c,b.inputs['Base Color']); b.inputs['Roughness'].default_value=.6
    tr=N(t,'ShaderNodeBsdfTranslucent'); t.links.new(c,tr.inputs[0]); x=N(t,'ShaderNodeMixShader'); x.inputs[0].default_value=.35; t.links.new(b.outputs[0],x.inputs[1]); t.links.new(tr.outputs[0],x.inputs[2]); o=next(q for q in t.nodes if q.type=='OUTPUT_MATERIAL'); t.links.new(x.outputs[0],o.inputs[0]); air(m); return m
bark,t,b=mat('Bark'); g=N(t,'ShaderNodeTexCoord'); t.links.new(ramp(t,noise(t,14,6,g.outputs['Object']),[(.3,'#3a2d22'),(.7,'#75604b')]),b.inputs['Base Color']); b.inputs['Roughness'].default_value=.95; air(bark)
oakm=leafmat('Oak leaf','#34431f','#55642f'); ripm=leafmat('Riparian leaf','#4c6630','#7d9145'); shm=leafmat('Shrub leaf','#4f5732','#7b7d50'); grm=leafmat('Grass blade','#8c8a4a','#c0a865'); flm=leafmat('Flower','#c58a2a','#8b6fb5')
def tube(a,b_,r0,r1,k=7):
    a,b_=np.array(a),np.array(b_); d=b_-a; d=d/np.linalg.norm(d); u=np.cross(d,[.3,.9,.1]); u/=np.linalg.norm(u); v=np.cross(d,u); an=np.linspace(0,2*np.pi,k,endpoint=False); c=np.cos(an)[:,None]*u+np.sin(an)[:,None]*v
    return np.vstack([a+c*r0,b_+c*r1]),np.array([[i,(i+1)%k,k+(i+1)%k,k+i] for i in range(k)])
def tree(name,kind,seed,leaves,leaf):
    """Height 1, crown radius 1; the scatter stretches it to each measured crown."""
    r=np.random.default_rng(seed); V=[];F=[];n=0
    def add(v,f):
        nonlocal n; V.append(v);F.append(f+n);n+=len(v)
    cl=[]
    if kind!='shrub':
        h0={'oak':.3,'rip':.34}[kind]; bend=r.normal(0,.05,2); top=np.array([bend[0],bend[1],h0]); add(*tube((0,0,-.05),(bend[0]*.4,bend[1]*.4,h0*.5),.085,.06)); add(*tube((bend[0]*.4,bend[1]*.4,h0*.5),top,.06,.052))
        for i in range(9 if kind=='oak' else 7):
            an=i*2.4+r.uniform(-.3,.3); q=r.uniform(.45,.78); z=r.uniform(.5,.8) if kind=='oak' else r.uniform(.5,.92); e=np.array([q*np.cos(an),q*np.sin(an),z]); mid=(top+e)/2+[0,0,.05]; add(*tube(top,mid,.04,.026,5)); add(*tube(mid,e,.026,.01,5)); cl+=[e]
            for _ in range(2): s=e+r.normal(0,.2,3)*[1,1,.45]; add(*tube(mid,s,.016,.005,4)); cl.append(s)
        cl+= [np.array([r.uniform(-.35,.35),r.uniform(-.35,.35),r.uniform(.74,.88)]) for _ in range(6)]
    else: cl=[np.array([r.uniform(-.6,.6),r.uniform(-.6,.6),r.uniform(.3,.75)]) for _ in range(12)]
    nb=sum(len(f) for f in F); cl=np.array(cl); k=r.integers(0,len(cl),leaves); u=r.normal(0,1,(leaves,3)); u/=np.linalg.norm(u,axis=1)[:,None]; rad=r.uniform(.55,1,leaves)[:,None]*np.array([.36,.36,.17] if kind!='shrub' else [.42,.42,.25]); c=cl[k]+u*rad; c[:,2]=np.clip(c[:,2],.05 if kind=='shrub' else .3,1)
    nrm=u+r.normal(0,.55,(leaves,3)); nrm/=np.linalg.norm(nrm,axis=1)[:,None]; a=np.cross(nrm,r.normal(0,1,(leaves,3))); a/=np.linalg.norm(a,axis=1)[:,None]; b_=np.cross(nrm,a); s=leaf*r.uniform(.6,1.3,(leaves,1)); sq=np.array([1,1,.62 if kind=='oak' else .5 if kind=='rip' else .9])
    v=np.stack([c-a*s*1.5*sq,c+b_*s*.75*sq,c+a*s*1.5*sq,c-b_*s*.75*sq],1).reshape(-1,3); f=np.arange(leaves*4).reshape(-1,4); add(v,f)
    me=mesh(name,np.vstack(V),np.vstack(F)); me.materials.append(bark); me.materials.append({'oak':oakm,'rip':ripm,'shrub':shm}[kind]); mi=np.ones(len(me.polygons),np.int32); mi[:nb]=0; me.polygons.foreach_set('material_index',mi); return me
def lib(n,meshes):
    c=col(n,C['Assets'])
    for i,me in enumerate(meshes): o=obj(f'{n} {i}',me,c)
    return c
L=dict(oak=lib('Oak',[tree('oak%d'%i,'oak',10+i,15000,.027) for i in range(4)]),rip=lib('Riparian',[tree('rip%d'%i,'rip',30+i,12000,.03) for i in range(3)]),shrub=lib('Shrub',[tree('shrub%d'%i,'shrub',50+i,2600,.055) for i in range(3)]))
def grass(name,seed,n,h,spread,flower=0):
    r=np.random.default_rng(seed); a=r.uniform(0,2*np.pi,n); q=spread*np.sqrt(r.random(n)); p=np.stack([q*np.cos(a),q*np.sin(a),np.zeros(n)],1); d=r.uniform(0,2*np.pi,n); H=h*r.uniform(.5,1.2,n); w_=.006*r.uniform(.7,1.4,n); side=np.stack([np.cos(d),np.sin(d),0*d],1); lean=np.stack([-np.sin(d),np.cos(d),0*d],1)*(H*r.uniform(.1,.55,n))[:,None]; up=np.array([0,0,1.])
    v=np.stack([p-side*w_[:,None],p+side*w_[:,None],p+lean*.35+up*(H*.6)[:,None]+side*w_[:,None]*.7,p+lean*.35+up*(H*.6)[:,None]-side*w_[:,None]*.7,p+lean+up*H[:,None],p+lean+up*H[:,None]+side*.001],1).reshape(-1,3); k=np.arange(n)[:,None]*6; f=np.vstack([k+[0,1,2,3],k+[3,2,5,4]]); me=mesh(name,v,f); me.materials.append(grm)
    return me
L['grass']=lib('Grass',[grass('grass%d'%i,70+i,90,.42,.38) for i in range(4)])
C['Assets'].hide_render=True; C['Assets'].hide_viewport=True
# ---------- scatter: measured crowns ----------
sg=bpy.data.node_groups.new('Scatter measured crowns','GeometryNodeTree'); I=sg.interface; I.new_socket('Geometry',in_out='INPUT',socket_type='NodeSocketGeometry'); cs=I.new_socket('Plants',in_out='INPUT',socket_type='NodeSocketCollection'); I.new_socket('Geometry',in_out='OUTPUT',socket_type='NodeSocketGeometry'); sg.is_modifier=True
gi=N(sg,'NodeGroupInput'); go=N(sg,'NodeGroupOutput'); ci=N(sg,'GeometryNodeCollectionInfo'); ci.inputs['Separate Children'].default_value=True; ci.inputs['Reset Children'].default_value=True; sg.links.new(gi.outputs['Plants'],ci.inputs[0]); ip=N(sg,'GeometryNodeInstanceOnPoints'); ip.inputs['Pick Instance'].default_value=True
def attr(n,ty): a=N(sg,'GeometryNodeInputNamedAttribute',data_type=ty); a.inputs[0].default_value=n; return next(q for q in a.outputs if q.enabled and q.name=='Attribute')
sg.links.new(gi.outputs[0],ip.inputs['Points']); sg.links.new(ci.outputs[0],ip.inputs['Instance']); sg.links.new(attr('size','FLOAT_VECTOR'),ip.inputs['Scale']); er=N(sg,'FunctionNodeEulerToRotation'); sg.links.new(attr('turn','FLOAT_VECTOR'),er.inputs[0]); sg.links.new(er.outputs[0],ip.inputs['Rotation']); sg.links.new(ip.outputs[0],go.inputs[0])
def scatter(name,x,y,sx,sz,c,coll,sink=.1):
    z=w.height(x,y)-sink; me=bpy.data.meshes.new(name); me.vertices.add(len(x)); me.vertices.foreach_set('co',np.stack([x-OX,y-OY,z-OZ],1).astype(np.float32).ravel())
    a=me.attributes.new('size','FLOAT_VECTOR','POINT'); a.data.foreach_set('vector',np.stack([sx,sx,sz],1).astype(np.float32).ravel()); a=me.attributes.new('turn','FLOAT_VECTOR','POINT'); q=np.zeros((len(x),3),np.float32); q[:,2]=R.uniform(0,6.283,len(x)); a.data.foreach_set('vector',q.ravel())
    o=obj(name,me,coll); md=o.modifiers.new('Scatter','NODES'); md.node_group=sg; getattr(md.properties.inputs,cs.identifier).value=c; return o
raw=np.frombuffer(open(w.S+'/twin/data/trees.bin','rb').read(),dtype=np.dtype([('x','<u2'),('y','<u2'),('h','u1'),('r','u1'),('k','u1'),('t','u1')]))
X=raw['x']/10.;Y=raw['y']/10.;H=raw['h']/8.;Q=raw['r']/16.; ok=np.ones(len(X),bool)
for p in P: ok&=np.hypot(X-p['x'],Y-p['y'])>p['r']+Q*.6
ok&=~((X>px.min()-2)&(X<px.max()+2)&(Y>py.min()-2)&(Y<py.max()+2)&(raw['k']==2))
print('plants',ok.sum(),'x',X.min(),X.max(),'h',H.max(),'r',Q.max())
for k,(n,key) in enumerate([('Oaks (lidar crowns)','oak'),('Riparian trees (lidar crowns)','rip'),('Shrubs (lidar crowns)','shrub')]):
    q=ok&(raw['k']==k); scatter(n,X[q],Y[q],Q[q]*1.12,H[q]*1.02,L[key],C['Plants'])
print('scatter',time.time()-T0)
# ---------- building models ----------
def bring(path,c):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); bpy.context.view_layer.update(); new=[o for o in bpy.data.objects if o not in before]
    for o in list(new):
        for u in list(o.users_collection): u.objects.unlink(o)
        c.objects.link(o)
        if o.type=='MESH' and (not o.material_slots or o.name.lower().startswith('collider')): new.remove(o); bpy.data.objects.remove(o)   # walking shapes, never drawn
    model=os.path.basename(path)
    for o in list(new):
        if o.type!='MESH': continue
        for sl in o.material_slots:
            n=(sl.material.name if sl.material else '').split('.')[0]
            if n=='water': sl.material=mw
        if 'oak-sanctuary' in model: continue
        ix=[i for i,sl in enumerate(o.material_slots) if sl.material and sl.material.name.split('.')[0]=='oak_leaf']
        if ix: oaks(o,ix,c)
    return new
def oaks(o,ix,c):
    """The web models carry simple solid crowns to stay light on phones; the film puts a leafed oak of the same size in each place."""
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); left={f for f in bm.faces if f.material_index in ix}; parts=[]; M=o.matrix_world
    while left:
        st=[left.pop()]; vs=set()
        while st:
            f=st.pop()
            for v_ in f.verts:
                if v_ in vs: continue
                vs.add(v_)
                for q in v_.link_faces:
                    if q in left: left.remove(q); st.append(q)
        parts.append([M@v_.co for v_ in vs])
    boxes=[]
    for p in parts:
        a=np.array([tuple(v_) for v_ in p]); lo,hi=a.min(0),a.max(0); cx,cy=(lo[:2]+hi[:2])/2; r=max(hi[:2]-lo[:2])/2
        for b in boxes:
            if math.hypot(b[0]-cx,b[1]-cy)<max(b[2],r)*.8: b[2]=max(b[2],r); b[3]=max(b[3],hi[2]); break
        else: boxes.append([cx,cy,r,hi[2]])
    for i,(cx,cy,r,h) in enumerate(boxes):
        if r<.5: continue
        t_=obj('Oak in model',bpy.data.objects['Oak %d'%(i%4)].data,c); t_.location=(cx,cy,0); t_.scale=(r*1.15,r*1.15,h*1.05); t_.rotation_euler[2]=i*2.1
    bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index in ix],context='FACES'); bm.to_mesh(o.data); bm.free()
src={}
for p in P:
    if p['file'] not in src:
        c=col('src '+p['model'],C['Assets']); bring(p['file'],c); src[p['file']]=c
    e=bpy.data.objects.new(p['id']+' '+p['model'],None); e.instance_type='COLLECTION'; e.instance_collection=src[p['file']]; C['Buildings'].objects.link(e); e.location=W(p['x'],p['y'],p['z']+.05); e.rotation_euler=(0,0,p['yaw']); e['lemuria_id']=p['id']; e['authority']='proposal, not built'
for m in bpy.data.materials:
    if m.node_tree and not any(n.type=='GROUP' and n.node_tree==hz for n in m.node_tree.nodes): air(m)
print('buildings',len(P),time.time()-T0)
# ---------- sky ----------
wo=bpy.data.worlds.new('Sky'); sc.world=wo; wo.use_nodes=True; t=wo.node_tree; bg=next(n for n in t.nodes if n.type=='BACKGROUND'); sky=N(t,'ShaderNodeTexSky',name='Sky'); print([e.identifier for e in sky.bl_rna.properties['sky_type'].enum_items]); sky.sun_intensity=.35
tc=N(t,'ShaderNodeTexCoord'); sp=N(t,'ShaderNodeSeparateXYZ'); t.links.new(tc.outputs['Generated'],sp.inputs[0]); zz=math_(t,'ADD',math_(t,'MAXIMUM',sp.outputs['Z'],0.),.09); cb=N(t,'ShaderNodeCombineXYZ'); t.links.new(math_(t,'DIVIDE',sp.outputs['X'],zz),cb.inputs[0]); t.links.new(math_(t,'DIVIDE',sp.outputs['Y'],zz),cb.inputs[1]); drift=N(t,'ShaderNodeValue',name='CloudDrift'); t.links.new(drift.outputs[0],cb.inputs[2])
cn=noise(t,.55,9,cb.outputs[0]); cov=N(t,'ShaderNodeMapRange',name='CloudCover'); cov.inputs['From Min'].default_value=.52; cov.inputs['From Max'].default_value=.74; cov.interpolation_type='SMOOTHSTEP'; t.links.new(cn,cov.inputs[0]); fade=N(t,'ShaderNodeMapRange'); fade.inputs['From Max'].default_value=.16; t.links.new(sp.outputs['Z'],fade.inputs[0]); cf=math_(t,'MULTIPLY',math_(t,'MULTIPLY',cov.outputs[0],fade.outputs[0]),.75)
bright=mixc(t,1.,sky.outputs[0],(2.6,2.5,2.45,1),'MULTIPLY'); add=N(t,'ShaderNodeMix',data_type='RGBA',blend_type='ADD',name='CloudLift'); i=[q for q in add.inputs if q.enabled]; i[0].default_value=1; t.links.new(bright,i[1]); i[2].default_value=(.12,.11,.10,1)
t.links.new(mixc(t,cf,sky.outputs[0],next(q for q in add.outputs if q.enabled)),bg.inputs[0])
json.dump([{k:(v if not isinstance(v,np.generic) else float(v)) for k,v in p.items()} for p in P],open(os.path.join(os.path.dirname(sys.argv[1]),'placements-used.json'),'w'),indent=1)
for m in bpy.data.materials: m.cycles.emission_sampling='NONE'
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=sys.argv[1],compress=False); print('saved',time.time()-T0,os.path.getsize(sys.argv[1])/1e6,'MB')
