"""Render leaf clumps from CC0 scans to 2x2 alpha sheets for the real-time trees; draw the palm frond sheet."""
import bpy,sys,os,math,numpy as np,random
MOD=sys.argv[1];OUT=sys.argv[2];os.makedirs(OUT,exist_ok=True)
from flora import frond_texture
frond_texture(OUT+'/frond.png')
def sheet(name,mod,pick,scale,count,tint):
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;bpy.ops.import_scene.gltf(filepath=f'{MOD}/{mod}/{mod}.gltf');src=[o for o in bpy.data.objects if o.type=='MESH' and any(p in o.name for p in pick)]
    for o in bpy.data.objects:o.hide_render=True
    sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.film_transparent=True;sc.render.resolution_x=sc.render.resolution_y=512;sc.view_settings.view_transform='Standard'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.95
    s=bpy.data.objects.new('s',bpy.data.lights.new('s','SUN'));s.data.energy=1.4;s.data.angle=.5;s.rotation_euler=(.5,.2,0);sc.collection.objects.link(s)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));cam.data.type='ORTHO';cam.data.ortho_scale=2.0;cam.location=(0,0,6);sc.collection.objects.link(cam);sc.camera=cam
    from PIL import Image;S=Image.new('RGBA',(1024,1024));r=random.Random(5)
    for k in range(4):
        made=[]
        for i in range(count):
            q=r.choice(src);o=bpy.data.objects.new('i',q.data);sc.collection.objects.link(o);made.append(o);c=np.mean([list(v) for v in q.bound_box],0);a=r.uniform(0,6.28);d=math.sqrt(r.random())*.60;sz=max(q.dimensions);z=scale/sz*r.uniform(.7,1.1);from mathutils import Matrix,Vector,Euler
            M=Matrix.Translation((math.cos(a)*d,math.sin(a)*d,r.uniform(-.5,.5)))@Euler((r.uniform(-1.1,1.1),r.uniform(-1.1,1.1),r.uniform(0,6.28))).to_matrix().to_4x4()@Matrix.Scale(z,4)@Matrix.Translation(-Vector(c));o.matrix_world=M
        sc.render.filepath=f'{OUT}/_t.png';bpy.ops.render.render(write_still=True);im=Image.open(f'{OUT}/_t.png').convert('RGBA');S.paste(im,((k%2)*512,(1-k//2)*512))
        for o in made:bpy.data.objects.remove(o)
    a=np.array(S).astype('f4');al=a[...,3];from scipy import ndimage as nd
    ix=nd.distance_transform_edt(al<140,return_distances=False,return_indices=True);a[...,:3]=np.clip(a[...,:3][ix[0],ix[1]]*np.array(tint),0,255);a[...,3]=np.clip((al-60)*1.6,0,255);Image.fromarray(a.astype('u1')).save(f'{OUT}/{name}.png');os.remove(f'{OUT}/_t.png');print(name,(al>128).mean())
sheet('leafA','pachira_aquatica_01',['leaves_b'],.95,16,(.95,1.0,.8));sheet('leafB','pachira_aquatica_01',['leaves_c','leaves_a'],1.0,11,(1.25,1.18,.72))
