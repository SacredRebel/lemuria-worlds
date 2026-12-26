"""python add_l72.py : adds the twelve recovered L72-06 buildings (Temple of Resonance, seven chambers, courts, pavilions) to the film world on their recorded candidate sites."""
import sys,json,math,os; sys.path.insert(0,'/home/user/film/src'); import bpy,bmesh,numpy as np
B='/home/user/bms-new/docs/master-plan/l72-06'; F='/home/user/film'; PF=F+'/placements-used.json'
P=[p for p in json.load(open(PF)) if 'rect' not in p]; S=json.load(open(B+'/sites-l72.json'))['sites']; new=[]
for s in S: m=s['asset_id']; new.append(dict(id='s-l72-'+m,model=m,name=m.replace('-',' ').title(),file=f'{B}/concepts/{m}/{m}.glb',x=float(s['x']),y=float(s['y']),yaw=0.,r=max(s['w'],s['d'])*.62,rect=[s['w'],s['d']],z=float(s['elevation_m'])))
json.dump(P+new,open(PF,'w'),indent=1)
import world as w,shots_lib as L
bpy.ops.wm.open_mainfile(filepath=F+'/master-base.blend'); assets=bpy.data.collections['Assets']; mw=bpy.data.materials['Water']
near=lambda X,Y,m:np.any([(np.abs(X-p['x'])<p['rect'][0]/2+m)&(np.abs(Y-p['y'])<p['rect'][1]/2+m) for p in new],0)
o=bpy.data.objects['Black Mountain land (USGS 5 m)']; n=len(o.data.vertices); c=np.empty(n*3); o.data.vertices.foreach_get('co',c); c=c.reshape(-1,3); X,Y=c[:,0]+o.location.x+w.OX,c[:,1]+o.location.y+w.OY; k=near(X,Y,16)
# the 5 m land is cut finer around the sites so the banks read as banks
bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); fs={f for i in np.nonzero(k)[0] for f in bm.verts[i].link_faces}; es={e for f in fs for e in f.edges}; bmesh.ops.subdivide_edges(bm,edges=list(es),cuts=4,use_grid_fill=True); bm.to_mesh(o.data); bm.free()
n=len(o.data.vertices); c=np.empty(n*3); o.data.vertices.foreach_get('co',c); c=c.reshape(-1,3); X,Y=c[:,0]+o.location.x+w.OX,c[:,1]+o.location.y+w.OY; k=near(X,Y,24); c[k,2]=w.height(X[k],Y[k])-w.OZ-o.location.z; k2=near(X,Y,0); c[k2,2]-=.35; o.data.vertices.foreach_set('co',c.astype(np.float32).ravel()); o.data.update(); print('land points shaped',int(k.sum()))
for q in bpy.data.objects:
    if '(lidar crowns)' in q.name:
        bm=bmesh.new(); bm.from_mesh(q.data); kill=[v for v in bm.verts if near(np.array([v.co.x+w.OX]),np.array([v.co.y+w.OY]),4)[0]]; print(q.name,'cleared',len(kill)); bmesh.ops.delete(bm,geom=kill,context='VERTS'); bm.to_mesh(q.data); bm.free()
hz=bpy.data.node_groups['Air']
for p in new:
    C=bpy.data.collections.new('src '+p['model']); assets.children.link(C); before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p['file']); bpy.context.view_layer.update(); made=[q for q in bpy.data.objects if q not in before]; crowns=[]
    for q in made:
        for u in list(q.users_collection): u.objects.unlink(q)
        C.objects.link(q)
        if q.type!='MESH': continue
        nm=q.name.split('.')[0]; q['part']=nm
        for sl in q.material_slots:
            if nm in('water',): sl.material=mw
        if nm=='leaf2':
            bm=bmesh.new(); bm.from_mesh(q.data); bm.verts.ensure_lookup_table(); left=set(bm.verts); M=q.matrix_world
            bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.002); left=set(bm.verts)
            while left:
                st=[left.pop()]; part=[st[0]]
                while st:
                    for e in st.pop().link_edges:
                        for v in e.verts:
                            if v in left: left.remove(v); st.append(v); part.append(v)
                a=np.array([tuple(M@v.co) for v in part]); lo,hi=a.min(0),a.max(0); crowns.append([*((lo+hi)/2)[:2],max(hi[:2]-lo[:2])/2,hi[2]])
            bm.free(); q.hide_render=True
    boxes=[]
    for a in sorted(crowns,key=lambda a:-a[2]):
        if a[2]<.55 or a[3]<2: continue
        for b in boxes:
            if math.hypot(b[0]-a[0],b[1]-a[1])<3.6: b[3]=max(b[3],a[3]); b[2]=max(b[2],a[2]+.5*math.hypot(b[0]-a[0],b[1]-a[1])); break
        else: boxes.append(list(a))
    for i,(x,y,r,h) in enumerate(boxes):
        t=bpy.data.objects.new('Oak in model',bpy.data.objects['Oak %d'%(i%4)].data); C.objects.link(t); t.location=(x,y,0); t.scale=(r*1.2,r*1.2,h*1.08); t.rotation_euler[2]=i*2.1
    for q in made:
        if q.type=='MESH' and q['part'] in('sage','lavender','leaf','bark') and p['model'] not in('secluded-pavilions',): q.hide_render=True
    e=bpy.data.objects.new(p['id']+' '+p['model'],None); e.instance_type='COLLECTION'; e.instance_collection=C; bpy.data.collections['Buildings'].objects.link(e); e.location=w.W(p['x'],p['y'],p['z']+.05); e['lemuria_id']=p['id']; e['authority']='proposal, not built'; print(p['model'],'parts',len(made),'trees',len(boxes),[tuple(round(v,1) for v in b) for b in boxes][:3])
sys.path.insert(0,F+'/src'); import real as V
for m in bpy.data.materials:
    if m.node_tree and not any(q.type=='GROUP' and q.node_tree==hz for q in m.node_tree.nodes): V.hedge_air(m)
bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=F+'/master-l74.blend',compress=False); print('saved')
