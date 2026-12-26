"""EXR (combined + position) to finished PNG: height haze, sun glow, bloom, filmic curve. grade.py in.exr out.png"""
import sys,json,math,numpy as np,bpy
from PIL import Image
from scipy.ndimage import gaussian_filter
def load(p):
    import OpenImageIO as o;i=o.ImageInput.open(p);A=[];names=[];k=0
    while i.seek_subimage(k,0):
        s=i.spec();q=np.asarray(i.read_image(k,0,0,s.nchannels,'float')).reshape(s.height,s.width,s.nchannels);A.append(q);pre=s.get_string_attribute('name') or s.get_string_attribute('oiio:subimagename');names+=[n if pre in n else pre+'.'+n for n in s.channelnames];k+=1
    return np.concatenate(A,-1),names
def grade(p,out):
    a,c=load(p);g=lambda k,s:np.stack([a[...,next(i for i,n in enumerate(c) if k in n and n.endswith('.'+q))] for q in s],-1);C=g('Combined','RGB')
    P=g('Position','XYZ').astype('f8');m=json.load(open(p[:-4]+'.json'));cam=np.array(m['cam']);d=P-cam;hit=np.abs(P).sum(-1)>1e-6;L=np.where(hit,np.linalg.norm(d,axis=-1),900);V=d/np.maximum(L,1e-3)[...,None]
    under=cam[2]<-2;hz=np.where(hit,P[...,2],cam[2]+260);b=1/ (26. if not under else 60.);h0=0 if not under else -20;dz=hz-cam[2];q=np.where(np.abs(dz)>.01,(1-np.exp(np.clip(-b*dz,-40,40)))/(b*np.where(np.abs(dz)>.01,dz,1)),1);T=np.exp(-np.clip(m['haze']*L*q*np.exp(-b*max(-1,cam[2]-h0)),0,6)-(L*.00035 if not under else 0))
    el,az=[math.radians(v) for v in m['sun']];S=np.array([math.sin(az)*math.cos(el),math.cos(az)*math.cos(el),math.sin(el)]);sd=np.clip((V*S).sum(-1),0,1)
    base=dict(day=(.62,.72,.80),morning=(.74,.74,.70),gold=(.70,.56,.46),night=(.03,.05,.09))[m['kind']];sun=dict(day=(.5,.45,.35),morning=(1.0,.72,.42),gold=(1.1,.6,.3),night=(.05,.07,.1))[m['kind']]
    if under: base=(.016,.045,.05);sun=(0,0,0)
    fog=np.array(base)*.8+np.array(sun)*(sd**5)[...,None]*.8;x=C*T[...,None]+fog*(1-T[...,None]);x=x*m['ex'];w=x.shape[1]
    hi=np.minimum(np.maximum(x-1.1,0),8);bl=sum(np.stack([gaussian_filter(hi[...,k],w*s) for k in range(3)],-1)*q for s,q in((.003,.3),(.012,.22),(.04,.16)));x=x+bl
    A=np.array([[.59719,.35458,.04823],[.076,.90834,.01566],[.0284,.13383,.83777]]);B=np.array([[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]]);x=(x*1.05)@A.T;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);x=np.clip(x@B.T,0,1)
    l=x.mean(-1,keepdims=True);x=np.clip(l+(x-l)*1.06,0,1);x=np.where(x<=.0031308,x*12.92,1.055*x**(1/2.4)-.055)
    r=np.random.default_rng(1);x+=r.normal(0,.004,x.shape);Image.fromarray((np.clip(x,0,1)*255+.5).astype('u1')).save(out,quality=93)
if __name__=='__main__':
    import os;from concurrent.futures import ProcessPoolExecutor
    out=[sys.argv[1]+'/'+os.path.basename(p)[:-4]+'.'+os.environ.get('EXT','jpg') for p in sys.argv[2:]]
    with ProcessPoolExecutor(3) as e: list(e.map(grade,sys.argv[2:],out))
