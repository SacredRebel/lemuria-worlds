"""The Celestial Kingdom kit: shapes, and the walkable floors and walls that belong to them.
Everything is written in game space (metres, y up, x east, z south). A shape and its collider come from the same call,
so what is drawn and what is walked cannot drift apart. Q is detail: 0.4 far, 1 real time, 2.5 cinematic."""
import math
import numpy as np
from contextlib import contextmanager
TAU=math.tau
sin,cos,pi=math.sin,math.cos,math.pi

def _hash(i,k,s):
    h=(i.astype(np.int64)*374761393+k.astype(np.int64)*668265263+s*1442695041)&0xffffffff
    h=((h^(h>>13))*1274126177)&0xffffffff
    return ((h^(h>>16))&0xffffffff)/4294967296.
def noise(x,z,s=0):
    """Smooth value noise, -1 to 1."""
    x=np.asarray(x,float);z=np.asarray(z,float);i=np.floor(x);k=np.floor(z);u=x-i;v=z-k;a=u*u*(3-2*u);b=v*v*(3-2*v)
    return (( _hash(i,k,s)*(1-a)+_hash(i+1,k,s)*a)*(1-b)+(_hash(i,k+1,s)*(1-a)+_hash(i+1,k+1,s)*a)*b)*2-1
def fbm(x,z,s=0,o=4):
    t=0;a=1;n=0
    for j in range(o):t=t+a*noise(np.asarray(x)*2**j+j*17.3,np.asarray(z)*2**j-j*9.1,s+j);n+=a;a*=.5
    return t/n
def ease(a,b,v):
    t=np.clip((np.asarray(v,float)-a)/(b-a),0,1);return t*t*(3-2*t)

