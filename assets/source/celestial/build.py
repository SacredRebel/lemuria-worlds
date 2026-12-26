"""Builds the Celestial Kingdom with Blender.
  python build.py            real-time GLBs (near and far), collision data and scene manifest
  python build.py cinematic  detailed .blend with 4K materials (see render.py for stills)
Needs: pip install bpy numpy pillow; run fetch_sources.py first."""
import sys,json,math,os,time
from pathlib import Path
import numpy as np,bpy,bmesh
from PIL import Image
import islands,things
from kit import TAU
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2];CACHE=ROOT/'app/.cache/celestial';RAW=CACHE/'raw';OUT=ROOT/'assets/export/worlds/celestial';CODE=ROOT/'app/src/worlds/celestial'
# name: colour (sRGB), metal, rough, extra
MATS={'marble':('#efe4cf',0,.42),'plaster':('#e9dcc6',0,.8),'floor':('#e6d8bf',0,.35),'gold':('#f2b84b',1,.24),'silver':('#dfe6f2',1,.22),'lapis':('#1b3a8f',.0,.22),'rose':('#c4596b',.0,.35),'jade':('#3d9b83',.0,.3),
 'crystal':('#bfe4ff',0,.05,{'alpha':.42}),'glow':('#ffe2a0',0,.5,{'glow':4}),'sun':('#ffc45a',0,.5,{'glow':5}),'moon':('#cfd3dc',0,.9),'night':('#0d1440',0,.6,{'glow':.05}),'rock':('#7d7796',0,.9),'grass':('#7fa07c',0,.95),
 'wood':('#6d452c',0,.55),'cloth':('#8c3b52',0,.9),'bark':('#a88453',.35,.55),'leaf':('#5f9270',0,.8),'foliage':('#83ad7e',0,.8),'pine':('#3f7468',0,.8),'bloom':('#f0b9c9',0,.8),'gleaf':('#f1cf73',0,.7),'petalA':('#f7e3f0',0,.6),'petalB':('#8fb0ff',0,.6),'blade':('#8bb184',0,.9),
 'water':('#3d86b8',0,.05,{'alpha':.75}),'falls':('#dff1ff',0,.3,{'alpha':.6}),'veil':('#bfe0ff',0,.4,{'alpha':.6,'glow':.6}),'robe':('#e9e2f5',0,.8),'robein':('#2b2f63',0,.9),'cape':('#33439c',0,.8),'hood':('#33439c',0,.8),'skin':('#ffe9c4',0,.6,{'glow':.8}),'star':('#fff3cf',0,.5,{'glow':8}),'wing':('#cfe6ff',0,.3,{'alpha':.55,'glow':1.5})}
def lin(h):
    c=np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]);return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def material(n):
    m=bpy.data.materials.get(n)
    if m:return m
    c,me,ro,*x=MATS[n];x=x[0] if x else {};m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*lin(c),1);b.inputs['Metallic'].default_value=me;b.inputs['Roughness'].default_value=ro
    if 'alpha' in x:b.inputs['Alpha'].default_value=x['alpha'];m.surface_render_method='BLENDED'
    if 'glow' in x:b.inputs['Emission Color'].default_value=(*lin(c),1);b.inputs['Emission Strength'].default_value=x['glow']
    m.use_backface_culling=n not in('falls','veil','wing','cape','foliage','bloom','pine','leaf','gleaf','petalA','petalB','blade','crystal','water');return m
