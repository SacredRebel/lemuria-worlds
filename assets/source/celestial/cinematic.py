"""The detailed version of the kingdom, for stills and films: the same islands at more than twice the detail, with 4K
stone and turf, real glass, a sun, a painted nebula, a sea of cloud and five cameras, saved as one editable .blend.
  python build.py cinematic [--render] [--only name] [--samples n] [--size 1920x1080]
Writes app/.cache/celestial/cinematic/celestial-kingdom.blend (textures packed) and, with --render, one PNG per camera."""
import sys,math,time,random
import numpy as np,bpy
from mathutils import Vector
from PIL import Image
import islands,things
from build import CACHE,MATS,material,mesh,grade,wipe,lin
from kit import TAU
OUT=CACHE/'cinematic'
SUN=np.array([.80,.34,-.42]);SUN/=np.linalg.norm(SUN)
def B(x,y,z):return(x,-z,y)                      # game axes to Blender axes
def noise(x,y,seed=0):
    xi,yi=np.floor(x).astype(np.int64),np.floor(y).astype(np.int64);f,g=x-xi,y-yi;f,g=f*f*(3-2*f),g*g*(3-2*g)
    h=lambda a,b:((np.sin(a*127.1+b*311.7+seed*74.7)*43758.5453)%1);return (h(xi,yi)*(1-f)+h(xi+1,yi)*f)*(1-g)+(h(xi,yi+1)*(1-f)+h(xi+1,yi+1)*f)*g
def images():
    """4K colour, normal and roughness, re-encoded so the file stays a size that can be passed on."""
    d=grade();t=OUT/'textures';t.mkdir(parents=True,exist_ok=True);got={}
    for n in('marble','rock','grass','floor'):
        for part,src in(('colour',d/f'{n}_4k.jpg'),('normal',CACHE/f'{n}_nor_4k.jpg'),('rough',CACHE/f'{n}_rough_4k.jpg')):
            f=t/f'{n}-{part}-4k.jpg'
            if not f.exists():
                im=Image.open(src).convert('L' if part=='rough' else 'RGB');im.save(f,quality=86)
            i=bpy.data.images.load(str(f));i.colorspace_settings.name='sRGB' if part=='colour' else 'Non-Color';i.pack();got[n,part]=i
    m=bpy.data.images.load(str(CACHE/'moon.jpg'));m.pack();got['moon']=m;return got
