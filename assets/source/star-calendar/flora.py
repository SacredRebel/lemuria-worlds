"""Jungle plants for real time, grown from rules: buttressed emergent, two broadleaf trees, two palms, vines, big-leaf herb.
Leaf cards use clumps rendered from CC0 scans; card normals point out of the crown so light rolls over it."""
import numpy as np, math
def tube(pts,rad,n=8,butt=0,seed=0):
    V=[];F=[];UV=[];r=np.random.default_rng(seed);ph=r.uniform(0,6.28);k=5;L=0
    for i,(p,q) in enumerate(zip(pts,rad)):
        d=np.array(pts[min(i+1,len(pts)-1)])-np.array(pts[max(i-1,0)]);d=d/np.linalg.norm(d);a=np.cross(d,[.31,.95,.02]);a/=np.linalg.norm(a);b=np.cross(d,a)
        if i: L+=np.linalg.norm(np.array(p)-np.array(pts[i-1]))
        for j in range(n+1):
            t=j/n*math.tau;s=q
            if butt: s=q*(1+butt*max(0,math.cos(t*k+ph))**3*math.exp(-max(0,p[2])/2.2)*3.2)
            V.append(np.array(p)+a*math.cos(t)*s+b*math.sin(t)*s);UV.append((j/n*max(1,round(q*4)),L/2.2))
    m=n+1
    for i in range(len(pts)-1):
        for j in range(n): F.append((i*m+j,i*m+j+1,i*m+m+j+1,i*m+m+j))
    return np.array(V),np.array(F),np.array(UV)
class Plant:
    def __init__(s): s.p={}
    def add(s,mat,V,F,UV,N=None):
        q=s.p.setdefault(mat,dict(v=[],f=[],uv=[],n=[],c=0));q['v'].append(V);q['f'].append(np.asarray(F)+q['c']);q['uv'].append(UV);q['c']+=len(V)
        if N is None:
            T=V[F];n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);N=np.zeros_like(V);[np.add.at(N,F[:,k],n) for k in range(F.shape[1])];N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
        q['n'].append(N)
    def card(s,mat,c,size,center,r,cell,up=.35):
        d=c-center;d=d/max(1e-6,np.linalg.norm(d));f=d+r.normal(0,.55,3);f/=np.linalg.norm(f);a=np.cross(f,[0,0,1.]);a/=max(1e-6,np.linalg.norm(a));b=np.cross(a,f);t=r.uniform(-.7,.7);a,b=a*math.cos(t)+b*math.sin(t),b*math.cos(t)-a*math.sin(t)
        V=np.array([c-a*size-b*size,c+a*size-b*size,c+a*size+b*size,c-a*size+b*size]);bend=f*size*.28;V=np.vstack([V,c+bend]);u,v=cell%2*.5,cell//2*.5;UV=np.array([(u,v),(u+.5,v),(u+.5,v+.5),(u,v+.5),(u+.25,v+.25)]);N=V-center;N[:,2]+=size*up*3;N/=np.linalg.norm(N,axis=1,keepdims=True)
        s.add(mat,V,np.array([(0,1,4,4),(1,2,4,4),(2,3,4,4),(3,0,4,4)]),UV,N)
def crown(P,r,blobs,mat,n,size):
    for c,R in blobs:
        c=np.array(c,float)
        for i in range(int(n*R*R)):
            d=r.normal(0,1,3);d[2]=d[2]*.8+.25;d/=np.linalg.norm(d);P.card(mat,c+d*R*np.array([1,1,.62])*r.uniform(.72,1.0),size*r.uniform(.8,1.25),c-np.array([0,0,R*.35]),r,r.integers(4))
