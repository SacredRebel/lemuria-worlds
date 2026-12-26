"""The film's visualization shots. Everything a shot needs is here: light, lens, camera path, people, animals, grass.
Points are (x east, y north, z) in metres; A() heights are above sea level on the land, R() points are inside one building's own frame."""
import math,numpy as np
import shots_lib as L
g=L.g
def A(x,y,h): return (x,y,g(x,y)+h)                      # height over the ground
def R(m): return lambda x,y,z=0,ground=False: L.rel(m,x,y,z,ground)
def spline(P,u):
    P=np.array(P,float)
    if len(P)==2: return P[0]+(P[1]-P[0])*u
    Q=np.r_[[2*P[0]-P[1]],P,[2*P[-1]-P[-2]]]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[:,:3],axis=0),axis=1)+.5)]; t=np.interp(u*d[-1],d,np.arange(len(P))); i=min(int(t),len(P)-2); f=t-i; a,b,c,e=Q[i:i+4]
    return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-e)*f*f+(3*b-a-3*c+e)*f**3)
def walkers(f,start,pts):
    for k,act,p,kw in pts: L.being(k,act,p,**kw)
SE='lemuria-signature-estate';OAK='estate-oak-sanctuary';OCT='l63-sg-01-octave-hearth-house';HC='resort-international-healing-center';BATH='l63-wr-01-thermal-bath-house';SND='temple-of-sound';GTH='gathering-sanctuary';WG='water-garden';AG='l63-ag-04-fibonacci-propagation-range';LIB='l63-ce-05-library-rotunda';MJ='drawn-f-majestic-stage-b';CS='central-sanctuary'
VIZ='Architectural visualization';CON='Conceptual cinematic'
S={}
def shot(name,seconds,cls,sun,lens,keys,look=None,cast=None,grass=None,title=''): S[name]=dict(name=name,s=seconds,cls=cls,sun=sun,lens=lens,keys=keys,cast=cast,grass=grass,title=title)
# keys: () -> [(eye,look),...]
shot('01-ridge',7,CON,dict(elev=5,compass=100,ev=-.75,haze=5200,clouds=(.42,.62)),24,lambda:[(A(2700,1500,150),A(4300,2300,20)),(A(3150,1750,115),A(4700,2600,20)),(A(3600,1980,90),A(5000,2900,10))],title='Black Mountain')
shot('02-plan',9,CON,dict(elev=15,compass=120,ev=-1.0,haze=8000,clouds=(.46,.66)),26,lambda:[(A(3560,2350,330),A(3800,2950,0)),(A(4080,2440,300),A(4350,3040,0)),(A(4600,2560,230),A(4900,3130,0)),(A(4900,2700,120),A(5060,3150,5))],title='Proposed masterplan')
def se(): r=R(SE); return [(r(-3,-45.5,2.6),r(1.5,-12,3.4)),(r(-1.2,-40,2.2),r(1.5,-12,3.2)),(r(.6,-34.5,1.9),r(1.6,-12,3))]
shot('03-signature',4.5,VIZ,dict(elev=27,compass=160,ev=-1.65,haze=9000,clouds=(.42,.62)),26,se,cast=lambda:(L.being('f','Walk',[R(SE)(3,-30),R(SE)(1,-10)],phase=.2),L.being('m','Walk',[R(SE)(4.2,-30.6),R(SE)(2.2,-10)],phase=.6)),title='Signature Estate')
def oak(): r=R(OAK); return [(r(30,-34,6),r(0,0,3)),(r(18,-36,5),r(0,0,3)),(r(6,-35,4.2),r(-1,0,3))]
shot('04-oak',3.5,VIZ,dict(elev=20,compass=215,ev=-1.4,haze=11000,clouds=(.42,.62)),26,oak,title='Oak Sanctuary')
def octa(): r=R(OCT); return [(r(-24,-26,3.2),r(0,0,4)),(r(-16,-26,3),r(0,0,4)),(r(-9,-25,2.8),r(0,0,4))]
shot('05-octave',3.5,VIZ,dict(elev=24,compass=212,ev=-1.2,haze=9000,clouds=(.42,.62)),26,octa,cast=lambda:(L.being('a','Idle',[R(OCT)(-6,-15)],yaw=200),L.being('r','Speak',[R(OCT)(-4.9,-14.6)],yaw=120)),grass=lambda:(R(OCT)(-10,-10)[:2],42,46000),title='Octave Hearth House')
def hc(): r=R(HC); return [(r(-7,-46,1.9),r(0,-14,2.6)),(r(-4.6,-41,1.8),r(0,-14,2.4)),(r(-2.6,-36,1.75),r(0,-14,2.2))]
shot('06-healing',4.5,VIZ,dict(elev=12,compass=135,ev=-1.4,haze=8000,clouds=(.42,.62)),28,hc,cast=lambda:(L.being('f','Walk',[R(HC)(.6,-36),R(HC)(0,-20)]),L.being('m','Walk',[R(HC)(1.7,-36.6),R(HC)(1.1,-20)],phase=.45),L.being('a','Walk',[R(HC)(-9,-27),R(HC)(4,-26.4)],phase=.3),L.being('r','Wave',[R(HC)(2.2,-25)],yaw=20)),grass=lambda:(R(HC)(-3,-30)[:2],48,60000),title='International Healing Center')
def bath(): r=R(BATH); return [(r(20,-26,3.4),r(1,0,2.2)),(r(13,-25.5,2.8),r(1,0,2.2)),(r(7,-24,2.4),r(1,0,2.2))]
shot('07-bath',3.5,VIZ,dict(elev=9,compass=228,ev=-1.1,haze=8000,clouds=(.42,.62)),25,bath,cast=lambda:(L.being('f','Meditation',[R(BATH)(-2,-12.5)],yaw=20),),grass=lambda:(R(BATH)(4,-10)[:2],42,46000),title='Thermal Bath House')
shot('08-sound',4.5,VIZ,dict(elev=16,compass=165,ev=3.3,haze=12000),19,lambda:[(R(SND)(0,-9.6,1.9),R(SND)(0,3,3.4)),(R(SND)(1.1,-4.6,1.9),R(SND)(0,3,4.6)),(R(SND)(2.6,-2,1.9),R(SND)(-.8,3,4.8))],title='Temple of Sound')
shot('09-gathering',4,VIZ,dict(elev=14,compass=170,ev=2.4,haze=12000),19,lambda:[(R(GTH)(0,-11.5,1.95),R(GTH)(0,3,2.6)),(R(GTH)(1.2,-8.5,1.95),R(GTH)(0,4,3.2)),(R(GTH)(2.4,-5.6,1.95),R(GTH)(-1,4,3.6))],title='Gathering Sanctuary')
shot('10-water',4,VIZ,dict(elev=11,compass=225,ev=-1.15,haze=8000,clouds=(.42,.62)),21,lambda:[(R(WG)(-17,-15,4.6),R(WG)(0,0,1.2)),(R(WG)(-13,-14.5,3),R(WG)(0,0,1.3)),(R(WG)(-9,-13.5,2.1),R(WG)(1,1,1.4))],cast=lambda:(L.being('f','Walk',[R(WG)(-13.2,0),R(WG)(-10,9)],z=R(WG)(0,0,.12)[2]),),title='Water Garden')
def ag(): r=R(AG); return [(r(-30,-30,2.3),r(-2,0,2.4)),(r(-25,-30,2.2),r(0,0,2.4)),(r(-20,-29.5,2.1),r(2,0,2.4))]
shot('11-farm',4,VIZ,dict(elev=11,compass=125,ev=-1.2,haze=7000,clouds=(.42,.62)),28,ag,cast=lambda:(L.being('horse','Walk',[R(AG)(-20,-14),R(AG)(-2,-15)]),L.being('goat','Eating',[R(AG)(-15,-21)],yaw=60),L.being('goat','Eating',[R(AG)(-12.6,-20)],yaw=200,phase=.5),L.being('cow','Idle',[R(AG)(-8,-19)],yaw=100),L.being('f','Walk',[R(AG)(-21,-15.6),R(AG)(-3,-16.6)],phase=.2),L.being('m','Walk',[R(AG)(-6,-12),R(AG)(-16,-12.4)],phase=.7)),grass=lambda:(R(AG)(-12,-16)[:2],44,50000),title='Regenerative agriculture')
def lib(): r=R(LIB); return [(r(14,-32,2.2,True),r(0,-6,4)),(r(8,-30.5,2.1,True),r(0,-6,3.8)),(r(3,-28.5,2,True),r(0,-6,3.6))]
def libcast():
    r=R(LIB); b=L.being
    for i,(k,a,x,y,yw) in enumerate([('f','Speak',-4,-19,-70),('m','Listen',-2.7,-18.7,80),('a','Idle',-3.4,-17.6,180),('r','Gesture',5.6,-18,30),('f','Listen',6.7,-17.4,-60)]): b(k,a,[r(x,y)],yaw=yw+math.degrees(L.P[LIB]['yaw']),phase=i*.17)
    b('m','Walk',[r(10,-22),r(-6,-23)],phase=.1); b('a','Walk',[r(-12,-16),r(2,-14)],phase=.5); b('f','Walk',[r(11.2,-22.9),r(-5,-23.9)],phase=.6)
