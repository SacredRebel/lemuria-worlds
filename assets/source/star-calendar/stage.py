"""The whole world in one Blender scene (Cycles): editable .blend, previews and native 4K renders.
usage: stage.py DATA PLANTS MOD OUT --shots a,b --w 960 --h 540 --spp 48 [--blend file] [--frames n]
Each shot also writes depth-aware haze from the position pass, so mist sits in the valleys."""
import sys,os,json,math,argparse,numpy as np,time
import bpy,bl,props,water,caves
from mathutils import Matrix,Vector
from build import zone_objects,rim,terrain,boxuv
from worldplan import *
from kit import Kit
a=argparse.ArgumentParser();a.add_argument('data');a.add_argument('plants');a.add_argument('hdri');a.add_argument('out')
a.add_argument('--shots',default='');a.add_argument('--w',type=int,default=960);a.add_argument('--h',type=int,default=540);a.add_argument('--spp',type=int,default=48);a.add_argument('--blend');a.add_argument('--threads',type=int,default=0);a.add_argument('--fly',default='');a.add_argument('--noplants',action='store_true');A=a.parse_args()
# name: camera (x,n,h), look at, lens mm, light, haze density, exposure
SHOTS=json.load(open(A.data+'/shots.json'))
def flame(x,n,h,r=.3): return x,n,h
def build():
    t0=time.time();bl.reset();sc=bpy.context.scene;obs,col,an,lamps=zone_objects(1);q=np.load(os.environ['CAVE']);CV,CF,CN=q['V'],q['F'],q['N'];P,F,N,uv=boxuv(CV,CF,CN,5.);bl.mesh('caves',P,F,uv,None,[bl.material('cave')],None,'all',N)
    k=Kit(0,0,0,180,1)
    for p,s,L in caves.formations(CV,CN): r=.10+L*.13;k.lathe(p[0],p[1],p[2]-s*.15,[(r*1.5,0),(r,s*L*.12),(r*.62,s*L*.45),(r*.3,s*L*.8),(.015,s*L)] if s>0 else [(.015,-L),(r*.3,-L*.8),(r*.62,-L*.45),(r,-L*.12),(r*1.5,0)],'cave',7)
    bl.obj('formations',k.parts,smooth=('cave',));o=bl.obj('rim',rim().parts,smooth=('cave',));o.location=(CENOTE['x'],CENOTE['n'],0)
    # ---- ground
    TV,TF,H=terrain();X,N,_=grid();m,tr=path_mask(X,N);gy,gx=np.gradient(H,CELL);sl=np.hypot(gx,gy);river,_=seg_dist(X,N,smooth_poly(RIVER))
    rock=smooth(.75,1.25,sl);wet=np.maximum(1-smooth(RIVER_W*.6,RIVER_W*1.5,river),1-smooth(POOL[2]*.8,POOL[2]*1.3,np.hypot(X-POOL[0],N-POOL[1])));city=1-smooth(4,46,box_dist(X,N,0,10,100,96));grass=np.clip(city*.85*smooth(.32,.55,fbm(X/9,N/9,91))+.12,0,1)
    mt=bpy.data.materials.new('terrain');mt.use_nodes=True;T=mt.node_tree;nn=T.nodes;L=T.links;b=nn['Principled BSDF'];g=nn.new('ShaderNodeNewGeometry')
    def tex(name,scale,tint,sat=1):
        mp=nn.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1/scale,)*3;L.new(g.outputs['Position'],mp.inputs[0]);r=[]
        for f,d in zip(bl.pbr(name)[:2],(False,True)): i=nn.new('ShaderNodeTexImage');i.image=bl.img(f,d);i.projection='BOX';i.projection_blend=.3;L.new(mp.outputs[0],i.inputs[0]);r.append(i.outputs[0])
        x=nn.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;L.new(r[0],x.inputs[6]);x.inputs[7].default_value=(*tint,1);o=x.outputs[2]
        if name.startswith('marble'): h=nn.new('ShaderNodeHueSaturation');h.inputs['Saturation'].default_value=.42;L.new(o,h.inputs['Color']);o=h.outputs[0]
        return o,r[1]
    def mx(a,c,f): x=nn.new('ShaderNodeMix');x.data_type='RGBA';L.new(a,x.inputs[6]);L.new(c,x.inputs[7]);L.new(f,x.inputs[0]);return x.outputs[2]
    c,no=tex('forest_leaves_03',3.2,(.80,.86,.62));lay=[('forrest_ground_01',4,(.75,1.0,.5),grass),('brown_mud_leaves_01',3,(.95,.95,.9),tr*.85),('cobblestone_large_01',3.6,(1.35,1.3,1.18),m),('marble_cliff_01',11,(.50,.58,.52),rock),('mossy_rock',4,(.6,.62,.55),wet*.9)]
    ter=bl.mesh('terrain',TV,TF,TV[:,:2]/4,None,[mt],None,'all')
    for i,(tn,s,tint,w) in enumerate(lay):
        at=ter.data.attributes.new(f'w{i}','FLOAT','POINT');at.data.foreach_set('value',np.asarray(w,'f4').ravel());q=nn.new('ShaderNodeAttribute');q.attribute_name=f'w{i}';c2,n2=tex(tn,s,tint);c=mx(c,c2,q.outputs[2]);no=mx(no,n2,q.outputs[2])
    L.new(c,b.inputs['Base Color']);b.inputs['Roughness'].default_value=.9;nm=nn.new('ShaderNodeNormalMap');nm.space='WORLD' if False else 'TANGENT';nm.inputs['Strength'].default_value=1.2;L.new(no,nm.inputs['Color']);L.new(nm.outputs[0],b.inputs['Normal'])
    # ---- water
    w=bpy.data.materials.new('water');w.use_nodes=True;T=w.node_tree;b=T.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.028,.085,.07,1);b.inputs['Roughness'].default_value=.04;b.inputs['IOR'].default_value=1.33;b.inputs['Alpha'].default_value=.86;nz=T.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=1.1;nz.inputs['Detail'].default_value=5;gg=T.nodes.new('ShaderNodeNewGeometry');T.links.new(gg.outputs['Position'],nz.inputs['Vector']);bp=T.nodes.new('ShaderNodeBump');bp.inputs['Distance'].default_value=.05;bp.inputs['Strength'].default_value=.6;T.links.new(nz.outputs[0],bp.inputs['Height']);T.links.new(bp.outputs[0],b.inputs['Normal'])
    f=bpy.data.materials.new('fall');f.use_nodes=True;T=f.node_tree;b=T.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.86,.92,.93,1);b.inputs['Roughness'].default_value=.35;uvn=T.nodes.new('ShaderNodeUVMap');mp=T.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(9,.8,1);nz=T.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=1.6;nz.inputs['Detail'].default_value=9;nz.inputs['Roughness'].default_value=.68;T.links.new(uvn.outputs[0],mp.inputs[0]);T.links.new(mp.outputs[0],nz.inputs['Vector']);r=T.nodes.new('ShaderNodeMapRange');r.inputs[1].default_value=.36;r.inputs[2].default_value=.66;r.inputs[3].default_value=.12;r.inputs[4].default_value=.97;T.links.new(nz.outputs[0],r.inputs[0]);T.links.new(r.outputs[0],b.inputs['Alpha'])
    for n,(V,Fq,U) in water.build().items(): bl.mesh('water_'+n,V,Fq,U,None,[f if 'fall' in n else w],None,'all')
    # ---- props
    P={n:bl.obj('p_'+n,k.parts,coll=bl.collection('library'),smooth=('clay','carved')) for n,k in props.build(1).items()};V,Fq,N=props.jaguar_statue();p,Fq,N,uv=boxuv(V,Fq,N,1.6);P['jaguar_statue']=bl.mesh('p_jaguar_statue',p,Fq,uv,None,[bl.material('rubble')],bl.collection('library'),'all',N)
    for i in json.load(open(A.data+'/placements.json'))['items']:
        o=bpy.data.objects.new(i['id'],P[i['prop']].data);bl.collection('props').objects.link(o);o.location=(i['x'],i['n'],i['h']);o.rotation_euler=(0,0,math.radians(180-i['yaw']));o.scale=(i.get('scale',1),)*3
        if i['id'].startswith('obs.ringA'): o.rotation_euler=(math.radians(62),0,.4)
        if i['id'].startswith('obs.ringB') and 'x' in i['id'][-1]: o.rotation_euler=(math.radians(100),0,1.3)
    bl.collection('library').hide_render=True;bl.collection('library').hide_viewport=True
    # ---- plants
    if not A.noplants:
        lib=bl.collection('plants_lib');before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=A.plants);new=[o for o in bpy.data.objects if o not in before];pm={o.name.split('.')[0]:o for o in new if o.type=='MESH'}
        for o in new: [c.objects.unlink(o) for c in o.users_collection];lib.objects.link(o)
        lib.hide_render=True;lib.hide_viewport=True;S=json.load(open(A.data+'/scatter.json'))['species'];D=np.fromfile(A.data+'/scatter.bin','<f4').reshape(-1,5);i=0;pc=bl.collection('plants')
        for s in S:
            for x,h,n,sc_,yaw in D[i:i+s['count']]: o=bpy.data.objects.new(s['id'],pm[s['id']+'_0'].data);pc.objects.link(o);o.location=(x,n,h);o.scale=(sc_,)*3;o.rotation_euler=(0,0,yaw)
            i+=s['count']
        for mm in bpy.data.materials:                                    # thin leaves let light through
            if mm.use_nodes and any(q in mm.name.lower() for q in('leaf','frond','fern','calathea','anthurium','shrub','pachira')) and 'terrain' not in mm.name:
                T=mm.node_tree;b=T.nodes.get('Principled BSDF');
                if b: b.inputs['Metallic'].default_value=0;b.inputs['Transmission Weight'].default_value=.0;b.inputs['Subsurface Weight'].default_value=.0;b.inputs['Specular IOR Level'].default_value=.35
                if b and b.inputs['Base Color'].links:
                    l0=b.inputs['Base Color'].links[0].from_socket;h0=T.nodes.new('ShaderNodeHueSaturation');h0.inputs['Value'].default_value=2.1 if mm.name.startswith('leaf') else 1.35;h0.inputs['Saturation'].default_value=.95;T.links.new(l0,h0.inputs['Color']);T.links.new(h0.outputs[0],b.inputs['Base Color'])
                    if mm.name.startswith(('leaf','frond')): g=T.nodes.new('ShaderNodeNewGeometry');mr=T.nodes.new('ShaderNodeMapRange');mr.inputs[3].default_value=1;mr.inputs[4].default_value=-1;T.links.new(g.outputs['Backfacing'],mr.inputs[0]);vm=T.nodes.new('ShaderNodeVectorMath');vm.operation='SCALE';T.links.new(g.outputs['Normal'],vm.inputs[0]);T.links.new(mr.outputs[0],vm.inputs[3]);T.links.new(vm.outputs[0],b.inputs['Normal'])
                    tl=T.nodes.new('ShaderNodeBsdfTranslucent');s0=b.inputs['Base Color'].links[0].from_socket;hs=T.nodes.new('ShaderNodeHueSaturation');hs.inputs['Value'].default_value=1.6;T.links.new(s0,hs.inputs['Color']);T.links.new(hs.outputs[0],tl.inputs[0]);ad=T.nodes.new('ShaderNodeMixShader');ad.inputs[0].default_value=.30;tr_=T.nodes.new('ShaderNodeBsdfTransparent');mk=T.nodes.new('ShaderNodeMixShader');out=T.nodes['Material Output'];al=b.inputs['Alpha'].links[0].from_socket if b.inputs['Alpha'].links else None
                    if al: T.links.remove(b.inputs['Alpha'].links[0]);b.inputs['Alpha'].default_value=1
                    T.links.new(b.outputs[0],ad.inputs[1]);T.links.new(tl.outputs[0],ad.inputs[2])
                    if al: T.links.new(al,mk.inputs[0]);T.links.new(tr_.outputs[0],mk.inputs[1]);T.links.new(ad.outputs[0],mk.inputs[2]);T.links.new(mk.outputs[0],out.inputs[0])
                    else: T.links.new(ad.outputs[0],out.inputs[0])
    # ---- lamps
    fl=bpy.data.materials.new('flame');fl.use_nodes=True;b=fl.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(0,0,0,1);b.inputs['Emission Color'].default_value=(1,.36,.07,1);b.inputs['Emission Strength'].default_value=9;kk=Kit();kk.lathe(0,0,0,[(.0,0),(.17,.1),(.19,.26),(.09,.5),(.0,.78)],'x',9);me=bl.obj('p_flame',{'glow':kk.parts['x']},coll=bl.collection('library'),smooth=('glow',)).data;me.materials.clear();me.materials.append(fl)
    COL=dict(fire=(1,.48,.16),star=(.35,.85,1),water=(.22,.75,.72));PW=dict(fire=420,star=520,water=420)
    for i,l in enumerate(lamps):
        d=bpy.data.lights.new(f'lamp{i}','POINT');d.color=COL.get(l['kind'],COL['fire']);d.energy=PW.get(l['kind'],300)*(l['r']/14)**1.6;d.shadow_soft_size=.25;o=bpy.data.objects.new(f"lamp_{l['zone']}_{i}",d);bl.collection('lamps').objects.link(o);o.location=(l['x'],l['n'],l['h'])
        if l.get('flame'): d.shadow_soft_size=.12;q=bpy.data.objects.new(f'flame{i}',me);bl.collection('props').objects.link(q);q.location=(l['x'],l['n'],l['flame']);q.visible_shadow=False;q.rotation_euler=(0,0,i)
    print('scene',round(time.time()-t0,1),'s',len(bpy.data.objects),'objects');return sc
