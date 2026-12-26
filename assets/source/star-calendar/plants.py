"""plants.glb: grown trees at three levels, scanned understory (CC0) at two, small textures inside."""
import sys,os,bpy,numpy as np,bl,flora
MOD,OUT=sys.argv[1],sys.argv[2];bl.reset();keep=[]
for n,f in flora.SPECIES.items():
    for l in(0,1,2):
        P=f(l);o=bl.obj(f'{n}_{l}',P.p,normals=True);keep.append(o)
def scan(mod,picks,name,scale,lods=(1,.3)):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{MOD}/{mod}/{mod}.gltf');new=[o for o in bpy.data.objects if o not in before];ms=[o for o in new if o.type=='MESH' and any(o.name.startswith(p) for p in picks)]
    bpy.context.view_layer.update()
    for l,r in enumerate(lods):
        cp=[]
        for o in ms: c=o.copy();c.data=o.data.copy();c.parent=None;c.matrix_world=o.matrix_world;bpy.context.scene.collection.objects.link(c);cp.append(c)
        bpy.ops.object.select_all(action='DESELECT');[c.select_set(True) for c in cp];bpy.context.view_layer.objects.active=cp[0]
        if len(cp)>1:bpy.ops.object.join()
        o=bpy.context.view_layer.objects.active;o.name=f'{name}_{l}';bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);v=np.array([q.co for q in o.data.vertices]);c=(v.min(0)+v.max(0))/2;v=(v-[c[0],c[1],v[:,2].min()])*scale;o.data.vertices.foreach_set('co',v.astype('f4').ravel())
        if r<1: m=o.modifiers.new('d','DECIMATE');m.ratio=r;bpy.ops.object.modifier_apply(modifier='d')
        keep.append(o);print(name,l,len(o.data.polygons))
    for o in new:bpy.data.objects.remove(o)
scan('fern_02',['fern_02_b'],'fern',1.5,(1,.35));scan('calathea_orbifolia_01',['calathea_orbifolia_01_a'],'bigleaf',2.4,(.45,.14));scan('anthurium_botany_01',['anthurium_botany_01_a'],'herb',1.7,(.12,.05));scan('shrub_02',['shrub_02_c'],'shrub',1.0,(.35,.12));scan('pachira_aquatica_01',['pachira_aquatica_01_bark_c','pachira_aquatica_01_leaves_c'],'sapling',1.7,(.14,.05))
scan('rock_moss_set_01',['rock_moss_set_01_rock05'],'rock',.9,(.12,.03));scan('namaqualand_boulder_05',['namaqualand_boulder_05'],'boulder',2.6,(.02,.006))
for im in bpy.data.images:
    if im.size[0]>512 and 'frond' not in im.name and 'leaf' not in im.name[:4]: im.scale(512,512)
bpy.ops.object.select_all(action='DESELECT');[o.select_set(True) for o in keep];bpy.ops.export_scene.gltf(filepath=OUT,use_selection=True,export_image_format='AUTO',export_animations=False,export_vertex_color='NONE');print('plants',os.path.getsize(OUT)//1024,'KB')