shot('12-community',4.5,CON,dict(elev=3.2,compass=222,ev=-0.35,haze=8000,clouds=(.42,.62)),28,lib,cast=libcast,grass=lambda:(R(LIB)(4,-16)[:2],44,50000),title='Library Rotunda and community life')
def mj(): r=R(MJ); return [(r(42,-38,3.2,True),r(8,-10,7)),(r(36,-40,2.6,True),r(8,-10,7)),(r(30,-41,2.1,True),r(8,-10,7))]
shot('13-majestic',3,VIZ,dict(elev=7,compass=240,ev=-1.05,haze=7000,clouds=(.42,.62)),26,mj,cast=lambda:(L.being('m','Walk',[R(MJ)(24,-32),R(MJ)(14,-26)]),L.being('f','Gesture',[R(MJ)(20,-30)],yaw=30),L.being('r','Listen',[R(MJ)(21.2,-29.2)],yaw=250),L.being('a','Walk',[R(MJ)(29,-31),R(MJ)(17,-24)],phase=.3),L.being('m','Walk',[R(MJ)(30.2,-31.6),R(MJ)(18.2,-24.6)],phase=.8)),grass=lambda:(R(MJ)(24,-34)[:2],44,46000),title='Majestic Studios sound stage')
shot('14-sunset',6,CON,dict(elev=3.6,compass=240,ev=-.6,haze=4600,clouds=(.40,.60),glow=(1.,.55,.28)),26,lambda:[(A(5150,2820,60),A(4300,2900,60)),(A(5350,2700,150),A(4200,2850,70)),(A(5600,2560,260),A(3900,2800,80))],title='')
