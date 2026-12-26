"""Version 2 shots. People are placed from the lens: at(distance ahead, metres to the right)."""
import math,numpy as np,shots_lib as L,real as V
from shots import A,R,spline,SE,OAK,OCT,HC,BATH,SND,GTH,WG,AG,LIB,MJ,VIZ,CON
S={}
def shot(n,secs,cls,sky,lens,keys,cast=None,meadow=None,title='',step=1): S[n]=dict(name=n,s=secs,cls=cls,sky=sky,lens=lens,keys=keys,cast=cast,meadow=meadow,title=title,step=step)
class Lens:
    def __init__(s,eye,look): s.e=np.array(eye[:2]); d=np.array(look[:2])-s.e; s.d=d/np.linalg.norm(d); s.r=np.array([s.d[1],-s.d[0]]); s.h=math.degrees(math.atan2(s.d[1],s.d[0]))
    def at(s,f,r): return tuple(s.e+s.d*f+s.r*r)
    def turn(s,deg): return s.h+180-deg      # 0: facing the lens; positive: turned to the lens's right
DAY=dict(name='kloofendal_48d_partly_cloudy_puresky',ev=.45,sun=1.,haze=11000,air=(.45,.55,.7),glow=(1.,.95,.85))
GOLD=dict(name='evening_road_01_puresky',ev=.55,sun=17,haze=8000)
EVE=dict(name='belfast_sunset_puresky',ev=.75,sun=6,haze=6000,air=(.55,.5,.6),glow=(1.,.68,.42))
def sky(b,compass=None,**k): return {**b,'compass':compass,**k}
def couple(l,a,b,p,q,off=.95,ph=(0,.45),acts=('walk_neutral_01','walk_neutral_01')):
    """Two people side by side along p -> ... -> q (lens points); the second keeps off metres to one side."""
    P=np.array([l.at(*x) for x in [p,q]]); d=P[1]-P[0]; n=np.array([-d[1],d[0]])/np.linalg.norm(d)*off; V.person(a,acts[0],P,phase=ph[0]); V.person(b,acts[1],P+n,phase=ph[1]); return [P,P+n]
def talk(l,f,r,a,b,gap=1.05,axis=70,acts=('gestic_talk_neutral_01','gestic_listen_neutral_01'),ph=(0,.3)):
    c=np.array(l.at(f,r)); t=math.radians(l.h+axis); v=np.array([math.cos(t),math.sin(t)])*gap/2; V.person(a,acts[0],[c-v],yaw=l.h+axis,phase=ph[0]); V.person(b,acts[1],[c+v],yaw=l.h+axis+180,phase=ph[1]); return []
# ----- Healing center: a couple crosses toward the open door, two friends talk
def hk(): r=R(HC); return [(r(-4,-37,1.62,True),r(1.5,-14,1.9)),(r(-2.6,-34.6,1.6,True),r(1.5,-14,1.9))]
def hc(l): p=couple(l,'Female_Adult_05','Male_Adult_07',(6.2,-3.6),(10.5,2.2)); talk(l,8.2,3.3,'Male_Adult_10','Female_Adult_17'); return p
shot('healing',6*16/24,VIZ,sky(GOLD,150),32,hk,hc,dict(),title='International Healing Center')
# ----- Signature Estate: up the forecourt, through the open gate (never at the wall)
def sk(): r=R(SE); return [(r(-3.4,-35,1.75),r(.4,-14,3.1)),(r(-1.7,-31.5,1.7),r(.2,-14,2.6))]
def sc_(l):
    r=R(SE); z=r(0,-22)[2]; V.person('Female_Adult_01','walk_neutral_02',[r(.35,-28.4),r(0,-25),r(0,-8)],z=z); V.person('Male_Adult_03','walk_neutral_01',[r(-.35,-30.2),r(0,-26),r(0,-8)],phase=.4,z=z); V.border(SE,[(-12.2,-24.4,-2.3,-24.4),(2.3,-24.4,8.2,-24.4)]); return []
shot('signature',6*16/24,VIZ,sky(DAY,205,ev=.05),30,sk,sc_,None,title='Signature Estate')
def ok(): r=R(OAK); return [(r(8.6,-28.2,1.95),r(-2.6,-6,2.7)),(r(5.6,-27.9,1.9),r(-2.6,-6,2.7))]
def oc(l):
    r=R(OAK); V.clear_glass(); P=[r(3.6,-21.9)[:2],r(-1.,-20.4)[:2]]; Q=[r(3.9,-20.95)[:2],r(-.7,-19.45)[:2]]
    V.person('Female_Adult_17','walk_neutral_01',P); V.person('Male_Adult_02','walk_neutral_01',Q,phase=.45); e=ok(); V.garden(OAK,e[0][0],e[0][1]); return []