def dress(I):
    """Gives the plain named materials of build.py their full surfaces."""
    for n in MATS:material(n)
    for n,scale,bump,solid in(('marble',.24,.5,False),('floor',.36,.7,False),('rock',.075,1.4,True),('grass',.33,.9,True)):
        m=bpy.data.materials[n];t=m.node_tree;N,L=t.nodes,t.links;b=N['Principled BSDF'];co=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale,)*3
        if solid:g=N.new('ShaderNodeNewGeometry');L.new(g.outputs['Position'],mp.inputs['Vector'])
        else:L.new(co.outputs['UV'],mp.inputs['Vector'])
        def tex(part):
            x=N.new('ShaderNodeTexImage');x.image=I[n,part]
            if solid:x.projection='BOX';x.projection_blend=.35
            L.new(mp.outputs['Vector'],x.inputs['Vector']);return x.outputs['Color']
        c=tex('colour')
        if solid: # broad changes of colour, so nothing repeats over a whole island
            g=N.new('ShaderNodeNewGeometry');q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=.035 if n=='grass' else .02;q.inputs['Detail'].default_value=5;L.new(g.outputs['Position'],q.inputs['Vector'])
            r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.36;r.color_ramp.elements[1].position=.66;a,z=((.62,.86,.72,1),(1.25,1.12,.72,1)) if n=='grass' else ((.78,.74,1.02,1),(1.22,1.02,.86,1));r.color_ramp.elements[0].color=a;r.color_ramp.elements[1].color=z;L.new(q.outputs['Fac'],r.inputs['Fac'])
            x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs['Factor'].default_value=1;L.new(c,x.inputs['A']);L.new(r.outputs['Color'],x.inputs['B']);c=x.outputs['Result']
        L.new(c,b.inputs['Base Color']);L.new(tex('rough'),b.inputs['Roughness'])
        bw=N.new('ShaderNodeRGBToBW');bm=N.new('ShaderNodeBump');bm.inputs['Distance'].default_value=.02*bump/scale*.2;bm.inputs['Strength'].default_value=.55
        if solid:L.new(c,bw.inputs['Color']);L.new(bw.outputs['Val'],bm.inputs['Height']);L.new(bm.outputs['Normal'],b.inputs['Normal'])
        else:nm=N.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=bump;L.new(tex('normal'),nm.inputs['Color']);L.new(nm.outputs['Normal'],b.inputs['Normal'])
    for n,ior,tr,ro in(('crystal',1.45,.92,.03),('water',1.33,.55,.04)):
        b=bpy.data.materials[n].node_tree.nodes['Principled BSDF'];b.inputs['Alpha'].default_value=1;b.inputs['Transmission Weight'].default_value=tr;b.inputs['IOR'].default_value=ior;b.inputs['Roughness'].default_value=ro
    for n in('foliage','leaf','pine','bloom','gleaf','petalA','petalB','blade'): # leaves let half the light through
        t=bpy.data.materials[n].node_tree;b=t.nodes['Principled BSDF'];u=t.nodes.new('ShaderNodeBsdfTranslucent');x=t.nodes.new('ShaderNodeMixShader');g=t.nodes.new('ShaderNodeNewGeometry');c=np.minimum(1,lin(MATS[n][0])*1.35);u.inputs['Color'].default_value=(*c,1);b.inputs['Base Color'].default_value=(*c,1);x.inputs['Fac'].default_value=.5
        t.links.new(g.outputs['True Normal'],b.inputs['Normal']);t.links.new(g.outputs['True Normal'],u.inputs['Normal']);t.links.new(b.outputs['BSDF'],x.inputs[1]);t.links.new(u.outputs['BSDF'],x.inputs[2]);t.links.new(x.outputs['Shader'],t.nodes['Material Output'].inputs['Surface'])
    m=bpy.data.materials['moon'];t=m.node_tree;x=t.nodes.new('ShaderNodeTexImage');x.image=I['moon'];t.links.new(x.outputs['Color'],t.nodes['Principled BSDF'].inputs['Base Color'])
    m=bpy.data.materials['falls'];t=m.node_tree;co=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(26,1.6,1);q=t.nodes.new('ShaderNodeTexNoise');q.inputs['Detail'].default_value=4;r=t.nodes.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=.38;r.inputs['From Max'].default_value=.62;r.inputs['To Min'].default_value=.12;r.inputs['To Max'].default_value=.95
    t.links.new(co.outputs['UV'],mp.inputs['Vector']);t.links.new(mp.outputs['Vector'],q.inputs['Vector']);t.links.new(q.outputs['Fac'],r.inputs['Value']);t.links.new(r.outputs['Result'],t.nodes['Principled BSDF'].inputs['Alpha'])
