"""What grows in the kingdom, what moves in it, and who walks it: plants, puzzle pieces and the traveller."""
import math,random
import numpy as np
from kit import Kit,TAU,sin,cos,pi
class Leaves:
    """Leaves are real geometry, one folded diamond each, lit as if the whole crown were a soft ball. No cut-out pictures."""
    def __init__(s,seed):s.r=np.random.default_rng(seed);s.V=[];s.N=[];s.C=[]
    def clump(s,c,rad,n,size,flat=.8,mat=0):
        r=s.r;d=r.normal(size=(n,3));d/=np.linalg.norm(d,axis=1,keepdims=True);q=rad*(.55+.5*r.random((n,1)));p=np.array(c)+d*q*[1,flat,1]
        t=np.cross(d,r.normal(size=(n,3)));t/=np.linalg.norm(t,axis=1,keepdims=True);t=t+d*.35;b=np.cross(d,t);b/=np.linalg.norm(b,axis=1,keepdims=True);z=size*(.7+.6*r.random((n,1)))
        V=np.stack([p-t*z,p+b*z*.42+d*z*.12,p+t*z,p-b*z*.42+d*z*.12],1);nn=d*.8+[0,.35,0];nn/=np.linalg.norm(nn,axis=1,keepdims=True)
        s.V.append(V.reshape(-1,3));s.N.append(np.repeat(nn,4,0));sh=np.clip(.5+.5*(q[:,0]/rad-.55)/.5,.3,1)*(.78+.22*d[:,1])*(.86+.28*r.random(n));s.C.append(np.repeat(sh,4))
        return s
    def out(s,k,mat):
        V=np.concatenate(s.V);n=len(V);k.leaf=(np.concatenate(s.N),np.clip(np.concatenate(s.C),.15,1),k.n,n);k.add(V,np.arange(n).reshape(-1,4)[:,[0,1,2,3]],mat)
def tree(q,mat,seed,spread=1.):
    k=Kit(1. if q>=1 else .5);r=random.Random(seed);L=Leaves(seed);k.lathe([(.34,-.2),(.24,.15),(.17,.9),(.13,2.1),(.08,3.0)],'bark',8)
    n=6
    for i in range(n):
        a=TAU*i/n+r.random()*.6;h=2.6+r.random()*1.5;R=(.75+.55*r.random())*spread
        if q>=1:k.tube([(0,1.5+.12*i,0),(sin(a)*R*.5,h*.86,cos(a)*R*.5),(sin(a)*R,h,cos(a)*R)],[.09,.06,.03],'bark',5)
        L.clump((sin(a)*R,h+.15,cos(a)*R),.85+.35*r.random(),int(95*q),.30/q**.5)
    L.clump((0,4.3,0),1.05,int(130*q),.30/q**.5);L.out(k,mat);return k
def cypress(q):
    k=Kit(1. if q>=1 else .5);L=Leaves(5);k.lathe([(.16,-.2),(.12,.5),(.08,1.2)],'bark',6)
    for i in range(9):
        t=i/8;L.clump((0,.95+4.5*t,0),.72*(1-t)**.6*(.55+.9*min(1,t*4))+.12,int((95-60*t)*q),.28/q**.5,flat=1.15)
    L.out(k,'pine');return k
def crown(q):
    k=Kit(1);L=Leaves(8);r=random.Random(3)
    for i in range(7):
        a=TAU*i/6;R=0 if i==6 else 1.15;L.clump((sin(a)*R,r.random()*.7+(.6 if i==6 else 0),cos(a)*R),1.15,int(85*q),.34/q**.5,flat=.7)
    L.out(k,'gleaf');return k
def bed(q):
    """A clump of invented star-flowers."""
    k=Kit(1.);r=random.Random(12);L=Leaves(12);L.clump((0,.12,0),.42,int(40*q),.26/q**.5,flat=.5);L.out(k,'leaf')
    for i in range(7 if q>=1 else 3):
        a=TAU*i/7+r.random();d=.12+.3*r.random();h=.55+.5*r.random();x,z=sin(a)*d,cos(a)*d;k.tube([(x*.4,0,z*.4),(x,h,z)],.012,'leaf',3)
        with k.at(x,h,z,a):flower(k,.13+.05*r.random(),('petalA','petalB')[i%2])
    return k
