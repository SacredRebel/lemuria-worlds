"""Underground: cenote, tunnels and the cavern are one signed-distance void, meshed once, so nothing has to be joined."""
import numpy as np
from skimage import measure
from worldplan import CENOTE,SHAFTS,SHAFT_RUN,SHAFT_H,Z,fbm,smooth,smooth_poly
L=CENOTE['landing'];HF=Z['undercity'][2]
TUNNELS=dict(
 cenote_city=[(-60,166,L),(-54,152,-18.4),(-46,134,-22),(-33,116,HF),(-24,108,HF)],
 city_jaguar=[(-24,90,HF),(-36,84,HF),(-66,62,-22.5),(-100,40,-18),(-132,22,-14),(-160,8,-10.8),(-176,-8,SHAFT_H),(-177,-20,SHAFT_H),(-168,-22,SHAFT_H)],
 city_observatory=[(24,100,HF),(38,104,-25.5),(62,112,-20),(88,112,-14.5),(108,104,-10.6),(111,92,SHAFT_H),(111,86,SHAFT_H)],
 cenote_falls=[(-88,172,L),(-104,180,L+.6),(-132,184,-14),(-160,182,-11.2),(-176,174,SHAFT_H),(-178,162,SHAFT_H)])
SIDE=[(-104,42,-17.9,6.0,'crystal'),(66,112,-19.6,6.5,'roots'),(-134,184,-13.9,6.0,'drip')]      # widened chambers on the way
def _tube(X,Y,Zz,pts,r):
    p=np.array(smooth_poly(pts,2));best=np.full(X.shape,1e9,np.float32);fl=np.zeros(X.shape,np.float32)
    for a,b in zip(p[:-1],p[1:]):
        d=b[:2]-a[:2];l=max(1e-6,d@d);t=np.clip(((X-a[0])*d[0]+(Y-a[1])*d[1])/l,0,1);h=np.hypot(X-a[0]-t*d[0],Y-a[1]-t*d[1]);k=h<best;best=np.where(k,h,best);fl=np.where(k,a[2]+(b[2]-a[2])*t,fl)
    s=np.sqrt(best**2+((Zz-fl-1.25)/1.12)**2)-r
    return np.maximum(s,(fl-.02)-Zz),fl
def build(vox=.8):
    x=np.arange(-196,128,vox,dtype=np.float32);y=np.arange(-34,194,vox,dtype=np.float32);z=np.arange(-30,4.1,vox,dtype=np.float32)
    X,Y,Zz=np.meshgrid(x,y,z,indexing='ij');nz=(fbm(X/3.1+Zz*.31,Y/3.1-Zz*.27,5,3)-.44)*1.5+(fbm(X/9+Zz*.1,Y/9,6,2)-.38)*1.6
    c=CENOTE;s=np.maximum(np.hypot(X-c['x'],Y-c['n'])-c['r']+np.where(Zz>L-1,.0,0)+np.clip(nz,-1,1)*.35-.25-smooth(-2,-12,Zz)*.9,c['floor']-Zz)
    q=np.stack([np.abs(X)-24,np.abs(Y-100)-16],0);hd=np.hypot(np.maximum(q[0],0),np.maximum(q[1],0))+np.minimum(np.maximum(q[0],q[1]),0)
    dome=HF+19-np.clip(np.hypot(X/34,(Y-100)/26),0,1.3)**2*9;hall=np.maximum(np.maximum(hd-6+nz*1.1,HF-Zz),(Zz-dome)*.8+nz*1.3);s=np.minimum(s,hall)
    for n,p in TUNNELS.items(): t,fl=_tube(X,Y,Zz,p,2.65);s=np.minimum(s,np.where(Zz>fl+.5,t+nz*.55,t))
    for a,b,h,r,_ in SIDE: t=np.maximum(np.sqrt((X-a)**2+(Y-b)**2+((Zz-h-1)*1.05)**2)-r,h-Zz);s=np.minimum(s,np.where(Zz>h+.5,t+nz*.9,t))
    for v in SHAFTS.values():
        t=(X-v['x'])*v['dx']+(Y-v['n'])*v['dn'];w=np.abs((X-v['x'])*v['dn']-(Y-v['n'])*v['dx']);b=np.maximum(np.maximum(np.abs(t-(SHAFT_RUN+2.4))-3.9,w-2.6),np.maximum(SHAFT_H-Zz,Zz-(SHAFT_H+4.6)));s=np.minimum(s,b)
    s[:,:,-1]=np.maximum(s[:,:,-1],-.01)
    V,F,N,_=measure.marching_cubes(s,0.0,spacing=(vox,)*3,gradient_direction='ascent');V+=np.array([x[0],y[0],z[0]])
    keep=(V[F][:,:,2].min(1)>-29.5)&(V[F][:,:,2].mean(1)<.15);F=F[keep]
    # the foot of each hidden stair must be open: take out the wall the void would have across it
    c=V[F].mean(1);fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-9
    for v in SHAFTS.values():
        t=(c[:,0]-v['x'])*v['dx']+(c[:,1]-v['n'])*v['dn'];w=np.abs((c[:,0]-v['x'])*v['dn']-(c[:,1]-v['n'])*v['dx']);al=np.abs(fn[:,0]*v['dx']+fn[:,1]*v['dn'])
        cut=(t>9)&(t<13.2)&(w<1.9)&(c[:,2]>SHAFT_H+.3)&(c[:,2]<SHAFT_H+5.2)&((al>.35)|(t<11));F,c,fn=F[~cut],c[~cut],fn[~cut]
    use=np.unique(F);m=np.full(len(V),-1);m[use]=np.arange(len(use));V,N=V[use],-N[use];F=m[F]
    fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);
    if (fn*N[F[:,0]]).sum()<0:F=F[:,::-1]
    # normals must point into the void: check against a known point in the hall
    i=np.argmin(np.linalg.norm(V-np.array([0,100,HF]),axis=1))
    if N[i,2]<0:N=-N;F=F[:,::-1]
    return V.astype(np.float32),F,N.astype(np.float32)
def formations(V,N,seed=3,count=520):
    """stalactites and stalagmites placed on real ceiling and floor points"""
    r=np.random.default_rng(seed);out=[];paths=[np.array(smooth_poly(p,2)) for p in TUNNELS.values()]
    def clear(p): return min(np.min(np.hypot(*(q[:,:2]-p[:2]).T)) for q in paths)
    for i in r.permutation(len(V))[:count*14]:
        p,n=V[i],N[i]
        if np.hypot(p[0]-CENOTE['x'],p[1]-CENOTE['n'])<CENOTE['r']+2: continue
        if abs(p[0])<28 and abs(p[1]-100)<20 and n[2]>.5: continue
        d=clear(p)
        if n[2]<-.75: out.append((p,-1,r.uniform(.4,2.6) if d>2.2 or p[2]>-20 and False else r.uniform(.2,.7)))
        elif n[2]>.8 and d>2.3: out.append((p,1,r.uniform(.3,1.7)))
        if len(out)>=count: break
    return out
if __name__=='__main__':
    V,F,N=build();print(len(V),len(F),V.min(0),V.max(0))