shot('oak',5*16/24,VIZ,sky(DAY,behind=40),25,ok,oc,None,title='Oak Sanctuary')
def vk(): r=R(OCT); return [(r(-18,-22,1.7,True),r(-1,0,2.8)),(r(-14,-22.5,1.65,True),r(-1,0,2.8))]
def vc(l): return talk(l,9,2.4,'Female_Adult_11','Male_Adult_14')+couple(l,'Male_Adult_05','Female_Adult_08',(8.,-4.6),(12.5,-.6))
shot('octave',5*16/24,VIZ,sky(DAY,behind=-55),28,vk,vc,dict(),title='Octave Hearth House')
def bk(): r=R(BATH); return [(r(14,-22,1.75,True),r(1,-1,1.9)),(r(10,-22,1.7,True),r(1,-1,1.9))]
shot('bath',5*16/24,VIZ,sky(GOLD,behind=60),27,bk,lambda l:V.clear_glass() or couple(l,'Female_Adult_15','Female_Adult_01',(7.5,3.4),(11,5.6)),dict(),title='Thermal Bath House')
shot('sound',6*16/24,VIZ,sky(DAY,165,ev=2.75),19,lambda:[(R(SND)(0,-9.2,1.7),R(SND)(0,3,3.)),(R(SND)(.8,-7.4,1.9),R(SND)(0,2,2.5))],lambda l:V.dig(SND,11,2.5) or V.lamps([R(SND)(x,y,z) for x,y,z in((0,0,5.),(-5,0,2.6),(5,0,2.6),(0,-6,3.))],110),None,title='Temple of Sound',step=2)
shot('gathering',6*16/24,VIZ,sky(DAY,170,ev=2.2),20,lambda:[(R(GTH)(0,-11,1.75),R(GTH)(0,3,2.4)),(R(GTH)(.9,-8.6,1.75),R(GTH)(0,4,2.9))],lambda l:V.lamps([R(GTH)(x,y,z) for x,y,z in((0,-7,4.),(0,1,4.5),(-4,-3,2.4),(4,-3,2.4))],110),None,title='Gathering Sanctuary',step=2)
shot('water',6*16/24,VIZ,sky(GOLD,225,lens=.75),22,lambda:[(R(WG)(-15,-14.6,3.2),R(WG)(0,0,1.2)),(R(WG)(-10.5,-13.8,2.2),R(WG)(.6,.6,1.3))],lambda l:V.no_stand_ins(WG) or V.beds(WG,75000),None,title='Water Garden',step=2)
def fk(): r=R(AG); return [(r(12,-30,1.9,True),r(0,-2,2.6)),(r(7,-30,1.9,True),r(0,-2,2.7))]
def fc(l): V.crops(AG); V.clear_glass(); return couple(l,'Male_Adult_05','Female_Adult_11',(7.,3.6),(11.5,-.4))+talk(l,11.5,4.6,'Male_Adult_18','Female_Adult_08',acts=('gestic_talk_relaxed_01','gestic_listen_neutral_02'))
shot('farm',6*16/24,VIZ,sky(DAY,behind=50),30,fk,fc,dict(),title='Regenerative farm')
def lk(): r=R(LIB); return [(r(9,-29,1.8,True),r(0,-6,2.7)),(r(5,-28,1.75,True),r(0,-6,2.7))]
def lc(l):
    p=couple(l,'Female_Adult_08','Male_Adult_03',(5.4,-3.4),(9.6,1.2)); talk(l,8.6,3.6,'Male_Adult_07','Female_Adult_05'); talk(l,11.5,-3.4,'Female_Adult_17','Male_Adult_14',axis=40,acts=('gestic_talk_neutral_02','gestic_listen_relaxed_01')); p+=couple(l,'Male_Adult_18','Female_Adult_15',(14,4.8),(14.4,-1.4)); return p
shot('community',6*16/24,CON,sky(EVE,behind=70,lens=.6,sun=12),30,lk,lc,dict(),title='Library Rotunda')
def mk(): r=R(MJ); return [(r(37,-24,1.75,True),r(13,-10,4.6)),(r(33.5,-26,1.7,True),r(13,-10,4.4))]
def mc(l): return couple(l,'Male_Adult_10','Female_Adult_01',(8,-3.8),(13,.4))+talk(l,10,3.8,'Male_Adult_02','Female_Adult_11')
shot('majestic',4*16/24,VIZ,sky(EVE,behind=-60,lens=.6,sun=14),27,mk,mc,dict(),title='Majestic Studios')
shot('ridge',10*16/24,CON,sky(GOLD,20,ev=.6,haze=7500,lens=.5),24,lambda:[(A(2700,1500,150),A(4300,2300,20)),(A(3150,1750,115),A(4700,2600,20)),(A(3600,1980,90),A(5000,2900,10))],title='Black Mountain',step=2)
shot('plan',13*16/24,CON,sky(DAY,130,haze=17000,sun=1.5,ev=.25),26,lambda:[(A(3560,2350,330),A(3800,2950,0)),(A(4080,2440,300),A(4350,3040,0)),(A(4600,2560,230),A(4900,3130,0)),(A(4900,2700,120),A(5060,3150,5))],title='The proposed masterplan',step=2)
shot('sunset',9*16/24,CON,sky(EVE,240,ev=.45,sun=16,haze=6500,lens=.32,glow=(1.,.6,.32),air=(.5,.42,.5)),26,lambda:[(A(5150,2820,60),A(4300,2900,60)),(A(5350,2700,150),A(4200,2850,70)),(A(5600,2560,260),A(3900,2800,80))],step=2)
