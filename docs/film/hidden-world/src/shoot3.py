"""python shoot3.py SHOT [--size WxH] [--spp N] [--at .5] [--step n] [--offset n] [--out DIR] [--save FILE] : version 2 renderer; refuses shots whose cast fails the walk check."""
import sys,os,json,time,argparse; sys.path.insert(0,'/home/user/film/src'); import bpy,numpy as np,shots_lib as L,real as V,world as w; from shots2 import S as S2,Lens,spline; from shots3 import S; OLD=('healing','community','signature','majestic','ridge','plan','sunset','farm','octave','oak','bath','water','sound','gathering')
a=argparse.ArgumentParser(); a.add_argument('shot'); a.add_argument('--size',default='1920x1080'); a.add_argument('--spp',type=int,default=6); a.add_argument('--at'); a.add_argument('--step',type=int); a.add_argument('--offset',type=int,default=0); a.add_argument('--out',default='/home/user/film/renders/v3'); a.add_argument('--save'); a=a.parse_args(); os.makedirs('/tmp/x',exist_ok=True)
def thin():
    """Pull apart building panels that lie on top of each other (see thick.py); land, plants and people are left alone."""
    import thick; B={x for q in V.SURF for x in q[0]}|{'glass','bronze','charcoal','rammed','sandstone','timber2','roofstone','dark'}; t=time.time(); k=0; n=0
    for me in list(bpy.data.meshes):
        if len(me.polygons)<400000 and any(m and V.base(m.name) in B for m in me.materials) and not any(m and m.name=='Ground' for m in me.materials): k+=thick.thicken(me); n+=1
    print('thin panels',n,'meshes',k,'panels',round(time.time()-t,1),'s',flush=True)
def mem(t):
    m=[l.split() for l in open('/proc/self/status') if l.startswith(('VmRSS','VmHWM'))]; print('MEM',t,*[f'{q[0]}{int(q[1])/1e6:.1f}G' for q in m],flush=True)
for name in a.shot.split(','):
    t0=time.time(); s=S[name]; N=round(s['s']*24); d=f'{a.out}/{name}'; os.makedirs(d,exist_ok=True); bpy.ops.wm.open_mainfile(filepath='/home/user/film/master-l74.blend'); V._clip.clear(); V._who.clear(); V.CAST.clear(); V._mean.clear(); L._trees.clear(); L.T0=1; V.NF[0]=N
    n=V.surfaces(); thin(); V.ground(); V.trees(); mem('trees'); K=[np.r_[e,l] for e,l in s['keys']()]; q=spline(K,.5); sk=dict(s['sky']); sk['compass']=(np.degrees(np.arctan2(q[0]-q[3],q[1]-q[4]))+sk.pop("behind")) if 'behind' in sk else sk['compass']; V.sky(**sk); sc=bpy.context.scene; W,H=map(int,a.size.split('x')); L.quality(W,H,a.spp); sc.render.fps=24; sc.frame_start,sc.frame_end=1,N; sc.cycles.transparent_max_bounces=12; sc.render.image_settings.quality=96
    pose=lambda u:spline(K,u); c=L.camera('CAM '+name,s['lens']); prev=None
    for i in range(N):
        q=pose(i/(N-1)); L.aim(c,q[:3],q[3:]); 
        if prev and prev.dot(c.rotation_quaternion)<0: c.rotation_quaternion=-c.rotation_quaternion
        prev=c.rotation_quaternion.copy(); c.keyframe_insert('location',frame=i+1); c.keyframe_insert('rotation_quaternion',frame=i+1)
    mid=pose(.5); l=Lens(mid[:3],mid[3:]); paths=(s['cast'](l) if s['cast'] else []) or []; mem('cast'); bad=V.check_cast(); mem('check'); print('CHECK',name,bad or 'ok',flush=True)
    if bad and not a.at: raise SystemExit(f'{name}: the cast check failed')
    pl=0
    if s['meadow'] is not None: e=pose(0); pl=V.meadow(e[:3],e[3:],paths=paths,**s['meadow'])
    V._floor.clear(); L._trees.clear(); bpy.ops.outliner.orphans_purge(do_local_ids=True,do_linked_ids=True,do_recursive=True); import gc; gc.collect(); mem('ready')
    for m in bpy.data.materials: m.cycles.emission_sampling='NONE'
    print('ready',name,'surfaces',n,'plants',pl,round(time.time()-t0),'s',flush=True)
    if a.save: bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=a.save,compress=True,copy=True)
    T=[]; fr=[int(float(x)*(N-1)) for x in a.at.split(',')] if a.at else range(a.offset,N,a.step or s['step'])
    for i in fr:
        f=f'{d}/{i:05d}.jpg'
        if os.path.exists(f) and not a.at: continue
        sc.frame_set(i+1); sc.cycles.seed=i; sc.render.filepath=f+'.part.jpg'; t=time.time(); bpy.ops.render.render(write_still=True); os.replace(f+'.part.jpg',f); T.append(time.time()-t); mem('frame') if len(T)<2 else None; print('frame',name,i,N,round(T[-1],1),flush=True)
    json.dump(dict(shot=name,**{'class':s['cls']},title=s['title'],standing='Proposal. Not built, not surveyed, not georeferenced, not acquired, not entitled.',size=[W,H],samples=a.spp,fps=24,frames=N,lens_mm=s['lens'],sky=s['sky'],plants=pl,cast=[dict(who=c['name'],walks=c['walk'],foot_slip_m_s=round(c.get('slip',0),2)) for c in V.CAST],cast_check=[str(b) for b in bad] or 'passed',camera_path_m=[[round(float(v),2) for v in q] for q in K],mean_seconds_per_frame=round(float(np.mean(T)),1) if T else None),open(f'{d}/record-{a.offset}.json','w'),indent=1)
