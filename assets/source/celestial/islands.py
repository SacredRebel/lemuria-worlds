"""The Celestial Kingdom: twelve islands climbing in a ring around the Council, and what stands on each.
Local frame of an island: +z looks outward, -z looks to the Council, the way in is at -x and the way on at +x.
An invented place. It shows no real temple, people, faith or ceremony."""
import math,random
import numpy as np
from kit import Kit,TAU,noise,fbm,ease,sin,cos,pi
RING=232;CLIMB=6.0
# Invented constellations: points on a unit plaza (x, z) and the lines that join them. Each can be drawn in one thread.
FIGURES={
 'lamp':{'name':"The Wanderer's Lamp",'pts':[(-.5,.8),(.5,.8),(.68,-.1),(-.68,-.1),(0,-.9)],'edges':[(0,1),(1,2),(2,3),(3,0),(2,4),(4,3)]},
 'heron':{'name':'The Two Herons','pts':[(-.95,-.5),(-.45,-.1),(-.75,.6),(-.1,.72),(.35,-.2),(.2,-.9),(.8,-.75),(.95,.45)],'edges':[(0,1),(1,2),(2,3),(3,1),(1,4),(4,5),(5,6),(6,4),(4,7)]},
 'crown':{'name':'The Crown of Hours','pts':[(0,.95),(.62,.42),(.82,-.5),(0,-.62),(-.82,-.5),(-.62,.42)],'edges':[(0,1),(1,2),(2,3),(3,4),(4,5),(5,0),(0,2),(2,4),(4,0)]},
}
def shrubs(k,n,seed,rmax,kinds=('tree','cypress'),lo=.8,hi=1.35):
    r=random.Random(seed);got=[]
    for _ in range(n*60):
        if len(got)>=n:break
        a=r.random()*TAU;d=math.sqrt(r.random())*rmax;x,z=sin(a)*d,cos(a)*d
        if k.clear(x,z)<2.6 or any(math.hypot(x-p,z-q)<4.2 for p,q in got):continue
        got.append((x,z));t=r.choice(kinds);sc=lo+r.random()*(hi-lo);y=k.h(x,z)
        k.plant.append([t,*[round(v,2) for v in k.pt(x,y-.05,z)],round(sc,2),round(r.random()*TAU,2)]);k.post(.32*sc,y-1,y+3.4*sc,x=x,z=z)
    meadow(k,14,seed,rmax)
def meadow(k,n,seed,rmax):
    """Drifts of flowers in the grass. Nothing to bump into."""
    r=random.Random(seed*31+7)
    for _ in range(n):
        for _ in range(40):
            a=r.random()*TAU;d=math.sqrt(r.random())*rmax;x,z=sin(a)*d,cos(a)*d
            if k.clear(x,z)>2.4:break
        else:continue
        for _ in range(r.randint(3,6)):
            u,v=x+r.gauss(0,1.7),z+r.gauss(0,1.7)
            if k.clear(u,v)<.9 or math.hypot(u,v)>rmax+1:continue
            k.plant.append(['bed',*[round(q,2) for q in k.pt(u,k.h(u,v)-.04,v)],round(.55+r.random()*.6,2),round(r.random()*TAU,2)])