def sky():
    """Deep blue overhead, amber where the sun is, and a river of coloured cloud between them."""
    w=bpy.data.worlds.new('Celestial sky');bpy.context.scene.world=w;w.use_nodes=True;t=w.node_tree;N,L=t.nodes,t.links;bg=N['Background'];g=N.new('ShaderNodeTexCoord').outputs['Generated']
    def m(op,a,b=None,c=None):
        x=N.new('ShaderNodeMath');x.operation=op
        for i,v in enumerate((a,b,c)):
            if v is None:continue
            if isinstance(v,(int,float)):x.inputs[i].default_value=v
            else:L.new(v,x.inputs[i])
        return x.outputs[0]
    def dot(v):x=N.new('ShaderNodeVectorMath');x.operation='DOT_PRODUCT';L.new(g,x.inputs[0]);x.inputs[1].default_value=v;return x.outputs['Value']
    def ramp(f,*e):
        r=N.new('ShaderNodeValToRGB');E=r.color_ramp.elements
        while len(E)<len(e):E.new(.5)
        for q,(p,c) in zip(E,e):q.position=p;q.color=(*c,1)
        L.new(f,r.inputs['Fac']);return r.outputs['Color']
    def mix(f,a,b,k='MIX'):
        x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type=k
        if isinstance(f,(int,float)):x.inputs['Factor'].default_value=f
        else:L.new(f,x.inputs['Factor'])
        for s,v in(('A',a),('B',b)):
            if isinstance(v,tuple):x.inputs[s].default_value=(*v,1)
            else:L.new(v,x.inputs[s])
        return x.outputs['Result']
    def cloud(scale,detail,warp,seed):
        x=N.new('ShaderNodeTexNoise');x.noise_dimensions='4D';x.inputs['W'].default_value=seed;x.inputs['Scale'].default_value=scale;x.inputs['Detail'].default_value=detail;x.inputs['Distortion'].default_value=warp;L.new(g,x.inputs['Vector']);return x.outputs['Fac']
    up=N.new('ShaderNodeSeparateXYZ');L.new(g,up.inputs[0]);h=up.outputs['Z'];s=m('MAXIMUM',dot(B(*SUN)),0.)
    base=ramp(h,(0,(.16,.17,.46)),(.16,(.055,.10,.40)),(.62,(.010,.022,.12)));warm=ramp(h,(0,(1.05,.46,.18)),(.22,(.34,.18,.42)),(.7,(.02,.03,.15)))
    c=mix(m('POWER',s,2.6),base,warm);band=dot(B(.42,.46,.78));e=m('EXPONENT',m('MULTIPLY',m('POWER',m('ABSOLUTE',m('ADD',band,m('MULTIPLY',m('SUBTRACT',cloud(1.6,6,.6,3),.5),.6))),2.),-11.));high=m('SMOOTH_MIN',m('MULTIPLY',m('MAXIMUM',h,0),3.4),1.,.2)
    rose=m('MULTIPLY',m('POWER',m('MULTIPLY',m('MAXIMUM',m('SUBTRACT',cloud(2.2,9,1.4,1),.42),0),3.4),1.4),m('ADD',e,.25));blue=m('MULTIPLY',m('POWER',m('MULTIPLY',m('MAXIMUM',m('SUBTRACT',cloud(3.0,9,1.1,7),.46),0),3.6),1.3),m('ADD',e,.15))
    c=mix(m('MULTIPLY',rose,high),c,(.95,.20,.50),'ADD');c=mix(m('MULTIPLY',blue,high),c,(.10,.44,.95),'ADD')
    st=N.new('ShaderNodeTexVoronoi');st.inputs['Scale'].default_value=170;L.new(g,st.inputs['Vector']);star=m('MULTIPLY',m('LESS_THAN',st.outputs['Distance'],.055),m('MULTIPLY',high,1.6));c=mix(star,c,(1.,.95,.85),'ADD')
    L.new(c,bg.inputs['Color']);bg.inputs['Strength'].default_value=1.0
    l=bpy.data.lights.new('Sun','SUN');l.energy=5.2;l.angle=.012;l.color=(1,.74,.48);o=bpy.data.objects.new('Sun',l);bpy.context.collection.objects.link(o);o.rotation_euler=Vector(B(*SUN)).to_track_quat('Z','Y').to_euler()
def group(name):c=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(c);return c
def move(o,c):
    for q in list(o.users_collection):q.objects.unlink(o)
    c.objects.link(o);return o
def flat(name,colour,rough=.95,sss=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*colour,1);b.inputs['Roughness'].default_value=rough;b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(9,7,6);b.inputs['Subsurface Scale'].default_value=1.;return m
def clouds():
    """A sea of billows: domes of many sizes, taken by their highest point."""
    n=720;a=np.linspace(-1,1,n);x,z=np.meshgrid(a,a);x,z=np.sign(x)*np.abs(x)**1.7*2600,np.sign(z)*np.abs(z)**1.7*2600;h=np.zeros_like(x)
    for cell,amp,seed in((150,44,1),(62,24,2),(26,10,3),(11,3.6,4)):
        best=np.full_like(x,-1.);ix,iz=np.floor(x/cell),np.floor(z/cell)
        for i in(-1,0,1):
            for j in(-1,0,1):
                a0,b0=ix+i,iz+j;r=lambda k:(np.sin(a0*127.1+b0*311.7+seed*19+k*7.3)*43758.5453)%1;d=np.hypot(x/cell-a0-r(1),z/cell-b0-r(2))/(.75+.5*r(3));best=np.maximum(best,np.sqrt(np.maximum(0,1-d*d)))
        h+=np.maximum(best,0)*amp*(.4+.9*noise(x/420,z/420,seed))
    h=h-132-np.hypot(x,z)*.004;V=np.stack([x.ravel(),-z.ravel(),h.ravel()],1);i=np.arange(n*n).reshape(n,n);F=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4)
    me=bpy.data.meshes.new('cloud sea');me.from_pydata([], [], []);me.vertices.add(len(V));me.vertices.foreach_set('co',V.astype(np.float32).ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel());me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(len(F),dtype=np.int32)*4);me.polygons.foreach_set('loop_total',np.full(len(F),4,np.int32));me.update(calc_edges=True);me.polygons.foreach_set('use_smooth',[True]*len(F));me.materials.append(flat('cloud',(.86,.83,.93),1,.6));o=bpy.data.objects.new('cloud sea',me);bpy.context.collection.objects.link(o);return o
