"""Original carved motifs, drawn as heights (0..1) and turned into one 4x4 atlas: colour, normal, roughness/AO, height.
Nothing here copies a real glyph, emblem or deity image: signs are generated from simple strokes and mean nothing."""
import numpy as np, math, random, sys, os
from PIL import Image, ImageDraw, ImageFilter
R=1024
class Relief:
    def __init__(s,base=.25): s.a=np.full((R,R),base,np.float32)
    def add(s,draw,h,soft=6,mode='max'):
        im=Image.new('L',(R,R),0);draw(ImageDraw.Draw(im));m=np.asarray(im.filter(ImageFilter.GaussianBlur(soft)),np.float32)/255
        m=np.clip((m-.15)/.7,0,1);m=m*m*(3-2*m)
        s.a= np.maximum(s.a,m*h) if mode=='max' else s.a*(1-m)+h*m if mode=='set' else s.a+m*h
        return s
def E(d,x,y,rx,ry=None,**k): ry=ry or rx;d.ellipse([x-rx,y-ry,x+rx,y+ry],fill=k.get('f',255))
def ring(r,x,y,ro,ri,h,soft=6): r.add(lambda d:(E(d,x,y,ro),E(d,x,y,ri,f=0)),h,soft)
def rr(d,x0,y0,x1,y1,rad,f=255): d.rounded_rectangle([x0,y0,x1,y1],rad,fill=f)
def pol(d,pts,f=255): d.polygon(pts,fill=f)
def frame(r,w=44,h=.62): r.add(lambda d:(rr(d,14,14,R-14,R-14,30),rr(d,14+w,14+w,R-14-w,R-14-w,24,0)),h,5)
def rot(c,r,a): return (c[0]+math.sin(a)*r,c[1]-math.cos(a)*r)
C=(512,512)
def sun():
    r=Relief(.2);frame(r)
    for i in range(16):
        a=i*math.tau/16;ro=430 if i%2==0 else 370
        r.add(lambda d:pol(d,[rot(C,250,a-.13),rot(C,ro,a-.05),rot(C,ro+14,a),rot(C,ro,a+.05),rot(C,250,a+.13)]),.62 if i%2==0 else .5,5)
    ring(r,*C,285,245,.8);r.add(lambda d:E(d,*C,238),.6,8)
    for s in(-1,1):
        r.add(lambda d:E(d,512+s*92,470,62,46),.85,8);r.add(lambda d:E(d,512+s*92,474,40,28),.45,6,'set');r.add(lambda d:E(d,512+s*92,474,16),.8,4)
        r.add(lambda d:d.arc([512+s*92-80,380,512+s*92+80,500],200,340,fill=255,width=22),.95,6)
        r.add(lambda d:E(d,512+s*160,570,36),.78,8)
    r.add(lambda d:pol(d,[(512-26,440),(512+26,440),(512+50,570),(512-50,570)]),.95,10);r.add(lambda d:rr(d,400,612,624,668,26),.9,7);r.add(lambda d:rr(d,424,634,600,648,7),.4,4,'set')
    return r
def moon():
    r=Relief(.2);frame(r);ring(r,*C,420,392,.5)
    r.add(lambda d:(E(d,512,512,330),E(d,622,470,262,f=0)),.82,9)
    r.add(lambda d:(E(d,512,512,300),E(d,622,470,292,f=0)),.95,16)
    for i in range(6):
        a=math.radians(200+i*29);p=rot(C,300,a-.0);r.add(lambda d:E(d,*rot(C,268,a),16),.6,5,'set')
    for i,(x,y,q) in enumerate([(640,360,34),(720,470,26),(660,560,40),(600,460,22)]): r.add(lambda d:pol(d,sum([[rot((x,y),q*1.5,k*math.tau/8),rot((x,y),q*.6,(k+.5)*math.tau/8)] for k in range(8)],[])),.75,4)
    for i in range(3): r.add(lambda d:d.arc([250+i*30,690+i*34,774-i*30,860+i*34],20,160,fill=255,width=16),.6,4)
    return r