def path(k,pts,w=3.,mat='floor',edge=True):
    # the ends of the main road turn to meet the bridges, which leave 15 degrees inward of the island's own x axis
    if hasattr(k,'r'):pts=[(math.copysign(.966*(k.r-1.2),x),-.259*(k.r-1.2)) if abs(x)>35 and z==0 else (x,z) for x,z in pts]
    k.paths=getattr(k,'paths',[])+[(np.array(pts,float),w)]
    p=np.array(pts,float);L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]);n=max(2,int(L[-1]*max(.5,k.Q)/1.2));q=np.linspace(0,L[-1],n)
    c=np.stack([np.interp(q,L,p[:,0]),np.interp(q,L,p[:,1])],1);t=np.gradient(c,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-9;s=np.stack([t[:,1],-t[:,0]],1)
    def row(o,dy):
        a=c+s*o;return np.stack([a[:,0],np.array([k.h(x,z) for x,z in a])+dy,a[:,1]],-1)
    k.grid(np.stack([row(o,.07) for o in np.linspace(-w/2,w/2,4)],1),mat,flip=True)
    if edge:
        for sx in(-1,1):k.grid(np.stack([row(sx*(w/2+.22),-.1),row(sx*(w/2+.2),.13),row(sx*(w/2),.13),row(sx*(w/2-.02),.0)],1),'gold',flip=sx<0)
def plaza(k,r,y=.12,x=0,z=0,mat='lapis',rim='marble',n=48):
    """A paved round court with gold inlay rings, level with the ground."""
    with k.at(x,0,z):
        k.drum(r+.7,-.5,y,rim,n,bevel=.05);k.disc(r,y+.02,mat,n);k.floor_disc(r,y+.02)
        with k.ghost():
            for q in(.985,.62,.3):k.lathe([(r*q-.06,y+.02),(r*q-.05,y+.05),(r*q+.05,y+.05),(r*q+.06,y+.02)],'gold',n)
def star_court(k,fig,r,x=0,z=0,y=.12,also=()):
    """A round court for walking out constellations. The game lights the stars; here are only their places."""
    plaza(k,r,y,x,z)
    for f,name in((fig,'star'),*((f,f) for f in also)):
        for u,v in FIGURES[f]['pts']:
            with k.at(x+u*r*.82,y,z+v*r*.82):k.mark(name,0,.02,0)
def pool(k,r,x,z,y=.35,depth=.5,rim='marble'):
    with k.at(x,0,z):
        k.lathe([(r+.55,-.4),(r+.55,y),(r+.45,y+.08),(r,y+.08),(r-.02,y-depth)],rim,36);k.disc(r,y-.08,'water',40)
        n=14
        for i in range(n):
            a,b=TAU*i/n,TAU*(i+1)/n;k.wall(sin(a)*(r+.3),cos(a)*(r+.3),sin(b)*(r+.3),cos(b)*(r+.3),-.5,y+.1,.5)
def fall(k,x,z,yaw,w=4,drop=70,y0=.1,lead=5):
    """Water that runs to the edge and goes over it."""
    n=max(8,int(26*k.Q));prof=[(-lead,y0),(-1,y0)]+[(1.2+3.2*t**.5,y0-.25-drop*t**1.7) for t in np.linspace(.0,1,n)]
    with k.at(x,0,z,yaw):
        with k.ghost():
            P=np.array([[(u*w/2*(1+.25*max(0,-b)/drop),b+.12*(1-u*u),a) for u in np.linspace(-1,1,max(3,int(6*k.Q)))] for a,b in prof]);k.grid(P,'falls',uv=(1,drop/9),flip=True)
        k.mark('fall',0,y0,1.5)
def urn(k,r=.5,h=1.1,plant=True):
    k.lathe([(r*.5,0),(r*.6,h*.06),(r*.25,h*.2),(r*.7,h*.5),(r,h*.85),(r*.9,h*.9),(r*1.05,h),(r*.8,h*.96)],'gold',14);k.post(r*.8,0,h)
    if plant:k.ball(r*.85,'leaf',y=h+r*.3,n=9)
def obelisk(k,h=9,r=.7,top='gold'):
    k.box(r*3,.5,r*3,'marble');k.lathe([(r*1.2,.5),(r*.75,h*.88),(1e-3,h)],'marble',facet=4);k.lathe([(r*.78,h*.86),(r*.8,h*.88),(1e-3,h*1.01)],top,facet=4);k.post(r*1.4,0,h)
def house(k,r=3.2,h=3.4,dome='lapis',n=8,door=4):
    """Eight-sided home, open door towards -z, a bed, a table and a lamp inside."""
    k.drum(r+.9,-.6,.16,'marble',n*2);k.disc(r,.18,'floor',n*2)
    k.panel_wall(r,h,n,t=.3,doors=(door,),door_w=1.6);k.dome(r+.35,r*.95,dome,24,ribs=8,y=h+.1,inner='plaster')
    with k.at(1.4,.18,.9,.7):k.box(1,.45,2.1,'wood',solid=True);k.box(.94,.16,2,'cloth',y=.45);k.box(.8,.16,.4,'plaster',y=.6,z=.75)
    with k.at(-1.3,.18,.9):k.lathe([(.35,0),(.08,.08),(.08,.7),(.6,.74),(.6,.8)],'wood',12);k.disc(.6,.8,'wood',12);k.ball(.13,'glow',y=.98,n=8);k.post(.55,0,.8)

# ---- 1. The floating village
def village(k):
    path(k,[(-37,0),(-14,0),(0,0),(14,0),(37,0)],3.2);star_court(k,'lamp',8.4,0,-10)
    for x,z,yaw,r,d in((-21,13,-.5,3.3,'lapis'),(-9.5,18,-.25,3.7,'gold'),(4.5,20,.1,3.3,'lapis'),(17,15.5,.5,3.5,'rose'),(27,8.5,.95,2.9,'lapis')):
        y=k.h(x,z)
        with k.at(x,y,z,yaw):house(k,r,3.3,d)
        path(k,[(x-sin(yaw)*(r+.5),z-cos(yaw)*(r+.5)),(x*.7,z*.42),(x*.55,1)],1.5,edge=False)
    # three homes on islets of their own, each on a crystal span
    for i,(x,z,y,yaw) in enumerate(((-31,37,3.5,-.7),(2,49,6,0),(35,33,2.5,.8))):
        d=math.hypot(x,z);ux,uz=x/d,z/d;e=k.R(math.atan2(x,z))-1.5
        with k.at(x,y,z,yaw):
            islet(k,6.2,i);house(k,3,3.1,('rose','lapis','gold')[i])
        span(k,(ux*e,k.h(ux*e,uz*e),uz*e),(ux*(d-5.4),y,uz*(d-5.4)),1.7)
    for x,z in((-25,-1.6),(-12.5,3.4),(13,3.2),(25,-1.6),(0,3.4)):
        with k.at(x,k.h(x,z),z):k.lathe([(.5,0),(.42,.2),(.16,.35),(.14,2.0),(.34,2.2),(.38,2.3)],'marble',10);k.torus(.42,.03,'gold',20,4,axis='z') if False else None;k.mark('lantern',0,2.55,0);k.post(.42,0,2.4)
    with k.at(-17,k.h(-17,-14),-14):pool(k,3.2,0,0);k.lathe([(.5,-.2),(.4,.9),(.9,1.2),(.2,1.3),(.15,2),(.5,2.2),(1e-3,2.4)],'marble',14)
    k.mark('keeper',-26.5,k.h(-26.5,-8.6),-8.6);k.mark('spawn',-34,k.h(-34,-9),-9)
    with k.at(17,0,-19,.45):k.mark('swing',0,0,0);urn(k)
    shrubs(k,17,1,36)
def islet(k,r,seed,mat='grass'):
    n=k.seg(28,10);a=np.linspace(0,TAU,n,endpoint=False);w=1+.09*noise(np.sin(a)*1.6+seed*5,np.cos(a)*1.6)
    def row(q,y,j=0):
        rr=r*q*(w+j*noise(np.sin(a)*3+y,np.cos(a)*3+seed,3));return np.stack([rr*np.sin(a),np.full(n,float(y)),rr*np.cos(a)],-1)
    k.grid(np.stack([row(1.02,-.06),row(.98,0),row(.5,0),row(1e-3,0)]),mat,close_u=True);k.floor_disc(r*.95,0)
    k.grid(np.stack([row(1e-3,-r*1.25),row(.2,-r*.95,.3),row(.5,-r*.6,.3),row(.84,-r*.27,.18),row(1.03,-.35,.05),row(1.02,-.06)]),'rock',close_u=True)
def span(k,a,b,w=2.6,sag=None,mat='crystal',lamps=False,mark=None):
    """A crystal bridge: glass deck, gold ribs and rails, hung on a gentle arc. Walked as level steps of the same arc."""
    a,b=np.array(a,float),np.array(b,float);L=np.linalg.norm((b-a)[[0,2]]);rise=(L*.045 if sag is None else sag);n=max(4,int(L/1.5*max(.5,min(1.5,k.Q))));t=np.linspace(0,1,n+1)
    C=a+(b-a)*t[:,None];C[:,1]+=rise*4*t*(1-t);d=(b-a)[[0,2]]/L;s=np.array([d[1],0,-d[0]])
    def row(o,dy):return C+s*o+np.array([0,dy,0])
    k.grid(np.stack([row(-w/2,-.16),row(-w/2,.03),row(0,.07),row(w/2,.03),row(w/2,-.16),row(0,-.3),row(-w/2,-.16)],1),mat,flip=True)
    for o in(-w/2,w/2):
        k.tube(row(o,-.05),.085,'gold',6);k.tube(row(o*1.03,.98),.045,'gold',6)
        k.tube([p+[0,-.2-1.6*(4*q*(1-q))**.8*min(1,L/40),0] for p,q in zip(row(o*.55,0),t)],.07,'gold',5)
    step=max(1,int(round((1.6 if k.Q>=1 else 4)/(L/n))))
    for i in range(0,n+1,step):
        for o in(-w/2,w/2):k.tube([C[i]+s*o+[0,-.1,0],C[i]+s*o*1.03+[0,.98,0]],.035,'gold',5);k.ball(.075,'glow',*(C[i]+s*o*1.03+[0,1.03,0]),n=6)
        k.tube([C[i]-s*w/2+[0,-.1,0],C[i]+[0,-.26,0],C[i]+s*w/2+[0,-.1,0]],.05,'gold',5)
    if not k.nocol:
        m=max(3,int(L/3));u=np.linspace(0,1,m+1);D=a+(b-a)*u[:,None];D[:,1]+=rise*4*u*(1-u);yaw=math.atan2(d[0],d[1])
        for p,q in zip(D[:-1],D[1:]):
            c=(p+q)/2;l=np.linalg.norm((q-p)[[0,2]])
            with k.at(c[0],0,c[2],yaw):k.floor_box(w,l+.12,p[1]+.05,q[1]+.05)
            for o in(-1,1):e=s*o*(w/2+.06);k.wall(p[0]+e[0],p[2]+e[2],q[0]+e[0],q[2]+e[2],min(p[1],q[1])-.3,max(p[1],q[1])+1.1,.1)
    return C

# ---- 2. Cosmic botanical gardens
def garden(k):
    path(k,[(-41,0),(-17,-3),(0,-5),(17,-3),(41,0)],3.2)
    with k.at(0,0,12):
        for i,(r,y) in enumerate(((17,1.1),(12.4,2.5),(8,4.1))):
            y0=(-.4,1.1,2.5)[i];k.drum(r,y0,y,'marble',56,top='grass')
            k.lathe([(r-.9,y),(r-.9,y+.32),(r-.7,y+.36),(r-.55,y+.32),(r-.55,y)],'gold',56)
            k.plant+= [['bed',*[round(v,2) for v in k.pt(sin(a)*(r-2),y,cos(a)*(r-2))],1.,round(a,2)] for a in np.linspace(.5,TAU-.5,int(r*2.4)) if abs(((a+pi)%TAU)-0)>.35 and abs(a-pi)>.3]
        # one flight up the middle, facing the Council
        with k.at(0,0,0):
            k.steps(3.6,1.1,2.4,6,z=-19.1);k.steps(3.2,1.4,2.8,7,y=1.1,z=-15.0);k.steps(2.8,1.6,3.2,8,y=2.5,z=-11.1)
        tree_of_worlds(k,4.1)
        k.mark('listen',0,4.1,-5.2)
        for i,a in k.ring(4,14.7,a0=.75,sweep=4.8,y=1.1):k.drum(1.15,-.05,.5,'gold',18,top='lapis',walk=False);k.post(1.1,0,.5);k.mark('planter',0,.55,0)
    glasshouse(k,-25,17)
    for (x,z) in((-26,-13),(24,-15),(33,14)):
        y=k.h(x,z)
        with k.at(x,y,z):k.lathe([(.7,0),(.55,.3),(.3,.5),(.75,.95),(.6,.9)],'marble',14);k.mark('seed',0,1.25,0);k.post(.7,0,1)
    k.mark('seed',-25,.6+k.h(-25,17)+.6,17)
    pool(k,4.2,22,2+9);pool(k,2.8,-12,-15)
    fall(k,0,k.R(0)-.6,0,5,75,y0=.05,lead=6)
    for x,z in((-9,-8),(9,-8),(-22,-4),(22,-5)):
        with k.at(x,k.h(x,z),z):k.lamp(2.9)
    k.mark('keeper',-29,k.h(-29,-4),-4);shrubs(k,20,2,40,('tree','tree','blossom'))
def tree_of_worlds(k,y):
    """The garden's heart: a golden trunk whose branches hold small worlds."""
    r=random.Random(4)
    with k.at(0,y,0):
        k.lathe([(2.6,0),(1.7,.5),(1.15,1.6),(.95,4),(.9,6.5)],'bark',16,flute=9,fd=.25);k.post(1.5,0,7)
        for i in range(7):
            a=TAU*i/7;k.tube([(sin(a)*.8,.3,cos(a)*.8),(sin(a)*2,.35,cos(a)*2),(sin(a+.2)*3.4,-.12,cos(a+.2)*3.4)],[.45,.3,.08],'bark',7,steps=8)
        for i in range(9):
            a=TAU*i/9+r.random()*.5;L=4.2+r.random()*2.6;h=6+r.random()*4.5
            p=[(sin(a)*.4,4.8+i%3*.6,cos(a)*.4),(sin(a)*L*.45,h*.9,cos(a)*L*.45),(sin(a+.2)*L*.85,h+1.4,cos(a+.2)*L*.85),(sin(a+.3)*L,h+1.2,cos(a+.3)*L)]
            k.tube(p,[.55,.36,.18,.07],'bark',8,steps=12)
            k.plant.append(['crown',*[round(v,2) for v in k.pt(p[2][0],p[2][1]+.6,p[2][2])],round(1.1+r.random()*.5,2),round(a,2)])
            if i%2==0:
                x,yy,z=p[3];k.tube([(x,yy,z),(x,yy-1.7,z)],.02,'gold',4);k.ball(.42+.1*(i%3),('lapis','rose','moon','jade','crystal')[i//2],x,yy-2.1,z,n=14)
                with k.at(x,yy-2.1,z):k.torus(.75,.03,'gold',24,4)
        k.plant.append(['crown',*[round(v,2) for v in k.pt(0,10.6,0)],1.8,0])
def glasshouse(k,x,z):
    y=k.h(x,z)
    with k.at(x,y,z,math.atan2(x,z)+.5):
        k.drum(6.2,-.6,.25,'marble',32);k.disc(5.2,.27,'floor',32)
        k.dome(5.4,6.4,'crystal',32,ribs=0,y=.25,open_a=(pi+.32,TAU-.64),finial=False)
        for i in range(13):
            a=pi+.32+(TAU-.64)*i/12
            k.tube([(5.44*cos(t)*sin(a),.25+6.45*sin(t),5.44*cos(t)*cos(a)) for t in np.linspace(0,pi/2,9)],.075,'gold',6)
            if i<12:
                b=a+(TAU-.64)/12;k.wall(5.4*sin(a),5.4*cos(a),5.4*sin(b),5.4*cos(b),0,4.5,.25)
        for h,q in((2.2,.94),(4.2,.75)):k.torus(5.44*q,.05,'gold',40,5) if False else None
        with k.at(0,6.7,0):k.finial(.45)
        k.drum(1.1,.2,.7,'gold',18,top='lapis',walk=False);k.post(1,0,.7)
        for i,a in k.ring(5,3.7,a0=-1.6,sweep=3.2,y=.27):k.box(1.4,.5,.9,'marble');k.post(.75,0,.6);k.plant.append(['bed',*[round(v,2) for v in k.pt(0,.5,0)],.8,round(a,2)])

# ---- 3. The astronomical observatory
def observatory(k):
    path(k,[(-39,0),(-16,-2),(0,-7),(16,-2),(39,0)],3.2);H=14.;R=8.4
    with k.at(0,0,11):
        k.drum(14.2,-.5,.4,'marble',56);k.drum(12.9,.4,.8,'marble',56,top='floor')
        with k.at(0,0,0):k.steps(4,.8,1.8,4,z=-15.6)
        k.panel_wall(R,5.2,12,doors=(6,),a0=0,y=.8,door_w=2.6)
        # inside, below: the brass sphere of the sky
        k.disc(R,.82,'lapis',36);k.floor_disc(R,.82)
        with k.at(0,.82,0):
            k.drum(1.6,0,.6,'gold',20,walk=False);k.post(2.4,0,3)
            for i,(q,ax) in enumerate(((2.3,'y'),(2.15,'x'),(2.0,'z'))):
                with k.at(0,2.9,0,.4*i):k.torus(q,.06,'gold',48,6,axis=ax)
            k.ball(.7,'lapis',y=2.9,n=20)
        k.lathe([(R+.15,5.9),(R-.1,6.4),(R-.4,H-1.2),(R+.2,H-.5),(R+.45,H-.3),(R+.45,H)],'marble',48,flute=24,fd=.03)
        for h in(7.4,9.4,11.4):k.lathe([(R+.0,h),(R+.14,h+.08),(R+.14,h+.2),(R-.1,h+.3)],'gold',48)
        a0=pi+.55;cut=1.2;k.disc(R+.45,H,'floor',48);k.floor_disc(R+.47,H);k.lathe([(R+.4,H-.3),(R+2.9,H-.25),(R+2.9,H),(R+.4,H)],'floor',48,a0=a0,sweep=TAU-cut);k.floor_helix(R+.4,R+2.9,a0,TAU-cut,H,0)
        for a in(a0,a0+TAU-cut):
            with k.at(0,0,0,a):k.box(.12,.28,2.5,'marble',y=H-.29,z=R+1.65)
        k.balustrade([((R+.5)*sin(a),H,(R+.5)*cos(a)) for a in np.linspace(a0+TAU-cut,a0+TAU-.12,6)]);k.balustrade([((R+q)*sin(a0+TAU-cut),H,(R+q)*cos(a0+TAU-cut)) for q in(.5,2.75)])
        for i in range(24):
            a,b=TAU*i/24,TAU*(i+1)/24;k.wall((R-.1)*sin(a),(R-.1)*cos(a),(R-.1)*sin(b),(R-.1)*cos(b),6.2,H-.1,.5)
        # outside: the way up, once and a quarter around
        k.ramp_ring(R+.45,R+2.9,pi+.55,TAU*1.0,.8,H-.8,'marble')
        pts=[]
        for i in range(37):
            a=a0+.02+(TAU-cut-.02)*i/36;pts.append(((R+2.75)*sin(a),H,(R+2.75)*cos(a)))
        k.balustrade(pts)
        with k.at(0,H,0):
            k.drum(6.1,0,.35,'marble',40);k.floor_disc(6.1,.35)
            k.lathe([(6.0,.35),(6.0,2.2),(6.15,2.3),(6.15,2.5)],'marble',40,a0=pi+.42,sweep=TAU-.84);k.lathe([(5.7,2.5),(5.7,.35)],'plaster',40,a0=pi+.42,sweep=TAU-.84)
            for i in range(20):
                a=pi+.42+(TAU-.84)*i/20;b=a+(TAU-.84)/20;k.wall(5.9*sin(a),5.9*cos(a),5.9*sin(b),5.9*cos(b),0,2.4,.4)
            k.dome(6.15,6.0,'gold',44,ribs=16,y=2.5,inner='night',open_a=(pi+.42,TAU-.84),finial=False)
            for sx in(-1,1):
                a=pi+sx*.42;k.tube([(6.2*cos(t)*sin(a),2.5+6.05*sin(t),6.2*cos(t)*cos(a)) for t in np.linspace(0,pi/2,10)],.13,'marble',6)
            telescope(k)
            k.mark('scope',0,.35,-3.1)
    k.mark('keeper',-26,k.h(-26,-3.2),-3.2)
    with k.at(-24,k.h(-24,14),14):armillary(k,2.6)
    with k.at(24,k.h(24,13),13):sundial(k)
    for x,z in((-13,-9),(13,-9)):
        with k.at(x,k.h(x,z),z):obelisk(k,8)
    shrubs(k,16,3,38,('cypress','cypress','tree'))
def telescope(k):
    k.lathe([(1.3,.35),(1.1,.6),(.5,.8),(.42,2.1),(.7,2.4)],'marble',16);k.post(1.05,0,2.6)
    d=np.array([0,sin(.72),-cos(.72)]);c=np.array([0,3.0,.1]);k.torus(.9,.13,'gold',30,6,axis='x') if False else None
    k.tube([c-d*2.6,c-d*2.5,c-d*1.2,c-d*1.15,c+d*1.6,c+d*1.65,c+d*3.6,c+d*3.9],[.3,.42,.42,.6,.6,.74,.74,.82],'gold',20)
    k.tube([c+d*3.86,c+d*3.92],[.7,.68],'glow',18);k.ball(.55,'gold',*c,n=14)
    for s in(-1,1):k.tube([(s*.75,2.2,.1),(s*.85,3.0,.1)],.12,'marble',7)
def armillary(k,r):
    k.lathe([(1.4,0),(1.2,.3),(.4,.5),(.3,1.4),(.5,1.6)],'marble',16);k.post(1.2,0,r*2+1.6)
    for i in range(4):
        with k.at(0,1.7+r,0,i*.8):k.torus(r*(1-.05*i),.07,'gold',56,6,axis=('z','x','y','z')[i])
    k.ball(r*.24,'glow',y=1.7+r,n=14)
def sundial(k):
    k.drum(3.4,-.3,.35,'marble',36,top='floor');k.poly_open([(-.12,.35,-1.9),(.12,.35,-1.9),(-.12,.35,1.2),(.12,.35,1.2),(-.12,2.9,1.2),(.12,2.9,1.2)],[[0,2,4],[1,3,5],[0,1,5,4],[2,3,5,4],[0,1,3,2]],'gold')
    k.wall(0,-1.9,0,1.2,.3,2.6,.3)
    for i,a in k.ring(12,2.8,y=.35):k.box(.14,.05,.6,'gold')

# ---- 4. The monumental golden temple
def temple(k):
    path(k,[(-45,0),(-19,-7),(0,-11),(19,-7),(45,0)],3.6)
    with k.at(0,0,11):
        W,D=30,36
        for i,(e,y0,y1) in enumerate(((2.4,-.5,.6),(1.2,.6,1.2),(0,1.2,1.8))):k.box(W+e*2,y1-y0,D+e*2,'marble',y=y0,walk=True)
        with k.at(0,0,0):k.steps(9,1.8,3.6,9,z=-D/2-3.6)
        with k.at(0,1.8,0):
            k.box(W-2,.05,D-2,'floor');H=11.5
            xs=np.linspace(-W/2+1.4,W/2-1.4,7);zs=np.linspace(-D/2+1.4,D/2-1.4,9)
            for x in xs:
                for z in(zs[0],zs[-1]):
                    with k.at(x,0,z):k.column(H,.62)
            for z in zs[1:-1]:
                for x in(xs[0],xs[-1]):
                    with k.at(x,0,z):k.column(H,.62)
            # entablature and roof
            with k.ghost():
                for sx in(-1,1):k.box(1.9,1.3,D,'marble',x=sx*(W/2-1.4),y=H);k.box(2.2,.22,D+.4,'gold',x=sx*(W/2-1.4),y=H+1.3)
                for sz in(-1,1):k.box(W,1.3,1.9,'marble',z=sz*(D/2-1.4),y=H);k.box(W+.4,.22,2.2,'gold',z=sz*(D/2-1.4),y=H+1.3)
                for sz in(-1,1):
                    z=sz*(D/2-.6);k.poly_open([(-W/2,H+1.5,z-.4),(W/2,H+1.5,z-.4),(0,H+5.8,z-.4),(-W/2,H+1.5,z+.4),(W/2,H+1.5,z+.4),(0,H+5.8,z+.4)],[[0,1,2],[3,4,5],[0,1,4,3],[1,2,5,4],[2,0,3,5]],'marble')
                    with k.at(0,H+3.1,z+sz*.45):k.sunburst(1.5,20)
            cella(k,18,25,9.8)
            # the drum and the great dome
            k.lathe([(9.2,H-1.2),(9.2,H+1.2),(8.6,H+1.4),(8.6,H+5.4),(9.1,H+5.6),(9.1,H+6)],'marble',48,flute=24,fd=.02);k.lathe([(8.3,H+6),(8.3,H-1.2)],'plaster',48)
            for i,a in k.ring(16,8.75,y=H+1.8):k.box(.8,2.9,.2,'glow');k.box(1.1,3.2,.14,'gold',y=-.15)
            k.dome(8.9,9.4,'gold',56,ribs=16,y=H+6,inner='night');roof(k,W,D,H,9.0)
            for sx in(-1,1):
                for sz in(-1,1):
                    with k.at(sx*(W/2-2.4),H+1.5,sz*(D/2-2.4)):k.lathe([(1.5,0),(1.5,2.6),(1.75,2.8)],'marble',facet=8);k.dome(1.7,2.2,'gold',20,ribs=8,y=2.8,walk=False)
        with k.at(0,1.85,0):
            astrolabe(k)
            for i,x in enumerate((-4.6,0,4.6)):
                with k.at(x,0,-6.2):lever(k)
            for sx in(-1,1):
                with k.at(sx*6.2,0,7.6):k.drum(1.3,0,.12,'gold',24,top='lapis');k.mark('plate',0,.12,0)
    k.mark('keeper',-24,k.h(-24,-9.5),-9.5)
    for x,z in((-13,-15),(13,-15),(-25,-15),(25,-15)):
        with k.at(x,k.h(x,z),z):obelisk(k,11,.8)
    for x in(-6.5,6.5):
        with k.at(x,k.h(x,-16),-16):urn(k,.8,1.6)
    shrubs(k,14,4,44,('cypress','tree'))
def roof(k,W,D,H,hole):
    """Two gold slopes with a round opening for the drum."""
    n=max(10,int(18*k.Q))
    for sx in(-1,1):
        z=np.linspace(-D/2+.2,D/2-.2,n*2);rows=[]
        for t in np.linspace(0,1,n):
            inner=np.where(np.abs(z)<hole,np.sqrt(np.maximum(0,hole**2-z**2)),0);x=inner+(W/2+.4-inner)*t;rows.append(np.stack([sx*x,H+1.5+4.3*(1-x/(W/2+.4)),z],-1))
        k.grid(np.stack(rows),'gold',flip=sx<0)
        k.floor_box(D,W/2,y0=H+5.8,y1=H+1.5) if False else None
def cella(k,w,d,h):
    """The inner hall: tall lit windows on both sides, one great door and a smaller one behind."""
    t=.6
    for sx in(-1,1):
        n=5;L=d/n;x=sx*w/2;k.wall(x,-d/2,x,d/2,0,h,t)
        for i in range(n):
            with k.at(x,0,-d/2+L*(i+.5),pi/2):
                b=L-1.5
                for s2 in(-1,1):k.box(b/2,h,t,'marble',x=s2*(1.5+b/2)/2)
                k.box(1.5,1.6,t,'marble');k.lintel(1.5,7.4,h,t,'marble');k.box(1.5,5.8,.08,'crystal',y=1.6)
                for q in(2.8,4.2,5.6):k.box(1.5,.06,.2,'gold',y=q)
    for sz,dw,dh in((-1,4.6,7.6),(1,3.,5.)):
        z=sz*d/2;b=(w-dw)/2
        for sx in(-1,1):k.box(b,h,t,'marble',x=sx*(dw+b)/2,z=z);k.wall(sx*dw/2,z,sx*w/2,z,0,h,t)
        with k.at(0,0,z):
            k.lintel(dw,dh,h,t,'marble')
            with k.ghost():k.arch(dw-.05,dh,t+.4,'gold',band=.45,trim='lapis',pointed=.12)
    with k.ghost():
        for sx in(-1,1):k.box(.7,.4,d+.6,'gold',x=sx*w/2,y=h-.2)
        for sz in(-1,1):k.box(w,.4,.7,'gold',z=sz*d/2,y=h-.2)
def astrolabe(k):
    """Three rings, one inside the other, over a lapis eye. The game turns them; the marks say where."""
    k.drum(5.4,0,.25,'marble',48,top='lapis');k.lathe([(1.2,.25),(.8,.6),(.35,.9),(.3,2.6)],'gold',14);k.post(1.2,0,3)
    k.mark('rings',0,5.6,0);k.mark('stand',0,.25,-4.4)
def lever(k,h=1.1):
    k.lathe([(.55,0),(.5,.15),(.2,.3),(.17,h*.8),(.36,h*.92),(.38,h)],'marble',12);k.torus(.4,.05,'gold',24,5) if False else None
    with k.at(0,h,0):k.torus(.38,.05,'gold',22,5);k.ball(.2,'glow',y=.12,n=9)
    k.post(.42,0,h);k.mark('lever',0,h,0)

# ---- 5. The celestial library
def library(k):
    path(k,[(-40,0),(-16,-4),(0,-8),(16,-4),(40,0)],3.2);R=13.;H=11.
    with k.at(0,0,11):
        k.drum(R+3.6,-.5,.5,'marble',56);k.drum(R+2.4,.5,1.,'marble',56,top='floor')
        with k.at(0,0,0):k.steps(5,1.,2.4,5,z=-R-5.9)
        with k.at(0,1.,0):
            k.disc(R,.03,'lapis',48);k.floor_disc(R,.03);k.panel_wall(R,H,16,doors=(8,),door_w=3.1)
            with k.ghost():
                for q in(12.2,8.4,4):k.lathe([(q-.06,.03),(q-.05,.06),(q+.05,.06),(q+.06,.03)],'gold',48)
            # the gallery and the stair that climbs to it along the wall
            y=5.4;a0,sw=pi-.5,-2.9
            k.lathe([(9.5,y-.35),(9.5,y),(R-.3,y),(R-.3,y-.35),(9.5,y-.35)][::-1],'marble',48,a0=a0+sw-(TAU-3.4),sweep=TAU-3.4)
            for i in range(0,1):k.gallery=(a0+sw-(TAU-3.4),TAU-3.4)
            m=18
            for i in range(m):
                a=a0+sw-(TAU-3.4)*(i+.5)/m
                with k.at(0,0,0,a):k.floor_box(2*(R-.3)*math.tan((TAU-3.4)/m/2)+.1,R-.3-9.5,y,z=(R-.3+9.5)/2)
            k.ramp_ring(R-3.,R-.35,a0,sw,.03,y-.03,'marble',rail=None)
            q=[((R-2.95)*sin(a0+sw*t),.03+(y-.03)*t,(R-2.95)*cos(a0+sw*t)) for t in np.linspace(.12,1,14)];k.balustrade(q)
            k.balustrade([(9.6*sin(a),y,9.6*cos(a)) for a in np.linspace(a0+sw-.02,a0+sw-(TAU-3.4),20)])
            for i in range(8):
                a=a0+sw-(TAU-3.4)*(i+.5)/8
                with k.at(9.7*sin(a),0,9.7*cos(a)):k.column(y-.35,.24,n=10)
            # shelves: below the gallery and on it
            r=random.Random(9)
            for lvl,(yy,hh) in enumerate(((.03,4.4),(y,4.6))):
                for i in range(11):
                    a=a0+sw-(TAU-3.4)*(i+.5)/11
                    with k.at((R-1.0)*sin(a),yy,(R-1.0)*cos(a),a):shelf(k,2.5,hh-.4,r)
            globe(k)
            for i,a in k.ring(4,6.4,a0=.78):
                k.box(2.4,.12,1.1,'wood',y=.75)
                for sx in(-1,1):k.box(.12,.75,.9,'wood',x=sx*1)
                k.ball(.13,'glow',x=.8,y=1.0,n=8);k.box(.5,.06,.36,'cloth',x=-.2,y=.87);k.wall(-1.2,0,1.2,0,0,.9,1.1)
            for a,yy,rr in((-.6,y,10.7),(-2.3,y,10.7),(-1.25,.03,8.4)):
                with k.at(sin(a)*rr,yy,cos(a)*rr,a):k.lathe([(.4,0),(.16,.12),(.13,.8),(.42,1.0)],'gold',12);k.post(.35,0,1.1);k.mark('tablet',0,1.45,0)
            k.lathe([(R-.2,H-.1),(R-2.2,H+.9)],'plaster',48);k.dome(R+.5,8.6,'lapis',56,ribs=16,y=H+.2,inner='night')
            k.mark('desk',0,.05,-4.6)
    k.mark('keeper',-25,k.h(-25,-6),-6)
    for x,z in((-17,-13),(17,-13)):
        with k.at(x,k.h(x,z),z):armillary(k,1.8)
    for x,z in((-6,-11),(6,-11),(-27,3),(27,3)):
        with k.at(x,k.h(x,z),z):k.lamp()
    shrubs(k,17,5,39,('blossom','tree','cypress'))
def shelf(k,w,h,r):
    k.box(w,h,.12,'wood',z=.42);k.wall(-w/2,.1,w/2,.1,0,h,.8)
    for sx in(-1,1):k.box(.1,h+.15,.85,'wood',x=sx*w/2)
    n=6
    for i in range(n+1):k.box(w,.07,.8,'wood',y=i*h/n)
    if k.Q<.8:return
    for i in range(n):
        x=-w/2+.12
        while x<w/2-.2:
            b=.09+r.random()*.12;H=h/n*(.6+r.random()*.25)
            if r.random()>.12:k.box(b,H,.42,r.choice(('cloth','lapis','rose','gold','jade','plaster')),x=x+b/2,y=i*h/n+.07,z=-.05)
            x+=b+.02
def globe(k):
    k.drum(2.3,0,.35,'marble',32,walk=False);k.lathe([(.9,.35),(.35,.7),(.3,1.2)],'gold',14);k.post(2.4,0,5)
    k.ball(1.7,'night',y=3.,n=32)
    for ax,q in(('y',2.05),('z',1.95)):
        with k.at(0,3.,0,.5):k.torus(q,.07,'gold',56,6,axis=ax)

# ---- 6. The moon temple
def moon(k):
    path(k,[(-39,0),(-15,-3),(0,-5),(15,-3),(39,0)],3.2)
    with k.at(0,0,11):
        k.drum(15.5,-.5,.45,'marble',56,top='floor');k.steps(5,.45,1.2,3,z=-16.7)
        with k.at(0,.45,0):
            pool(k,6.4,0,0,y=.4)
            # two crescents of columns, open to the Council
            for side in(-1,1):
                for i in range(8):
                    a=side*(.35+i*.335)
                    with k.at(sin(a)*12.6,0,cos(a)*12.6):k.column(6.8-.38*abs(i-3),.36,cap='silver')
                    if i<7:
                        b=side*(.35+(i+1)*.335);h=6.8-.38*abs(i-3);g=6.8-.38*abs(i-2)
                        with k.ghost():k.tube([(sin(a)*12.6,h+.1,cos(a)*12.6),(sin((a+b)/2)*12.9,(h+g)/2+.7,cos((a+b)/2)*12.9),(sin(b)*12.6,g+.1,cos(b)*12.6)],.26,'marble',8,steps=6)
            # the crescent behind the moon
            n=int(40*max(.6,k.Q));t=np.linspace(-2.2,2.2,n);O=np.stack([np.sin(t)*7.4,9-np.cos(t)*7.4+1.2],1);I=np.stack([np.sin(t)*5.9*np.clip(1.02,0,2),10.6-np.cos(t)*5.75*1.05+.35],1);w=(np.cos(t/2.2*pi/2))**.7;I=O+(I-O)*w[:,None]
            for zz,f in((8.4,True),(9.0,False)):k.grid(np.stack([np.concatenate([O,np.full((n,1),zz)],1),np.concatenate([I,np.full((n,1),zz)],1)]),'silver',flip=f)
            k.grid(np.stack([np.concatenate([O,np.full((n,1),zz)],1) for zz in(8.4,9.0)]),'silver');k.grid(np.stack([np.concatenate([I,np.full((n,1),zz)],1) for zz in(8.4,9.0)]),'silver',flip=True)
            for sx in(-1,1):
                with k.at(sx*2.6,0,8.7):k.lathe([(.8,0),(.6,.4),(.35,1.8),(.5,2.9)],'marble',12);k.post(.7,0,3)
            k.mark('moon',0,8.2,0)
            for i in range(5):
                a=pi+(i-2)*.5
                with k.at(sin(a)*9.6,0,cos(a)*9.6,a):
                    k.drum(1.05,0,.1,'silver',24,top='night');k.mark('phase',0,.1,0)
            for i,a in enumerate((2.45,0,-2.45)):
                with k.at(sin(a)*8.9,0,cos(a)*8.9,a+pi):lever(k,1.)
    k.mark('keeper',-24,k.h(-24,-5.5),-5.5)
    for x,z in((-20,-13),(20,-13)):
        with k.at(x,k.h(x,z),z):shrine(k,'silver')
    fall(k,sin(2.75)*(k.R(2.75)-.6),cos(2.75)*(k.R(2.75)-.6),2.75,3.5,70,lead=4)
    shrubs(k,17,6,38,('blossom','blossom','cypress'))
def shrine(k,cap='gold'):
    k.drum(2.8,-.5,.3,'marble',facet=8,top='floor')
    for i,a in k.ring(6,2.1,y=.3,a0=pi/6):k.column(3,.2,cap=cap,n=9)
    k.dome(2.6,1.9,cap,24,ribs=6,y=3.3,inner='night');k.lathe([(.5,.3),(.2,.5),(.2,1),(.45,1.2)],'marble',10);k.ball(.3,'glow',y=1.5,n=10);k.post(.4,.3,1.6)

# ---- 7. The solar sanctuary
def solar(k):
    path(k,[(-41,0),(-19,-7),(0,-10),(19,-7),(41,0)],3.4)
    with k.at(0,0,10):
        # a stepped sun: three twelve-sided terraces
        for i,(r,y0,y) in enumerate(((17.5,-.5,1.2),(13.8,1.2,2.6),(10.2,2.6,4.2))):
            k.drum(r,y0,y,'marble',facet=24,a0=pi/24,top='floor')
            with k.at(0,0,0):k.lathe([(r-.05,y-.32),(r+.1,y-.28),(r+.1,y-.14),(r-.05,y-.1)],'gold',a0=pi/24,facet=24)
        for yaw in(0,pi/2,pi,3*pi/2):
            with k.at(0,0,0,yaw):k.steps(4.4,1.2,2.4,6,z=-19.7);k.steps(3.8,1.4,2.5,6,y=1.2,z=-16.1);k.steps(3.2,1.6,2.6,7,y=2.6,z=-12.6)
        with k.at(0,4.2,0):
            k.disc(8.8,.04,'lapis',48)
            with k.ghost():
                for i in range(24):
                    a=TAU*i/24
                    with k.at(0,.05,0,a):k.poly_open([(-.22,0,2.2),(.22,0,2.2),(0,0,8.2 if i%2 else 6),(0,.04,4)],[[0,1,3],[1,2,3],[2,0,3]],'gold')
            k.drum(1.9,0,.9,'gold',facet=12,walk=False);k.post(1.8,0,1);k.lathe([(.5,.9),(.3,1.2),(.3,2.0)],'gold',12);k.gem(.95,2.6,'crystal',8,y=2.0);k.mark('lens',0,3.4,0)
            for i in range(8):
                a=TAU*(i+.5)/8
                with k.at(sin(a)*9.0,0,cos(a)*9.0):k.column(7.2,.42,mat='gold',cap='marble')
            k.lathe([(8.5,7.2),(9.5,7.2),(9.6,7.5),(9.5,8.1),(8.5,8.1),(8.4,7.6),(8.5,7.2)],'marble',56);k.lathe([(9.55,7.5),(9.8,7.7),(9.55,7.9)],'gold',56)
            with k.at(0,11.6,9.0):k.sunburst(4.6,32,t=.25);k.ball(2.2,'sun',n=24,sy=1);
            for sx in(-1,1):k.tube([(sx*1.6,8.0,9),(sx*1.9,9.4,9)],.22,'gold',7)
        for i,a in k.ring(4,15.7,a0=pi/4,y=1.2):
            k.lathe([(.8,0),(.6,.3),(.22,.5),(.2,1.6)],'marble',12);k.post(.6,0,2);k.mark('mirror',0,2.7,0)
        for i,a in k.ring(4,12.0,a0=pi/4,y=2.6):lever(k,1.)
    k.mark('keeper',-26,k.h(-26,-7),-7)
    for x,z in((-14,-16),(14,-16),(-31,8),(31,8)):
        with k.at(x,k.h(x,z),z):obelisk(k,9,.7)
    shrubs(k,13,7,40,('tree','cypress'))

# ---- 8. The sacred geometric palace
def palace(k):
    path(k,[(-40,0),(-18,-6),(0,-9),(18,-6),(40,0)],3.2)
    with k.at(0,0,11):
        k.drum(16.8,-.5,.5,'marble',facet=6,a0=pi/6);k.drum(15.6,.5,1.,'marble',facet=6,a0=pi/6,top='floor')
        with k.at(0,0,0):k.steps(5.5,1.,2.4,5,z=-15.9)
        with k.at(0,1.,0):
            flower(k,10.5)
            # an open lattice dome: the twenty-sided solid, divided once
            G=lattice(12.4);
            for a,b in G['edges']:
                if min(a[1],b[1])>-.3:k.tube([a,b],.11,'gold',6)
            for p in G['pts']:
                if p[1]>.2:k.ball(.26,'glow' if G['five'](p) else 'lapis',*p,n=8)
            for f in G['faces'][::3]:
                if min(q[1] for q in f)>5:k.poly_open([np.array(q)*.985 for q in f]+[np.array(f).mean(0)*.95],[[0,1,2]],'crystal')
            for i,a in k.ring(6,13.7,a0=pi/6):k.lathe([(1.1,0),(1.1,.5),(.8,.6),(.62,8),(1.0,8.4),(1.0,8.8)],'marble',facet=6);k.post(1.05,0,9);k.gem(.7,2.6,'crystal',6,y=8.8)
            # star of two tetrahedra, turning over the middle
            k.mark('merkaba',0,6.8,0);k.drum(2.1,0,.45,'gold',facet=6,walk=False);k.post(1.9,0,.6);k.gem(.55,1.9,'crystal',6,y=.45)
            for i in range(5):
                a=TAU*i/5+pi
                with k.at(sin(a)*7.6,0,cos(a)*7.6,a):
                    k.lathe([(.95,0),(.95,.14),(.55,.3),(.45,.95),(.8,1.1),(.8,1.2)],'marble',facet=(3,4,8,5,20)[i] if i!=2 else 8);k.disc(.8,1.2,'lapis',12);k.post(.85,0,1.2);k.mark('socket',0,1.75,0)
    for i,(x,z) in enumerate(((-29,14),(28,16),(-24,-15),(25,-14),(0,33))):
        with k.at(x,k.h(x,z),z):k.drum(1.7,-.4,.2,'marble',facet=6);k.mark('piece',0,.95,0)
    k.mark('keeper',-25,k.h(-25,-6),-6)
    for x,z in((-12,-14),(12,-14)):
        with k.at(x,k.h(x,z),z):
            k.box(2.4,.4,2.4,'marble')
            with k.ghost():
                for j,q in enumerate((1.7,1.2,.8)):
                    with k.at(0,2.4,0,j*.52):
                        for a in(-1,1):
                            for b in(-1,1):k.tube([(a*q,b*q,-q),(a*q,b*q,q)],.045,'gold',5);k.tube([(a*q,-q,b*q),(a*q,q,b*q)],.045,'gold',5);k.tube([(-q,a*q,b*q),(q,a*q,b*q)],.045,'gold',5)
            k.ball(.3,'glow',y=2.4,n=10);k.post(1.5,0,4)
    shrubs(k,14,8,39,('cypress','blossom'))
def flower(k,r):
    """Nineteen equal circles, inlaid in gold."""
    k.disc(r*1.08,.03,'lapis',48);q=r/3
    with k.ghost():
        for i in range(-2,3):
            for j in range(-2,3):
                if abs(i+j)>2:continue
                with k.at((i+j/2)*q,.03,j*q*3**.5/2):k.lathe([(q-.05,0),(q-.04,.035),(q+.04,.035),(q+.05,0)],'gold',40)
        k.lathe([(r*1.02,.03),(r*1.03,.08),(r*1.07,.08),(r*1.08,.03)],'gold',56)
def lattice(R):
    f=(1+5**.5)/2;V=[np.array(v,float) for v in[(0,a,b*f) for a in(-1,1) for b in(-1,1)]+[(a,b*f,0) for a in(-1,1) for b in(-1,1)]+[(b*f,0,a) for a in(-1,1) for b in(-1,1)]];V=[v/np.linalg.norm(v) for v in V]
    T=[(a,b,c) for a in range(12) for b in range(a+1,12) for c in range(b+1,12) if max(np.linalg.norm(V[a]-V[b]),np.linalg.norm(V[a]-V[c]),np.linalg.norm(V[b]-V[c]))<1.06]
    faces=[]
    for a,b,c in T:
        A,B,C=V[a],V[b],V[c];m=lambda p,q:(p+q)/np.linalg.norm(p+q);D,E,F=m(A,B),m(B,C),m(C,A);faces+=[(A,D,F),(D,B,E),(F,E,C),(D,E,F)]
    key=lambda p:tuple(np.round(p*R,3)+0.);E={};
    for t in faces:
        for p,q in((0,1),(1,2),(2,0)):E[tuple(sorted((key(t[p]),key(t[q]))))]=1
    base={key(v) for v in V};return{'edges':list(E),'pts':sorted({p for e in E for p in e}),'faces':[[key(p) for p in t] for t in faces],'five':lambda p:p in base}

# ---- 9. The celestial falls
def falls(k):
    path(k,[(-42,0),(-20,-6),(0,-9),(20,-6),(42,0)],3.)
    tiers=((0,16,14.,4.2),(3,20,9.6,9.2),(5,23,5.6,14.6));y0=-.6
    for i,(x,z,r,y) in enumerate(tiers):
        with k.at(x,y,z):
            crag(k,r,y-y0+.6,i+3);k.floor_disc(r*.97,0)
            n=20
            for j in range(n):
                a,b=TAU*j/n,TAU*(j+1)/n;k.wall(sin(a)*r*.96,cos(a)*r*.96,sin(b)*r*.96,cos(b)*r*.96,y0-y,-.9,.6)
            pool(k,r*.42,-r*.1,r*.12,y=.22,depth=.3)
    # water down the front, tier to tier, to the great pool
    pool(k,6.8,0,-1+ -1.5+0,y=.35) if False else pool(k,5.2,-3,-4.5+0,y=.35)
    for (x,z,r,y),(dy) in zip(tiers,(4.0,4.9,5.3)):
        with k.at(x-r*.1,y,z-r*.93):
            with k.ghost():
                P=np.array([[(u*r*.2,b,a) for u in np.linspace(-1,1,5)] for a,b in[(r*.62,.16),(.1,.14)]+[(-.25-1.1*t**.5,.05-dy*t**1.4) for t in np.linspace(0,1,8)]]);k.grid(P,'falls',uv=(1,dy/5))
            k.mark('spray',0,-dy,-1.2)
    # the way up: two spans and a stair behind the water
    span(k,(17,k.h(17,8),8),(tiers[0][0]+tiers[0][2]*.9,4.2,16),2.2,sag=.2);span(k,(-9.5,4.2,20),(-4.9,9.2,24.5),2.,sag=.2);span(k,(11.6,9.2,21.5),(9.9,14.6,25.5),1.8,sag=.1) if False else span(k,(12.2,9.2,18),(8.6,14.6,20.4),1.6,sag=0)
    with k.at(5,14.6,23):shrine(k) if False else None;k.lathe([(1.2,0),(1,.3),(.4,.5),(.35,1.3),(.7,1.6)],'gold',14);k.post(.9,0,1.7);k.gem(.6,2.2,'crystal',6,y=1.6);k.mark('source',0,0,-2.4)
    R=k.R
    for a,w in((.9,5),(-1.0,4),(2.3,4.5),(-2.5,3.5),(.05,6)):fall(k,sin(a)*(R(a)-.7),cos(a)*(R(a)-.7),a,w,90,lead=5)
    k.mark('keeper',-27,k.h(-27,-6),-6)
    for x,z in((-15,-12),(15,-12),(-30,4)):
        with k.at(x,k.h(x,z),z):k.lamp()
    for i,(x,z) in enumerate(((-22,14),(26,-14),(-17,-20))):
        with k.at(x,k.h(x,z),z):k.gem(.7,2.6,'crystal',6);k.gem(.4,1.6,'crystal',6,x=.8,z=.3);k.post(1,0,2.4);k.mark('chime',0,1.2,-1)
    shrubs(k,16,9,40,('tree','blossom'))
def crag(k,r,h,seed):
    n=k.seg(44,14);a=np.linspace(0,TAU,n,endpoint=False);m=max(4,int(h*1.2*max(.6,k.Q)))
    def row(q,y,j):
        rr=r*q*(1+j*(.09*noise(np.sin(a)*2.6+seed*3,np.cos(a)*2.6+y*.35)+.05*noise(np.sin(a)*7+y*.9,np.cos(a)*7,2)));return np.stack([rr*np.sin(a),np.full(n,float(y)),rr*np.cos(a)],-1)
    k.grid(np.stack([row(1.16-.14*(t**.7),-h+h*t-.12*(t==1),1) for t in np.linspace(0,1,m)]),'rock',close_u=True);k.grid(np.stack([row(1.02,-.12,1),row(.97,0,.6),row(.5,.0,0),row(1e-3,.0,0)]),'grass',close_u=True)

# ---- 10. The constellation sanctuary
def constellation(k):
    path(k,[(-41,0),(-17,-9),(0,-16),(17,-9),(41,0)],3.2)
    with k.at(0,0,8):
        k.drum(18.2,-.5,.1,'marble',64);star_court(k,'heron',9.4,0,0,.14,also=('crown',))
        k.lathe([(9.9,.14),(9.9,.2),(17.4,.2)],'floor',64);k.floor_disc(17.6,.2,r0=10)
        for i,a in k.ring(12,15.4,a0=pi/12,y=.2):
            k.arch(3.2,5.6,1.,'marble',band=.55);k.sphere=None;k.ball(.55,('glow','lapis')[i%2],y=7.3,n=14)
            with k.at(0,7.3,0):k.torus(.85,.05,'gold',30,5,axis='z');k.torus(.85,.05,'gold',30,5,axis='x')
            k.lathe([(.5,6.1),(.3,6.3),(.12,6.7)],'gold',10)
        with k.ghost():k.lathe([(14.9,5.95),(15.9,5.95),(16,6.15),(14.8,6.15),(14.9,5.95)],'gold',72)
        with k.at(0,0,0):
            for i in range(5):
                r0=18.6+i*1.5;k.lathe([(r0+1.5,.1+i*.42),(r0,.1+i*.42),(r0,-.4+i*.42)][::-1],'marble',36,a0=-1.05,sweep=2.1);m=9
                for j in range(m):
                    with k.at(0,0,0,-1.05+2.1*(j+.5)/m):k.floor_box(2*(r0+1.5)*math.tan(2.1/m/2)+.1,1.5,.1+i*.42,z=r0+.75)
    with k.at(0,0,8):k.mark('zenith',0,.16,0)
    k.mark('keeper',-26,k.h(-26,-7),-7)
    for x,z in((-24,-15),(24,-15)):
        with k.at(x,k.h(x,z),z):shrine(k)
    shrubs(k,14,10,40,('cypress','cypress','blossom'))

# ---- 11. The planetary gateway and the ancient star map
def gateway(k):
    path(k,[(-40,0),(-17,-8),(0,-13),(17,-8),(40,0)],3.2)
    with k.at(0,0,9):
        k.drum(16.6,-.5,.3,'marble',64,top='floor');plaza(k,14.2,.32,n=72)
        with k.at(0,0,0):k.steps(4,.3,.9,2,z=-17.5)
        starmap(k,14.2,.36)
        with k.at(0,.34,0):
            k.lathe([(1.9,0),(1.6,.4),(.6,.7),(.5,2.2),(.9,2.5)],'gold',18);k.ball(1.5,'sun',y=3.9,n=28);k.post(1.7,0,5);k.mark('orrery',0,3.9,0)
            for i,a in k.ring(4,12.4,a0=pi/4):lever(k,1.05)
        # the four world arches
        for i,a in k.ring(4,15.8,a0=0,y=.3):
            if i==2:continue
            k.arch(4.4,8.2,1.4,'marble',band=.9,trim='gold');k.box(4.3,.1,.1,'gold',y=.1) if False else None
            with k.at(0,10.2,0):k.ball(1.15,('rose','jade','','moon')[i],n=24);k.torus(1.75,.09,'gold',44,6,axis='z');k.torus(1.75,.05,'gold',44,5)
            k.lathe([(.9,8.7),(.5,8.9),(.3,9.2)],'gold',12)
            with k.at(0,.1,0):k.mark('worldgate',0,0,0)
    k.mark('keeper',-26,k.h(-26,-7),-7)
    for x,z in((-23,-15),(23,-15)):
        with k.at(x,k.h(x,z),z):armillary(k,2.2)
    for x,z in((-13,-15),(13,-15)):
        with k.at(x,k.h(x,z),z):k.lamp()
    shrubs(k,14,11,39,('tree','cypress'))
def starmap(k,r,y):
    """An invented map of the old sky: orbits, houses and small gold stars let into the lapis."""
    rr=random.Random(21)
    with k.ghost():
        for q in(.25,.42,.6,.78):k.lathe([(r*q-.035,y),(r*q-.03,y+.03),(r*q+.03,y+.03),(r*q+.035,y)],'gold',56)
        for i in range(12):
            with k.at(0,y,0,TAU*i/12):k.box(.05,.025,r*.7,'gold',z=r*.63)
        for i in range(int(90*min(1.6,max(.3,k.Q)))):
            a=rr.random()*TAU;d=r*(.27+.7*rr.random());q=.06+rr.random()**3*.2
            with k.at(sin(a)*d,y,cos(a)*d,a):k.poly_open([(0,.0,q*2.4),(q*.45,0,0),(0,0,-q*2.4),(-q*.45,0,0),(0,.03,0)],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]],'gold');k.poly_open([(q*2.4,0,0),(0,0,q*.45),(-q*2.4,0,0),(0,0,-q*.45),(0,.03,0)],[[0,1,4],[1,2,4],[2,3,4],[3,0,4]],'gold')

# ---- 12. The harmonic isle: instruments anyone can play together
def harmonic(k):
    path(k,[(-40,0),(-17,-7),(0,-11),(17,-7),(40,0)],3.2)
    with k.at(0,0,8):
        k.drum(17,-.5,.2,'marble',64,top='floor');plaza(k,8.2,.22,n=56)
        for i in range(8): # eight standing tones, low to high
            a=pi+(i-3.5)*.36
            with k.at(sin(a)*6.2,.24,cos(a)*6.2,a):k.lathe([(.8,0),(.8,.1),(.62,.16)],'gold',18);k.disc(.62,.16,'crystal',14);k.mark('tone',0,.16,0)
        for i in range(8):
            a=(i-3.5)*.36
            with k.at(sin(a)*12.2,.2,cos(a)*12.2,a):h=10.5-i*.95;k.lathe([(.85,0),(.85,.5),(.55,.7)],'marble',14);k.gem(.55,h,'crystal',8,y=.6);k.torus(.62,.06,'gold',22,5) if False else None;k.lathe([(.5,h*.45),(.62,h*.46),(.62,h*.48),(.5,h*.49)],'gold',14);k.post(.8,0,h);k.mark('pipe',0,h*.6,0)
        for sx in(-1,1):
            with k.at(sx*12.6,.2,-3.2,sx*pi/2):harp(k);k.mark('harp',0,.1,-2.)
        with k.at(0,.2,12.2+2.4):bell(k);k.mark('bell',0,.0,-2.2)
        for sx in(-1,1):
            with k.at(sx*4.4,.24,3.6):k.drum(1.2,0,.12,'gold',24,top='lapis');k.mark('plate',0,.12,0)
    k.mark('keeper',-25,k.h(-25,-7),-7)
    for x,z in((-14,-14),(14,-14),(-29,8),(29,8)):
        with k.at(x,k.h(x,z),z):k.lamp()
    for i,(x,z) in enumerate(((22,-15),(25.5,-13.5),(26,-17),(22,-18.5))):
        with k.at(x,k.h(x,z),z):k.drum(1.2,-.4,.15,'marble',facet=6);k.mark('spanpiece',0,.9,0)
    shrubs(k,14,12,39,('blossom','tree'))
def harp(k):
    k.box(3.6,.5,1.4,'marble');k.tube([(-1.5,.5,0),(-1.7,3,0),(-1.2,5.2,0),(.2,5.9,0),(1.5,5.0,0),(1.9,4.4,0)],[.24,.2,.17,.17,.15,.05],'gold',10,steps=24);k.tube([(-1.5,.55,0),(.4,2.0,0),(1.7,4.6,0)],[.3,.24,.16],'gold',10,steps=14)
    for i in range(13):
        t=i/12;x=-1.35+2.6*t;y0=.75+2.2*t**1.15+.55*t**4;y1=5.1+.75*math.sin(pi*min(1,t*1.05))-.35*t
        k.tube([(x,y0,0),(x,y1,0)],.018,'glow',4)
    k.wall(-1.8,0,1.8,0,0,5.5,1.2)
def bell(k):
    for sx in(-1,1):
        with k.at(sx*2.1,0,0):k.column(5.4,.34)
    k.tube([(-2.6,5.6,0),(0,6.3,0),(2.6,5.6,0)],.24,'gold',8,steps=10)
    k.lathe([(1.25,1.9),(1.15,2.15),(.85,2.9),(.72,3.8),(.45,4.4),(.1,4.6)],'gold',28);k.lathe([(.1,4.5),(.6,3.8),(.75,2.9),(1.05,2.15),(1.25,1.9)][::1],'gold',28) if False else None
    k.tube([(0,4.6,0),(0,6.1,0)],.08,'gold',6);k.post(1.1,1.9,4.6)

# ---- 13. The grand council chamber
def council(k):
    R=24.;H=17.
    for i,(r,y0,y1) in enumerate(((38,-.8,.8),(34.5,.8,1.8),(31.,1.8,2.8))):k.drum(r,y0,y1,'marble',96,top='floor')
    for a in[TAU*i/6 for i in range(6)]:
        with k.at(0,0,0,a):k.steps(8,.8,1.8,4,z=-39.8);k.steps(7,1.,2.1,5,y=.8,z=-36.6);k.steps(6,1.,2.1,5,y=1.8,z=-33.1)
    with k.at(0,2.8,0):
        k.disc(R,.03,'lapis',72);k.floor_disc(R+.4,.03);k.panel_wall(R,H,12,doors=(0,2,4,6,8,10),door_w=5.4,t=1.2)
        # twelve outer towers, one for each gate
        for i in range(12):
            a=TAU*(i+.5)/12
            with k.at(sin(a)*(R+5.2),0,cos(a)*(R+5.2),a):
                k.lathe([(1.9,0),(1.9,.6),(1.5,.8),(1.25,15),(1.7,15.6),(1.7,16.2)],'marble',facet=12);k.post(1.6,0,20)
                for q in(5,10):k.lathe([(1.45,q),(1.62,q+.1),(1.62,q+.35),(1.4,q+.45)],'gold',facet=12)
                k.lathe([(1.5,16.2),(1.1,18.5),(.55,22),(1e-3,28)],'gold',12);k.mark('tower',0,17.2,2.1)
                with k.ghost():
                    k.tube([(0,14.6,-1.2),(0,16.6,-3.0),(0,15.8,-5.0)],.35,'marble',8,steps=8)
        with k.at(0,H,0):
            k.lathe([(R+1.2,0),(R+1.2,.6),(R-1,1.4),(R-3.4,1.6),(R-3.4,6.2),(R-2.8,6.5),(R-2.8,7)],'marble',72);k.lathe([(R-4,7),(R-4,1),(R-.5,0)],'plaster',72)
            for i,a in k.ring(24,R-3.3,y=2):k.box(1.5,3.4,.25,'glow');k.box(1.9,3.8,.16,'gold',y=-.2)
            k.dome(R-3.2,20,'lapis',84,ribs=24,y=7,inner='night',finial=False)
            with k.at(0,27,0):
                k.lathe([(3.4,-1.2),(3.4,0),(3.0,.3),(3.0,.6)],'gold',24)
                for i,a in k.ring(8,2.5,y=.6):k.column(4,.22,cap='gold',solid=False,n=8)
                k.dome(3.2,3.4,'gold',28,ribs=8,y=4.6);k.ball(1.1,'sun',y=2.6,n=18)
        for i in range(12): # twelve inner columns and twelve seats
            a=TAU*(i+.5)/12
            with k.at(sin(a)*18.4,0,cos(a)*18.4):k.column(H,.95,n=18)
            with k.at(sin(a)*13.6,0,cos(a)*13.6,a):
                k.drum(1.7,0,.35,'marble',20,top='lapis');k.box(1.5,.5,1.1,'gold',y=.35,z=.3);k.box(1.6,2.9,.28,'marble',y=.35,z=.95);k.ball(.32,'glow',y=3.6,z=.95,n=10);k.torus(.5,.05,'gold',22,5) if False else None;k.wall(-.8,.7,.8,.7,0,3,.9);k.mark('seat',0,.35,-1.)
        with k.ghost():
            for q in(23,16,11,5.6):k.lathe([(q-.08,.03),(q-.06,.07),(q+.06,.07),(q+.08,.03)],'gold',72)
            for i in range(12):
                with k.at(0,.04,0,TAU*i/12):k.box(.08,.03,5.2,'gold',z=8.3)
        k.drum(4.6,0,.35,'marble',48,top='floor');k.drum(3.6,.35,.7,'marble',48,top='lapis');k.lathe([(1.3,.7),(1.1,1.0),(.45,1.3),(.5,1.7),(1.5,2.3),(1.6,2.5),(1.3,2.4)],'gold',28);k.post(1.3,.7,2.6);k.mark('hearth',0,2.6,0);k.mark('heart',0,.7,-2.6)
    for i in range(12):
        a=TAU*(i+.5)/12;r=47.5
        with k.at(sin(a)*r,k.h(sin(a)*r,cos(a)*r),cos(a)*r,a):
            if i%2:pool(k,3.6,0,0)
            else:obelisk(k,12,.9)
    for i in range(6):
        a=TAU*(i+.5)/6;fall(k,sin(a)*(k.R(a)-.7),cos(a)*(k.R(a)-.7),a,6.5,120,lead=6)
        b=TAU*i/6;path(k,[(sin(b)*(k.R(b)-1),cos(b)*(k.R(b)-1)),(sin(b)*39.5,cos(b)*39.5)],4.)
    shrubs(k,30,13,56,('cypress','tree','blossom'))

L=lambda x,z,r,b=7,y=0.:(x,z,r,b,y)
SPEC=[
 ('lanternrest','Lanternrest','The floating village',39,village,[L(0,-10,10.5),L(-21,13,5,4,.4),L(-9.5,18,5.4,4,.7),L(4.5,20,5,4,.9),L(17,15.5,5.2,4,.6),L(27,8.5,4.6,4,.3),L(-17,-14,4.6)]),
 ('verdance','Verdance','The cosmic gardens',43,garden,[L(0,12,20),L(-25,17,7.5,5,.6),L(22,11,5.5,4),L(-12,-15,4),L(0,40,4,6,0)]),
 ('farsight','Farsight','The observatory',41,observatory,[L(0,11,16.5),L(-24,14,3,5,.3),L(24,13,4,5,.3)]),
 ('aurelion','Aurelion','The golden temple',48,temple,[L(0,11,26,6),L(0,-13,7)]),
 ('scriptorium','The Scriptorium','The celestial library',42,library,[L(0,11,19.5)]),
 ('lunessa','Lunessa','The moon temple',41,moon,[L(0,11,18),L(-20,-13,3.4,4,.3),L(20,-13,3.4,4,.3)]),
 ('solarch','Solarch','The solar sanctuary',43,solar,[L(0,10,20.5)]),
 ('tessera','Tessera','The palace of geometry',42,palace,[L(0,11,19.5)]),
 ('cascadia','The Long Falls','The celestial waterfalls',44,falls,[L(0,16,16,6),L(-3,-4.5,7)]),
 ('asterism','Asterism','The constellation sanctuary',43,constellation,[L(0,8,19.5),L(-24,-15,3.4,4,.2),L(24,-15,3.4,4,.2)]),
 ('worldgate','Worldgate','The planetary gateway',42,gateway,[L(0,9,18.5)]),
 ('resonance','Resonance','The harmonic isle',42,harmonic,[L(0,8,19),L(24,-16,5,5,.2)]),
 ('council','The Grand Council','The celestial sanctuary',62,council,[L(0,0,41,5)]),
]
def frame(i):
    """Where an island hangs: x, y, z, yaw."""
    if i==12:return(0.,82.,0.,TAU*11/12)
    a=TAU*i/12;return(sin(a)*RING,i*CLIMB,cos(a)*RING,a)
class Island:
    def __init__(s,i,Q):
        s.i=i;s.id,s.name,s.what,s.r,s.build,s.pads=SPEC[i];s.x,s.y,s.z,s.yaw=frame(i);k=s.k=Kit(Q);k.M=[(0,0,0,s.yaw,1.)];k.h=s.h;k.R=s.R;k.clear=s.clear;k.paths=[]
        if i<12:k.r=s.r
        g=(0,-s.r+9.5);s.gate=g;s.pads=list(s.pads)+[L(g[0],g[1],6.6,5)]+[L(sx*.966*(s.r-4),-.259*(s.r-4),4.5,8) for sx in(-1,1)] if i<12 else s.pads+[L(sin(b)*58,cos(b)*58,4,5) for b in[TAU*j/6 for j in range(6)]]
    def R(s,a):
        a=np.asarray(a,float);return s.r*(1+.055*noise(np.sin(a)*1.7+s.i*7.7,np.cos(a)*1.7)+.03*noise(np.sin(a)*5+s.i,np.cos(a)*5+3))
    def h(s,x,z):
        x=np.asarray(x,float);z=np.asarray(z,float);v=1.5*fbm(x/15+s.i*3.1,z/15,s.i,3)+.25;w=np.ones_like(v)
        for px,pz,r,b,y in s.pads:
            t=1-ease(r,r+b,np.hypot(x-px,z-pz));v=v*(1-t)+y*t
        d=np.hypot(x,z)/s.R(np.arctan2(x,z));v=v-1.3*ease(.93,1.0,d);return float(v) if v.ndim==0 else v
    def clear(s,x,z):
        """Metres of open ground around a point."""
        d=min(math.hypot(x-px,z-pz)-r-.5 for px,pz,r,b,y in s.pads);d=min(d,float(s.R(math.atan2(x,z)))-3-math.hypot(x,z)+2)
        for p,w in s.k.paths:
            for a,b in zip(p[:-1],p[1:]):
                e=b-a;t=np.clip(np.dot([x-a[0],z-a[1]],e)/(np.dot(e,e)+1e-9),0,1);d=min(d,math.hypot(x-a[0]-e[0]*t,z-a[1]-e[1]*t)-w/2)
        return d
    def terrain(s):
        k=s.k;n=k.seg(112,28);a=np.linspace(0,TAU,n,endpoint=False);R=s.R(a);S,C=np.sin(a),np.cos(a);m=max(6,int(26*k.Q));rows=[]
        for t in np.linspace(1,0,m)**.9:x,z=S*R*max(t,1e-4),C*R*max(t,1e-4);rows.append(np.stack([x,s.h(x,z),z],-1))
        k.grid(np.stack(rows),'grass',close_u=True)
        # the hanging rock: a cliff, then an uneven keel
        D=s.r*(.95 if s.i<12 else 1.15);rows=[];mm=max(7,int(24*k.Q));rim=s.h(S*R,C*R)
        for t in np.linspace(0,1,mm):
            q=1-t**1.9;y=-D*(t**.72)*(1-.0);j=min(1,t*5)
            rr=R*max(q,1e-3)*(1+j*(.16*noise(S*2.2+s.i,C*2.2+y*.06,5)+.09*noise(S*5.5+y*.16,C*5.5,6)+.035*noise(S*13,C*13+y*.5,8)))
            rib=np.abs(noise(S*8+s.i,C*8+y*.12,11));rr=rr*(1-.10*j*(1-rib)**3)+0;lip=min(1,t*14)
            if t<.15:u=t/.15;top=R*(1+.02*math.sin(u*9)-.05*lip*np.abs(noise(S*11,C*11+u*2,12))+.035*lip*noise(S*23,C*23+u*3,13))*(q**.5);rr=top*(1-u)+rr*u
            yy=y*(1+.28*noise(S*1.5+3,C*1.5+s.i,9)*j)+rim*(1-j);rows.append(np.stack([rr*S,yy,rr*C],-1))
        k.grid(np.stack(rows[::-1]),'rock',close_u=True)
        r=random.Random(s.i+50)
        for _ in range(9 if k.Q>=1 else 4):
            b=r.random()*TAU;d=s.r*(.2+.55*r.random());y=-D*(1-(d/s.r))**.45*.72
            with k.at(sin(b)*d,y,cos(b)*d):
                for q in range(3):
                    with k.at(r.random()*2-1,0,r.random()*2-1):k.lathe([(1e-3,-(5+r.random()*6)),(.7+.4*r.random(),-1.5),(.4,2.)],'crystal',facet=6)
    def make(s):
        s.terrain();s.build(s.k)
        if s.i<12:
            with s.k.at(s.gate[0],s.h(*s.gate),s.gate[1]):s.k.gate(4.3)
        return s
def edge(I,ux,uz):
    """A point just inside the rim of an island, in the world, towards a direction."""
    c,d=cos(I.yaw),sin(I.yaw);lx,lz=ux*c-uz*d,ux*d+uz*c;r=float(I.R(math.atan2(lx,lz)))-3.2;return np.array([I.x+ux*r,I.y+I.h(lx*r,lz*r),I.z+uz*r])
def bridges(Q,isles):
    """Thirteen crystal spans. The last one, to the Council, is built by the players: it comes in four lengths."""
    out=[]
    for i in range(12):
        A=isles[i];B=isles[i+1];d=np.array([B.x-A.x,B.z-A.z]);d/=np.linalg.norm(d);a=edge(A,*d);b=edge(B,*-d);k=Kit(Q)
        if i<11:span(k,a,b,3.2,mark=i);out.append((f'span-{i+1:02d}',i+1,None,k))
        else:
            n=4
            for j in range(n):
                k=Kit(Q);span(k,a+(b-a)*j/n,a+(b-a)*(j+1)/n,4.,sag=0);p=a+(b-a)*(j+.0)/n;k.marks['foot']=[[*p.tolist(),0]];out.append((f'span-12{"abcd"[j]}',12,j,k))
    return out
def continents(Q):
    """Far lands on the horizon, only ever seen from a distance."""
    k=Kit(Q);r=random.Random(77)
    for i in range(7):
        a=TAU*i/7+.3+r.random()*.4;d=1050+r.random()*500;s=130+r.random()*150;y=-70+r.random()*260
        with k.at(sin(a)*d,y,cos(a)*d,a+pi):
            n=40;b=np.linspace(0,TAU,n,endpoint=False);w=1+.22*noise(np.sin(b)*1.8+i*4,np.cos(b)*1.8)+.09*noise(np.sin(b)*5,np.cos(b)*5+i)
            def row(q,yy,j=0):rr=s*q*w*(1+j*noise(np.sin(b)*4+yy*.03,np.cos(b)*4,i));return np.stack([rr*np.sin(b)*1.5,yy+np.zeros(n) if np.isscalar(yy) else yy,rr*np.cos(b)],-1)
            hill=lambda q:np.maximum(0,s*.5*fbm(np.sin(b)*q*2+i,np.cos(b)*q*2,i,3)*(1-q)*1.6)
            k.grid(np.stack([row(q,hill(q)) for q in(1.,.85,.7,.55,.4,.25,.1,1e-3)]),'grass',close_u=True);k.grid(np.stack([row(1e-3,-s*1.1),row(.18,-s*.8,.4),row(.4,-s*.55,.35),row(.7,-s*.25,.2),row(1,0)]),'rock',close_u=True)
            for j in range(5):
                x,z=(r.random()-.5)*s*1.4,(r.random()-.6)*s*.8;h=(.18+.3*r.random())*s
                with k.at(x,s*.03,z):
                    if j%2:k.lathe([(h*.12,0),(h*.09,h*.8),(1e-2,h*1.5)],'gold',8)
                    else:k.lathe([(h*.5,0),(h*.5,h*.3),(h*.42,h*.32),(h*.42,h*.6)],'marble',16);k.dome(h*.42,h*.5,'gold',16,y=h*.6,walk=False,finial=False)
            if i%2==0:
                P=np.array([[(u*s*.05,-t**1.5*s*1.6,s*w[0]*(.98+.06*t)) for u in(-1,0,1)] for t in np.linspace(0,1,8)]);k.grid(P,'falls',uv=(2,20),flip=True)
    return k