def mesh(k,name,smooth=38,weld=True):
    """Kit geometry to one Blender object: a slot per material, texture coordinates in metres."""
    V=np.concatenate(k.P);mats=list(k.F);loops=[];tot=[];mi=[];uvs=[]
    for i,m in enumerate(mats):
        for off,F,uv in k.F[m]:
            if isinstance(F,np.ndarray):
                L=F.reshape(-1);n=F.shape[1];loops.append(L+off);tot.append(np.full(len(F),n));A=V[F[:,0]+off];nn=np.cross(V[F[:,2]+off]-A,V[F[:,min(3,n-1)]+off]-V[F[:,1]+off]) if n==4 else np.cross(V[F[:,1]+off]-A,V[F[:,2]+off]-A)
                mi.append(np.full(len(F),i));ax=np.repeat(np.abs(nn*[1,1.0,1]).argmax(1),n);P=V[L+off]
            else:
                for f in F:
                    f=np.asarray(f);p=V[f+off];nn=np.cross(p[1]-p[0],p[2]-p[0]);loops.append(f+off);tot.append([len(f)]);mi.append([i]);ax=np.full(len(f),np.abs(nn).argmax())
                    uvs.append(uv[f] if uv is not None else box(p,ax))
                continue
            uvs.append(uv[L] if uv is not None else box(P,ax))
    L=np.concatenate(loops).astype(np.int32);T=np.concatenate(tot).astype(np.int32);S=np.concatenate([[0],np.cumsum(T)[:-1]]).astype(np.int32);U=np.concatenate(uvs)
    me=bpy.data.meshes.new(name);me.vertices.add(len(V));me.vertices.foreach_set('co',np.stack([V[:,0],-V[:,2],V[:,1]],1).ravel());me.loops.add(len(L));me.loops.foreach_set('vertex_index',L);me.polygons.add(len(T));me.polygons.foreach_set('loop_start',S);me.polygons.foreach_set('loop_total',T);me.polygons.foreach_set('material_index',np.concatenate(mi).astype(np.int32))
    for m in mats:me.materials.append(material(m))
    u=me.uv_layers.new(name='UVMap');u.data.foreach_set('uv',U.astype(np.float32).ravel());me.update(calc_edges=True)
    leaf=getattr(k,'leaf',None)
    if weld and not leaf:
        b=bmesh.new();b.from_mesh(me);bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0008);bmesh.ops.dissolve_degenerate(b,dist=.0005,edges=b.edges);b.to_mesh(me);b.free()
    me.validate();me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.set_sharp_from_angle(angle=math.radians(smooth))
    if leaf:
        N,C,o,n=leaf;vn=np.zeros((len(me.vertices),3),np.float32);me.vertex_normals.foreach_get('vector',vn.ravel()) if False else None
        vn=np.array([v.normal[:] for v in me.vertices],np.float32);vn[o:o+n]=np.stack([N[:,0],-N[:,2],N[:,1]],1);me.normals_split_custom_set_from_vertices(vn.tolist())
        col=np.ones((len(vn),4),np.float32);col[o:o+n,:3]=C[:,None];a=me.color_attributes.new('Col','BYTE_COLOR','POINT');a.data.foreach_set('color',col.ravel());me.color_attributes.active_color=a;me.color_attributes.render_color_index=0
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);return o
def box(p,ax):
    return np.where((ax==1)[:,None],np.stack([p[:,0],-p[:,2]],1),np.where((ax==0)[:,None],np.stack([p[:,2],p[:,1]],1),np.stack([p[:,0],p[:,1]],1)))
def pick(*o):
    bpy.ops.object.select_all(action='DESELECT')
    for q in o:q.select_set(True)
    bpy.context.view_layer.objects.active=o[0]
def shade(o,dist=7,samples=40,floor=.2):
    """Bakes how open each corner is to the sky into the vertices."""
    me=o.data;a=me.color_attributes.new('Col','BYTE_COLOR','CORNER');me.color_attributes.active_color=a;s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=samples;s.world.light_settings.distance=dist;pick(o)
    s.render.bake.target='VERTEX_COLORS';bpy.ops.object.bake(type='AO')
    c=np.empty(len(a.data)*4,np.float32);a.data.foreach_get('color',c);c=c.reshape(-1,4);g=c[:,:1]
    # one shade per corner of the same smooth surface, so there are no speckles
    vi=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',vi);nr=np.empty(len(me.loops)*3,np.float32);me.corner_normals.foreach_get('vector',nr);nr=np.round(nr.reshape(-1,3)*4).astype(int);key=vi.astype(np.int64)*4096+(nr[:,0]+4)*256+(nr[:,1]+4)*16+nr[:,2]+4
    _,inv,cnt=np.unique(key,return_inverse=True,return_counts=True);g=(np.bincount(inv,g[:,0])/cnt)[inv]
    c[:,:3]=np.clip(floor+(1-floor)*np.clip(g*1.12,0,1)**.8,0,1)[:,None];c[:,3]=1;a.data.foreach_set('color',c.ravel())
def save(objs,path,img='AUTO'):
    pick(*objs);bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='EXPORT',export_image_format=img,export_image_quality=82,export_animations=False)