def grass(P):
    """every blade near the camera in one mesh"""
    r=np.random.default_rng(4);V=[];F=[]
    for i in range(30):
        a,b=r.uniform(0,6.28,2);R=.16*math.sqrt(r.random());x,y=math.cos(a)*R,math.sin(a)*R;H=r.uniform(.12,.36);L=H*r.uniform(.2,.8);w=.0055;c,s=math.cos(b),math.sin(b);n=len(V)
        for t,q in((0,1),(.5,.8),(1,.08)): V+=[(x+c*L*t*t-s*w*q,y+s*L*t*t+c*w*q,H*t),(x+c*L*t*t+s*w*q,y+s*L*t*t-c*w*q,H*t)]
        F+=[(n,n+1,n+3,n+2),(n+2,n+3,n+5,n+4)]
    V=np.array(V);F=np.array(F);m=bpy.data.materials.get('blade')
    if not m:
        m=bpy.data.materials.new('blade');m.use_nodes=True;T=m.node_tree;b=T.nodes['Principled BSDF'];o=T.nodes.new('ShaderNodeNewGeometry');cr=T.nodes.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(.055,.11,.018,1);cr.color_ramp.elements[1].color=(.16,.20,.045,1);T.links.new(o.outputs['Random Per Island'],cr.inputs[0]);T.links.new(cr.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.6
    c,s=np.cos(P[:,4]),np.sin(P[:,4]);S=P[:,3];x=(V[None,:,0]*c[:,None]-V[None,:,1]*s[:,None])*S[:,None]+P[:,0:1];y=(V[None,:,0]*s[:,None]+V[None,:,1]*c[:,None])*S[:,None]+P[:,2:3];z=V[None,:,2]*S[:,None]+P[:,1:2]
    return bl.mesh('grass',np.stack([x,y,z],-1).reshape(-1,3),(F[None]+np.arange(len(P))[:,None,None]*len(V)).reshape(-1,4),None,None,[m])
def light(sc,kind):
    w=bpy.data.worlds.get('sky') or bpy.data.worlds.new('sky');sc.world=w;w.use_nodes=True;T=w.node_tree;T.nodes.clear();o=T.nodes.new('ShaderNodeOutputWorld');b=T.nodes.new('ShaderNodeBackground');e=T.nodes.new('ShaderNodeTexEnvironment');mp=T.nodes.new('ShaderNodeMapping');tc=T.nodes.new('ShaderNodeTexCoord');T.links.new(tc.outputs[0],mp.inputs[0]);T.links.new(mp.outputs[0],e.inputs[0]);T.links.new(e.outputs[0],b.inputs[0]);T.links.new(b.outputs[0],o.inputs[0])
    K=dict(day=('kloofendal_48d_partly_cloudy_puresky',1.0,(1,.90,.74),4.6,(40,215),0),morning=('kloofendal_28d_misty_puresky',1.0,(1,.76,.50),4.6,(20,118),0),gold=('qwantani_dawn_puresky',1.25,(1,.62,.33),4.2,(11,250),0),night=('rogland_moonlit_night',.5,(.55,.68,1),.45,(38,200),0))[kind]
    e.image=bpy.data.images.load(f'{A.hdri}/{K[0]}_2k.hdr',check_existing=True);b.inputs[1].default_value=K[1];su=bpy.data.objects.get('Sun')
    if not su: su=bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN'));sc.collection.objects.link(su)
    su.data.color=K[2];su.data.energy=K[3];su.data.angle=.012;el,az=K[4];el,az=math.radians(el),math.radians(az);su.rotation_euler=Vector((math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el))).to_track_quat('Z','Y').to_euler();return K