def jaguar():
    r=Relief(.18)
    for s in(-1,1): r.add(lambda d:E(d,512+s*270,250,120),.62,14);r.add(lambda d:E(d,512+s*270,258,66),.35,10,'set')
    r.add(lambda d:rr(d,170,220,854,860,230),.55,40);r.add(lambda d:E(d,512,360,250,120),.66,40)
    for s in(-1,1):
        r.add(lambda d:pol(d,[(512+s*60,420),(512+s*200,330),(512+s*300,390),(512+s*210,500),(512+s*90,500)]),.8,16)
        r.add(lambda d:E(d,512+s*180,425,68,46),.3,7,'set');r.add(lambda d:E(d,512+s*180,425,46,34),.72,7);r.add(lambda d:rr(d,512+s*180-8,396,512+s*180+8,454,8),.4,3,'set')
        r.add(lambda d:E(d,512+s*105,650,130,100),.88,26)
        for i in range(3): r.add(lambda d:E(d,512+s*(70+i*46),650+(i%2)*26,9),.6,3,'set')
        r.add(lambda d:pol(d,[(512+s*84,740),(512+s*140,740),(512+s*112,870)]),1,5)
    r.add(lambda d:pol(d,[(430,540),(594,540),(550,620),(474,620)]),1,12);r.add(lambda d:pol(d,[(470,400),(554,400),(585,560),(439,560)]),.86,18)
    r.add(lambda d:rr(d,330,735,694,850,40),.12,7,'set')
    for s in(-1,1): r.add(lambda d:pol(d,[(512+s*84,735),(512+s*140,735),(512+s*112,866)]),1,5)
    for i in range(4): r.add(lambda d:rr(d,440+i*37,735,472+i*37,772,6),.85,4)
    rnd=random.Random(4)
    for _ in range(16):
        s=rnd.choice((-1,1));x=512+s*rnd.uniform(40,320);y=rnd.uniform(255,330) if rnd.random()<.6 else rnd.uniform(520,800)
        if abs(x-512)<250 and y>400: continue
        r.add(lambda d:(E(d,x,y,24),E(d,x,y,10,f=0)),.0,4,'add') if False else ring(r,x,y,24,11,.74,4)
    return r
def star():
    r=Relief(.2);frame(r);ring(r,*C,440,410,.5)
    def lobes(ro,ri,n,o): return sum([[rot(C,ri,(k-.5)*math.tau/n+o),rot(C,ro*.93,(k-.13)*math.tau/n+o),rot(C,ro,k*math.tau/n+o),rot(C,ro*.93,(k+.13)*math.tau/n+o)] for k in range(n)],[])
    r.add(lambda d:pol(d,lobes(380,165,8,0)),.66,8);r.add(lambda d:pol(d,lobes(290,120,8,0)),.84,8);r.add(lambda d:E(d,*C,92),1,10);r.add(lambda d:E(d,*C,44),.45,8,'set')
    for i in range(8): r.add(lambda d:E(d,*rot(C,330,(i+.5)*math.tau/8),24),.7,5)
    return r
