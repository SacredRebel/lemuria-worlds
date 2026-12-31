"""A small masonry kit: ashlar platforms with mouldings, block stairs, corbel-vaulted rooms, thatch, carved panels.
Everything is quads in metres, with collision written beside it. detail=1 full, detail=0 distant version."""
import numpy as np, math, random, os
from carve import IDX
UVM=dict(ashlar=3.4,rubble=2.6,stucco=4.5,red=4.0,pave=3.0,sacbe=3.6,wood=1.4,thatch=1.6,cave=5.0,glow=1,jade=1,gold=1,dark=1,clay=1,leaf=1,bark=1.2,plaster=4.5)
CARVE=os.environ.get('CARVE','')
_h={}
def hmap(n):
    if n not in _h: _h[n]=np.load(f'{CARVE}/h_{n}.npy')
    return _h[n]
class Kit:
    def __init__(s,x=0,n=0,h=0,yaw=180,detail=1,seed=1):
        s.o=np.array([x,n,h],float);t=math.radians(180-yaw);s.R=np.array([[math.cos(t),-math.sin(t),0],[math.sin(t),math.cos(t),0],[0,0,1]]);s.th=t;s.yaw=yaw
        s.d=detail;s.rnd=random.Random(seed);s.parts={};s.col=[];s.anchors={};s.lamps=[];s.worn=.035
    # ---- output
    def _put(s,mat,V,F,UV,smooth=False):
        p=s.parts.setdefault(mat,dict(v=[],f=[],uv=[],n=0));p['v'].append(V);p['f'].append(F+p['n']);p['uv'].append(UV);p['n']+=len(V)
    def w(s,p): return s.R@np.asarray(p,float)+s.o
    def anchor(s,name,p,face=None,**k):
        q=s.w(p);yaw=s.yaw if face is None else (s.yaw+face)%360     # face: degrees clockwise from the zone's front
        s.anchors[name]=dict(x=round(q[0],2),h=round(q[2],2),n=round(q[1],2),yaw=yaw,**k)
    def lamp(s,p,c='fire',r=14,**k): q=s.w(p);s.lamps.append(dict(x=round(q[0],2),h=round(q[2],2),n=round(q[1],2),kind=c,r=r,**k))
    # ---- faces
    def quad(s,a,b,c,d,mat,uv=None,S=2.6,k=None):
        a,b,c,d=[np.asarray(q,float) for q in(a,b,c,d)]
        if s.d==0: S=9
        nu=max(1,math.ceil(max(np.linalg.norm(b-a),np.linalg.norm(c-d))/S-.01));nv=max(1,math.ceil(max(np.linalg.norm(d-a),np.linalg.norm(c-b))/S-.01))
        if k: nu=nv=k
        u=np.linspace(0,1,nu+1)[None,:,None];v=np.linspace(0,1,nv+1)[:,None,None]
        V=((a*(1-u)+b*u)*(1-v)+(d*(1-u)+c*u)*v).reshape(-1,3)
        n=np.cross(b-a,d-a);ln=np.linalg.norm(n)
        if ln<1e-9: n=np.cross(c-b,d-b);ln=max(np.linalg.norm(n),1e-9)
        n=n/ln
        if uv is None: UV=s._uv(V,n,mat)
        else:
            q=[np.asarray(z,float) for z in uv];uu,vv=u[...,:2],v[...,:2];uu=u;vv=v
            UV=((q[0]*(1-uu)+q[1]*uu)*(1-vv)+(q[3]*(1-uu)+q[2]*uu)*vv).reshape(-1,2)
        i=np.arange(nu)[None,:]+np.arange(nv)[:,None]*(nu+1);i=i.ravel();F=np.stack([i,i+1,i+nu+2,i+nu+1],-1)
        if s.d and s.worn and mat in('ashlar','rubble','pave','stucco','red'): V=V+s._wear(V,n)
        s._put(mat,V,F,UV)
    def _uv(s,V,n,mat):
        m=UVM.get(mat,3);ax=int(np.argmax(np.abs(n)))
        if ax==2: return V[:,:2]/m
        if ax==0: return np.stack([V[:,1]*np.sign(n[0]),V[:,2]*(1/max(.5,math.sqrt(max(1e-6,1-n[2]**2))))],-1)/m
        return np.stack([-V[:,0]*np.sign(n[1]),V[:,2]*(1/max(.5,math.sqrt(max(1e-6,1-n[2]**2))))],-1)/m
    def _wear(s,V,n):
        x,y,z=V.T;q=np.sin(x*2.1+z*1.7+3*np.sin(y*.9))*np.sin(y*2.3-z*1.3+2*np.sin(x*.7))+.5*np.sin(x*5.1+y*4.3+z*4.9)
        return np.stack([q*s.worn*.8,np.sin(q*2+x)*s.worn*.6,np.where(np.abs(n[2])>.7,q*s.worn*.35,q*s.worn*.7)],-1)
    def tri_mesh(s,V,F,mat,uv=None,col=False):
        V=np.asarray(V,float);F=np.asarray(F,int)
        if uv is None:
            m=UVM.get(mat,3);uv=np.stack([np.arctan2(V[:,1]-V[:,1].mean(),V[:,0]-V[:,0].mean())*2/m*1.5,V[:,2]/m],-1)
        if F.shape[1]==3: F=np.concatenate([F,F[:,2:3]],1)
        s._put(mat,V,F,np.asarray(uv,float))
        if col: s.col.append((V@s.R.T+s.o,F[:,:3]))
    # ---- collision
    def cbox(s,x0,x1,y0,y1,z0,z1): s.chex([(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1)
    def chex(s,poly,z0,z1):
        z1=z1 if hasattr(z1,'__len__') else [z1]*len(poly);n=len(poly);V=[(x,y,z0) for x,y in poly]+[(x,y,z) for (x,y),z in zip(poly,z1)];F=[]
        for i in range(n): j=(i+1)%n;F+=[(i,j,n+j),(i,n+j,n+i)]
        for i in range(1,n-1): F+=[(n,n+i,n+i+1),(0,i+1,i)]
        s.col.append((np.array(V,float)@s.R.T+s.o,np.array(F)))
    # ---- solids
    def box(s,x0,x1,y0,y1,z0,z1,mat='ashlar',faces='fblrt',col=True,top=None):
        if x1<x0:x0,x1=x1,x0
        if y1<y0:y0,y1=y1,y0
        q=s.quad
        if 'f' in faces:q((x0,y0,z0),(x1,y0,z0),(x1,y0,z1),(x0,y0,z1),mat)
        if 'b' in faces:q((x1,y1,z0),(x0,y1,z0),(x0,y1,z1),(x1,y1,z1),mat)
        if 'l' in faces:q((x0,y1,z0),(x0,y0,z0),(x0,y0,z1),(x0,y1,z1),mat)
        if 'r' in faces:q((x1,y0,z0),(x1,y1,z0),(x1,y1,z1),(x1,y0,z1),mat)
        if 't' in faces:q((x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1),top or mat)
        if 'd' in faces:q((x0,y1,z0),(x1,y1,z0),(x1,y0,z0),(x0,y0,z0),mat)
        if col:s.cbox(x0,x1,y0,y1,z0,z1)
    def notched(s,hx,hy,k=0,cx=0,cy=0):
        if k<=0: p=[(-hx,-hy),(hx,-hy),(hx,hy),(-hx,hy)]
        else: p=[(-hx+k,-hy),(hx-k,-hy),(hx-k,-hy+k*.5),(hx-k*.5,-hy+k*.5),(hx-k*.5,-hy+k),(hx,-hy+k),(hx,hy-k),(hx-k*.5,hy-k),(hx-k*.5,hy-k*.5),(hx-k,hy-k*.5),(hx-k,hy),(-hx+k,hy),(-hx+k,hy-k*.5),(-hx+k*.5,hy-k*.5),(-hx+k*.5,hy-k),(-hx,hy-k),(-hx,-hy+k),(-hx+k*.5,-hy+k),(-hx+k*.5,-hy+k*.5),(-hx+k,-hy+k*.5)]
        return [(x+cx,y+cy) for x,y in p]
    def circle(s,r,n=32,cx=0,cy=0,a0=0): return [(cx+math.cos(a0+i*math.tau/n)*r,cy+math.sin(a0+i*math.tau/n)*r) for i in range(n)]
    def _inset(s,poly,d):
        n=len(poly);o=[]
        for i in range(n):
            a,b,c=[np.array(poly[j%n],float) for j in(i-1,i,i+1)];u=(b-a)/np.linalg.norm(b-a);v=(c-b)/np.linalg.norm(c-b);nu=np.array([-u[1],u[0]]);nv=np.array([-v[1],v[0]]);m=nu+nv;m=m/max(.2,m@nu if abs(m@nu)>1e-6 else 1);o.append(tuple(b+m*d))
        return o
    def loft(s,poly,prof,mat,top=None,col=True,mats=None):
        """poly counter-clockwise; prof [(inset,z)...]. Collision is the widest outline."""
        R=[s._inset(poly,i) for i,_ in prof];n=len(poly)
        for k in range(len(prof)-1):
            m=mats[k] if mats else mat
            for i in range(n): j=(i+1)%n;s.quad((*R[k][i],prof[k][1]),(*R[k][j],prof[k][1]),(*R[k+1][j],prof[k+1][1]),(*R[k+1][i],prof[k+1][1]),m)
        if top: s.cap(R[-1],prof[-1][1],top)
        if col: 
            c=s._inset(poly,min(i for i,_ in prof))
            # a stepped profile collides as steps, not as one tall drum
            cut=[k for k in range(1,len(prof)) if prof[k][0]-prof[k-1][0]>.7 and abs(prof[k][1]-prof[k-1][1])<.1]
            if cut and n!=20:
                q=[0]+cut+[len(prof)]
                for u,v in zip(q[:-1],q[1:]): s.chex(s._inset(poly,min(i for i,_ in prof[u:v])),prof[0][1],prof[v-1][1])
            elif n==20: s.cbox(min(p[0] for p in c),max(p[0] for p in c),min(p[1] for p in c),max(p[1] for p in c),prof[0][1],prof[-1][1])
            else: s.chex(c,prof[0][1],prof[-1][1])
        return R[-1]
    def cap(s,poly,z,mat,cx=None,cy=None):
        n=len(poly);cx=sum(p[0] for p in poly)/n if cx is None else cx;cy=sum(p[1] for p in poly)/n if cy is None else cy
        rings=[0,.35,.7,1] if s.d else [0,1];V=[(cx,cy,z)];P=np.array(poly,float)
        for r in rings[1:]: V+=[(cx+(x-cx)*r,cy+(y-cy)*r,z) for x,y in P]
        F=[]
        for i in range(n): F.append((0,1+i,1+(i+1)%n,1+(i+1)%n))
        for k in range(len(rings)-2):
            for i in range(n): a=1+k*n;b=a+n;j=(i+1)%n;F.append((a+i,b+i,b+j,a+j))
        V=np.array(V);s._put(mat,V,np.array(F),V[:,:2]/UVM.get(mat,3))
    def terrace(s,poly,z0,h,mat='ashlar',top='pave',lean=.45,apron=True,col=True):
        """one body of a stepped platform with the projecting apron moulding of lowland masonry"""
        if not apron: return s.loft(poly,[(0,z0),(lean,z0+h-.22),(lean-.14,z0+h-.22),(lean-.14,z0+h)],mat,top,col)
        a=z0+h*.42;return s.loft(poly,[(0,z0),(0.02,z0+.35),(.22,z0+.35),(lean,a),(lean-.24,a+.05),(lean+.12,z0+h-.34),(lean-.06,z0+h-.34),(lean-.06,z0+h)],mat,top,col,)
    def stairs(s,x0,x1,y0,y1,z0,z1,mat='ashlar',rail=1.1,side=True,rise=.3):
        """climbs from y0 to y1 (either direction)"""
        n=max(2,round(abs(z1-z0)/rise));dy=(y1-y0)/n;dz=(z1-z0)/n;f=1 if y1>y0 else -1
        def P(x,y,z): return (x,y,z)
        for i in range(n):
            a,b=y0+i*dy,y0+(i+1)*dy;za,zb=z0+i*dz,z0+(i+1)*dz;xs=[x0]
            if s.d:
                while xs[-1]<x1-.01: xs.append(min(x1,xs[-1]+s.rnd.uniform(.9,2.1)))
                if len(xs)>2 and xs[-1]-xs[-2]<.4: xs.pop(-2)
            else: xs=[x0,x1]
            for u,v in zip(xs[:-1],xs[1:]):
                oy=s.rnd.uniform(-.035,.03)*f*s.d;oz=s.rnd.uniform(-.03,.018)*s.d
                A,B=(u,v) if f>0 else (v,u)
                s.quad((A,a+oy,za-.05),(B,a+oy,za-.05),(B,a+oy,zb+oz),(A,a+oy,zb+oz),mat,S=9);s.quad((A,a+oy,zb+oz),(B,a+oy,zb+oz),(B,b+.05*f,zb+oz),(A,b+.05*f,zb+oz),mat,S=9)
        y=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)];z=[z0,z0,z1,z1]
        if f<0: y=y[::-1];z=z[::-1]
        s.chex(y,min(z0,z1)-.6,z)
        if side and z1>z0: a,b=sorted((y1-.02*f,y1+1.6*f));s.box(x0,x1,a,b,z0,z1-.012,mat,'lrt')     # landing, tied into the terrace
        if side:
            for x,q in((x0,-1),(x1,1)):
                a,b,c,d=(x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z0)
                if q*f<0: a,b,c,d=b,a,d,c
                s.quad(a,b,c,d,mat)
        if rail:
            for a,b in((x0-rail,x0),(x1,x1+rail)):
                e=.55;bot=min(z0,z1);p=[(a,y0),(b,y0),(b,y1),(a,y1)];t=[z0+e,z0+e,z1+e,z1+e]
                if f<0:p=p[::-1];t=t[::-1]
                V=[(x,yy,bot) for x,yy in p]+[(x,yy,zz) for (x,yy),zz in zip(p,t)]
                for i in range(4): j=(i+1)%4;s.quad(V[i],V[j],V[4+j],V[4+i],mat)
                s.quad(V[4],V[5],V[6],V[7],mat);s.chex(p,bot-.3,t)
    def wallx(s,x0,x1,y0,y1,z0,z1,doors=(),mat='ashlar',dh=2.35,lintel=True):
        """a wall along x; doors [(centre,width[,height])] are real openings"""
        c=x0
        for d in sorted(doors)+[None]:
            e=x1 if d is None else d[0]-d[1]/2
            if e-c>.02: s.box(c,e,y0,y1,z0,z1,mat,'fblr')
            if d is not None:
                h=d[2] if len(d)>2 else dh;a,b=d[0]-d[1]/2,d[0]+d[1]/2
                if lintel: s.box(a-.25,b+.25,y0-.03,y1+.03,z0+h,z0+h+.24,'wood','fblrd',False);s.box(a,b,y0,y1,z0+h+.24,z1,mat,'fbd')
                else: s.box(a,b,y0,y1,z0+h,z1,mat,'fbd')
                c=b
    def wally(s,x0,x1,y0,y1,z0,z1,doors=(),mat='ashlar',dh=2.35):
        c=y0
        for d in sorted(doors)+[None]:
            e=y1 if d is None else d[0]-d[1]/2
            if e-c>.02: s.box(x0,x1,c,e,z0,z1,mat,'fblr')
            if d is not None:
                h=d[2] if len(d)>2 else dh;a,b=d[0]-d[1]/2,d[0]+d[1]/2;s.box(x0-.03,x1+.03,a-.25,b+.25,z0+h,z0+h+.24,'wood','fblrd',False);s.box(x0,x1,a,b,z0+h+.24,z1,mat,'lrd');c=b
    def vault(s,x0,x1,y0,y1,z0,rise,n=6,mat='stucco',cap=.7,ends=False):
        """corbel vault along x between two walls: courses step inward to a row of capstones"""
        half=(y1-y0)/2;cy=(y0+y1)/2;c0=half
        for i in range(n):
            a=half-(half-cap/2)*(i/n)**1.0;b=half-(half-cap/2)*((i+1)/n);za=z0+rise*i/n;zb=z0+rise*(i+1)/n
            s.quad((x1,cy-a,za),(x0,cy-a,za),(x0,cy-b,za+.02),(x1,cy-b,za+.02),mat);s.quad((x1,cy-b,za),(x0,cy-b,za),(x0,cy-b,zb),(x1,cy-b,zb),mat)
            s.quad((x0,cy+a,za),(x1,cy+a,za),(x1,cy+b,za+.02),(x0,cy+b,za+.02),mat);s.quad((x0,cy+b,za),(x1,cy+b,za),(x1,cy+b,zb),(x0,cy+b,zb),mat)
        s.quad((x0,cy+cap/2+.05,z0+rise),(x1,cy+cap/2+.05,z0+rise),(x1,cy-cap/2-.05,z0+rise),(x0,cy-cap/2-.05,z0+rise),mat)
        if ends:
            for x,f in((x0,1),(x1,-1)):
                q=[(x,y0,z0),(x,y1,z0),(x,cy+cap/2,z0+rise),(x,cy-cap/2,z0+rise)]
                if f<0:q=[q[1],q[0],q[3],q[2]]
                s.quad(*q,mat)
    def house(s,cx,cy,w,d,z,wall=2.7,rise=2.3,t=.9,rooms=1,rows=1,doors=None,front='red',frieze='lattice',comb=0,back=(),sides=(),dw=1.7,floor='plaster',lamps=True):
        """a range of vaulted rooms. rows: 1 or 2 deep. doors: x of the front doors; back/sides: extra openings"""
        x0,x1,y0,y1=cx-w/2,cx+w/2,cy-d/2,cy+d/2;z1=z+wall;zt=z1+rise+.55;rx=(w-t)/rooms;rd=(d-t)/rows
        doors=[(cx-w/2+t/2+rx*(i+.5),dw) for i in range(rooms)] if doors is None else [(cx+q,dw) if not isinstance(q,tuple) else (cx+q[0],q[1]) for q in doors]
        s.wallx(x0,x1,y0,y0+t,z,z1,doors,front);s.wallx(x0,x1,y1-t,y1,z,z1,[(cx+q,dw) for q in back],front)
        yd=[cy-d/2+t/2+rd*(r+.5) for r in range(rows)]
        s.wally(x0,x0+t,y0+t,y1-t,z,z1,[(yd[r],1.4) for q,r in sides if q=='l'],front);s.wally(x1-t,x1,y0+t,y1-t,z,z1,[(yd[r],1.4) for q,r in sides if q=='r'],front)
        for r in range(1,rows): yy=y0+t/2+rd*r;s.wallx(x0+t,x1-t,yy-t/2,yy+t/2,z,z1,[(cx-w/2+t/2+rx*(i+.5),1.5) for i in range(rooms)],'stucco')
        for i in range(1,rooms):
            xx=x0+t/2+rx*i
            for r in range(rows): a=y0+t/2+rd*r+t/2;b=a+rd-t;s.wally(xx-t/2,xx+t/2,a,b,z,z1+rise,[((a+b)/2,1.2,2.1)],'stucco')
        for r in range(rows):
            a=y0+t/2+rd*r+t/2;b=a+rd-t;s.vault(x0+t,x1-t,a,b,z1,rise,ends=True);s.quad((x0+t,a,z+.03),(x1-t,a,z+.03),(x1-t,b,z+.03),(x0+t,b,z+.03),floor)
            for i in range(rooms):
                if lamps: s.lamp((x0+t/2+rx*(i+.5)+rx*.3,b-.5,z+1.7),'fire',9);s.box(x0+t/2+rx*(i+.8)-.22,x0+t/2+rx*(i+.8)+.22,b-.45,b-.02,z,z+1.35,'ashlar','flrt');s.bowl(x0+t/2+rx*(i+.8),b-.28,z+1.35,.2)
        poly=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
        s.loft(poly,[(0,z1),(-.22,z1+.02),(-.22,z1+.26),(-.05,z1+.28),(.28,zt-.42),(-.02,zt-.4),(-.12,zt-.12),(-.12,zt)],'ashlar','stucco',False);s.cbox(x0-.2,x1+.2,y0-.2,y1+.2,z1,zt)
        if frieze:                                                       # carved band on the leaning upper wall, front and back
            ha,hb=z1+.36,zt-.5;ia,ib=-.05+.02,.26;L=hb-ha;n=max(1,round((w-1)/ (L*1.05)))
            for (ya,yb,fx) in((y0+ia-.05,y0+ib-.05,1),(y1-ia+.05,y1-ib+.05,-1)):
                for i in range(n):
                    a=x0+.4+(w-.8)*i/n;b=x0+.4+(w-.8)*(i+1)/n
                    c=frieze if isinstance(frieze,str) else frieze[i%len(frieze)]
                    if fx<0:a,b=b,a
                    s.carved(c,(a,ya,ha),(b,ya,ha),(b,yb,hb),(a,yb,hb))
        if comb:                                                         # pierced roof comb on the central wall
            q=1.0;hh=comb;yy=cy+(0 if rows==1 else 0);W=w*.72
            for k in range(3): a=W/2-k*W*.07;s.box(cx-a,cx+a,yy-q/2+k*.1,yy+q/2-k*.1,zt+hh*k/3,zt+hh*(k+1)/3-.16,'stucco','fblrt',False);s.box(cx-a-.15,cx+a+.15,yy-q/2-.12,yy+q/2+.12,zt+hh*(k+1)/3-.18,zt+hh*(k+1)/3,'ashlar','fblrtd',False)
            m=max(3,int(W/(hh/3)));
            for k in range(3):
                a=W/2-k*W*.07;e=2*a/m;z2=zt+hh*k/3+.12;z3=zt+hh*(k+1)/3-.26
                for i in range(m):
                    c=('star','glyph_d','tree')[(i+k)%3];xa=cx-a+e*i+.12;xb=xa+e-.24
                    s.carved(c,(xa,yy-q/2+k*.1-.05,z2),(xb,yy-q/2+k*.1-.05,z2),(xb,yy-q/2+k*.1-.05,z3),(xa,yy-q/2+k*.1-.05,z3));s.carved(c,(xb,yy+q/2-k*.1+.05,z2),(xa,yy+q/2-k*.1+.05,z2),(xa,yy+q/2-k*.1+.05,z3),(xb,yy+q/2-k*.1+.05,z3))
        return zt
    # ---- ornament
    def carved(s,cell,a,b,c,d,pad=.008):
        i=IDX[cell];r,q=divmod(i,4);u0,v1=q/4+pad/4,1-r/4-pad/4;u1,v0=(q+1)/4-pad/4,1-(r+1)/4+pad/4
        s.quad(a,b,c,d,'carved',uv=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)],S=3)
    def relief(s,cell,c,w,h,depth=.45,face='f',res=40,trim=0):
        """true raised relief standing off a wall: c is the centre on the wall, facing -y (f), +y (b), -x (l), +x (r)"""
        if s.d==0:res=10
        H=hmap(cell);n=res+1;g=np.linspace(0,1,n);U,W=np.meshgrid(g,g);from scipy.ndimage import map_coordinates,gaussian_filter
        z=map_coordinates(gaussian_filter(H,1.2 if s.d else 6),[(1-W.ravel())*(H.shape[0]-1),U.ravel()*(H.shape[1]-1)],order=1).reshape(n,n);e=np.minimum(np.minimum(U,1-U),np.minimum(W,1-W));z=z*np.clip(e*14,0,1)
        X=(U-.5)*w;Z=(W-.5)*h;D=z*depth;f={'f':(1,0,0,-1),'b':(-1,0,0,1),'l':(0,-1,-1,0),'r':(0,1,1,0)}[face]
        V=np.stack([c[0]+X*f[0]+D*f[2],c[1]+X*f[1]+D*f[3],c[2]+Z],-1).reshape(-1,3);i=(np.arange(res)[None,:]+np.arange(res)[:,None]*n).ravel();F=np.stack([i,i+1,i+n+1,i+n],-1)
        k=IDX[cell];r,q=divmod(k,4);UV=np.stack([(q+.008+U*.984)/4,1-(r+1)/4+(.008+W*.984)/4],-1).reshape(-1,2);s._put('carved',V,F,UV)
    def lathe(s,cx,cy,z,prof,mat='clay',n=14,cap=True):
        n=n if s.d else 7;V=[];F=[]
        for r,h in prof: V+=[(cx+math.cos(i*math.tau/n)*r,cy+math.sin(i*math.tau/n)*r,z+h) for i in range(n)]
        for k in range(len(prof)-1):
            for i in range(n): j=(i+1)%n;F.append((k*n+i,k*n+j,k*n+n+j,k*n+n+i))
        s.tri_mesh(V,F,mat,uv=[(math.atan2(v[1]-cy,v[0]-cx)/math.tau*2,(v[2]-z)) for v in V])
    def bowl(s,x,y,z,r=.35,mat='clay'): s.lathe(x,y,z,[(r*.35,0),(r*.7,r*.25),(r,r*.75),(r*1.04,r*.8),(r*.9,r*.78),(r*.6,r*.45),(.01,r*.38)],mat)
    def jar(s,x,y,z,r=.35,mat='clay'): s.lathe(x,y,z,[(r*.5,0),(r*.95,r*.7),(r,r*1.1),(r*.8,r*1.7),(r*.42,r*2.0),(r*.45,r*2.3),(r*.58,r*2.4),(r*.4,r*2.35)],mat)
    def brazier(s,x,y,z,h=1.2,lit=True):
        s.lathe(x,y,z,[(.42,0),(.42,.1),(.26,.18),(.24,h*.7),(.36,h*.85),(.62,h),(.66,h+.1),(.55,h+.08),(.02,h-.05)],'ashlar',12);s.cbox(x-.35,x+.35,y-.35,y+.35,z,z+h)
        if lit:s.lamp((x,y,z+h+1.0),'fire',15,flame=round(float(s.o[2])+z+h-.05,2))
    def stela(s,x,y,z,h=3.4,w=1.3,cell='glyph_a',top='star',face='f',t=.5):
        s.box(x-w*.75,x+w*.75,y-.65,y+.65,z,z+.35,'ashlar');k=.12
        s.loft([(x-w/2,y-t/2),(x+w/2,y-t/2),(x+w/2,y+t/2),(x-w/2,y+t/2)],[(0,z+.3),(.02,z+h-.3),(.14,z+h),],'ashlar','ashlar')
        for f,q in(('f',-1),('b',1)):
            a,b=(x-w/2+.08,x+w/2-.08) if q<0 else (x+w/2-.08,x-w/2+.08);yy=y+q*(t/2+.012);zz=z+h-.35-(w-.16)
            s.carved(top,(a,yy,zz),(b,yy,zz),(b,yy,zz+w-.16),(a,yy,zz+w-.16));s.carved(cell,(a,yy,z+.5),(b,yy,z+.5),(b,yy,zz-.05),(a,yy,zz-.05))
    def thatch(s,cx,cy,w,d,z,h=2.6,over=.8,poles=True,ph=2.4,wattle=False):
        a,b=w/2+over,d/2+over;L=max(0,a-b)
        for k in range(5):
            f0,f1=k/5,(k+1)/5;o=.10
            def ringp(f,zz,e=0): bb=b*(1-f)+e+.05;aa=L+bb;return [(cx-aa,cy-bb,zz),(cx+aa,cy-bb,zz),(cx+aa,cy+bb,zz),(cx-aa,cy+bb,zz)]
            A=ringp(f0,z+ph+h*f0-.3-(.12),o);B=ringp(f1,z+ph+h*f1-.3+.1,0)
            for i in range(4): j=(i+1)%4;s.quad(A[i],A[j],B[j],B[i],'thatch',S=2.2)
            C=ringp(f0,z+ph+h*f0-.3,-.25)
            if k==0 or s.d:
                for i in range(4): j=(i+1)%4;s.quad(A[j],A[i],C[i],C[j],'thatch',S=3)
        s.lathe(cx-L,cy,z+ph+h-.35,[(.22,0),(.26,.25),(.02,.4)],'thatch',8)
        if L>0: s.lathe(cx+L,cy,z+ph+h-.35,[(.22,0),(.26,.25),(.02,.4)],'thatch',8);s.box(cx-L,cx+L,cy-.2,cy+.2,z+ph+h-.35,z+ph+h-.1,'thatch','fblrt',False)
        if poles:
            nx=max(2,round(w/3)+1);ny=max(2,round(d/3)+1)
            for i in range(nx):
                for j in range(ny):
                    if 0<i<nx-1 and 0<j<ny-1: continue
                    x=cx-w/2+w*i/(nx-1);y=cy-d/2+d*j/(ny-1);s.lathe(x,y,z,[(.11,0),(.09,ph+.3)],'wood',7);s.cbox(x-.12,x+.12,y-.12,y+.12,z,z+ph)
    def paved(s,x0,x1,y0,y1,z,mat='pave',S=4): s.quad((x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z),mat,S=S)
    def shaft(s,x,y,w=3.0,door_z=0,run=12,drop=10):
        """hidden stair: starts at (x,y) level with the floor and goes down toward +y. Masonry sleeve, corbel ceiling"""
        h=2.9;t=.6;a,b=x-w/2,x+w/2;s.stairs(a,b,y+run,y,door_z-drop,door_z,'ashlar',0,False,.28);Y=[y-1,y,y+run,y+run+2.5];Zf=[door_z,door_z,door_z-drop,door_z-drop]
        inside=lambda p,q,r,o,m:s.quad(o,r,q,p,m)                          # these faces are seen from the stair, not from the rock
        for i in range(3):
            ya,yb,za,zb=Y[i],Y[i+1],Zf[i],Zf[i+1]
            inside((a,yb,zb-.4),(a,ya,za-.4),(a,ya,za+h),(a,yb,zb+h),'ashlar');inside((b,ya,za-.4),(b,yb,zb-.4),(b,yb,zb+h),(b,ya,za+h),'ashlar')
            inside((b,ya,za+h),(b,yb,zb+h),(x+.4,yb,zb+h+.7),(x+.4,ya,za+h+.7),'ashlar');inside((a,yb,zb+h),(a,ya,za+h),(x-.4,ya,za+h+.7),(x-.4,yb,zb+h+.7),'ashlar');inside((x+.4,ya,za+h+.7),(x+.4,yb,zb+h+.7),(x-.4,yb,zb+h+.7),(x-.4,ya,za+h+.7),'ashlar')
            for u,v in((a-t,a),(b,b+t)): s.chex([(u,ya),(v,ya),(v,yb),(u,yb)],min(za,zb)-.6,[za+h,za+h,zb+h,zb+h])
            if i!=1: s.paved(a,b,ya,yb,za+.0,'pave');s.cbox(a,b,ya,yb,za-.5,za)
        s.paved(a,b,y-3,y-1,door_z+.015,'pave');s.cbox(a,b,y-3,y-1,door_z-.5,door_z)   # threshold over the edge of the ground
        Y2=y+run+2.5;q=door_z-drop;H=q+7;f=lambda x0,x1,z0,z1:s.quad((x1,Y2,z0),(x0,Y2,z0),(x0,Y2,z1),(x1,Y2,z1),'ashlar')          # doorway from the cave
        f(a-3,a,q-.6,H);f(b,b+3,q-.6,H);f(a,b,q+h+.7,H);s.quad((b,Y2,q+h),(x+.4,Y2,q+h+.7),(b,Y2,q+h+.7),(b,Y2,q+h+.7),'ashlar',k=1);s.quad((a,Y2,q+h),(a,Y2,q+h+.7),(x-.4,Y2,q+h+.7),(x-.4,Y2,q+h+.7),'ashlar',k=1)
        for u,v in((a-3,a),(b,b+3)): s.cbox(u,v,Y2-.4,Y2,q-.6,H)
        s.lamp((x,y+run*.45,door_z-drop*.45+2.2),'fire',7);s.lamp((x,y+run+1.5,door_z-drop+2.3),'fire',5)
