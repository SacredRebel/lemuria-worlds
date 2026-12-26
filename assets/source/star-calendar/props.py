"""Things the player touches, each its own node, origin at the floor or pivot."""
import numpy as np, math
from kit import Kit
from skimage import measure
def P(d=1,seed=3): return Kit(0,0,0,180,d,seed)
def jaguar_statue(vox=.045):
    """an original seated stone jaguar, modelled as blended solids"""
    x=np.arange(-.85,.86,vox);y=np.arange(-1.15,1.0,vox);z=np.arange(-.02,2.25,vox);X,Y,Z=np.meshgrid(x,y,z,indexing='ij');A=np.abs(X)
    def el(cx,cy,cz,a,b,c,q=X): k=np.sqrt(((q-cx)/a)**2+((Y-cy)/b)**2+((Z-cz)/c)**2);return (k-1)*min(a,b,c)
    def cap(p,q,r,Q=A):
        p,q=np.array(p),np.array(q);d=q-p;t=np.clip(((Q-p[0])*d[0]+(Y-p[1])*d[1]+(Z-p[2])*d[2])/(d@d),0,1);return np.sqrt((Q-p[0]-t*d[0])**2+(Y-p[1]-t*d[1])**2+(Z-p[2]-t*d[2])**2)-r
    def sm(a,b,k=.12): h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
    s=el(0,.35,.52,.5,.55,.5);s=sm(s,cap((0,.25,.7),(0,-.25,1.25),.36));s=sm(s,el(.38,.3,.32,.26,.5,.34,A));s=sm(s,cap((.42,-.3,.12),(.40,.3,.12),.14))
    s=sm(s,cap((.25,-.32,1.05),(.27,-.52,.14),.15));s=sm(s,el(.27,-.62,.1,.16,.24,.13,A),.08)
    s=sm(s,el(0,-.42,1.62,.36,.38,.33));s=sm(s,el(0,-.74,1.52,.22,.24,.18),.1);s=sm(s,el(.13,-.86,1.50,.12,.12,.11,A),.05);s=np.minimum(s,el(0,-.97,1.6,.075,.06,.05))
    s=sm(s,el(.28,-.3,1.93,.13,.07,.14,A),.06);s=np.maximum(s,-el(.28,-.36,1.94,.075,.05,.085,A));s=np.maximum(s,-el(.17,-.75,1.70,.062,.06,.045,A));s=np.minimum(s,el(.165,-.70,1.70,.045,.05,.04,A));s=np.maximum(s,-el(0,-.9,1.40,.17,.12,.025))
    s=sm(s,cap((.0,.85,.1),(.5,.72,.1),.075,X),.06);s=sm(s,cap((.5,.72,.1),(.66,.2,.1),.07,X),.06);s=np.maximum(s,-Z)
    a=np.arctan2(Y,X);spots=np.sin(a*7+Z*3)*np.sin(Z*17)*np.sin(Y*13+X*9);s=s+np.where(spots>.42,.012,0)
    V,F,N,_=measure.marching_cubes(s,0,spacing=(vox,)*3,gradient_direction='ascent');V+=[x[0],y[0],z[0]];out=((V-V.mean(0))*N).sum()>0;fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=N if out else -N;F=F if (fn*N[F[:,0]]).sum()>0 else F[:,::-1];return V,F,N