def wipe():
    for o in list(bpy.data.objects):bpy.data.objects.remove(o)
    for m in list(bpy.data.meshes):bpy.data.meshes.remove(m)
def grade():
    """Turns the four photographed materials into this world's stone and turf."""
    d=CACHE/'graded';d.mkdir(exist_ok=True)
    def lum(a):return (a@[.3,.59,.11])[...,None]
    def ramp(l,c0,c1,c2):
        l=(l-np.percentile(l,3))/(np.percentile(l,97)-np.percentile(l,3)+1e-6);l=np.clip(l,0,1);c0,c1,c2=[np.array([int(h[i:i+2],16) for i in(1,3,5)])/255. for h in(c0,c1,c2)];return np.where(l<.5,c0+(c1-c0)*l*2,c1+(c2-c1)*(l*2-1))
    R={'marble':('#cfc0a8','#ece0ca','#fbf3e4',.12),'rock':('#4d4a6e','#8a83a3','#dccdbb',.12),'grass':('#3f6a58','#7ba37d','#c3cf9a',.18),'floor':('#a99676','#e2d3b8','#f8efdd',.10)}
    for res in('1k','4k'):
        for n,(a,b,c,keep) in R.items():
            f=CACHE/f'{n}_diff_{res}.jpg'
            if not f.exists() or (d/f'{n}_{res}.jpg').exists():continue
            im=np.asarray(Image.open(f).convert('RGB')).astype(np.float32)/255;o=ramp(lum(im),a,b,c)*(1-keep)+im*keep;o=np.clip(o,0,1);Image.fromarray((o*255).astype(np.uint8)).save(d/f'{n}_{res}.jpg',quality=92)
    return d
def textures():
    """One small GLB that carries the shared real-time materials: colour, normal and roughness."""
    d=grade();wipe();objs=[]
    def node(nt,img,nc):
        t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(img));t.image.colorspace_settings.name='Non-Color' if nc else 'sRGB';return t
    for i,n in enumerate(('marble','rock','grass','floor','moon')):
        m=bpy.data.materials.new('tex_'+n);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF']
        nt.links.new(node(nt,CACHE/'moon.jpg' if n=='moon' else d/f'{n}_1k.jpg',False).outputs['Color'],b.inputs['Base Color'])
        if n!='moon':
            nm=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(node(nt,CACHE/f'{n}_nor_1k.jpg',True).outputs['Color'],nm.inputs['Color']);nt.links.new(nm.outputs['Normal'],b.inputs['Normal'])
            sp=nt.nodes.new('ShaderNodeSeparateColor');nt.links.new(node(nt,CACHE/f'{n}_rough_1k.jpg',True).outputs['Color'],sp.inputs['Color']);nt.links.new(sp.outputs['Green'],b.inputs['Roughness'])
        bpy.ops.mesh.primitive_plane_add(size=1,location=(i*1.2,0,0));o=bpy.context.object;o.name='sw_'+n;o.data.materials.append(m);objs.append(o)
    save(objs,RAW/'materials.glb','WEBP')
def tris(o):return sum(p.loop_total-2 for p in o.data.polygons)
def rnd(v,n=3):return [round(float(q),n) if not isinstance(q,str) else q for q in v]
def nav(isl,br):
    N={'v':1,'cell':1.5,'islands':[],'bridges':[]}
    for I in isl:
        n=int(math.ceil((I.r*1.09+1.5)/1.5));g=np.arange(-n,n+1)*1.5;x,z=np.meshgrid(g,g);k=I.k
        N['islands'].append({'id':I.id,'at':rnd([I.x,I.y,I.z,I.yaw],4),'r':I.r,'rim':rnd(I.R(np.arange(96)*TAU/96),2),'n':n,'h':np.round(I.h(x,z)*100).astype(int).ravel().tolist(),'floors':[rnd(f) for f in k.nav['floors']],'segs':[rnd(f,2) for f in k.nav['segs']],'posts':[rnd(f,2) for f in k.nav['posts']],'marks':{a:[rnd(p) for p in v] for a,v in k.marks.items()},'plants':k.plant,'paths':[{'w':w,'p':rnd(q.ravel(),2)} for q,w in getattr(k,'paths',[])]})
    for name,i,part,k in br:N['bridges'].append({'id':name,'from':i,'part':part,'floors':[rnd(f) for f in k.nav['floors']],'segs':[rnd(f,2) for f in k.nav['segs']],'marks':{a:[rnd(p) for p in v] for a,v in k.marks.items()}})
    N['figures']=[{'id':a,'name':f['name'],'edges':f['edges'],'pts':f['pts']} for a,f in islands.FIGURES.items()]
    CODE.mkdir(parents=True,exist_ok=True);(CODE/'nav.json').write_text(json.dumps(N,separators=(',',':'))+'\n')
