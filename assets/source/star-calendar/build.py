"""Build one detail level of everything: geometry, baked sky visibility, GLB files, collision, anchors.
usage: build.py OUT detail(0|1)"""
import sys,os,json,struct,numpy as np,math,time
if __name__=='__main__': OUT=sys.argv[1];D=int(sys.argv[2]);os.makedirs(OUT,exist_ok=True)
import bpy,bl,zones,caves,props
from worldplan import *
from kit import Kit,UVM
def write_glb(path,meshes,extras=None):
    """tiny GLB writer for plain position/index meshes. meshes: name -> (V glTF axes, F)"""
    b=b'';acc=[];bv=[];ms=[];nd=[]
    for n,(V,F) in meshes.items():
        V=np.asarray(V,'<f4');I=np.asarray(F,'<u4').ravel()
        for a,t in((V,34962),(I,34963)): bv.append(dict(buffer=0,byteOffset=len(b),byteLength=a.nbytes,target=t));b+=a.tobytes()
        acc+=[dict(bufferView=len(bv)-2,componentType=5126,count=len(V),type='VEC3',min=V.min(0).tolist(),max=V.max(0).tolist()),dict(bufferView=len(bv)-1,componentType=5125,count=len(I),type='SCALAR')]
        ms.append(dict(name=n,primitives=[dict(attributes=dict(POSITION=len(acc)-2),indices=len(acc)-1)]));nd.append(dict(name=n,mesh=len(ms)-1))
    j=json.dumps(dict(asset=dict(version='2.0',generator='L75-02',extras=extras or {}),scene=0,scenes=[dict(nodes=list(range(len(nd))))],nodes=nd,meshes=ms,accessors=acc,bufferViews=bv,buffers=[dict(byteLength=len(b))])).encode();j+=b' '*(-len(j)%4)
    open(path,'wb').write(struct.pack('<III',0x46546C67,2,28+len(j)+len(b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(b),0x004E4942)+b)
gl=lambda V:np.stack([V[:,0],V[:,2],-V[:,1]],-1)
def boxuv(V,F,N,s):
    fn=np.abs(N[F].sum(1));ax=fn.argmax(1);key=F*3+ax[:,None];u,i=np.unique(key.ravel(),return_inverse=True);v=u//3;a=u%3;P=V[v]
    uv=np.where((a==0)[:,None],P[:,[1,2]],np.where((a==1)[:,None],P[:,[0,2]],P[:,[0,1]]))/s;return P,i.reshape(-1,3),N[v],uv
def zone_objects(d):
    obs={};col={};an={};lamps=[]
    for z,f in zones.ZONES.items():
        base=np.array(Z[z][:2]+(Z[z][2],) if z in Z else (0,0,0),float);parts={}
        for k in zones.flat(f(d)):
            for m,p in k.parts.items():
                q=parts.setdefault(m,dict(v=[],f=[],uv=[],n=0));V=np.concatenate(p['v'])@k.R.T+k.o-base;q['v'].append(V);q['f'].append(np.concatenate(p['f'])+q['n']);q['uv'].append(np.concatenate(p['uv']));q['n']+=len(V)
            col.setdefault(z,[]).extend(k.col);an.update({n:dict(a,zone=z) for n,a in k.anchors.items()});lamps+=[dict(l,zone=z) for l in k.lamps]
        o=bl.obj(z,parts,smooth=('clay','carved'));o.location=base;obs[z]=o
    return obs,col,an,lamps
def rim():
    """natural lip of the cenote, hiding the cut in the ground"""
    c=CENOTE;r0=c['r'];k=Kit(c['x'],c['n'],0,180,1);n=72;R=[(c['r']-.5,-2.2),(c['r']-.6,-.1),(c['r']+.6,.16),(c['r']+2.6,.12),(c['r']+4.6,-.25)];V=[];F=[]
    for r,h in R:
        for i in range(n): a=i*math.tau/n;q=.35*math.sin(a*9)+.22*math.sin(a*17+1);V.append((math.cos(a)*(r+q),math.sin(a)*(r+q),h+(.12*math.sin(a*13+r) if 0>=h>-1 else 0)))
    for j in range(len(R)-1):
        for i in range(n): a=j*n+i;b=j*n+(i+1)%n;F.append((a,b,b+n,a+n))
    k.tri_mesh(V,[f[::-1] for f in F] if False else F,'cave',uv=[(math.atan2(v[1],v[0])*r0/5,(math.hypot(v[0],v[1])*.9-v[2])/5) for v in V],col=True);k.col[-1]=(k.col[-1][0],np.concatenate([np.array(F)[:,:3],np.array(F)[:,[0,2,3]]]));return k
def terrain():
    X,N,H=grid();n=X.shape[0];V=np.stack([X,N,H],-1).reshape(-1,3);i=(np.arange(n-1)[None,:]+np.arange(n-1)[:,None]*n).ravel();F=np.concatenate([np.stack([i,i+1,i+n+1],-1),np.stack([i,i+n+1,i+n],-1)]);c=V[F].mean(1);hole=in_hole(c[:,0],c[:,1]);return V,F[~hole],H
if __name__=='__main__':
    t0=time.time();bl.reset();sc=bpy.context.scene;obs,col,an,lamps=zone_objects(D)
    cp=os.environ['CAVE']
    if os.path.exists(cp): q=np.load(cp);CV,CF,CN=q['V'],q['F'],q['N']
    else: CV,CF,CN=caves.build();np.savez(cp,V=CV,F=CF,N=CN)
    P,F,N,uv=boxuv(CV,CF,CN,5.);cave=bl.mesh('caves',P,F,uv,None,[bl.material('cave')],None,'all',N);obs['caves']=cave
    k=Kit(0,0,0,180,D)                                                # stalactites, stalagmites
    for p,s,L in caves.formations(CV,CN): r=.10+L*.13;k.lathe(p[0],p[1],p[2]-s*.15,[(r*1.5,0),(r,s*L*.12),(r*.62,s*L*.45),(r*.3,s*L*.8),(.015,s*L)] if s>0 else [(.015,-L),(r*.3,-L*.8),(r*.62,-L*.45),(r,-L*.12),(r*1.5,0)],'cave',7)
    for m,p in rim().parts.items(): k.parts.setdefault('cave',dict(v=[],f=[],uv=[],n=0));q=k.parts['cave'];q['v'].append(np.concatenate(p['v'])+[CENOTE['x'],CENOTE['n'],0]);q['f'].append(np.concatenate(p['f'])+q['n']);q['uv'].append(np.concatenate(p['uv']))
    obs['formations']=bl.obj('formations',k.parts,smooth=('cave',))
    TV,TF,H=terrain();ter=bl.mesh('terrain',TV,TF,TV[:,:2]/4,None,[bl.material('soil')],None,'all')
    # ---- sky visibility into vertex colours
    sc.render.engine='CYCLES';sc.cycles.samples=40;sc.cycles.device='CPU';w=bpy.data.worlds.new('w');sc.world=w;w.light_settings.distance=22
    allo=list(obs.values())+[ter]
    for o in allo:
        a=o.data.color_attributes.new('AO','BYTE_COLOR','POINT');o.data.color_attributes.active_color=a;o.data.color_attributes.render_color_index=0;o.select_set(True)
        for m in o.data.materials: m.use_backface_culling=False
    bpy.context.view_layer.objects.active=ter;sc.render.bake.target='VERTEX_COLORS';None if os.environ.get('NOBAKE') else bpy.ops.object.bake(type='AO',target='VERTEX_COLORS');print('baked',round(time.time()-t0,1))
    def ao(o): a=np.zeros(len(o.data.vertices)*4,'f4');o.data.color_attributes['AO'].data.foreach_get('color',a);return a.reshape(-1,4)[:,0]
    for o in allo:                                                    # lift the pinched seam values, keep caves dark
        v=ao(o);v=np.clip(v,0,1)**.62;q=np.ones((len(v),4),'f4');q[:,:3]=v[:,None];o.data.color_attributes['AO'].data.foreach_set('color',q.ravel())
    os.makedirs(f'{OUT}/glb',exist_ok=True)
    def export(o,p): 
        bpy.ops.object.select_all(action='DESELECT');[x.select_set(True) for x in (o if isinstance(o,list) else [o])];bpy.ops.export_scene.gltf(filepath=p,use_selection=True,export_image_format='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_active_vertex_color_when_no_material=True,export_yup=True,export_animations=False)
    if not os.environ.get('NOBAKE'):
        for n,o in obs.items(): export(o,f'{OUT}/glb/{n}_{D}.glb')
    if D==1:
        t=ao(ter).reshape(H.shape);H.astype('<f4').tofile(OUT+'/height.bin');X,N,_=grid();m,tr=path_mask(X,N);e=1.;gy,gx=np.gradient(H,CELL);sl=np.hypot(gx,gy);river,_=seg_dist(X,N,smooth_poly(RIVER))
        rock=smooth(.75,1.25,sl);wet=np.maximum(1-smooth(RIVER_W*.6,RIVER_W*1.5,river),1-smooth(POOL[2]*.8,POOL[2]*1.3,np.hypot(X-POOL[0],N-POOL[1])));city=1-smooth(4,46,box_dist(X,N,0,10,100,96));grass=np.clip(city*.85*smooth(.32,.55,fbm(X/9,N/9,91))+.12,0,1)
        from PIL import Image
        Image.fromarray((np.stack([grass,np.maximum(tr,m),rock],-1)*255).clip(0,255).astype('u1')).save(OUT+'/splat.png');Image.fromarray((np.stack([t,wet,t*0],-1)*255).clip(0,255).astype('u1')).save(OUT+'/terrain_ao.png')
        Image.fromarray(((H+16)/144*65535).clip(0,65535).astype('u2')).save(OUT+'/height16.png')
        json.dump(dict(schema='l75.anchors/1',axes='x east, n north, h up; yaw degrees clockwise from north',anchors=an,lamps=lamps),open(OUT+'/anchors.json','w'),indent=1)
        M={};
        for z,l in col.items():
            vs=[];fs=[];n=0
            for V,F in l: vs.append(gl(V));fs.append(F+n);n+=len(V)
            M['col_'+z]=(np.concatenate(vs),np.concatenate(fs))
        M['col_terrain']=(gl(TV),TF);M['col_caves']=(gl(CV),CF);r=rim().col[0];M['col_rim']=(gl(r[0]),r[1]);write_glb(OUT+'/collision.glb',M,dict(note='static collision, one mesh per zone; terrain has holes at the cenote and the three hidden stairs'))
        if os.environ.get('NOBAKE'): print('collision only',round(time.time()-t0,1));sys.exit()
        # props
        for o in allo: o.hide_render=True;o.location.z+=500
        ps=[]
        for n,k in props.build(1).items(): ps.append(bl.obj(n,k.parts,smooth=('clay','carved','leaf')))
        V,F,N=props.jaguar_statue();P,F,N,uv=boxuv(V,F,N,1.6);s=bl.mesh('jaguar_statue',P,F,uv,None,[bl.material('rubble')],None,'all',N);d=s.modifiers.new('d','DECIMATE');d.ratio=.45;ps.append(s);bpy.context.view_layer.objects.active=s;bpy.ops.object.modifier_apply(modifier='d')
        export(ps,f'{OUT}/glb/props.glb')
        import water;ws=[bl.mesh(n,V,F,U,None,[bl.material('jade')],None,'all') for n,(V,F,U) in water.build().items()];export(ws,f'{OUT}/glb/water.glb')
    print('done',D,round(time.time()-t0,1),len(an),'anchors')