def flower(k,r,mat,n=6):
    for i in range(n):
        a=TAU*i/n;d=np.array([sin(a),.32,cos(a)]);e=np.array([cos(a),0,-sin(a)]);k.add([(0,0,0),d*r*.55+e*r*.24,d*r*1.15,d*r*.55-e*r*.24],[[0,1,2,3]],mat)
    k.ball(r*.2,'glow',y=r*.06,n=6)
def tuft(q):
    k=Kit(1.);r=random.Random(2)
    for i in range(9 if q>=1 else 4):
        a=r.random()*TAU;d=.2*r.random();x,z=sin(a)*d,cos(a)*d;h=.2+.24*r.random();l=.12*r.random();b=r.random()*TAU;w=.016;e=np.array([cos(b)*w,0,-sin(b)*w]);p=np.array([x,0,z]);m=p+[sin(b)*l*.35,h*.6,cos(b)*l*.35];t=p+[sin(b)*l*1.4,h,cos(b)*l*1.4]
        k.add([p-e,p+e,m+e*.7,t,m-e*.7],[[0,1,2,4],[4,2,3]],'blade')
    return k
def edged(k,i,mat,s,r=.035,bar='gold'):
    a=len(k.P);k.solid5(i,mat,s);E={}
    for V in k.P[a:]:
        for j in range(len(V)):
            p,q=V[j],V[(j+1)%len(V)];E[tuple(sorted((tuple(np.round(p,3)),tuple(np.round(q,3)))))]=1
    for p,q in E:k.tube([p,q],r,bar,5)
    for p in {p for e in E for p in e}:k.ball(r*1.7,bar,*p,n=6)
def props(Q):
    """name -> (kit, pivot). Every one of these is moved by the game."""
    out={}
    def new(n,piv=(0,0,0)):k=Kit(Q);out[n]=(k,piv);return k
    for j,(R,mats) in enumerate(((4.4,'gold'),(3.5,'silver'),(2.6,'gold'))):
        k=new(f'ring{j}');k.torus(R,.13,mats,72,8,axis='z');k.torus(R*.955,.05,'lapis',72,5,axis='z')
        for i in range(8):
            a=TAU*i/8
            with k.at(sin(a)*R,cos(a)*R,0):k.ball(.12 if i else .3,'gold' if i else 'glow',n=10 if i else 14)
        k.tube([(0,R*.8,0),(0,R*1.0,0)],[.02,.16],'gold',6)
    for j,(R,mats,pr) in enumerate(((3.1,'rose',.5),(4.9,'jade',.66),(6.9,'lapis',.85),(8.9,'moon',.6))):
        k=new(f'orbit{j}');k.torus(R,.075,'gold',84,6)
        for i in range(8):
            a=TAU*i/8
            with k.at(sin(a)*R,0,cos(a)*R,a):k.box(.08,.26,.4,'gold',y=-.13)
        with k.at(0,0,R):
            k.ball(pr,mats,n=26)
            if j==2:k.torus(pr*1.55,.05,'gold',40,5);k.torus(pr*1.8,.03,'gold',40,5)
            if j==3:k.ball(.16,'silver',1.0,.2,0,n=10)
    for i in range(5):k=new(f'solid{i}');edged(k,i,'crystal',(.95,.95,.85,.9,.9)[i])
    k=new('merkaba');edged(k,0,'crystal',2.6,.06)
    k.M=[(0,0,0,pi/2,1.)];edged(k,0,'crystal',2.6,.06)
    k=new('seed');k.gem(.17,.6,'glow',6,y=-.3)
    for i,a in k.ring(5,.2,y=-.28):k.tube([(0,0,-.1),(0,.05,.1),(0,.3,.22)],[.05,.04,.01],'gold',5)
    k=new('tablet');k.box(.56,.78,.07,'lapis',y=-.39)
    with k.at(0,0,.045):k.sunburst(.2,12,t=.02)
    for sx in(-1,1):k.box(.05,.86,.11,'gold',x=sx*.29,y=-.43)
    for y in(-.43,.38):k.box(.6,.05,.11,'gold',y=y)
    k=new('globe');n=28;P=np.array([[(cos(b)*sin(a),sin(b),cos(b)*cos(a)) for a in np.linspace(0,TAU,2*n+1)] for b in np.linspace(-pi/2,pi/2,n+1)]);k.grid(P,'moon',uv=(1,1))
    k=new('spanpiece');k.box(1.5,.12,.9,'crystal');
    for sx in(-1,1):k.tube([(sx*.75,.06,-.5),(sx*.75,.06,.5)],.06,'gold',6);k.tube([(sx*.77,.7,-.5),(sx*.77,.7,.5)],.035,'gold',6);[k.tube([(sx*.76,.06,z),(sx*.77,.7,z)],.03,'gold',5) for z in(-.4,.4)]
    k=new('mirror');k.lathe([(1e-3,.12),(.5,.05),(.95,-.12),(1.05,-.1),(1.02,-.02)][::-1],'silver',28);k.torus(1.04,.06,'gold',36,6);k.lathe([(1.0,-.14),(1e-3,.05)],'gold',28)
    k=new('needle');k.lathe([(.03,-1),(.09,0),(1e-3,1.4)],'gold',8)
    k=new('kite') # the slow bright creatures of the high air
    n=9;s=np.linspace(-1,1,n);rows=[]
    for t in np.linspace(0,1,6):rows.append([(u*2.6*(1-t)**.6*(1-.1*abs(u)),.12*(1-abs(u))*(1-t)-.25*abs(u)**2,.9-t*2.6+abs(u)*-.7*(1-t)) for u in s])
    k.grid(np.array(rows),'veil',flip=False);k.tube([(0,0,-1.6),(0,.05,-3.2),(0,0,-5)],[.05,.03,.005],'glow',4)
    return out