def realtime(only=None):
    RAW.mkdir(parents=True,exist_ok=True);OUT.mkdir(parents=True,exist_ok=True);t0=time.time();M={'title':'The Celestial Kingdom','units':'metres, y up','islands':[],'bridges':'bridges.glb','files':{}}
    near=[islands.Island(i,1.).make() for i in range(13)];br=islands.bridges(1.,near);nav(near,br);print('collision data written')
    far=[islands.Island(i,.4).make() for i in range(13)]
    for a,(L,q) in enumerate(((near,''),(far,'-far'))):
        for I in L:
            if only and I.id not in only:continue
            wipe();o=mesh(I.k,I.id);shade(o,samples=40 if not a else 24);save([o],RAW/f'isle-{I.i+1:02d}{q}.glb');n=tris(o);print(I.id,q or 'near',n,round(time.time()-t0),'s',flush=True);M['files'][f'isle-{I.i+1:02d}{q}.glb']={'triangles':n}
            if not a:M['islands'].append({'id':I.id,'name':I.name,'what':I.what,'position':rnd([I.x,I.y,I.z]),'yaw':round(I.yaw,4),'radius':I.r,'near':f'isle-{I.i+1:02d}.glb','far':f'isle-{I.i+1:02d}-far.glb','marks':{k:len(v) for k,v in I.k.marks.items()}})
    want=lambda n:not only or n in only
    if want('bridges'):
     wipe();ob=[]
     for name,i,p,k in br:o=mesh(k,name);shade(o,3,24,.45);ob.append(o)
     save(ob,RAW/'bridges.glb');M['files']['bridges.glb']={'triangles':sum(map(tris,ob))}
    if want('continents'):wipe();o=mesh(islands.continents(.7),'continents');shade(o,60,24);save([o],RAW/'continents.glb');M['files']['continents.glb']={'triangles':tris(o)}
    for fn,D in(('props',things.props(1.)),('traveller',things.hero(1.))):
        if not want(fn):continue
        wipe();ob=[]
        for n,(k,p) in D.items():
            o=mesh(k,n)
            if fn=='traveller':o.location=(p[0],-p[2],p[1])
            shade(o,.6 if fn=='traveller' else 1.5,24,.5);ob.append(o)
        save(ob,RAW/f'{fn}.glb');M['files'][fn+'.glb']={'triangles':sum(map(tris,ob)),'nodes':list(D)}
    if want('flora'):wipe()
    ob=[]
    for n,f in things.FLORA.items() if want('flora') else ():
        for q,s in((1.,''),(.32,'-far')):
            k=f(q);o=mesh(k,n+s);ob.append(o)
            if not o.data.color_attributes:shade(o,.5,16,.6)
    if ob:save(ob,RAW/'flora.glb');M['files']['flora.glb']={'triangles':sum(map(tris,ob)),'nodes':[o.name for o in ob]}
    if want('materials'):textures();M['files']['materials.glb']={'materials':['marble','rock','grass','floor','moon']}
    if only: # a partial build only refreshes its own entries
        old=json.loads((HERE/'scene-manifest.json').read_text());old['files'].update(M['files']);new={i['id']:i for i in M['islands']};old['islands']=[new.get(i['id'],i) for i in old['islands']];M=old
    (HERE/'scene-manifest.json').write_text(json.dumps(M,indent=1)+'\n');print('done',round(time.time()-t0),'s')
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.context.scene.world=bpy.data.worlds.new('w')
    if len(sys.argv)>1 and sys.argv[1]=='cinematic':
        import cinematic;cinematic.main()
    elif len(sys.argv)>1 and sys.argv[1]=='nav':I=[islands.Island(i,1.).make() for i in range(13)];nav(I,islands.bridges(1.,I))
    else:realtime(sys.argv[1:] or None)