def planet():
    at=np.array([-.30,.40,-.87]);at=at/np.linalg.norm(at)*4200;R=640
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=R,location=B(*at));p=bpy.context.object;p.name='ringed planet';bpy.ops.object.shade_smooth();p.rotation_euler=(.42,.36,.2);m=flat('planet',(.8,.6,.5),.9);t=m.node_tree;co=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(.0006,.0006,.0085);q=t.nodes.new('ShaderNodeTexNoise');q.inputs['Detail'].default_value=8;q.inputs['Scale'].default_value=1.;q.inputs['Distortion'].default_value=.5;r=t.nodes.new('ShaderNodeValToRGB');e=r.color_ramp.elements;e[0].position=.3;e[0].color=(.40,.17,.27,1);e[1].position=.7;e[1].color=(1,.80,.56,1);e.new(.5).color=(.78,.42,.32,1)
    t.links.new(co.outputs['Object'],mp.inputs['Vector']);t.links.new(mp.outputs['Vector'],q.inputs['Vector']);t.links.new(q.outputs['Fac'],r.inputs['Fac']);t.links.new(r.outputs['Color'],t.nodes['Principled BSDF'].inputs['Base Color']);p.data.materials.append(m);out=[p]
    for i in range(14):
        r0=R*(1.36+i*.074);
        if i==8:continue
        bpy.ops.mesh.primitive_circle_add(vertices=200,radius=r0,location=B(*at));o=bpy.context.object;bpy.ops.object.convert(target='CURVE');o=bpy.context.object;o.data.extrude=0;o.data.bevel_depth=R*.032;o.scale=(1,1,.02);o.rotation_euler=p.rotation_euler;o.name=f'ring {i+1}';o.data.materials.append(flat(f'ring {i+1}',tuple(np.array([.85,.66,.52])*(.55+.45*((i*37)%10)/10))));out.append(o)
    return out
CAMERAS={ # eye, look at (game metres), lens
 'council':((95,14,330),(4,66,20),34),
 'temple':None,'observatory':None,'gardens':None,'chamber':None}
