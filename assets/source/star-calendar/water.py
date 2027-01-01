"""Water surfaces with UVs that run along the flow. name -> (V, F, UV)."""
import numpy as np,math
from worldplan import *
def build():
    o={};p=np.array(smooth_poly(RIVER,3));t=np.gradient(p[:,:2],axis=0);t/=np.linalg.norm(t,axis=1)[:,None];s=np.concatenate([[0],np.cumsum(np.hypot(*np.diff(p[:,:2],axis=0).T))]);m=9;V=[];U=[];F=[]
    for i in range(len(p)):
        for j in range(m): w=(j/(m-1)-.5)*30;V.append((p[i,0]-t[i,1]*w,p[i,1]+t[i,0]*w,p[i,2]));U.append((w/6,s[i]/6))
    for i in range(len(p)-1):
        for j in range(m-1): a=i*m+j;F.append((a,a+m,a+m+1,a+1))
    o['river']=(np.array(V),np.array(F)[:,::-1],np.array(U))
    def disc(x,n,r,h,k=40,rings=5):
        V=[(x,n,h)];F=[]
        for q in range(1,rings+1):
            for i in range(k): a=i*math.tau/k;V.append((x+math.cos(a)*r*q/rings,n+math.sin(a)*r*q/rings,h))
        for i in range(k): F.append((0,i+1,(i+1)%k+1,(i+1)%k+1))
        for q in range(rings-1):
            for i in range(k): a=1+q*k+i;b=1+q*k+(i+1)%k;F.append((a,a+k,b+k,b))
        V=np.array(V);return V,np.array(F),V[:,:2]/6
    o['pool']=disc(POOL[0],POOL[1],POOL[2]*1.15,POOL[3]);o['cenote']=disc(CENOTE['x'],CENOTE['n'],CENOTE['r']+1.5,CENOTE['water'])
    # the fall: down the cliff, over the shrine roof, then a curtain from its front edge
    def sheet(xs,prof,wob=.0):
        V=[];U=[];F=[];d=0;pn=ph=None
        for i,(n,h) in enumerate(prof):
            d+=0 if i==0 else math.hypot(n-pn,h-ph);pn,ph=n,h
            for j,x in enumerate(xs): V.append((x,n-wob*math.sin(x*2.1+i*.7)*.3,h+(.0)));U.append((x/5,d/5))
        m=len(xs)
        for i in range(len(prof)-1):
            for j in range(m-1): a=i*m+j;F.append((a,a+1,a+m+1,a+m))
        return np.array(V),np.array(F),np.array(U)
    ns=np.linspace(196,160.5,40);cx=-178;hs=[max(float(height(np.array(cx+q),np.array(n))) for q in(-6,0,6))+.45 for n in ns];hs=np.maximum.accumulate(np.array(hs)[::-1])[::-1]
    top=[(n-(.0 if h>40 else .8),max(h,9.0)) for n,h in zip(ns,hs)]
    o['fall_cliff']=sheet(np.linspace(cx-8,cx+8,17),top+[(158.4,8.75),(150,8.7),(144.5,8.7)],1)
    curt=lambda a,b:sheet(np.linspace(a,b,9),[(144.5,8.7),(144.0,8.55),(143.6,8.1),(143.2,7.0),(142.9,5.2),(142.6,3),(142.4,1),(142.2,-1.0)],1)
    o['fall_left']=curt(cx-11,cx-2.6);o['fall_mid']=curt(cx-2.6,cx+2.6);o['fall_right']=curt(cx+2.6,cx+11);return o
