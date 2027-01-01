"""Single source of truth for the world: every zone, path, hole and height. Blender, collision, navmesh, game and docs all
read this. Coordinates: x east, n north, h up, metres. glTF/three.js: X=x, Y=h, Z=-n."""
import numpy as np, json, math
SIZE=640; CELL=2.0; HALF=SIZE/2
Z=dict(                                  # zone id: (x, n, h, pad half-extents or radius, yaw degrees the front faces)
 gateway=(0,-232,1.5,(26,14),180), bridge=(0,-165,0,(6,16),0), market=(74,-104,0,(34,26),0), royal=(-92,-88,0,(44,38),0),
 calendar=(0,-62,0,(26,26),0), portal=(0,0,0,(30,30),0), pyramid=(0,96,0,(58,58),180), sun=(96,4,0,(24,24),270), moon=(-96,4,0,(24,24),90),
 observatory=(98,92,0,(26,26),225), library=(-98,88,0,(26,22),135), jaguar=(-164,-22,0,(20,20),90), stars=(186,40,13,(17,17),270),
 garden=(168,-84,0,(38,30),0), cenote=(-74,170,0,(24,24),0), falls=(-178,150,0,(30,20),180), sanctuary=(184,204,46,(20,18),200),
 undercity=(0,100,-27,(34,26),0))
ZONE_NAMES=dict(gateway='Gate of First Light',bridge='River Causeway',market='Market of Many Roads',royal='Court of the Nine Lineages',
 calendar='Calendar Courtyard',portal='Portal Plaza',pyramid='Stair of the Nine Skies',sun='Temple of the Sun',moon='Temple of the Moon',
 observatory='Star Round',library='House of Folded Books',jaguar='Temple of the Jaguar',stars='Temple of the Stars',garden='Forest Garden',
 cenote='Still Water Cenote',falls='Waterfall Temples',sanctuary='Mountain Sanctuary',undercity='City Under the City')
RIVER=[(-178,122,-1.2),(-200,96,-1.5),(-218,40,-1.9),(-214,-30,-2.3),(-192,-100,-2.7),(-140,-148,-3.0),(-60,-168,-3.2),(0,-166,-3.3),(80,-160,-3.5),(150,-172,-3.8),(230,-196,-4.3),(330,-214,-5)]
RIVER_W=9.0
POOL=(-178,124,17,-1.0)                 # x,n,r,water level
CENOTE=dict(x=-74,n=170,r=15.5,water=-17.5,floor=-24,landing=-16.2)
# paths: (points (x,n[,h]), half width, kind). With h the ground is graded to it.
PATHS=[
 ([(0,-262,2),(0,-246,1.6),(0,-215,1.2),(0,-190,.5),(0,-184,.2)],5,'sacbe'),([(0,-148,.1),(0,-120,0),(0,-92,0),(0,-30,0),(0,30,0)],5,'sacbe'),
 ([(0,-108,0),(38,-104,0)],3.5,'sacbe'),([(0,-88,0),(-46,-88,0)],3.5,'sacbe'),([(28,2,0),(72,4,0)],4,'sacbe'),([(-28,2,0),(-72,4,0)],4,'sacbe'),
 ([(74,-78,0),(84,-50,0),(90,-22,0)],2.6,'trail'),([(108,-104,0),(132,-88,0)],2.8,'trail'),
 ([(-92,-48,0),(-92,-20,0)],2.8,'trail'),([(-120,4,0),(-138,-14,0),(-146,-22,0)],2.6,'trail'),([(-106,28,0),(-102,58,0)],2.8,'trail'),([(106,28,0),(100,60,0)],2.8,'trail'),
 ([(-98,112,0),(-94,136,0),(-84,152,0)],2.8,'trail'),([(-100,166,0),(-128,152,0),(-150,142,.2)],2.6,'trail'),
 ([(120,4,0),(138,18,3),(152,34,8),(166,40,13)],3,'trail'),
 ([(100,120,0),(118,128,2),(160,126,11),(206,134,20),(219,158,26),(200,166,30),(162,168,36),(142,184,42),(148,203,46),(168,204,46)],3,'trail'),
 ([(-60,96,0),(-72,94,0)],2.8,'trail'),([(60,96,0),(72,94,0)],2.8,'trail'),([(168,-52,0),(160,-20,0),(128,2,0),(120,4,0)],2.6,'trail')]