class Kit:
    def __init__(s,Q=1.):
        s.Q=Q;s.P=[];s.F={};s.n=0;s.M=[(0.,0.,0.,0.,1.)]
        s.nav={'floors':[],'segs':[],'posts':[]};s.marks={};s.plant=[];s.nocol=0
    # ---- placing
    @contextmanager
    def at(s,x=0,y=0,z=0,yaw=0,k=1.):
        X,Y,Z,A,K=s.M[-1];c,d=cos(A),sin(A);s.M.append((X+K*(x*c+z*d),Y+K*y,Z+K*(-x*d+z*c),A+yaw,K*k))
        try:yield s
        finally:s.M.pop()
    @contextmanager
    def ghost(s):
        """Shapes only: nothing here can be stood on or bumped into."""
        s.nocol+=1
        try:yield s
        finally:s.nocol-=1
    def ring(s,n,r,a0=0,sweep=TAU,y=0,face=0):
        """n places on a circle; local +z points outward."""
        for i in range(n):
            a=a0+sweep*i/(n if abs(sweep-TAU)<1e-6 else max(1,n-1))
            with s.at(sin(a)*r,y,cos(a)*r,a+face):yield i,a
    def pt(s,x,y,z):
        X,Y,Z,A,K=s.M[-1];c,d=cos(A),sin(A);return (X+K*(x*c+z*d),Y+K*y,Z+K*(-x*d+z*c))
    def mark(s,name,x=0,y=0,z=0):
        p=s.pt(x,y,z);s.marks.setdefault(name,[]).append([round(v,3) for v in p]+[round(s.M[-1][3],4)])
    # ---- colliders (island space)
    def floor_disc(s,r,y=0,x=0,z=0,r0=0,h=0):
        """A round floor. r0 cuts a hole; h bulges it into a dome that can be landed on."""
        if s.nocol:return
        p=s.pt(x,y,z);K=s.M[-1][4];s.nav['floors'].append(['d',*p,r*K,r0*K,h*K])
    def floor_box(s,w,d,y0=0,y1=None,x=0,z=0):
        """A w by d floor, level or rising along local +z from y0 to y1."""
        if s.nocol:return
        y1=y0 if y1 is None else y1;p=s.pt(x,y0,z);K=s.M[-1][4];s.nav['floors'].append(['b',*p,w*K/2,d*K/2,s.M[-1][3],(y1-y0)*K])
    def floor_helix(s,r0,r1,a0,sweep,y0,rise):
        if s.nocol:return
        p=s.pt(0,y0,0);K=s.M[-1][4];s.nav['floors'].append(['h',*p,r0*K,r1*K,a0+s.M[-1][3],sweep,rise*K])
    def wall(s,x0,z0,x1,z1,y0,y1,t=.3):
        if s.nocol:return
        a=s.pt(x0,y0,z0);b=s.pt(x1,y1,z1);s.nav['segs'].append([a[0],a[2],b[0],b[2],t*s.M[-1][4]/2,a[1],b[1]])
    def post(s,r,y0,y1,x=0,z=0):
        if s.nocol:return
        a=s.pt(x,y0,z);s.nav['posts'].append([a[0],a[2],r*s.M[-1][4],a[1],a[1]+(y1-y0)*s.M[-1][4]])
    # ---- raw shapes
    def add(s,V,F,mat,uv=None):
        V=np.asarray(V,float).reshape(-1,3);X,Y,Z,A,K=s.M[-1];c,d=cos(A),sin(A)
        W=np.stack([X+K*(V[:,0]*c+V[:,2]*d),Y+K*V[:,1],Z+K*(-V[:,0]*d+V[:,2]*c)],1)
        s.P.append(W);s.F.setdefault(mat,[]).append((s.n,F,uv));s.n+=len(W)
    def grid(s,P,mat,close_u=False,uv=False,flip=False):
        """P[m,n,3]: a sheet of quads. u runs along the second index."""
        P=np.asarray(P,float);m,n,_=P.shape;idx=np.arange(m*n).reshape(m,n)
        a=idx[:-1];b=idx[1:]
        if close_u:a2=np.roll(a,-1,1);b2=np.roll(b,-1,1);a1,b1=a,b
        else:a1,a2,b1,b2=a[:,:-1],a[:,1:],b[:,:-1],b[:,1:]
        F=np.stack([a1,a2,b2,b1],-1).reshape(-1,4)
        if flip:F=F[:,::-1]
        U=None
        if uv is not False:
            uu,vv=np.meshgrid(np.linspace(0,1,n),np.linspace(0,1,m));U=np.stack([uu*uv[0],vv*uv[1]],-1).reshape(-1,2)
        s.add(P,F,mat,U)
    def seg(s,n,lo=6,step=1):return max(lo,int(round(n*s.Q/step))*step)
    def lathe(s,prof,mat,n=24,a0=0,sweep=TAU,flute=0,fd=.06,lo=6,facet=0):
        """Turns a profile of (radius, height), listed bottom to top on the outside, around y."""
        n=facet or s.seg(n,lo)
        if flute and s.Q>1.5:n=max(n,flute*5)
        full=abs(sweep-TAU)<1e-6;a=a0+np.linspace(0,sweep,n+(0 if full else 1),endpoint=not full)
        f=1-fd*np.abs(np.cos(a*flute/2))**3 if flute and s.Q>1.5 else np.ones_like(a)
        pr=np.asarray(prof,float);R=pr[:,0,None]*f[None];P=np.stack([R*np.sin(a)[None],np.repeat(pr[:,1,None],len(a),1),R*np.cos(a)[None]],-1)
        s.grid(P,mat,close_u=full,flip=False)
    def disc(s,r,y,mat,n=32,x=0,z=0,facet=0,a0=0,r0=0):
        n=facet or s.seg(n,8);rings=max(1,int(r*s.Q/2.2)) if s.Q>=1 else 1
        with s.at(x,0,z):s.lathe([(max(r0,1e-4)+(r-r0)*(1-t/rings),y) for t in range(rings+1)],mat,n,a0=a0,facet=n)
    def drum(s,r,y0,y1,mat,n=32,facet=0,a0=0,bevel=.06,top=None,walk=True,r_top=None):
        """A round step or plinth with a moulded edge."""
        rt=r_top or r;nn=facet or s.seg(n,8);h=y1-y0;b=min(bevel,h*.4)
        s.lathe([(r,y0),(rt,y1-b),(rt-b,y1)],mat,nn,a0=a0,facet=nn);s.disc(rt-b,y1,top or mat,facet=nn,a0=a0)
        if walk:s.floor_disc(rt*(cos(pi/facet) if facet else 1),y1)
    def box(s,w,h,d,mat,x=0,y=0,z=0,walk=False,solid=False):
        a,b,c=w/2,h,d/2;V=[(x+i*a,y+j*b,z+k*c) for i in(-1,1) for j in(0,1) for k in(-1,1)]
        if s.Q>=1 and max(w*d,w*h,h*d)>14: # big faces are cut up so shade can vary across them
            v=np.array(V)
            for q in([0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]):
                A,B,C,D=v[q];m=max(1,int(math.ceil(np.linalg.norm(B-A)/2.6)));n=max(1,int(math.ceil(np.linalg.norm(D-A)/2.6)));tu=np.linspace(0,1,m+1)[None,:,None];tv=np.linspace(0,1,n+1)[:,None,None]
                s.grid(A+(B-A)*tu+(D-A)*tv,mat)
        else:s.add(V,np.array([[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]]),mat)
        if walk:s.floor_box(w,d,y+h,x=x,z=z)
        if solid:
            for p,q in(((-a,-c),(a,-c)),((a,-c),(a,c)),((a,c),(-a,c)),((-a,c),(-a,-c))):s.wall(x+p[0],z+p[1],x+q[0],z+q[1],y,y+h,.1)
    def prism(s,poly,y0,y1,mat,top=None):
        """Extrudes a convex outline [(x,z)] upward."""
        p=np.asarray(poly,float);n=len(p)
        if np.sum(p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1])>0:p=p[::-1]
        V=[(x,y0,z) for x,z in p]+[(x,y1,z) for x,z in p]
        s.add(V,[[i,(i+1)%n,n+(i+1)%n,n+i] for i in range(n)],mat);s.add([(x,y1,z) for x,z in p],[list(range(n))],top or mat);s.add([(x,y0,z) for x,z in p],[list(range(n))[::-1]],mat)
    def tube(s,pts,r,mat,n=8,close=False,up=(0,1,0),steps=None,uv=False):
        """A round bar through points; r is one number or one per point. Smoothed when steps is given."""
        p=np.asarray(pts,float);rr=np.broadcast_to(np.asarray(r,float),(len(p),)).copy()
        if steps:
            m=max(2,int(steps*s.Q));k=len(p);q=np.linspace(0,k if close else k-1,m,endpoint=not close)
            def cr(a):
                i=np.floor(q).astype(int);f=q-i;g=lambda j:a[(i+j)%k] if close else a[np.clip(i+j,0,k-1)]
                f=f[:,None] if a.ndim>1 else f
                return .5*(2*g(0)+(g(1)-g(-1))*f+(2*g(-1)-5*g(0)+4*g(1)-g(2))*f*f+(3*g(0)-g(-1)-3*g(1)+g(2))*f**3)
            p,rr=cr(p),np.maximum(cr(rr),0)
        T=(np.roll(p,-1,0)-np.roll(p,1,0)) if close else np.gradient(p,axis=0)
        T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9;U=np.broadcast_to(np.asarray(up,float),T.shape).copy()
        bad=np.abs((U*T).sum(1))>.97;U[bad]=(1,.02,.1)
        S=np.cross(U,T);S/=np.linalg.norm(S,axis=1,keepdims=True)+1e-9;N=np.cross(T,S);n=s.seg(n,4);a=np.linspace(0,TAU,n,endpoint=False)
        G=p[:,None]+rr[:,None,None]*(S[:,None]*np.cos(a)[None,:,None]+N[:,None]*np.sin(a)[None,:,None])
        if close:G=np.concatenate([G,G[:1]])
        s.grid(G,mat,close_u=True)
    def torus(s,R,r,mat,n=48,m=8,axis='y',a0=0,sweep=TAU,flat=1.):
        full=abs(sweep-TAU)<1e-6;n=s.seg(n,12);m=s.seg(m,4);a=a0+np.linspace(0,sweep,n if full else n+1,endpoint=not full);b=np.linspace(0,TAU,m,endpoint=False)
        if full:a=np.append(a,a[0])
        C=R+r*np.cos(b)[None];u,v,w=C*np.sin(a)[:,None],np.broadcast_to(r*flat*np.sin(b)[None],(len(a),m)),C*np.cos(a)[:,None]
        P={'y':(u,v,w),'z':(u,w,-v),'x':(v,w,u)}[axis];s.grid(np.stack(P,-1),mat,close_u=True,flip=True)
    def ball(s,r,mat,x=0,y=0,z=0,n=20,sy=1.):
        n=s.seg(n,6);k=max(4,n//2)
        with s.at(x,y,z):s.lathe([(max(1e-4,r*sin(pi*i/k)),-r*sy*cos(pi*i/k)) for i in range(k+1)],mat,facet=n)
    def gem(s,r,h,mat,n=6,x=0,y=0,z=0,waist=.38):
        """A standing crystal: a faceted bar with two points."""
        with s.at(x,y,z):s.lathe([(1e-4,0),(r,h*waist*.6),(r*.92,h*.72),(1e-4,h)],mat,facet=n)
    def poly(s,V,F,mat,k=1.):
        V=np.asarray(V,float)*k;out=[]
        for f in F:
            f=list(f);a,b,c=V[f[0]],V[f[1]],V[f[2]]
            if np.dot(np.cross(b-a,c-a),V[f].mean(0))<0:f=f[::-1]
            s.add(V[f],[list(range(len(f)))],mat)
    # ---- architecture
    def column(s,h,r=.45,mat='marble',cap='gold',solid=True,n=14):
        """Base, tapering shaft with a gold collar, and an opening flower for a capital."""
        s.lathe([(r*1.55,0),(r*1.55,h*.03),(r*1.3,h*.045),(r*1.38,h*.06),(r*1.05,h*.085)],mat,n,lo=6)
        s.lathe([(r*1.05,h*.085),(r*1.02,h*.4),(r*.84,h*.86)],mat,n,flute=20)
        s.lathe([(r*.98,h*.855),(r*1.06,h*.868),(r*.98,h*.88)],cap,n)
        s.lathe([(r*.86,h*.88),(r*.95,h*.92),(r*1.3,h*.96),(r*1.62,h*.975),(r*1.62,h)],cap,n,flute=8,fd=.16)
        if solid:s.post(r*1.15,0,h)
    def steps(s,w,rise,run,n,mat='marble',y=0,z=0,cheek=True):
        """A flight climbing along +z from z. Walked as one ramp."""
        n=max(1,n);dy,dz=rise/n,run/n;V=[];F=[]
        prof=[(z,y)]
        for i in range(n):prof+=[(z+i*dz,y+(i+1)*dy),(z+(i+1)*dz,y+(i+1)*dy)]
        P=np.array([[(-w/2,b,a),(w/2,b,a)] for a,b in prof]);s.grid(P,mat,flip=True)
        s.floor_box(w,run,y,y+rise,z=z+run/2)
        for sx in(-1,1):
            if cheek:
                V=[(sx*w/2+ox*sx,q,p) for p,q in((z,y-.05),(z,y+dy+.25),(z+run,y+rise+.25),(z+run,y-.05)) for ox in(0,.35)]
                s.poly_open(V,[[0,2,4,6],[1,3,5,7],[2,3,5,4],[0,1,3,2],[4,5,7,6]],mat)
    def poly_open(s,V,F,mat):
        V=np.asarray(V,float);c=V.mean(0)
        for f in F:
            f=list(f);a,b,d=V[f[0]],V[f[1]],V[f[2]]
            if np.dot(np.cross(b-a,d-a),V[f].mean(0)-c)<0:f=f[::-1]
            s.add(V[f],[list(range(len(f)))],mat)
    def ramp_ring(s,r0,r1,a0,sweep,y0,rise,mat='marble',thick=.35,rail='gold'):
        """A path that climbs around a tower."""
        n=max(12,int(abs(sweep)*7*s.Q));a=a0+np.linspace(0,sweep,n);y=y0+np.linspace(0,rise,n)
        def row(r,dy):return np.stack([r*np.sin(a),y+dy,r*np.cos(a)],-1)
        P=np.stack([row(r0,-thick),row(r0,0),row(r1,0),row(r1,-thick),row(r0,-thick)],1)
        s.grid(P,mat,flip=sweep<0);s.floor_helix(r0,r1,a0,sweep,y0,rise)
        if rail:
            s.tube(row(r1-.08,.95),.05,rail,6)
            for i in range(0,n,max(1,int(n/(abs(sweep)*r1/1.6)))):s.tube([(r1-.08)*np.array([sin(a[i]),0,cos(a[i])])+[0,y[i]+q,0] for q in(0,.95)],.035,rail,5)
            for i in range(0,n-1,2):
                j=min(n-1,i+2);s.wall((r1-.02)*sin(a[i]),(r1-.02)*cos(a[i]),(r1-.02)*sin(a[j]),(r1-.02)*cos(a[j]),y[i]-.2,y[j]+1.0,.1)
    def arch(s,w,h,t,mat,band=.45,trim='gold',depth=None,pointed=.25):
        """A free-standing arch in the x-y plane: clear width w, clear height h."""
        r=w/2;k=max(8,int(14*s.Q));sp=h-r*(1+pointed);a=np.linspace(0,pi,k)
        inn=[(-r,0)]+[(-r*cos(q),sp+r*(1+pointed)*sin(q)**(.9)) for q in a]+[(r,0)]
        out=[(-(r+band),0)]+[(-(r+band)*cos(q),sp+(r+band)*(1+pointed)*sin(q)**(.9)) for q in a]+[(r+band,0)]
        I,O=np.array(inn),np.array(out);z=t/2
        def row(P,zz):return np.stack([P[:,0],P[:,1],np.full(len(P),zz)],-1)
        s.grid(np.stack([row(I,z),row(O,z),row(O,-z),row(I,-z),row(I,z)],0),mat)
        if trim:
            mid=I*(1-.12)+O*.12
            for zz in(z,-z):s.tube(row(mid,zz),band*.13,trim,5)
        for sx in(-1,1):s.wall(sx*(r+band/2),-z,sx*(r+band/2),z,0,h,band)
    def dome(s,r,h,mat,n=36,ribs=0,rib='gold',y=0,walk=True,inner=None,finial=True,sharp=.0,open_a=None):
        k=max(5,int(9*s.Q));f=lambda t:(max(1e-4,r*cos(t)**(1-.35*sharp)),y+h*(sin(t)*(1-sharp)+sharp*(t/(pi/2))**1.5))
        pr=[f(pi/2*i/k) for i in range(k+1)]
        if open_a:s.lathe(pr,mat,n,a0=open_a[0],sweep=open_a[1])
        else:s.lathe(pr,mat,n)
        if inner:
            q=[(max(1e-4,a*.97),b*.985 if b>y else b) for a,b in pr][::-1]
            if open_a:s.lathe(q,inner,n,a0=open_a[0],sweep=open_a[1])
            else:s.lathe(q,inner,n)
        for i in range(ribs):
            a=TAU*i/ribs+(open_a[0] if open_a else 0)
            if open_a and TAU*i/ribs>open_a[1]+.01:continue
            s.tube([(p*1.012*sin(a),q+.01*r,p*1.012*cos(a)) for p,q in pr],r*.016+.02,rib,5)
        if walk and not open_a:s.floor_disc(r,y,h=h)
        if finial:
            with s.at(0,y+h,0):s.finial(r*.16+.1)
    def finial(s,k=.4,mat='gold',light=True):
        s.lathe([(k*.9,-k*.25),(k*.5,k*.2),(k*.22,k*.5),(k*.55,k*.9),(k*.22,k*1.3),(k*.1,k*1.7),(1e-3,k*3.4)],mat,10)
        if light:s.torus(k*.75,k*.07,mat,20,5,axis='z') if False else s.ball(k*.3,'glow',y=k*1.75,n=10)
    def panel_wall(s,r,h,n,mat='marble',t=.5,doors=(),windows=True,a0=0,trim='gold',door_w=None,win='crystal',y=0):
        """An n-sided wall. Sides in `doors` hold an arch; the rest are solid with a tall lit window."""
        side=2*r*math.tan(pi/n)
        for i,a in s.ring(n,r,a0=a0,y=y):
            if i in doors:
                w=door_w or side*.52;b=(side-w)/2
                for sx in(-1,1):
                    s.box(b,h,t,mat,x=sx*(w+b)/2);s.wall(sx*w/2,0,sx*side/2,0,0,h,t)
                dh=min(h*.8,w*1.5);s.lintel(w,dh,h,t,mat)
                with s.ghost():
                    with s.at(0,0,0):s.arch(w-.02,dh,t+.25,mat,band=.32,trim=trim,pointed=.15)
            else:
                s.wall(-side/2,0,side/2,0,0,h,t)
                if windows:
                    w=side*.32;dh=h*.72;b=(side-w)/2
                    for sx in(-1,1):s.box(b,h,t,mat,x=sx*(w+b)/2)
                    s.box(w,h*.16,t,mat);s.lintel(w,dh,h,t,mat);s.box(w,dh-h*.16,.08,win,y=h*.16)
                    if trim:
                        for q in(.42,.64):s.box(w,.05,.14,trim,y=h*q)
                        s.box(.05,dh-h*.16,.14,trim,y=h*.16)
                else:s.box(side,h,t,mat)
        # corner pilasters and cornices
        R=r/cos(pi/n)
        for i,a in s.ring(n,R,a0=a0+pi/n,y=y):s.lathe([(t*.62,0),(t*.62,h*.05),(t*.46,h*.07),(t*.42,h*.92),(t*.66,h*.97),(t*.66,h)],mat,8);s.post(t*.5,0,h)
        for q,e,m in((h*.985,.34,mat),(h+.12,.22,trim or mat)):
            with s.at(0,y,0):s.lathe([(R-.05,q-.14),(R+e,q-.05),(R+e,q+.1),(R-.05,q+.16)],m,a0=a0+pi/n,facet=n)
    def lintel(s,w,dh,h,t,mat):
        """Wall above an arched opening."""
        k=max(6,int(10*s.Q));r=w/2;sp=dh-r;a=np.linspace(0,pi,k);x=-r*np.cos(a);y=sp+r*np.sin(a)
        for sx in(-1,1):
            z=sx*t/2;P=np.stack([np.stack([x,y,np.full(k,z)],-1),np.stack([x,np.full(k,h),np.full(k,z)],-1)]);s.grid(P,mat,flip=sx<0)
        P=np.stack([np.stack([x,y,np.full(k,-t/2)],-1),np.stack([x,y,np.full(k,t/2)],-1)]);s.grid(P,mat,flip=False)
    def balustrade(s,pts,mat='marble',top='gold',h=.95,gap=1.2,solid=True):
        p=np.asarray(pts,float)
        for a,b in zip(p[:-1],p[1:]):
            L=np.linalg.norm(b-a);k=max(1,int(L/gap*(1 if s.Q>=1 else .3)))
            for i in range(k+1):
                q=a+(b-a)*i/k
                with s.at(*q):s.lathe([(.11,0),(.05,h*.2),(.1,h*.5),(.05,h*.85),(.1,h)],mat,7,lo=4)
            s.tube([a+[0,h,0],b+[0,h,0]],.075,top,6)
            if solid:s.wall(a[0],a[2],b[0],b[2],min(a[1],b[1])-.3,max(a[1],b[1])+h,.16)
    def lamp(s,h=2.6,solid=True):
        s.lathe([(.26,0),(.2,.12),(.07,.3),(.05,h*.8),(.13,h*.86),(.04,h*.9)],'gold',8);s.ball(.17,'glow',y=h+.02,n=10)
        s.torus(.29,.022,'gold',20,4,axis='z') if False else None
        with s.at(0,h,0):s.torus(.29,.02,'gold',22,4,axis='z');s.torus(.29,.02,'gold',22,4,axis='x')
        if solid:s.post(.22,0,h)
    def sunburst(s,r,rays=24,mat='gold',t=.12,y=0):
        """A disc with rays, in the x-y plane."""
        with s.at(0,y,0):
            s.torus(r*.62,r*.05,mat,36,6,axis='z')
            for i in range(rays):
                a=TAU*i/rays;L=r*(1 if i%2 else .82);w=r*.055;d=np.array([sin(a),cos(a),0]);e=np.array([cos(a),-sin(a),0]);b=d*r*.66;q=d*L;m=d*r*.74
                s.poly_open([b,m+e*w,q,m-e*w,m+[0,0,t],m-[0,0,t]],[[0,1,4],[1,2,4],[2,3,4],[3,0,4],[0,1,5],[1,2,5],[2,3,5],[3,0,5]],mat)
    def gate(s,R=3.4,planet=None):
        """One of the twelve: a standing ring of twelve segments inside turning gold bands. The skin is drawn by the game."""
        s.drum(R*1.25,-.3,.18,'marble',28);s.drum(R*.95,.1,.34,'gold',28,top='lapis')
        with s.at(0,R+.55,0):
            s.torus(R,.3,'marble',60,8,axis='z');s.torus(R*1.1,.09,'gold',60,6,axis='z');s.torus(R*.9,.07,'gold',60,6,axis='z')
            for i in range(12):
                a=TAU*i/12
                s.tube([(sin(a)*R*q,cos(a)*R*q,0) for q in(.86,1.0,1.16)],[.03,.19,.02],'gold',6);s.ball(.16,'glow' if i%3==0 else 'lapis',sin(a)*R*1.19,cos(a)*R*1.19,0,n=8)
        for sx in(-1,1):s.post(.55,0,R*1.6,x=sx*R)
        s.mark('gate',0,.34,0)
    def solid5(s,i,mat,k=1.):
        """The five regular solids, by number of faces."""
        f=(1+5**.5)/2
        if i==0:V=[(1,1,1),(1,-1,-1),(-1,1,-1),(-1,-1,1)];F=[(0,1,2),(0,1,3),(0,2,3),(1,2,3)];q=.62
        elif i==1:V=[(a,b,c) for a in(-1,1) for b in(-1,1) for c in(-1,1)];F=[(0,1,3,2),(4,5,7,6),(0,1,5,4),(2,3,7,6),(0,2,6,4),(1,3,7,5)];q=.52
        elif i==2:V=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)];F=[(a,b,c) for a in(0,1) for b in(2,3) for c in(4,5)];q=1.
        else:
            V=[(0,a,b*f) for a in(-1,1) for b in(-1,1)]+[(a,b*f,0) for a in(-1,1) for b in(-1,1)]+[(b*f,0,a) for a in(-1,1) for b in(-1,1)];V=np.array(V,float)
            D=np.linalg.norm(V[:,None]-V[None],axis=-1);F=[(a,b,c) for a in range(12) for b in range(a+1,12) for c in range(b+1,12) if max(D[a,b],D[a,c],D[b,c])<2.01];q=.55
            if i==3: # dodecahedron: the dual
                C=np.array([V[list(t)].mean(0) for t in F]);G=[]
                for v in range(12):
                    t=[j for j,g in enumerate(F) if v in g];n=V[v]/np.linalg.norm(V[v]);e=C[t[0]]-n*np.dot(C[t[0]],n);e/=np.linalg.norm(e);g=np.cross(n,e)
                    G.append(sorted(t,key=lambda j:math.atan2(np.dot(C[j],g),np.dot(C[j],e))))
                V,F,q=C,G,.62
        s.poly(np.asarray(V,float)*q,F,mat,k)
