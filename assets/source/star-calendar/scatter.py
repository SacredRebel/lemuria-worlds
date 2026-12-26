"""Where every plant and rock stands. Same list for Blender, the game and the engine package."""
import numpy as np
from worldplan import *
from zones import HOMES
SP=['ceiba','broadA','broadB','broadC','palm','cohune','fern','bigleaf','shrub','herb','sapling','rock','boulder']
def allowed(x,n,grow):
    """distance in metres to the nearest thing that must stay clear, minus what the plant needs"""
    m=np.full(x.shape,1e3)
    for z,(cx,cn,_,e,_y) in Z.items():
        if z in('undercity',):continue
        m=np.minimum(m,box_dist(x,n,cx,cn,e[0],e[1])-(0 if z not in('pyramid',) else -4))
    for pts,hw,k in PATHS: m=np.minimum(m,seg_dist(x,n,smooth_poly(pts,2))[0]-hw)
    m=np.minimum(m,seg_dist(x,n,smooth_poly(RIVER))[0]-RIVER_W*1.05);m=np.minimum(m,np.hypot(x-POOL[0],n-POOL[1])-POOL[2]*1.05);m=np.minimum(m,np.hypot(x-CENOTE['x'],n-CENOTE['n'])-CENOTE['r']-5)
    for a,b,_ in HOMES: m=np.minimum(m,np.hypot(x-a,n-b)-7.5)
    return m-grow
def slope(x,n): e=1.;return np.hypot(height(x+e,n)-height(x-e,n),height(x,n+e)-height(x,n-e))/2/e
def points(seed,step,jit=.95):
    r=np.random.default_rng(seed);a=np.arange(-HALF+3,HALF-3,step);X,N=np.meshgrid(a,a);x=(X+r.uniform(-.5,.5,X.shape)*step*jit).ravel();n=(N+r.uniform(-.5,.5,X.shape)*step*jit).ravel();return r,x,n
def build():
    out={}
    r,x,n=points(1,7.0);d=allowed(x,n,2.6);s=slope(x,n);city=1-smooth(0,40,box_dist(x,n,0,10,104,98))
    dens=np.where(city>.5,.30,.97)*(1-smooth(.9,1.5,s));k=(d>0)&(r.random(x.shape)<dens)&~((np.abs(x)<34)&(n>-45)&(n<100));x,n,d,city,s=x[k],n[k],d[k],city[k],s[k];h=height(x,n);u=r.random(x.shape);river=seg_dist(x,n,smooth_poly(RIVER))[0]
    sp=np.select([(u<.045)&(d>5),(u<.32),(u<.52),(u<.76),(u<.90)],[0,1,2,3,4],5);sp=np.where((river<26)&(u>.4),np.where(u>.7,5,4),sp);sp=np.where((d<2.6)&(sp!=4),2,sp);sc=r.uniform(.78,1.28,x.shape);yaw=r.uniform(0,6.283,x.shape)
    for i in range(6): q=sp==i;out[SP[i]]=np.stack([x[q],h[q]-.12,n[q],sc[q],yaw[q]],1)
    r,x,n=points(2,2.35);d=allowed(x,n,.55);edge=smooth(70,8,d);k=(d>0)&(r.random(x.shape)<(.16+.5*edge)*np.where((np.abs(x)<250)&(np.abs(n)<270),1,0))&(slope(x,n)<1.0);x,n,d=x[k],n[k],d[k];h=height(x,n);u=r.random(x.shape);patch=fbm(x/12,n/12,81)
    sp=np.select([u<.34+patch*.3,u<.68,u<.84,u<.94],[6,7,9,8],10);sc=r.uniform(.7,1.35,x.shape);yaw=r.uniform(0,6.283,x.shape)
    for i in range(6,11): q=sp==i;out[SP[i]]=np.stack([x[q],h[q]-.03,n[q],sc[q],yaw[q]],1)
    r,x,n=points(3,9.5);d=allowed(x,n,1.2);s=slope(x,n);river=seg_dist(x,n,smooth_poly(RIVER))[0];k=((d>0)&(r.random(x.shape)<np.where(river<24,.5,.08)+smooth(.5,1.2,s)*.4))|((river>RIVER_W*.6)&(river<RIVER_W*1.15)&(r.random(x.shape)<.7)&(np.abs(x)>9));x,n=x[k],n[k];h=height(x,n);b=r.random(x.shape)<.3
    sc=r.uniform(.6,1.6,x.shape);yaw=r.uniform(0,6.283,x.shape)
    for nme,q in(('rock',~b),('boulder',b)): out[nme]=np.stack([x[q],h[q]-.15,n[q],sc[q],yaw[q]],1)
    return out
def tufts(cx,cn,R=42,step=.42,seed=9):
    """grass around one point: x,h,n,scale,yaw"""
    r=np.random.default_rng(seed);a=np.arange(-R,R,step);X,N=np.meshgrid(a,a);x=(cx+X+r.uniform(-.5,.5,X.shape)*step).ravel();n=(cn+N+r.uniform(-.5,.5,X.shape)*step).ravel();k=(np.hypot(x-cx,n-cn)<R)&(np.abs(x)<HALF)&(np.abs(n)<HALF);x,n=x[k],n[k]
    d=allowed(x,n,.1);g=fbm(x/7,n/7,91);k=(d>0)&(r.random(x.shape)<np.clip((g-.22)*3.2,.05,1)*np.clip(1.25-np.hypot(x-cx,n-cn)/R,.1,1))&(slope(x,n)<.8);x,n=x[k],n[k];return np.stack([x,height(x,n)-.02,n,r.uniform(.6,1.5,x.shape),r.uniform(0,6.283,x.shape)],1)
if __name__=='__main__':
    import json,sys
    o=build();print({k:len(v) for k,v in o.items()});p=sys.argv[1];np.concatenate([o[k].astype('<f4').ravel() for k in SP]).tofile(p+'/scatter.bin');json.dump(dict(schema='l75.scatter/1',layout='float32 x,h,n,scale,yaw',species=[dict(id=k,count=len(o[k])) for k in SP]),open(p+'/scatter.json','w'),indent=1)