def sign(r,x,y,w,rnd):
    """one meaningless sign in a rounded frame"""
    h=w;r.add(lambda d:(rr(d,x+8,y+8,x+w-8,y+h-8,w*.24)),.6,5);r.add(lambda d:rr(d,x+22,y+22,x+w-22,y+h-22,w*.2),.42,4,'set')
    cx,cy=x+w/2,y+h/2;k=rnd.randrange(7);q=w/2
    if k==0:
        ring(r,cx,cy,q*.5,q*.32,.85,4);r.add(lambda d:E(d,cx,cy,q*.14),.85,4)
    elif k==1:
        for i in range(3): r.add(lambda d:rr(d,cx-q*.55,cy-q*.5+i*q*.38,cx+q*.55,cy-q*.28+i*q*.38,q*.09),.82,4)
    elif k==2:
        r.add(lambda d:d.arc([cx-q*.55,cy-q*.55,cx+q*.55,cy+q*.55],30,300,fill=255,width=int(q*.2)),.85,4);r.add(lambda d:E(d,cx+q*.1,cy,q*.18),.85,4)
    elif k==3:
        for i in range(4): r.add(lambda d:E(d,*rot((cx,cy),q*.36,i*math.tau/4+.78),q*.2),.82,4)
    elif k==4:
        r.add(lambda d:pol(d,[(cx-q*.55,cy+q*.5),(cx-q*.55,cy),(cx-q*.18,cy),(cx-q*.18,cy-q*.4),(cx+q*.55,cy-q*.4),(cx+q*.55,cy+q*.5)]),.8,4);r.add(lambda d:E(d,cx+q*.16,cy+q*.08,q*.17),.4,4,'set')
    elif k==5:
        for i in(-1,1): r.add(lambda d:d.arc([cx-q*.62+i*q*.2,cy-q*.5,cx+q*.42+i*q*.2,cy+q*.5],-80,80,fill=255,width=int(q*.16)),.82,4)
    else:
        r.add(lambda d:pol(d,[(cx,cy-q*.58),(cx+q*.55,cy),(cx,cy+q*.58),(cx-q*.55,cy)]),.8,5);r.add(lambda d:E(d,cx,cy,q*.2),.4,4,'set')
    if rnd.random()<.6: 
        n=rnd.randrange(1,5)
        for i in range(n): r.add(lambda d:E(d,x+w*.5+(i-(n-1)/2)*w*.17,y+30,w*.055),.85,3)
def glyphs(seed,n=4):
    r=Relief(.16);rnd=random.Random(seed);w=(R-24)//n
    for i in range(n):
        for j in range(n): sign(r,12+i*w,12+j*w,w,rnd)
    return r
def skyband():
    r=Relief(.2);r.add(lambda d:(d.rectangle([0,60,R,130],fill=255),d.rectangle([0,R-130,R,R-60],fill=255)),.72,5)
    rnd=random.Random(9)
    for i in range(3):
        x=i*R/3;r.add(lambda d:d.rectangle([x+6,130,x+30,R-130],fill=255),.66,5)
        cx,cy=x+R/6+16,512
        if i==0: ring(r,cx,cy,120,78,.85);r.add(lambda d:E(d,cx,cy,42),.8,6)
        if i==1: r.add(lambda d:pol(d,sum([[rot((cx,cy),130,k*math.tau/8),rot((cx,cy),54,(k+.5)*math.tau/8)] for k in range(8)],[])),.85,5)
        if i==2: r.add(lambda d:(E(d,cx,cy,120),E(d,cx+46,cy-14,96,f=0)),.85,6)
        for s in(-1,1): r.add(lambda d:rr(d,cx-110,cy+s*250-26,cx+110,cy+s*250+26,24),.62,5)
    return r
def fret():
    r=Relief(.18)
    for k in range(2):
        x=k*512
        for i in range(6): r.add(lambda d:d.rectangle([x+20+i*36,R-90-i*110,x+20+256,R-60],fill=255),.55+.03*i,3)
        r.add(lambda d:(rr(d,x+250,150,x+490,470,20),rr(d,x+300,205,x+440,420,14,0),d.rectangle([x+250,300,x+330,480],fill=0)),.85,5);r.add(lambda d:rr(d,x+350,270,x+400,350,8),.85,4)
    r.add(lambda d:(d.rectangle([0,20,R,80],fill=255),d.rectangle([0,R-60,R,R-16],fill=255)),.75,4)
    return r