# underground: each void is carved by source/caves.py. Shafts come up under a temple.
SHAFTS=dict(jaguar=dict(x=-154,n=-22,dx=-1,dn=0,cut=13),observatory=dict(x=111,n=75,dx=0,dn=1,cut=13),falls=dict(x=-178,n=150,dx=0,dn=1,cut=8.5))   # top of each hidden stair; 12 m long, down to -10
SHAFT_RUN,SHAFT_H=12.0,-10.0
SPAWN=(0,-256,2.2,0)
def smooth(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def _hash(ix,iy,s):
    v=np.sin(ix*127.1+iy*311.7+s*74.7)*43758.5453; return v-np.floor(v)
def noise(x,y,s=0):
    ix,iy=np.floor(x),np.floor(y); fx,fy=x-ix,y-iy; ux,uy=fx*fx*(3-2*fx),fy*fy*(3-2*fy)
    a,b,c,d=_hash(ix,iy,s),_hash(ix+1,iy,s),_hash(ix,iy+1,s),_hash(ix+1,iy+1,s)
    return (a+(b-a)*ux)+((c+(d-c)*ux)-(a+(b-a)*ux))*uy
def fbm(x,y,s=0,o=5):
    t=np.zeros_like(x,dtype=float);a=.5
    for i in range(o): t+=a*noise(x,y,s+i*13); x,y=x*2.03+17.3,y*2.03-9.1; a*=.5
    return t
def seg_dist(px,py,pts):
    """distance to a polyline and the interpolated third value"""
    best=np.full(np.shape(px),1e9);val=np.zeros(np.shape(px))
    for a,b in zip(pts[:-1],pts[1:]):
        dx,dy=b[0]-a[0],b[1]-a[1];L=dx*dx+dy*dy;t=np.clip(((px-a[0])*dx+(py-a[1])*dy)/L,0,1)
        d=np.hypot(px-a[0]-t*dx,py-a[1]-t*dy);k=d<best;best=np.where(k,d,best)
        if len(a)>2: val=np.where(k,a[2]+(b[2]-a[2])*t,val)
    return best,val
def smooth_poly(pts,n=3):
    p=[np.array(q,float) for q in pts]
    for _ in range(n):
        q=[p[0]]
        for a,b in zip(p[:-1],p[1:]): q+= [a*.75+b*.25,a*.25+b*.75]
        q.append(p[-1]);p=q
    return [tuple(v) for v in p]
def box_dist(px,py,cx,cy,hx,hy): return np.hypot(np.maximum(np.abs(px-cx)-hx,0),np.maximum(np.abs(py-cy)-hy,0))
def height(x,n):
    x=np.asarray(x,float);n=np.asarray(n,float)
    hills=(fbm(x/46,n/46,3)-.45)*7+(fbm(x/14,n/14,9)-.5)*1.4
    r=np.maximum(np.abs(x)*1.0,np.abs(n+6)*1.0)
    rim=smooth(214,318,np.hypot(x*.98,(n+4)*.98)+ (fbm(x/60,n/60,21)-.5)*46)
    ridge=1-np.abs(fbm(x/70,n/70,31)*2-1)
    south=smooth(-120,-300,n)
    h=hills+rim*(34+ridge*74)*(1-.62*south)
    # north-west escarpment with the waterfall
    edge=162+(fbm(x/22,x*0+3.3,41)-.5)*9+np.maximum(0,(x+128))*1.1
    cl=smooth(0,7,n-edge)*smooth(-262,-236,x)*smooth(-96,-128,x)
    h=h*(1-cl)+(43+(fbm(x/18,n/18,51)-.5)*7+rim*14)*cl
    # mountain on the north-east
    m=np.exp(-(((x-196)/56)**2+((n-212)/54)**2)); h=np.maximum(h,m*56+hills*.6)
    s=np.exp(-(((x-190)/34)**2+((n-42)/34)**2)); h=np.maximum(h,s*15+hills*.3)
    # city terrace
    city=1-smooth(0,46,box_dist(x,n,0,10,112,104)); h=h*(1-city)+(hills*.10)*city
    # river
    rv=smooth_poly(RIVER); d,l=seg_dist(x,n,rv); w=RIVER_W+(fbm(x/20,n/20,61)-.5)*4
    k=1-smooth(w*.55,w*2.1,d); h=h*(1-k)+np.minimum(h,l-2.2+np.clip(d/w,0,2)*1.9)*k
    d=np.hypot(x-POOL[0],n-POOL[1]);k=1-smooth(POOL[2]*.7,POOL[2]*1.25,d);h=h*(1-k)+np.minimum(h,POOL[3]-2.6+np.clip(d/POOL[2],0,1.2)*3)*k
    # paths first, then pads on top
    for pts,hw,kind in PATHS:
        p=smooth_poly(pts,2);d,l=seg_dist(x,n,p);k=1-smooth(hw+.6,hw+ (9 if kind=='trail' else 7),d);h=h*(1-k)+l*k
    for z,(cx,cn,ch,e,yaw) in Z.items():
        if z in('bridge','undercity','cenote'): continue
        if z=='falls': cn,e=146,(30,15)                       # keeps the cliff right behind the shrine
        d=box_dist(x,n,cx,cn,e[0],e[1]);k=1-smooth(1,11,d);h=h*(1-k)+ch*k
    c=CENOTE;d=np.hypot(x-c['x'],n-c['n']);k=1-smooth(c['r']+6,c['r']+18,d);h=h*(1-k)+0*k
    d=np.hypot(x-POOL[0],n-POOL[1]);k=1-smooth(POOL[2]*.86,POOL[2]*1.1,d);h=h*(1-k)+np.minimum(h,POOL[3]-2.6+np.clip(d/POOL[2],0,1.1)*2.4)*k
    # approach banks of the bridge
    d=box_dist(x,n,0,-187,7,3.5);k=1-smooth(0,4,d);h=h*(1-k)+.2*k
    d=box_dist(x,n,0,-145,7,3.5);k=1-smooth(0,4,d);h=h*(1-k)+.1*k
    return h
def grid():
    n=int(SIZE/CELL)+1; a=np.linspace(-HALF,HALF,n); X,N=np.meshgrid(a,a); return X,N,height(X,N)   # rows south to north
def path_mask(x,n):
    m=np.zeros(np.shape(x));t=np.zeros(np.shape(x))
    for pts,hw,kind in PATHS:
        d,_=seg_dist(x,n,smooth_poly(pts,2));k=1-smooth(hw-.8,hw+1.2,d+(fbm(np.asarray(x)/3,np.asarray(n)/3,71)-.5)*2.2)
        if kind=='sacbe': m=np.maximum(m,k)
        else: t=np.maximum(t,k)
    return m,t
def in_hole(x,n):
    c=CENOTE;o=np.hypot(x-c['x'],n-c['n'])<c['r']+.4
    for s in SHAFTS.values():
        t=(x-s['x'])*s['dx']+(n-s['n'])*s['dn'];w=np.abs((x-s['x'])*s['dn']-(n-s['n'])*s['dx']);o=o|((t>-1.2)&(t<s['cut'])&(w<2.9))
    return o
def export(p):
    json.dump(dict(schema='l75.world-plan/1',units='metres',axes={'x':'east','n':'north','h':'up','gltf':'X=x, Y=h, Z=-n'},size=SIZE,cell=CELL,zones={k:dict(name=ZONE_NAMES[k],x=v[0],n=v[1],h=v[2],half=list(v[3]),yaw=v[4]) for k,v in Z.items()},river=[list(map(float,q)) for q in smooth_poly(RIVER)],riverWidth=RIVER_W,pool=POOL,cenote=CENOTE,shafts=SHAFTS,paths=[dict(points=[list(q) for q in a],half=b,kind=c) for a,b,c in PATHS],spawn=SPAWN),open(p,'w'),indent=1)
if __name__=='__main__':
    import sys
    export(sys.argv[1]+'/plan.json')
    X,N,H=grid();print(H.min(),H.max(),H.shape)
    from PIL import Image
    gy,gx=np.gradient(H,CELL);sh=np.clip(.6-gx*.35+gy*.35,0,1.2);m,t=path_mask(X,N)
    slope=np.degrees(np.arctan(np.hypot(gx,gy)))
    im=np.stack([sh*150+m*90+t*60,sh*170+m*80+t*30,sh*110+m*70],-1)
    d,l=seg_dist(X,N,smooth_poly(RIVER));w=(H<l)&(d<16);im[w]=[40,110,150];im[in_hole(X,N)]=[10,10,10]
    im=np.clip(im,0,255).astype('u1')[::-1];I=Image.fromarray(im).resize((960,960));
    from PIL import ImageDraw;D=ImageDraw.Draw(I)
    for k,v in Z.items(): 
        sx,sy=(v[0]+320)*1.5,(320-v[1])*1.5;D.rectangle([sx-v[3][0]*1.5,sy-v[3][1]*1.5,sx+v[3][0]*1.5,sy+v[3][1]*1.5],outline='red');D.text((sx-15,sy-5),k,fill='white')
    I.save(sys.argv[2])
    for pts,hw,kind in PATHS:
        p=smooth_poly(pts,2);hs=[float(height(q[0],q[1])) for q in p];g=max(abs(hs[i+1]-hs[i])/math.dist(p[i][:2],p[i+1][:2]) for i in range(len(p)-1))
        if g>.35: print('steep path',pts[0],pts[-1],round(math.degrees(math.atan(g)),1))