def shoot(sc,name,cam,look,lens,kind,haze,ex,path):
    K=light(sc,kind);c=bpy.data.objects.get('Cam')
    if not c: c=bpy.data.objects.new('Cam',bpy.data.cameras.new('Cam'));sc.collection.objects.link(c)
    if not A.noplants and cam[2]<60 and cam[2]>-3:
        import scatter
        o=bpy.data.objects.get('grass')
        if o: me=o.data;bpy.data.objects.remove(o);bpy.data.meshes.remove(me)
        grass(scatter.tufts(cam[0]+(look[0]-cam[0])*.25,cam[1]+(look[1]-cam[1])*.25,32,.36))
    c.location=(cam[0],cam[1],cam[2]);c.rotation_euler=(Vector((look[0],look[1],look[2]))-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=lens;c.data.clip_end=1500;c.data.clip_start=.05;sc.camera=c
    r=sc.render;r.engine='CYCLES';r.resolution_x,r.resolution_y=A.w,A.h;r.resolution_percentage=100;cy=sc.cycles;cy.device='CPU';cy.samples=A.spp;cy.use_adaptive_sampling=True;cy.adaptive_threshold=.03;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE';cy.max_bounces=5;cy.diffuse_bounces=3;cy.glossy_bounces=2;cy.transparent_max_bounces=14;cy.sample_clamp_indirect=6;cy.use_light_tree=True;cy.caustics_reflective=cy.caustics_refractive=False;r.use_persistent_data=True
    if A.threads: r.threads_mode='FIXED';r.threads=A.threads
    vl=sc.view_layers[0];vl.use_pass_position=True;sc.view_settings.view_transform='Raw' if False else 'Standard'
    r.image_settings.media_type='MULTI_LAYER_IMAGE';r.image_settings.file_format='OPEN_EXR_MULTILAYER';r.image_settings.color_depth='32';r.filepath=path+'.exr';t=time.time();bpy.ops.render.render(write_still=True);json.dump(dict(cam=cam,haze=haze,ex=ex,kind=kind,sun=K[4]),open(path+'.json','w'));print('shot',name,round(time.time()-t,1),'s',flush=True)
if __name__=='__main__':
    sc=build();os.makedirs(A.out,exist_ok=True)
    if A.blend: light(sc,'day');bpy.ops.file.pack_all() if os.environ.get('PACK') else None;bpy.ops.wm.save_as_mainfile(filepath=A.blend,compress=True);print('blend',os.path.getsize(A.blend)//2**20,'MB')
    for n in filter(None,A.shots.split(',')): s=SHOTS[n];shoot(sc,n,s['cam'],s['look'],s['lens'],s['light'],s['haze'],s['ex'],f'{A.out}/{n}')