def lattice():
    r=Relief(.1);n=8;w=R/n
    for i in range(n):
        for j in range(n):
            x,y=i*w,j*w;q=w*.5
            r.add(lambda d:pol(d,[(x+q,y+4),(x+w-4,y+q),(x+q,y+w-4),(x+4,y+q)]),.55+.2*((i+j)%2),3);r.add(lambda d:pol(d,[(x+q,y+q*.62),(x+w-q*.62,y+q),(x+q,y+w-q*.62),(x+q*.62,y+q)]),.2,3,'set')
    return r
def tree():
    r=Relief(.2);frame(r)
    r.add(lambda d:pol(d,[(470,820),(554,820),(536,330),(488,330)]),.8,8)
    for s in(-1,1):
        for i in range(3): r.add(lambda d:pol(d,[(512,820-i*20),(512+s*(260-i*70),890),(512+s*(210-i*60),890),(512,770-i*20)]),.7,6)
        for i,y in enumerate((360,470,580)):
            L=290-i*30;r.add(lambda d:d.line([(512,y+70),(512+s*L*.6,y),(512+s*L,y-40)],fill=255,width=30),.72,6)
            for k in(.45,.72,1): r.add(lambda d:pol(d,sum([[rot((512+s*L*k,y-40*k-10),46,q*math.tau/6),rot((512+s*L*k,y-40*k-10),26,(q+.5)*math.tau/6)] for q in range(6)],[])),.88,5)
    r.add(lambda d:pol(d,sum([[rot((512,230),130,q*math.tau/8),rot((512,230),56,(q+.5)*math.tau/8)] for q in range(8)],[])),.98,6)
    return r
def wheel(n,seed,face):
    r=Relief(.3);ring(r,*C,500,474,.78);ring(r,*C,318,296,.75);rnd=random.Random(seed)
    for i in range(n):
        a=i*math.tau/n;b=a+math.tau/n/2;r.add(lambda d:d.line([rot(C,300,b),rot(C,490,b)],fill=255,width=9),.72,3);p=rot(C,396,a)
        if n==13:                                     # real bar-and-dot numbers 1 to 13
            v=i+1;bars,dots=divmod(v,5);u=(math.cos(a),math.sin(a));w=(math.sin(a),-math.cos(a));L=62
            def at(q,o): return (p[0]+u[0]*q+w[0]*o,p[1]+u[1]*q+w[1]*o)
            rows=bars+(1 if dots else 0);o0=-(rows-1)*19
            for k in range(bars): r.add(lambda d:d.line([at(-L,o0+k*38),at(L,o0+k*38)],fill=255,width=22),.95,3)
            for k in range(dots): r.add(lambda d:E(d,*at((k-(dots-1)/2)*36,o0+bars*38),13),.95,3)
        else: 
            q=R//8;t=Relief(.0);sign(t,512-58,512-58,116,rnd);im=Image.fromarray((t.a*255).astype('u1')).rotate(-math.degrees(a),center=C,resample=3,translate=(int(p[0]-512),int(p[1]-512)));r.a=np.maximum(r.a,np.asarray(im,np.float32)/255)
    inner=face().a;im=Image.fromarray((inner*255).astype('u1')).crop((80,80,944,944)).resize((560,560),3);t=np.zeros((R,R),np.float32);t[232:792,232:792]=np.asarray(im,np.float32)/255
    yy,xx=np.mgrid[0:R,0:R];m=np.hypot(xx-512,yy-512)<288;r.a=np.where(m,t,r.a);return r
def water():
    r=Relief(.2)
    for j in range(4):
        for i in range(-1,5):
            x,y=i*256+(j%2)*128,j*256+128;r.add(lambda d:d.arc([x,y-100,x+230,y+110],180,520,fill=255,width=30),.75,5);r.add(lambda d:E(d,x+116,y+8,30),.85,6)
    return r