def broad(seed,H,spread,trunk,mat,dens,size,butt=0,flat=False,lod=0):
    r=np.random.default_rng(seed);P=Plant();n=[10,6,5][lod];lean=r.normal(0,.35,2);top=H*(.72 if flat else .55)
    ts=[0,.04,.1,.2,.4,.7,1];pts=[(lean[0]*t*t*2,lean[1]*t*t*2,top*t) for t in ts];rad=[trunk*(1.35-.75*t) for t in ts];P.add('bark',*tube(pts,rad,n*(3 if butt and lod==0 else 1),butt,seed));blobs=[]
    k=7 if flat else 6
    for i in range(k):
        a=i*2.4+r.uniform(-.3,.3);L=spread*r.uniform(.55,.95);z=top*r.uniform(.8,1.0) if flat else top*r.uniform(.62,1);p0=np.array([lean[0]*2*(z/top)**2,lean[1]*2*(z/top)**2,z]);e=p0+np.array([math.cos(a)*L,math.sin(a)*L,(H-top)*(r.uniform(.45,.75) if flat else r.uniform(.3,.8))]);m=(p0+e)/2+np.array([0,0,-.08*L if flat else .1*L])
        P.add('bark',*tube([p0,m,e],[trunk*.42,trunk*.26,trunk*.08],max(4,n//2)));blobs.append((e,spread*r.uniform(.36,.5)))
    blobs.append(((lean[0]*2,lean[1]*2,H*.9),spread*.55));crown(P,r,blobs,mat,dens*[1,.42,.2][lod],size*[1,1.45,2.1][lod]);return P
def palm(seed,H,fr=17,L=3.6,lod=0,real=False,squat=False):
    r=np.random.default_rng(seed);P=Plant();a=r.uniform(0,6.28);b=r.uniform(.3,1.3)*(0 if squat else 1);ts=np.linspace(0,1,7 if lod==0 else 4);pts=[(math.cos(a)*b*t*t,math.sin(a)*b*t*t,H*t) for t in ts];P.add('palmbark',*tube(pts,[.2*(1.5-.8*min(1,t*4)) if not squat else .34 for t in ts],[9,6,5][lod],0,seed));top=np.array(pts[-1]);fr=[fr,fr-4,fr-8][lod]
    for i in range(fr):
        t=i*2.39996;el=r.uniform(-.25,1.25)*(1 if not squat else .7)+(.35 if squat else 0);l=L*r.uniform(.85,1.12);seg=[7,5,3][lod];q=[];d=np.array([math.cos(t),math.sin(t),0]);s=np.array([-math.sin(t),math.cos(t),0]);p=top.copy();e=el
        for j in range(seg+1): q.append((p.copy(),e));p=p+(d*math.cos(e)+np.array([0,0,math.sin(e)]))*l/seg;e-=[.28,.39,.62][lod]*(1.0+.2*j/seg)
        if real:
            for j in range(56):
                f=(j+.5)/56;x=f*seg;i0=min(seg-1,int(x));c=q[i0][0]*(1-x+i0)+q[i0+1][0]*(x-i0);g=(q[i0+1][0]-q[i0][0]);g/=np.linalg.norm(g);ll=l*.26*math.sin(math.pi*(.12+.86*f))**.7;up=np.cross(s,g)*-1
                for sd in(-1,1):
                    o=(s*sd*.83+g*.5+up*r.uniform(-.38,-.05));o/=np.linalg.norm(o);w=g*.028;tip=c+o*ll+np.array([0,0,-ll*.22]);mid=c+o*ll*.5+up*.015;V=np.array([c-w,c+w,mid+w*1.5,mid-w*1.5,tip]);F=np.array([(0,1,2,3),(3,2,4,4)]);P.add('palmleaf',V,F,np.array([(.4,.1),(.6,.1),(.6,.5),(.4,.5),(.5,.9)]))
            P.add('palmbark',*tube([z[0] for z in q],[.035-.027*j/seg for j in range(seg+1)],5))
        else:
            V=[];UV=[];N=[];F=[];w=l*.27
            for j,(c,e) in enumerate(q):
                up=np.array([-d[0]*math.sin(e),-d[1]*math.sin(e),math.cos(e)]);v=j/seg
                for sd,u in((-1,0),(0,.5),(1,1)): V.append(c+s*sd*w-up*abs(sd)*w*.42);UV.append((u,v));N.append(up*.8+np.array([0,0,.4])+s*sd*.35)
            for j in range(seg):
                for u in range(2): k=j*3+u;F.append((k,k+1,k+4,k+3))
            N=np.array(N);N/=np.linalg.norm(N,axis=1,keepdims=True);P.add('frond',np.array(V),np.array(F),np.array(UV),N)
    return P
def vine(seed,L=6,lod=0):
    r=np.random.default_rng(seed);P=Plant();p=[(r.normal(0,.05),r.normal(0,.05),-i*L/6) for i in range(7)];P.add('bark',*tube(p,[.03]*7,4))
    for i in range([26,10,6][lod]): c=np.array([r.normal(0,.12),r.normal(0,.12),-r.uniform(0,L)]);P.card('leafB',c,.28*[1,1.5,2][lod],c*np.array([0,0,1]),r,r.integers(4))
    return P
SPECIES={
 'ceiba':lambda l:broad(11,27,9.5,.85,'leafA',2.0,1.5,1.0,True,l),'broadA':lambda l:broad(21,16,5.6,.36,'leafA',4.2,1.0,.4,False,l),'broadB':lambda l:broad(33,12,4.4,.24,'leafB',5.5,.8,0,False,l),'broadC':lambda l:broad(47,20,6.2,.45,'leafB',3.4,1.12,.6,False,l),
 'palm':lambda l:palm(5,8.5,17,3.4,l),'cohune':lambda l:palm(9,2.4,16,6.2,l,False,True),'vine':lambda l:vine(3,6,l)}
def frond_texture(path):
    from PIL import Image,ImageDraw
    W,H=512,1024;im=Image.new('RGBA',(W*2,H*2),(52,74,26,0));d=ImageDraw.Draw(im);r=np.random.default_rng(2)
    for i in range(74):
        y=H*2-(i+.5)/74*H*1.94-20;f=i/74;l=W*.97*math.sin(math.pi*(.1+.87*f))**.6
        for s in(-1,1):
            g=r.uniform(.75,1.2);c=(int(58*g+f*24),int(92*g+f*18),int(30*g),255);dy=l*r.uniform(.42,.56);w=15;d.polygon([(W,y-w),(W+s*l*.5,y-dy*.42-w*.9),(W+s*l,y-dy),(W+s*l*.5,y-dy*.42+w*.7),(W,y+w)],fill=c);d.line([(W,y),(W+s*l*.96,y-dy*.98)],fill=(int(90*g),int(120*g),50,255),width=3)
    d.rectangle([W-9,20,W+9,H*2],fill=(122,120,66,255));im=im.resize((W,H),Image.LANCZOS);a=np.array(im);al=a[...,3];from scipy import ndimage as nd
    ix=nd.distance_transform_edt(al<128,return_distances=False,return_indices=True);a[...,:3]=a[...,:3][ix[0],ix[1]];Image.fromarray(a).save(path)