def hero(Q):
    """The traveller: a robe, a hood, a light where a face would be, and wings of light. Nobody in particular. Faces +z."""
    out={}
    def new(n,piv):k=Kit(Q);k.M=[(-piv[0],-piv[1],-piv[2],0,1.)];out[n]=(k,piv);return k
    k=new('body',(0,.98,0));m=k.seg(40,16);a=np.linspace(0,TAU,m,endpoint=False)
    pr=[(.40,.10),(.37,.3),(.315,.6),(.25,.86),(.19,1.02),(.205,1.14),(.235,1.28),(.225,1.38),(.16,1.46),(.08,1.51)];rows=[]
    for r,y in pr:
        f=max(0,(1.0-y))*.085;q=r*(1+f*np.cos(a*9+y*2)+f*.5*np.cos(a*5));rows.append(np.stack([q*np.sin(a)*(1.12 if y>1.1 else 1),np.full(m,y),q*np.cos(a)*(.8 if y>1.1 else 1)],-1))
    k.grid(np.array(rows),'robe',close_u=True);k.grid(np.stack([rows[0]*[.94,1,.94]+[0,.03,0],rows[0]+[0,-.0,0]]),'robe',close_u=True,flip=False)
    hem=np.concatenate([rows[0],rows[0][:1]]);k.tube(hem+[0,.02,0],.013,'gold',5);k.lathe([(.198,.97),(.213,1.0),(.213,1.05),(.2,1.08)],'gold',24)
    for sx in(-1,1):k.tube([(sx*.05,1.02,.2),(sx*.06,.75,.27),(sx*.075,.42,.35)],[.02,.028,.034],'gold',5)
    k.lathe([(.27,1.33),(.25,1.42),(.17,1.49),(.1,1.52)],'gold',22,flute=0);k.gem(.035,.09,'glow',6,y=1.36,z=.24)
    k=new('head',(0,1.5,0))
    with k.at(0,1.66,0):
        h=k.seg(26,12);b=np.linspace(.62,TAU-.62,h);rows=[]
        for t in np.linspace(-1.05,1.45,9):rows.append(np.stack([.172*cos(t)*np.sin(b)*(1.03),.2*np.full(h,sin(t))+(.05*max(0,sin(t))**2)*(1-.6*np.cos(b)),.185*cos(t)*np.cos(b)-.02-.05*max(0,sin(t))*(1-np.cos(b))*.5],-1))
        R=np.array(rows);k.grid(R,'hood');k.grid(R*.93+[0,.004,.004],'robein',flip=True)
        rim=np.concatenate([R[:,0],R[::-1,-1]]);k.tube(rim,.0125,'gold',5,steps=26)
        k.lathe([(.245,-.30),(.215,-.235),(.165,-.185),(.13,-.12),(.12,-.05)],'hood',26)
        k.ball(.135,'night',z=-.012,n=16);k.ball(.052,'star',0,.012,.085,n=10)
        k.torus(.27,.008,'gold',40,4,axis='z')if False else None
        for i in range(7):
            q=(i-3)*.36;k.tube([(sin(q)*.24,cos(q)*.25+.03,-.13),(sin(q)*(.31+.05*(i%2)),cos(q)*(.32+.05*(i%2))+.03,-.15)],[.011,.002],'gold',4)
        k.torus(.24,.009,'gold',44,4,axis='z',a0=-1.35,sweep=2.7) if False else k.tube([(sin(q)*.24,cos(q)*.25+.03,-.13) for q in np.linspace(-1.35,1.35,22)],.009,'gold',4)
    for sx,n in((-1,'L'),(1,'R')):
        k=new('arm'+n,(sx*.23,1.4,0));k.tube([(sx*.2,1.4,0),(sx*.27,1.3,0),(sx*.29,1.12,.02),(sx*.30,.94,.05)],[.07,.075,.085,.115],'robe',12,steps=8);k.tube([(sx*.299,.955,.048),(sx*.30,.935,.05)],[.118,.118],'gold',12);k.ball(.043,'skin',sx*.3,.9,.055,n=10,sy=1.3)
        k=new('leg'+n,(sx*.1,.8,0));k.tube([(sx*.1,.8,0),(sx*.1,.45,.0),(sx*.1,.1,-.01)],[.085,.07,.05],'robein',8);k.lathe([(1e-3,0),(.05,.0),(.058,.05),(.05,.14)],'gold',10) if False else None
        with k.at(sx*.1,0,.035):k.ball(.062,'gold',y=.05,n=10,sy=.8);k.ball(.05,'gold',y=.045,z=.07,n=10,sy=.75)
        for i in range(7): # feathers, longest at the tip
            k=new(f'wing{n}{i}',(sx*.07,1.36,-.13));L=1.75-.16*i;w=.235+.016*i;P=[]
            for t in np.linspace(0,1,8):
                q=w*(sin(pi*min(1,t*.92+.06))**.75)*(1.25 if t>.5 else 1);x=sx*(.05+t*L);P.append([(x,q*.5-.16*t*t*L*.4,0),(x,.012-.16*t*t*L*.4,.02),(x,-q*.62-.16*t*t*L*.4,0)])
            k.M=[(sx*.0,0,0,0,1.)];k.grid(np.array(P),'wing',uv=(1,1));k.tube([q[1] for q in P],np.linspace(.011,.002,8),'gold',4)
    k=new('cape',(0,1.42,-.12));P=[]
    for t in np.linspace(0,1,9):P.append([(u*(.20+.27*t),1.44-1.26*t,-(.17+.33*t**.8)*(1-.42*u*u)-.028*cos(u*8)*t) for u in np.linspace(-1,1,13)])
    k.grid(np.array(P),'cape',uv=(1,1),flip=False)
    return out
FLORA={'tree':lambda q:tree(q,'foliage',1),'blossom':lambda q:tree(q,'bloom',2,1.15),'cypress':cypress,'crown':crown,'bed':bed,'tuft':tuft}