def numbers():
    r=Relief(.18);frame(r)
    for i in range(4):
        for j in range(5):
            v=j*4+i;x,y=150+i*190,120+j*165+10
            if v==0: r.add(lambda d:E(d,x+70,y+60,64,36),.8,5);[r.add(lambda d:d.line([(x+70,y+88),(x+70+q*40,y+34)],fill=255,width=6),.45,2,'set') for q in(-1,0,1)];continue
            b,o=divmod(v,5);yy=y+118
            for k in range(b): r.add(lambda d:rr(d,x,yy-22,x+140,yy,8),.9,3);yy-=30
            for k in range(o): r.add(lambda d:E(d,x+70+(k-(o-1)/2)*36,yy-12,13),.9,3)
    return r
CELLS=[('sun',sun),('moon',moon),('jaguar',jaguar),('star',star),('glyph_a',lambda:glyphs(1)),('glyph_b',lambda:glyphs(2)),('glyph_c',lambda:glyphs(3,3)),('glyph_d',lambda:glyphs(5,2)),
 ('skyband',skyband),('fret',fret),('lattice',lattice),('tree',tree),('wheel13',lambda:wheel(13,1,star)),('wheel20',lambda:wheel(20,7,sun)),('water',water),('numbers',numbers)]
IDX={n:i for i,(n,_) in enumerate(CELLS)}
if __name__=='__main__':
    from multiprocessing import Pool
    out,tex=sys.argv[1],sys.argv[2];os.makedirs(out,exist_ok=True)
    from scipy import ndimage as nd
    def one(i): return CELLS[i][1]().a
    with Pool(4) as p: H=p.map(one,range(16),chunksize=1)
    Q=512;A=np.zeros((4*Q,4*Q),np.float32)
    for i,h in enumerate(H):
        np.save(f'{out}/h_{CELLS[i][0]}.npy',h[::4,::4]);im=np.asarray(Image.fromarray(h).resize((Q,Q),Image.BOX));r,c=divmod(i,4);A[r*Q:(r+1)*Q,c*Q:(c+1)*Q]=im
    base=np.asarray(Image.open(tex+'/white_sandstone_bricks/Diffuse_2k.jpg').convert('L').resize((2048,2048)),np.float32)/255
    grain=base-nd.gaussian_filter(base,24,mode='wrap');A2=np.clip(A+grain*.14+(nd.gaussian_filter(np.random.default_rng(1).random(A.shape),2)-.5)*.10,0,1)
    gy,gx=np.gradient(A2*22);N=np.stack([-gx,gy,np.ones_like(gx)],-1);N/=np.linalg.norm(N,axis=-1,keepdims=True)
    cav=np.clip((nd.gaussian_filter(A,14)-A)*2.2+.1,0,1);edge=np.clip((A-nd.gaussian_filter(A,5))*3,0,1);ao=np.clip(1-cav*1.1,.25,1)
    stone=np.array([.76,.71,.61])[None,None]*(.86+grain[...,None]*1.5);blot=np.clip(nd.gaussian_filter(np.random.default_rng(3).random(A.shape),38,mode='wrap')*26-12.6,0,1)
    red=np.array([.47,.20,.14]);col=stone*(ao[...,None]*.75+.25)+edge[...,None]*.12
    p=(cav*2.4).clip(0,1)*blot*.62;col=col*(1-p[...,None])+red*p[...,None]*(.7+base[...,None]*.5)
    g=np.clip(cav*1.6*(1-blot)-.12,0,.5)[...,None];col=col*(1-g)+np.array([.20,.24,.13])*g
    sv=lambda n,a,**k:Image.fromarray((np.clip(a,0,1)*255).astype('u1')).save(f'{out}/{n}',**k)
    sv('carved_color.jpg',col,quality=92);sv('carved_normal.jpg',N*.5+.5,quality=94);sv('carved_arm.jpg',np.stack([ao,np.clip(.92-edge*.25,0,1),np.zeros_like(ao)],-1),quality=90);sv('carved_height.png',A2)
    print('atlas ok')