def build(d=1):
    o={}
    k=P(d);k.box(-3.15,3.15,-.3,.3,0,5.75,'ashlar','fblrt');k.relief('tree',(0,-.3,3.1),4.4,4.4,.3);k.relief('star',(0,.3,3.1),4.4,4.4,.3,'b');o['gate_door']=k
    k=P(d);k.box(-3.58,3.58,-2.58,2.58,-.6,0,'ashlar','fblrdt',top='pave');k.carved('star',(-2,-2,.012),(2,-2,.012),(2,2,.012),(-2,2,.012));o['bridge_span']=k
    k=P(d);k.box(-.45,.45,-.35,.35,0,.5,'ashlar');k.loft(k.circle(.2,10),[(0,.5),(.05,.62)],'ashlar','ashlar');o['lever_base']=k
    k=P(d);k.lathe(0,0,0,[(.07,0),(.06,1.25),(.11,1.3),(.12,1.45),(.02,1.52)],'wood',10);o['lever_arm']=k
    k=P(d);k.loft(k.notched(.55,.42),[(0,0),(.05,.1),(.08,.85),(-.03,.88),(-.03,1.0)],'ashlar','stucco');o['pedestal']=k
    for n,c,r in(('wheel13','wheel13',4.3),('wheel20','wheel20',6.55)):
        k=P(d);a=[(math.cos(i*math.tau/64)*r,math.sin(i*math.tau/64)*r) for i in range(64)]
        k.loft(a,[(0,-.1),(0,.14),(.06,.18)],'ashlar',None,False);from carve import IDX;q,w=divmod(IDX[c],4);V=[(0,0,.18)]+[(x*(r-.06)/r,y*(r-.06)/r,.18) for x,y in a];F=[(0,i+1,(i+1)%64+1) for i in range(64)];k.tri_mesh(V,F,'carved',uv=[((w+.5+v[0]/r*.489)/4,1-(q+.5-v[1]/r*.489)/4) for v in V]);o[n]=k
    k=P(d);k.lathe(0,0,0,[(.5,0),(.5,.12),(.2,.2),(.12,1.0),(.16,1.06)],'ashlar',14);k.box(-.07,.07,-.07,.07,1.0,1.12,'wood','fblrt',False);o['mirror_stand']=k
    k=P(d);R=.62;a=k.circle(R,28);V=[(x,-.07,y) for x,y in a]+[(x,.07,y) for x,y in a];n=28;F=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)];k.tri_mesh(V,F,'wood');V=[(0,-.075,0)]+[(x*.9,-.075,y*.9) for x,y in a];k.tri_mesh(V,[(0,(i+1)%n+1,i+1)[::-1] for i in range(n)],'mirror',uv=[(v[0]+.5,v[2]+.5) for v in V]);V=[(0,.072,0)]+[(x,.072,y) for x,y in a];k.tri_mesh(V,[(0,(i+1)%n+1,i+1) for i in range(n)],'wood');V=[(x*s,-.078,y*s) for s in(.88,1.02) for x,y in a];k.tri_mesh(V,[(i,(i+1)%n,n+(i+1)%n,n+i)[::-1] for i in range(n)],'jade');o['mirror']=k
    k=P(d);k.loft(k.notched(.5,.36),[(0,0),(.04,.75),(-.03,.77),(-.03,.86)],'ashlar','stucco');o['tile']=k
    k=P(d);k.box(-.55,.55,-.09,.09,0,1.25,'wood','fblrt',False);k.lathe(0,0,1.25,[(.06,0),(.05,.6),(.16,.62),(.16,.72),(.02,.76)],'wood',8);o['sluice']=k
    k=P(d);k.box(-.75,-.58,-.2,.2,-.3,2.1,'ashlar');k.box(.58,.75,-.2,.2,-.3,2.1,'ashlar');k.box(-.85,.85,-.22,.22,2.1,2.3,'ashlar','fblrtd');o['sluice_frame']=k
    k=P(d);k.box(-.09,.09,-.09,.09,0,2.0,'wood','fblr',False);k.box(-.55,.55,-.07,.07,1.9,2.05,'wood','fblrtd',False);k.loft([(-.3,-.09),(.3,-.09),(.3,.09),(-.3,.09)],[(0,.65),(-.05,.9),(.02,1.6),(.08,1.75)],'jade','jade',False);k.box(-.32,.32,-.11,.11,.62,.66,'jade','d',False);o['chime']=k
    k=P(d);k.lathe(0,0,0,[(.6,0),(.6,.15),(.35,.22),(.28,.9),(.4,1.0),(.42,1.1),(.01,1.12)],'ashlar',16);o['sight_base']=k
    k=P(d);k.box(-.16,.16,-.75,.75,1.12,1.3,'ashlar','fblrtd',False);k.box(-.16,-.05,-.75,-.6,1.3,1.62,'ashlar','fblrt',False);k.box(.05,.16,-.75,-.6,1.3,1.62,'ashlar','fblrt',False);k.box(-.03,.03,.6,.7,1.3,1.6,'gold','fblrt',False);o['sight']=k
    k=P(d);a=k.circle(.75,40);k.loft(a,[(0,0),(0,.1),(.05,.13)],'gold',None,False);from carve import IDX as I;q,w=divmod(I['sun'],4);V=[(0,0,.13)]+[(x*.93,y*.93,.13) for x,y in a];k.tri_mesh(V,[(0,i+1,(i+1)%40+1) for i in range(40)],'gold',uv=[((w+.5+v[0]*.6)/4,1-(q+.5-v[1]*.6)/4) for v in V]);o['disc']=k
    k=P(d);k.loft(k.circle(.95,24),[(0,0),(.05,.55),(-.05,.57),(-.05,.68)],'ashlar','ashlar');o['disc_stand']=k
    def ringm(k,R,w,h,mat,n=64,dec=0):
        V=[];F=[]
        for i in range(n):
            t=i*math.tau/n;c,s=math.cos(t),math.sin(t)
            for r,z in((R-w,-h),(R+w,-h),(R+w,h),(R-w,h)): V.append((c*r,s*r,z))
        for i in range(n):
            j=(i+1)%n
            for q in range(4): p=(q+1)%4;F.append((i*4+q,j*4+q,j*4+p,i*4+p))
        k.tri_mesh(V,F,mat,uv=[(i//4/n*16,(i%4)/2) for i in range(len(V))])
        for i in range(dec): t=i*math.tau/dec;k.lathe(math.cos(t)*R,math.sin(t)*R,h,[(w*.7,0),(w*.7,.05),(.01,.08)],'jade',8)
    k=P(d);ringm(k,2.9,.13,.09,'gold',72,5);o['ringA']=k
    k=P(d);ringm(k,2.3,.12,.08,'jade',64,0);[k.lathe(math.cos(i*math.tau/8)*2.3,math.sin(i*math.tau/8)*2.3,.08,[(.08,0),(.08,.05),(.01,.08)],'gold',8) for i in range(8)];o['ringB']=k
    k=P(d);k.lathe(0,0,0,[(.9,0),(.9,.2),(.35,.35),(.22,1.3),(.4,1.5),(.5,1.55),(.01,1.56)],'ashlar',20);k.lathe(0,0,1.56,[(.0,0),(.34,.12),(.48,.42),(.34,.72),(.01,.84)],'glow',8);o['star_core']=k
    # portal ring: thirteen keyed blocks standing upright
    k=P(d);n=26;R=5.0
    for i in range(n):
        a,b=i*math.tau/n+.012,(i+1)*math.tau/n-.012;r0,r1=R-.65,R+.55+(.28 if i%2==0 else 0);p=lambda t,r,y:(math.sin(t)*r,y,math.cos(t)*r+5.1);t=.62+(.1 if i%2==0 else 0)
        k.quad(p(a,r0,-t),p(b,r0,-t),p(b,r1,-t),p(a,r1,-t),'ashlar');k.quad(p(b,r0,t),p(a,r0,t),p(a,r1,t),p(b,r1,t),'ashlar');k.quad(p(a,r1,-t),p(b,r1,-t),p(b,r1,t),p(a,r1,t),'ashlar');k.quad(p(b,r0,-t),p(a,r0,-t),p(a,r0,t),p(b,r0,t),'ashlar');k.quad(p(a,r0,-t),p(a,r1,-t),p(a,r1,t),p(a,r0,t),'ashlar');k.quad(p(b,r1,-t),p(b,r0,-t),p(b,r0,t),p(b,r1,t),'ashlar')
        c=('star','glyph_d')[i%2];q0,q1=r0+.12,r1-.1
        for y,s in((-t-.012,1),(t+.012,-1)): u,v=(a+.02,b-.02) if s>0 else (b-.02,a+.02);k.carved(c,p(u,q0,y),p(v,q0,y),p(v,q1,y),p(u,q1,y))
    o['portal_ring']=k
    k=P(d);k.box(-2.0,2.0,-.25,.25,0,3.0,'ashlar','fblrt');k.relief('jaguar',(0,-.25,1.5),2.9,2.9,.25);o['mouth_door']=k
    k=P(d);k.box(-1.6,1.6,-.25,.25,0,3.0,'ashlar','fblrt');k.relief('star',(0,-.25,1.5),2.7,2.7,.2);o['star_door']=k
    k=P(d);k.loft(k.circle(1.0,24),[(0,0),(.04,.12),(.12,.16)],'ashlar',None);k.cap(k.circle(.88,24),.16,'glow');o['eye_plate']=k
    k=P(d)                                                             # one leaf of the folded book
    for i in range(4): y=.1 if i%2 else -.1;y2=-.1 if i%2 else .1;x=-.44+i*.22;k.quad((x,y,0),(x+.22,y2,0),(x+.22,y2,.46),(x,y,.46),'paper',uv=[(i/4,0),(i/4+.25,0),(i/4+.25,1),(i/4,1)],S=9);k.quad((x+.22,y2+.004,0),(x,y+.004,0),(x,y+.004,.46),(x+.22,y2+.004,.46),'paper',uv=[(i/4,0),(i/4+.25,0),(i/4+.25,1),(i/4,1)],S=9)
    o['fragment']=k
    k=P(d);k.box(-.34,.34,-.22,.22,0,.06,'wood','fblrt',False);k.quad((-.3,-.18,.065),(.3,-.18,.065),(.3,.18,.065),(-.3,.18,.065),'paper',uv=[(0,0),(1,0),(1,1),(0,1)],S=9);o['record']=k
    k=P(d);k.lathe(0,0,0,[(.0,0),(.12,.05),(.17,.5),(.08,.95),(.0,1.15)],'glow',5);k.lathe(.18,.05,0,[(.0,0),(.08,.05),(.1,.3),(.0,.62)],'glow',5);k.lathe(-.15,.1,0,[(.0,0),(.07,.05),(.09,.36),(.0,.75)],'glow',5);o['crystal']=k
    k=P(d);r=k.rnd                                                     # maize
    for i in range(7):
        x,y=r.uniform(-.5,.5),r.uniform(-.5,.5);h=r.uniform(1.9,2.5);k.lathe(x,y,0,[(.028,0),(.02,h),(.004,h+.25)],'leaf',5)
        for j in range(7):
            a=r.uniform(0,6.28);z=.3+j*h/8;L=r.uniform(.5,.8);c,s=math.cos(a),math.sin(a);w=.045
            pts=[(0,0,w*.6),(L*.4,.24,w),(L*.8,.16,w*.8),(L,-.12,.004)]
            for p,q in zip(pts[:-1],pts[1:]): k.quad((x+c*p[0]-s*p[2],y+s*p[0]+c*p[2],z+p[1]),(x+c*p[0]+s*p[2],y+s*p[0]-c*p[2],z+p[1]),(x+c*q[0]+s*q[2],y+s*q[0]-c*q[2],z+q[1]),(x+c*q[0]-s*q[2],y+s*q[0]+c*q[2],z+q[1]),'leaf',S=9)
        if i%2: k.lathe(x+.05,y,h*.55,[(.02,0),(.045,.08),(.035,.2),(.004,.27)],'maize',7)
    o['crop_maize']=k
    def leafy(n,R,H,w,seed,fruit=None):
        k=P(d,seed);r=k.rnd
        for i in range(n):
            a=r.uniform(0,6.28);q=R*math.sqrt(r.random());x,y=math.cos(a)*q,math.sin(a)*q;z=r.uniform(.12,H);b=r.uniform(0,6.28);c,s=math.cos(b),math.sin(b);t=r.uniform(-.3,.3)
            k.quad((x-c*w,y-s*w,z),(x+s*w*.8,y-c*w*.8,z+t*w),(x+c*w,y+s*w,z+.1*w),(x-s*w*.8,y+c*w*.8,z-t*w),'leaf',uv=[(0,0),(1,0),(1,1),(0,1)],S=9)
        if fruit:
            for i in range(fruit[0]): a=r.uniform(0,6.28);k.lathe(math.cos(a)*R*.6,math.sin(a)*R*.6,fruit[2]*r.random(),[(.01,0),(fruit[1],fruit[1]*.4),(fruit[1]*1.05,fruit[1]*.8),(fruit[1]*.5,fruit[1]*1.3),(.01,fruit[1]*1.25)],fruit[3],9)
        return k
    o['crop_beans']=leafy(120,.45,1.9,.07,2,(16,.035,1.7,'maize'));[o['crop_beans'].lathe(x,y,0,[(.02,0),(.015,2.1)],'wood',5) for x,y in((-.3,0),(.3,.1),(0,.3))]
    o['crop_squash']=leafy(60,1.3,.4,.2,4,(5,.2,.05,'maize'))
    k=leafy(150,.95,1.0,.16,6);k2=P(d);q=k.parts['leaf'];q['v']=[v+np.array([0,0,1.35]) for v in q['v']];k.lathe(0,0,0,[(.09,0),(.06,1.3),(.02,2.2)],'wood',7);[k.lathe(math.cos(i)*.1,math.sin(i)*.1,.5+i*.16,[(.01,0),(.055,.06),(.06,.12),(.01,.24)],'red',7) for i in range(5)];o['crop_cacao']=k
    return o