def main():
    t0=time.time();arg=lambda n,d:sys.argv[sys.argv.index(n)+1] if n in sys.argv else d
    OUT.mkdir(parents=True,exist_ok=True);wipe();dress(images());s=bpy.context.scene;Q=2.2;root=bpy.context.scene.collection
    isl=[islands.Island(i,Q).make() for i in range(13)];flora={}
    src=group('Library (instanced)')
    for n in('tree','blossom','cypress','crown','bed'):flora[n]=move(mesh(things.FLORA[n](1.6),n),src)
    props={n:(k,p) for n,(k,p) in things.props(Q).items()};made={}
    def prop(n):
        if n not in made:made[n]=move(mesh(props[n][0],n),src)
        return made[n]
    def put(o,c,p,yaw=0,sc=1,rx=0):
        q=bpy.data.objects.new(o.name,o.data);c.objects.link(q);q.location=B(*p);q.rotation_euler=(rx,0,yaw);q.scale=(sc,)*3;return q
    for I in isl:
        c=group(f'{I.i+1:02d} {I.name}');o=move(mesh(I.k,I.id),c);o.location=B(I.x,I.y,I.z)
        for kind,x,y,z,sc,a in I.k.plant:put(flora[kind],c,(I.x+x,I.y+y,I.z+z),a,sc)
        at=lambda n,j=0:tuple(np.array(I.k.marks[n][j][:3])+[I.x,I.y,I.z])
        if I.i==3:
            for j in range(3):put(prop(f'ring{j}'),c,at('rings'),I.yaw+j*.6,1,.5*j+.2)
        if I.i==5:
            put(prop('globe'),c,at('moon'),.4,3.1)
            for j in range(5):p=at('phase',j);put(prop('globe'),c,(p[0],p[1]+1.75,p[2]),j,.62)
        if I.i==6:
            L=at('lens')
            for j in range(4):p=at('mirror',j);put(prop('mirror'),c,p,math.atan2(L[0]-p[0],L[2]-p[2]))
        if I.i==7:
            put(prop('merkaba'),c,at('merkaba'),.3)
            for j in range(5):p=at('socket',j);put(prop(f'solid{j}'),c,(p[0],p[1]+.35,p[2]),j)
        if I.i==10:
            for j in range(4):put(prop(f'orbit{j}'),c,at('orrery'),I.yaw+j*1.9)
        print(I.name,round(time.time()-t0),'s',flush=True)
    c=group('Bridges')
    for name,i,part,k in islands.bridges(Q,isl):move(mesh(k,name),c)
    c=group('Far');far=move(mesh(islands.continents(1.6),'continents'),c);far.hide_render=True;move(clouds(),c)
    for o in planet():move(o,c)
    c=group('Travellers')
    for x,y,z,yaw,isle in((3,0,-31,.2,3),(9,0,-17,2.6,1),(-3,0,-26,.3,2),(2.5,0,-9,.1,12)):
        I=isl[isle];cs,sn=math.cos(I.yaw),math.sin(I.yaw);wx,wz=x*cs+z*sn,-x*sn+z*cs;gy=I.y+(I.k.h(x,z) if isle!=12 else 1.2)
        if isle==12:gy=I.y+I.k.marks['hearth'][0][1]-1.0
        for n,(k,p) in things.hero(Q).items():
            if n.startswith('wing'):continue
            made.setdefault('hero '+n,None)
            if made['hero '+n] is None:made['hero '+n]=move(mesh(k,'hero '+n),src)
            q=put(made['hero '+n],c,(I.x+wx,gy,I.z+wz),I.yaw+yaw);q.location=Vector(B(I.x+wx,gy,I.z+wz))+Vector((p[0]*math.cos(I.yaw+yaw)+p[2]*math.sin(I.yaw+yaw),p[0]*math.sin(I.yaw+yaw)-p[2]*math.cos(I.yaw+yaw),p[1]))
    for o in src.objects:o.hide_render=o.hide_viewport=True
    sky();c=group('Cameras')
    H=isl[12];p=H.k.marks['hearth'][0];l=bpy.data.lights.new('hearth fire','POINT');l.energy=9000;l.color=(1,.70,.38);l.shadow_soft_size=.8;o=bpy.data.objects.new('hearth fire',l);c.objects.link(o);o.location=B(H.x+p[0],H.y+p[1]+3.2,H.z+p[2])
    def loc(i,x,y,z):I=isl[i];cs,sn=math.cos(I.yaw),math.sin(I.yaw);return(I.x+x*cs+z*sn,I.y+y,I.z-x*sn+z*cs)
    CAMERAS.update(temple=(loc(3,16,3.4,-46),loc(3,-2,12,0),26),observatory=(loc(2,-24,2.6,-38),loc(2,2,14,8),27),gardens=(loc(1,20,3.0,-34),loc(1,-4,11,6),27),chamber=(loc(12,0,5.2,-17.5),loc(12,0,7.5,4),18))
    for n,(e,l,f) in CAMERAS.items():
        d=bpy.data.cameras.new('camera '+n);d.lens=f;d.clip_end=9000;o=bpy.data.objects.new('camera '+n,d);c.objects.link(o);o.location=B(*e);o.rotation_euler=(Vector(B(*l))-Vector(B(*e))).to_track_quat('-Z','Y').to_euler()
    s.camera=bpy.data.objects['camera council'];r=s.render;r.engine='CYCLES';w,h=map(int,arg('--size','1920x1080').split('x'));r.resolution_x,r.resolution_y=w,h;s.cycles.samples=int(arg('--samples','64'));s.cycles.use_denoising=True;s.cycles.max_bounces=6;s.cycles.transparent_max_bounces=12;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.35;s.render.use_persistent_data=True;s.render.film_transparent=False
    tri=sum(len(o.data.loops)-2*len(o.data.polygons) for o in bpy.data.objects if o.type=='MESH');bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'celestial-kingdom.blend'),compress=True);print('saved',tri,'triangles as placed',round(time.time()-t0),'s',flush=True)
    if '--render' in sys.argv:
        for n in CAMERAS:
            if arg('--only',n) not in(n,):continue
            s.camera=bpy.data.objects['camera '+n];r.filepath=str(OUT/f'{n}.png');bpy.ops.render.render(write_still=True);print('still',n,round(time.time()-t0),'s',flush=True)
