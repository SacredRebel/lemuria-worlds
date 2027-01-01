"""The eighteen places. Local axes: front is -y, right is +x. Every puzzle object gets an anchor here, so the game never
guesses a position. Building types follow lowland Maya practice (see docs/RESEARCH.md); no real building is copied."""
import math
from kit import Kit
from worldplan import Z,CENOTE,SHAFTS
def kit(z,d,yaw=None,seed=1): x,n,h,_,y=Z[z];return Kit(x,n,h,y if yaw is None else yaw,d,seed)

def gateway(d):
    k=kit('gateway',d)
    k.paved(-14,14,-13,13,.04)
    for s in(-1,1):
        a,b=sorted((s*3.2,s*11.5));c=(a+b)/2
        k.loft([(a,-3.4),(b,-3.4),(b,3.4),(a,3.4)],[(-.45,0),(-.45,.55),(-.25,.6),(0,1.1),(.12,5.6)],'ashlar',None)
        k.loft([(a,-3.4),(b,-3.4),(b,3.4),(a,3.4)],[(-.15,5.6),(-.2,5.95),(0,6),(.25,10.2),(-.1,10.25),(-.15,10.8),(-.15,10.8)],'red' if 0 else 'ashlar','stucco')
        k.relief('jaguar' if s<0 else 'sun',(c,-3.25,3.3),4.4,4.2,.5);k.relief('star',(c,3.25,3.3),4.2,4.2,.4,'b')
        for i in range(3): e=a+.35+i*2.55;k.carved(('fret','lattice','fret')[i],(e,-3.42,6.3),(e+2.45,-3.42,6.3),(e+2.45,-3.24,9.9),(e,-3.24,9.9));k.carved('lattice',(e+2.45,3.42,6.3),(e,3.42,6.3),(e,3.24,9.9),(e+2.45,3.24,9.9))
        w0,w1=sorted((s*11.5,s*25));k.loft([(w0,-1.4),(w1,-1.4),(w1,1.4),(w0,1.4)],[(-.3,0),(-.3,.5),(0,.55),(.1,3.6),(-.15,3.65),(-.15,4.1)],'rubble','stucco')
        for i in range(5):
            e=w0+1.1+i*2.4;k.carved(('glyph_d','tree','glyph_c','moon','glyph_d')[i],(e,-1.36,1.2),(e+2,-1.36,1.2),(e+2,-1.33,3.2),(e,-1.33,3.2))
        k.brazier(s*5.6,-6.2,.04,1.3,False)
    # corbel arch: courses stepping in from the spring to one capstone
    n=9
    for i in range(n):
        o0=3.2*(1-i/n)+.35;o1=3.2*(1-(i+1)/n)+.35;za=5.6+i*.5;zb=za+.5
        for s in(-1,1):
            a,b=sorted((s*o1,s*3.25));k.box(a,b,-3.0,3.0,za,zb,'ashlar','fbd'+('l' if s>0 else 'r'),False)
    k.box(-3.2,3.2,-3.0,3.0,10.1,10.8,'ashlar','fbtd',False);k.cbox(-3.2,3.2,-3,3,8.4,10.8)
    for i in range(3): k.box(-8.5+i*1.0,8.5-i*1.0,-1.6+i*.2,1.6-i*.2,10.8+i*1.35,10.8+i*1.35+1.2,'stucco','fblrt',False);k.box(-8.7+i,8.7-i,-1.75+i*.2,1.75-i*.2,12+i*1.35,12.15+i*1.35,'ashlar','fblrtd',False)
    for i in range(7): k.carved(('star','tree','moon','sun','moon','tree','star')[i],(-7.6+i*2.2,-1.66,10.95),(-5.6+i*2.2,-1.66,10.95),(-5.6+i*2.2,-1.66,11.95),(-7.6+i*2.2,-1.66,11.95))
    k.relief('star',(0,-1.4,13.0),2.6,2.4,.3)
    for i,(x,y,c,t) in enumerate(((-9,-10,'glyph_a','tree'),(9,-10,'glyph_b','star'),(-8,8.5,'numbers','sun'))): k.stela(x,y,.04,3.6,1.5,c,t);k.anchor(f'gate.stela{i+1}',(x,y-1.35,.04) if y<0 else (x,y-1.35,.04),180)
    k.anchor('gate.fireL',(-5.6,-7.2,.04));k.anchor('gate.fireR',(5.6,-7.2,.04));k.anchor('gate.door',(0,.8,0));k.anchor('npc.heron',(-4,-12,.04),0);k.anchor('art.gate',(12.4,-6,.04));k.lamp((0,-1,4.6),'fire',14)
    k.box(11.9,12.9,-6.9,-6.1,0,.8);return k

def bridge(d):
    k=kit('bridge',d,180);z=.32                             # deck runs along y; the middle span is a separate moving stone
    for s in(-1,1):
        y0,y1=sorted((s*2.6,s*21));k.box(-3.6,3.6,y0,y1,z-.55,z,'ashlar','lrfbd',True,'pave');k.quad((-3.6,y0,z),(3.6,y0,z),(3.6,y1,z),(-3.6,y1,z),'pave')
        for e in(-1,1): a,b=sorted((e*3.6,e*4.15));k.box(a,b,y0,y1,z-.55,z+.85,'ashlar');k.box(a-.08,b+.08,y0,y1,z+.85,z+1.0,'ashlar','fblrtd',False)
        for p in(4.2,13):                                       # piers with corbelled haunches
            c=s*p
            k.loft([(-3.7,c-1.3),(3.7,c-1.3),(3.7,c+1.3),(-3.7,c+1.3)],[(0,-8),(.15,-2.6)],'rubble',None)
            for i in range(5): o=1.3+i*.62;k.box(-3.6,3.6,c-o,c+o,-2.6+i*.42,-2.6+(i+1)*.42,'ashlar','fblrd',False)
        k.box(-3.6,3.6,*sorted((s*17,s*21.5)),-8,z-.5,'rubble')
        for e in(-1,1): k.loft(k.notched(1.0,1.0,0,e*4.9,s*19.5),[(0,-2),(.05,1.6),(-.12,1.65),(-.12,1.95)],'ashlar','stucco');k.jar(e*4.9,s*19.5,1.95,.3) 
    k.anchor('bridge.leverL',(-2.6,-6.2,z));k.anchor('bridge.leverR',(2.6,-6.2,z));k.anchor('bridge.span',(0,0,z));k.lamp((-4.9,-19.5,3),'fire',14);k.lamp((4.9,19.5,3),'fire',14);return k

def market(d):
    k=kit('market',d,180);r=k.rnd
    k.loft(k.notched(33,25,0),[(-.15,-.5),(0,.12)],'ashlar','sacbe')
    P=[(-26,-17),(-15,-18),(-4,-18),(14,-18),(25,-17),(-27,15),(-15,18),(-4,18),(8,18),(20,17),(28,0)]
    for i,(x,y) in enumerate(P):
        w,e=(7.5,5) if abs(y)>10 else (5,8);k.loft([(x-w/2-.6,y-e/2-.6),(x+w/2+.6,y-e/2-.6),(x+w/2+.6,y+e/2+.6),(x-w/2-.6,y+e/2+.6)],[(0,.1),(.06,.42)],'rubble','stucco');k.thatch(x,y,w,e,.42,2.7,.9)
        f=1 if y<0 else -1
        k.box(x-w/2+.6,x+w/2-.6,y+f*e*.18-.5,y+f*e*.18+.5,.42,1.15,'wood')
        for q in range(7):
            xx=x-w/2+1+q*(w-2)/6;yy=y+f*e*.18
            (k.bowl if q%2 else k.jar)(xx,yy,1.15,.2+.05*(q%3))
        for q in range(4): k.jar(x-w/2+.9+q*.9,y-f*e*.3,.42,.32+.06*(q%2))
    k.loft(k.circle(7.2,28),[(0,.1),(.05,.5),(-.1,.52),(-.1,.72)],'ashlar','pave')    # the counting floor
    for a in(0,180,90,270): q=Kit(*k.w((0,0,0)),180+a,d);q.stairs(-1.5,1.5,-8.6,-7.0,.1,.72,'ashlar',0);k.__dict__.setdefault('kids',[]).append(q)
    for i,(x,c) in enumerate(((-3.9,'numbers'),(-1.3,'numbers'),(1.5,'numbers'),(3.9,'numbers'))): k.anchor(f'market.count{i+1}',(x,.6,.72))
    k.stela(0,4.6,.72,3.2,2.6,'numbers','numbers')
    k.anchor('npc.tally',(-6.6,-9.5,.12),0);k.anchor('market.stela',(0,2.9,.72),180);k.anchor('art.market',(20,8,.12));k.box(19.5,20.5,8.6,9.4,.1,.9)
    for x,y in((-9,-7),(9,-7),(9,9),(-9,9)): k.brazier(x,y,.12,1.2)
    return k

def royal(d):
    k=kit('royal',d);H=3.0
    k.terrace(k.notched(36,40,3,0,2),0,H/2,'rubble');k.terrace(k.notched(35,39,3,0,2),H/2,H/2,'ashlar','stucco')
    k.stairs(-9,9,-44.2,-38.2,0,H);[k.relief(c,(x,-38.1,1.5),2.6,2.5,.35) for x,c in((-14,'jaguar'),(14,'jaguar'),(-22,'moon'),(22,'sun'))]
    k.stairs(6,-6,0,0,0,0) if 0 else None
    # north side stair (local +x)
    q=Kit(*k.w((36.2,22,0)),0,d);q.stairs(-4,4,-5.6,.4,0,H);k.kids=[q]
    k.house(-22,-22,20,8,H,rooms=3,front='red',frieze=['glyph_d','lattice']);k.house(22,-22,20,8,H,rooms=3,front='red',frieze=['glyph_d','lattice'])
    k.house(-26,8,9,34,H,rooms=1,doors=[0],back=[0],sides=[('r',0)],front='stucco',frieze='fret');k.house(25,2,9,20,H,rooms=1,doors=[0],back=[0],sides=[('l',0)],front='stucco',frieze='fret')
    # the council house on its own terrace
    k.terrace(k.notched(20,8.5,1,0,30.5),H,2.2,'ashlar','stucco');k.stairs(-6,6,18.0,22.4,H,H+2.2)
    k.house(0,31,36,14,H+2.2,wall=3.0,rise=2.5,rooms=5,rows=2,front='red',frieze=['star','lattice','tree','lattice'],comb=5)
    k.box(-1.6,1.6,34.6,36.2,H+2.2,H+3.1,'ashlar');k.carved('jaguar',(-1.4,34.58,H+2.25),(1.4,34.58,H+2.25),(1.4,34.58,H+3.05),(-1.4,34.58,H+3.05))
    # square watch tower with a walkable stair
    tx,ty=0,2;k.terrace(k.notched(6,6,1,tx,ty),H,1.4,'ashlar','pave');k.stairs(tx-2,tx+2,ty-8.8,ty-5.7,H,H+1.4);z=H+1.4
    for f in range(3):
        a=4.4-f*.35;hh=4.0
        k.wallx(tx-a,tx+a,ty-a,ty-a+.8,z,z+hh,[(tx,1.7)],'stucco');k.wallx(tx-a,tx+a,ty+a-.8,ty+a,z,z+hh,[(tx,1.7)] if f else [],'stucco');k.wally(tx-a,tx-a+.8,ty-a+.8,ty+a-.8,z,z+hh,[(ty,1.7)] if f else [],'stucco');k.wally(tx+a-.8,tx+a,ty-a+.8,ty+a-.8,z,z+hh,[(ty,1.7)] if f else [],'stucco')
        zz=z+hh;k.box(tx-a-.35,tx+a+.35,ty-a-.35,ty+a+.35,zz-.35,zz,'ashlar','fblrd',False)
        if f<2:
            i=a-.8;s=1 if f==0 else -1                      # stair along one side, floor on the other
            k.stairs(tx+s*i-(1.5 if s>0 else 0),tx+s*i+(0 if s>0 else 1.5),ty-i*.95*s*1,ty+i*.95*s,z,zz,'ashlar',0,True) if 1 else None
            xa,xb=(tx-a,tx+i-1.5) if s>0 else (tx-i+1.5,tx+a);k.box(xa,xb,ty-a,ty+a,zz-.3,zz,'pave','td');xc,xd=(tx+i-1.5,tx+a) if s>0 else (tx-a,tx-i+1.5)
            ya,yb=(ty+i*.95-.02,ty+a) if s>0 else (ty-a,ty-i*.95+.02);k.box(xc,xd,ya,yb,zz-.3,zz,'pave','td')
        else:
            k.loft(k.notched(a+.3,a+.3,0,tx,ty),[(0,zz),(-.1,zz+.3),(1.2,zz+2.0),(1.0,zz+2.05),(1.0,zz+2.3),(3.0,zz+3.6)],'ashlar','stucco',True)
        for e in range(4): k.lamp((tx,ty,z+2.4),'fire',9) if e==0 else None
        z=zz
    for x,y in((-9,-30),(9,-30),(-12,14),(12,14)): k.brazier(x,y,H,1.3)
    for i,x in enumerate((-13,-8,8,13)): k.stela(x,-12,H,3.2,1.3,('glyph_a','glyph_b','glyph_c','glyph_a')[i],('sun','moon','star','tree')[i])
    k.anchor('art.royal',(0,34.2,H+2.2));k.anchor('art.tower',(tx-1.6,ty+1.2,H+1.4));k.anchor('npc.lineage',(3.5,-34,H),0);return k

def calendar(d):
    k=kit('calendar',d,180);z=1.0
    k.loft(k.circle(23,48),[(0,-.2),(.05,.35),(.5,.36),(.5,.7),(1,.7),(1,1.0)],'ashlar','pave')
    for a in range(4): q=Kit(*k.w((0,0,0)),a*90,d);q.stairs(-5,5,-24.8,-22,0,1,'ashlar',.9);k.__dict__.setdefault('kids',[]).append(q)
    for i in range(20):                                               # twenty day posts
        a=math.radians(9+i*18);x,y=math.sin(a)*20,-math.cos(a)*20;q=Kit(*k.w((x*1,y,z)),180-math.degrees(a)+180,d,i);q.stela(0,0,0,2.7,1.0,('glyph_d','glyph_c')[i%2],('star','moon','tree','sun')[i%4]);k.kids.append(q)
    k.loft(k.circle(4.5,40,-5.0,0),[(0,z),(0,z+.16)],'ashlar',None);k.loft(k.circle(6.75,48,6.3,0),[(0,z),(0,z+.16)],'ashlar',None)
    k.anchor('cal.wheel13',(-5.0,0,z+.16),r=4.3);k.anchor('cal.wheel20',(6.3,0,z+.16),r=6.55)
    for i,x in enumerate((-4,0,4)): k.anchor(f'cal.lever{i+1}',(x,-12.5,z))
    k.anchor('cal.goal',(0,11.5,z),180);k.stela(0,13,z,3.4,1.8,'numbers','sun');k.anchor('art.calendar',(-14.5,7,z))
    k.box(-15,-14,7.6,8.4,z,z+.8)
    for x,y in((-11,-11),(11,-11),(-11,12),(11,12)): k.brazier(x,y,z,1.2)
    return k

def portal(d):
    k=kit('portal',d,180);k.quad((-29,-29,.05),(29,-29,.05),(29,29,.05),(-29,29,.05),'pave',S=4)
    k.loft(k.circle(13,40),[(0,0),(.1,.5),(-.05,.52),(-.05,.6),(1.2,.6),(1.3,1.1),(1.15,1.12),(1.15,1.2),(2.4,1.2),(2.5,1.7),(2.35,1.72),(2.35,1.8)],'ashlar','pave')
    for s in(1,-1): k.stairs(-3.4,3.4,s*-15.8,s*-10.5,0,1.8,'ashlar',.8)
    for s in(-1,1): k.loft(k.notched(1.5,1.5,.3,s*7.0,0),[(0,1.8),(.1,2.6),(-.15,2.62),(-.15,3.0),(.2,3.05),(.35,5.4),(-.1,5.45),(-.1,5.9)],'ashlar','stucco');k.relief('star',(s*7.0,-1.25,4.2),1.9,1.9,.25);k.relief('star',(s*7.0,1.25,4.2),1.9,1.9,.25,'b')
    k.anchor('portal.ring',(0,0,1.8),r=5.2);k.anchor('portal.arrive',(0,-7.5,1.8));k.anchor('portal.gate',(0,-2.0,1.8))
    for i in range(4):
        for s in(-1,1): k.stela(s*(21-0*i),-21+i*14,.05,3.7,1.5,('glyph_a','glyph_c','glyph_b','glyph_d')[i],('tree','star','sun','moon')[i])
    for x in(-17,17):
        for y in(-17,17): k.brazier(x,y,.05,1.5)
    k.anchor('art.portal',(17.5,0,.05));k.box(18.4,19.2,-.5,.5,0,.8);return k

def pyramid(d):
    k=kit('pyramid',d);n,H,B=9,3.8,45.0;st=3.6;z=0
    for i in range(n):
        a=B-i*st;k.terrace(k.notched(a,a,4.5),z,H,'ashlar' if i%3 else 'ashlar','stucco',.5);z+=H
    top=B-(n-1)*st-.4
    k.stairs(-8,8,-54.6,-16.35,0,z,'ashlar',2.0);k.stairs(-4.5,4.5,54.6,16.35,0,z,'ashlar',1.4)
    for i in range(0,8,2):                                          # great masks beside the stair
        a=B-i*st
        for s in(-1,1): k.relief(('jaguar','sun','moon','star')[i//2],(s*14.2,-a+.28,i*H+H*.5),5.2,3.4,1.0)
        for s in(-1,1):
            for x in(22,29): 
                if x+2<a-5: k.carved(('fret','glyph_d')[i//2%2],(s*x-1.6,-a-.02+.25,i*H+1.75),(s*x+1.6,-a-.02+.25,i*H+1.75),(s*x+1.6,-a+.1,i*H+3.3),(s*x-1.6,-a+.1,i*H+3.3))
    k.terrace(k.notched(11.5,8.2,1.2,0,2.6),z,1.6,'ashlar','pave',.25);k.stairs(-4,4,-8.4,-5.5,z,z+1.6,'ashlar',.9);z+=1.6
    k.house(0,3.6,20,11,z,wall=3.4,rise=2.8,rooms=3,rows=2,front='red',frieze=['sun','star','moon','star'],comb=9,dw=2.2)
    for s in(-1,1): k.brazier(s*6,-3.6,z,1.4);k.anchor('summit.disc'+('L' if s<0 else 'R'),(s*3.1,-3.6,z))
    k.anchor('summit.altar',(0,1.4,z));k.anchor('npc.ninth',(-9.6,-9.4,z-1.6),0);k.anchor('art.summit',(7,7.1,z));k.anchor('pyramid.foot',(0,-57,0))
    for s in(-1,1): k.stela(s*13,-52,0,4.6,1.9,'glyph_a','sun' if s<0 else 'moon');k.brazier(s*10.8,-55.5,0,1.7)
    return k

def sun(d):
    k=kit('sun',d);z=0;B=21
    for i in range(4): k.terrace(k.notched(B-i*2.6,B-i*2.6,2.4),z,2.7,'ashlar','stucco',.4);z+=2.7
    t=B-3*2.6;k.stairs(-5,5,-23.8,-t+.2+.0,0,z,'ashlar',1.5) if 0 else k.stairs(-5,5,-t-13.0,-t+.3,0,z,'ashlar',1.5)
    for s in(-1,1): k.relief('sun',(s*10,-B+.3,1.4),2.7,2.6,.7);k.relief('sun',(s*9.6,-B+2.6+.3,4.05),2.6,2.4,.6)
    k.house(0,3.0,19,13,z,wall=3.2,rise=2.6,rooms=3,rows=2,front='red',frieze=['sun','fret'],comb=5,dw=2.0)
    k.relief('sun',(0,8.45,z+1.85),2.7,2.7,.35);k.anchor('sun.disc',(0,7.4,z+1.85))
    k.anchor('sun.mirror1',(-9.0,-t+1.6,z));k.anchor('sun.mirror2',(8.6,-t+1.6,z));k.anchor('sun.mirror3',(0,-6.0,z));k.anchor('art.sun',(-6.3,7.0,z));return k

def moon(d):
    k=kit('moon',d);z=0
    for i in range(4): k.loft(k.circle(21-i*2.6,40),[(0,z),(0,z+.3),(.25,z+.3),(.55,z+1.2),(.2,z+1.25),(.5,z+2.35),(.3,z+2.35),(.3,z+2.6)],'ashlar','stucco');z+=2.6
    t=21-3*2.6;k.stairs(-4.5,4.5,-t-12.6,-t+.4,0,z,'ashlar',1.4)
    k.house(0,2.6,17,12,z,wall=3.1,rise=2.5,rooms=3,rows=2,front='stucco',frieze=['moon','water'],comb=4.5,dw=2.0);k.relief('moon',(0,7.6,z+1.8),2.6,2.6,.35)
    for i in range(6): x=-3.4+i*1.36;k.anchor(f'moon.tile{i+1}',(x,-5.6,z),)
    k.anchor('art.moon',(5.4,6.2,z));k.lathe(0,-24.5+1.5,0,[(3.2,0),(3.2,.5),(2.9,.62),(2.7,.5),(2.6,.2),(.01,.18)],'ashlar',28) if 0 else None
    for s in(-1,1): k.lathe(s*9.5,-20.5,0,[(2.4,0),(2.4,.55),(2.15,.6),(2.05,.42),(.01,.4)],'ashlar',24);k.cbox(s*9.5-1.8,s*9.5+1.8,-22.2,-18.8,0,.6)
    return k

def observatory(d):
    k=kit('observatory',d,180);z=3.0
    # first platform, with a door in its front that hides a stair
    X=13;hw=2.1
    for a,b in((-22,X-hw-.0),(X+hw,22)): k.terrace([(a,-20),(b,-20),(b,20),(a,20)],0,z,'ashlar',None,.12)
    k.box(X-hw-.1,X+hw+.1,-6,20,0,z,'ashlar','fb');k.paved(-21.9,21.9,-19.9,19.9,z,'stucco');k.cbox(X-hw,X+hw,-20,20,z-.35,z)
    k.quad((X-hw,-20,z-.35),(X-hw,-6,z-.35),(X+hw,-6,z-.35),(X+hw,-20,z-.35),'ashlar');k.box(X-hw,X-1.5,-20,-17.9,0,z-.35,'ashlar','fbr');k.box(X+1.5,X+hw,-20,-17.9,0,z-.35,'ashlar','fbl')
    k.shaft(X,-17,3.0);k.anchor('obs.door',(X,-19.2,0));k.relief('star',(X-3.6,-19.95,1.5),2.3,2.3,.3);k.relief('star',(X+3.6,-19.95,1.5),2.3,2.3,.3)
    k.stairs(-5,5,-24.6,-19.8,0,z,'ashlar',1.2)
    q=Kit(*k.w((-3,2,z)),190,d);k.kids=[q];q.terrace(q.notched(13,13,2),0,2.6,'ashlar','pave',.35);q.stairs(-3.6,3.6,-16.8,-12.7,0,2.6,'ashlar',1);h=2.6
    # the round tower: two rings of wall with a corbelled gallery, four doors, a high chamber
    R=8.6;m=40
    def ringwall(ro,ri,z0,z1,doors,mat,w=.24):
        for i in range(m):
            a=i*math.tau/m;b=(i+1)*math.tau/m;c=(a+b)/2;o=[(math.sin(t)*r,-math.cos(t)*r) for r in(ro,ri) for t in(a,b)]
            open_=any(abs(math.atan2(math.sin(c-g),math.cos(c-g)))<w*(R/ro)*.8 for g in doors);y0=z0+(2.5 if open_ else 0)
            if y0<z1-.01: q.quad((*o[0],y0),(*o[1],y0),(*o[1],z1),(*o[0],z1),mat);q.quad((*o[3],y0),(*o[2],y0),(*o[2],z1),(*o[3],z1),mat);q.chex([o[0],o[1],o[3],o[2]],y0,z1)
            if open_: q.quad((*o[2],y0),(*o[3],y0),(*o[1],y0),(*o[0],y0),'wood')
            else:
                for e,g in((a,(o[0],o[2])),(b,(o[1],o[3]))):
                    side=e+(-.5 if e==a else .5)*math.tau/m
                    if any(abs(math.atan2(math.sin(side-g2),math.cos(side-g2)))<w*(R/ro)*.8 for g2 in doors):
                        u,v=g;q.quad((*u,z0),(*v,z0),(*v,z0+2.5),(*u,z0+2.5),mat);q.quad((*v,z0),(*u,z0),(*u,z0+2.5),(*v,z0+2.5),mat)
    D=[i*math.pi/2 for i in range(4)];ringwall(R,R-1.0,h,h+4.2,D,'stucco');ringwall(4.6,3.9,h,h+4.2,[g+math.pi/4 for g in D],'red',.36)
    c=q.circle
    q.loft(c(R,40),[(0,h+4.2),(-.45,h+4.25),(-.45,h+4.6),(0,h+4.65),(.35,h+6.1),(-.15,h+6.15),(-.15,h+6.5)],'ashlar','stucco',False)
    for i in range(20): a=i*math.tau/20;b=a+math.tau/20*.86;p=lambda t,r,zz:(math.sin(t)*r,-math.cos(t)*r,zz);k0=('star','fret')[i%2];q.carved(k0,p(a,R+.03,h+4.75),p(b,R+.03,h+4.75),p(b,R-.27,h+6.0),p(a,R-.27,h+6.0))
    q.cap(c(R-.9,40)[::-1],h+4.2,'stucco') # gallery ceiling
    q.chex(c(R,24),h+4.2,h+6.5)
    ringwall(5.0,3.9,h+6.5,h+9.4,[0,1.9,2.6,3.5,4.6],'stucco',.13)
    q.loft(c(5.0,32),[(0,h+9.4),(-.3,h+9.45),(-.3,h+9.8),(.5,h+10.6),(1.5,h+11.5),(2.9,h+12.2),(4.3,h+12.5)],'ashlar','stucco',False)
    for g in range(6): q.lamp((math.sin(g*math.tau/6+.4)*6.2,-math.cos(g*math.tau/6+.4)*6.2,h+2.6),'fire',9)
    q.loft(c(3.4,28),[(0,h),(.05,h+.4)],'ashlar','pave');q.anchor('obs.instrument',(0,0,h+.4));q.anchor('obs.ringA',(-1.9,-2.2,h+.4));q.anchor('obs.ringB',(1.9,-2.2,h+.4));q.anchor('obs.holdA',(-2.6,1.2,h+.4),180);q.anchor('obs.holdB',(2.6,1.2,h+.4),180)
    q.lamp((0,0,h+3.4),'star',10);k.anchor('art.observatory',(-18,-14,z));k.box(-18.5,-17.5,-13.4,-12.6,z,z+.8);k.anchor('npc.vesper',(6.5,-17,z),0);return k

def library(d):
    k=kit('library',d,180);z=2.4
    k.terrace(k.notched(25,20,2),0,z,'ashlar','stucco',.4);k.stairs(-6,6,-23.6,-19.7,0,z,'ashlar',1.3);k.stairs(3,-3,0,0,0,0) if 0 else None
    q=Kit(*k.w((0,20,0)),0,d);q.stairs(-3,3,-3.9,.3,0,z,'ashlar',1);q2=Kit(*k.w((25,2,0)),90,d);q2.stairs(-3,3,-3.9,.3,0,z,'ashlar',1);k.kids=[q,q2]
    k.house(0,6,44,17,z,wall=3.6,rise=2.9,rooms=5,rows=2,front='stucco',frieze=['glyph_a','lattice','glyph_b','lattice'],comb=5,dw=2.0,back=[0],sides=[('r',0)])
    k.house(-18,-11,10,12,z,rooms=1,doors=[0],back=[0],sides=[('r',0)],front='red',frieze='glyph_d');k.house(18,-11,10,12,z,rooms=1,doors=[0],back=[0],sides=[('l',0)],front='red',frieze='glyph_d')
    # shelves of folded books: boxes with bark-paper edges, original spines
    for x in(-17,-8.6,8.6,17):
        for yy in(5.0,13.0):
            for r in range(3):
                k.box(x-2.4,x+2.4,yy-.62,yy,z+.5+r*.75,z+.58+r*.75,'wood','fblrtd',r==0);w=x-2.3
                while w<x+2.1:
                    t=k.rnd.uniform(.12,.3);k.box(w,w+t,yy-.5,yy-.08,z+.58+r*.75,z+.58+r*.75+k.rnd.uniform(.34,.52),('clay','red','jade','stucco')[k.rnd.randrange(4)],'flrt',False);w+=t+.03
            k.box(x-2.5,x-2.38,yy-.64,yy,z,z+2.5,'wood');k.box(x+2.38,x+2.5,yy-.64,yy,z,z+2.5,'wood')
    k.box(-3.3,3.3,1.0,2.2,z,z+.86,'ashlar')
    for i in range(4): k.anchor(f'lib.slot{i+1}',(-2.4+i*1.6,.2,z))
    k.anchor('npc.folio',(-3.9,-4.6,z),0);k.anchor('art.library',(-18,-11,z));k.anchor('lib.wall',(0,12.2,z));k.relief('tree',(-2.75,13.55,z+1.75),2.2,2.2,.25);return k

def jaguar(d):
    k=kit('jaguar',d);z=0;w=1.9
    # base with a great mouth for a door
    for a,b in((-15,-w-.2),(w+.2,15)): k.terrace([(a,-14),(b,-14),(b,15),(a,15)],0,3.4,'ashlar',None,.12)
    k.box(-w-.3,w+.3,-3,15,0,3.4,'ashlar','fb');k.paved(-14.9,14.9,-13.9,14.9,3.4,'stucco');k.cbox(-w-.2,w+.2,-14,15,3.0,3.4);k.quad((-w-.2,-14,3.0),(-w-.2,-3,3.0),(w+.2,-3,3.0),(w+.2,-14,3.0),'ashlar')
    k.box(-w-.2,-1.5,-14,-10.9,0,3.05,'ashlar','fbr');k.box(1.5,w+.2,-14,-10.9,0,3.05,'ashlar','fbl');k.box(-w-.2,w+.2,-14.02,-13.8,2.95,3.45,'ashlar','fd',False)
    k.shaft(0,-10,3.0)
    k.relief('jaguar',(0,-13.6,6.1),7.4,5.4,1.5);k.box(-3.7,3.7,-13.6,-12.4,3.4,8.6,'ashlar','blrt');k.quad((-3.7,-13.55,3.4),(3.7,-13.55,3.4),(3.7,-13.55,8.6),(-3.7,-13.55,8.6),'ashlar')
    for s in(-1,1):
        for i,x in enumerate((1.75,2.5,3.2)):                         # stone teeth round the doorway
            h=.95-.2*i;a=s*x;k.loft([(a-.24,-14.7),(a+.24,-14.7),(a+.24,-14.2),(a-.24,-14.2)],[(0,3.1),(.2,3.1-h)] if 0 else [(.2,3.1-h),(0,3.1)],'plaster','plaster',False)
        k.anchor('jag.eye'+('L' if s<0 else 'R'),(s*5.2,-16.2,0));k.relief('jaguar',(s*9.5,-13.9,1.75),3.0,2.8,.5)
        k.stairs(*sorted((s*11.5,s*14.6)),-19.0,-13.8,0,3.4,'ashlar',.7)
    k.anchor('jag.door',(0,-13.4,0));z=3.4
    k.terrace(k.notched(11,8,1.4,0,5),z,2.2,'ashlar','stucco');k.stairs(-3.6,3.6,-6.8,-2.8,z,z+2.2,'ashlar',1);z+=2.2
    k.house(0,5.4,17,10,z,rooms=3,front='red',frieze=['jaguar','fret'],comb=4,dw=1.9);k.anchor('art.jaguar',(0,8.0,z));k.anchor('npc.ember',(6.9,-19.4,0),0);k.lamp((0,-15,2.2),'fire',12);return k

def stars(d):
    k=kit('stars',d);z=0
    for i in range(2): k.loft(sum([[(math.cos(j*math.tau/8+math.pi/8)*(15-i*2.6),math.sin(j*math.tau/8+math.pi/8)*(15-i*2.6)),(math.cos((j+.5)*math.tau/8+math.pi/8)*(12.4-i*2.2),math.sin((j+.5)*math.tau/8+math.pi/8)*(12.4-i*2.2))] for j in range(8)],[]),[(0,z-.6 if i==0 else z),(.25,z+1.0),(.05,z+1.02),(.05,z+1.3)],'ashlar','pave');z+=1.3
    k.stairs(-3.2,3.2,-15.6,-10.2,0,z,'ashlar',.9)
    for j in range(8):
        a=j*math.tau/8+math.pi/8;x,y=math.sin(a)*8.6,-math.cos(a)*8.6;k.loft(k.circle(.62,12,x,y),[(-.15,z),(-.15,z+.35),(0,z+.4),(.08,z+3.6),(-.2,z+3.7),(-.2,z+4.0)],'ashlar','stucco')
    m=40
    for i in range(m):                                                # ring beam, open to the sky
        a,b=i*math.tau/m,(i+1)*math.tau/m;p=lambda t,r,zz:(math.sin(t)*r,-math.cos(t)*r,zz)
        k.quad(p(a,9.3,z+4),p(b,9.3,z+4),p(b,9.3,z+5.1),p(a,9.3,z+5.1),'ashlar');k.quad(p(b,7.9,z+4),p(a,7.9,z+4),p(a,7.9,z+5.1),p(b,7.9,z+5.1),'ashlar');k.quad(p(a,9.3,z+5.1),p(b,9.3,z+5.1),p(b,7.9,z+5.1),p(a,7.9,z+5.1),'stucco');k.quad(p(a,7.9,z+4),p(b,7.9,z+4),p(b,9.3,z+4),p(a,9.3,z+4),'ashlar')
        if i%2==0:k.carved('skyband',p(a+.01,9.34,z+4.05),p(a+2*math.tau/m-.01,9.34,z+4.05),p(a+2*math.tau/m-.01,9.34,z+5.05),p(a+.01,9.34,z+5.05))
    k.loft(k.circle(2.6,28),[(0,z),(.05,z+.5),(-.1,z+.52),(-.1,z+.7)],'ashlar',None);k.anchor('stars.disc',(0,0,z+.7),r=2.6)
    for i,x in enumerate((-4.2,0,4.2)): k.anchor(f'stars.stone{i+1}',(x,-4.6 if i==1 else -2.4,z))
    k.anchor('art.stars',(5.2,3.6,z));k.lamp((0,0,z+1.4),'star',14);[k.brazier(s*5.2,-14.2,0,1.2) for s in(-1,1)];return k

def garden(d):
    k=kit('garden',d,180);r=k.rnd
    for i in range(3):                                               # raised beds with stone kerbs, water between
        for j in range(4):
            x=-26+j*17.3;y=-19+i*18;w,h=6.2,5.6;k.loft([(x-w,y-h),(x+w,y-h),(x+w,y+h),(x-w,y+h)],[(0,-.6),(.08,.55),(-.06,.57),(-.06,.72)],'rubble','soil')
    for x in(-17.35,-.05,17.25): k.paved(x-1.7,x+1.7,-27,27,.06,'sacbe')
    for y in(-10,8): k.paved(-36,36,y-1.6,y+1.6,.05,'sacbe')
    for i,(x,y,c) in enumerate(((-8.7,-10,'maize'),(8.6,-10,'beans'),(-8.7,8,'squash'),(8.6,8,'cacao'))): k.anchor(f'garden.bed{i+1}',(x,y,.06),crop=c)
    k.loft(k.notched(5,4,0,31,17),[(0,0),(.05,.9)],'rubble','stucco') if 0 else None
    k.anchor('npc.fern',(0,-14,.06),0);k.anchor('art.garden',(0,16,.06));k.box(-.5,.5,16.6,17.4,0,.8);k.brazier(-3.4,-22,.0,1.2);k.brazier(3.4,-22,0,1.2)
    k.beds=[(-26+j*17.3,-19+i*18) for i in range(3) for j in range(4)];return k

def cenote(d):
    c=CENOTE;k=Kit(c['x'],c['n'],0,180,d);ro,ri=c['r']-.25,c['r']-3.1;L=c['landing']
    def P(deg,r,z): a=math.radians(deg);return (math.cos(a)*r,math.sin(a)*r,z)
    n=96 if d else 48;a0,a1=165.,-20.                              # rim to landing, over the north side
    for i in range(n):
        f0,f1=i/n,(i+1)/n;a,b=a0+(a1-a0)*f0,a0+(a1-a0)*f1;z0=.05+(L-.05)*f0;z1=.05+(L-.05)*f1
        k.quad(P(a,ro+.8,z0),P(a,ri,z0),P(b,ri,z0),P(b,ro+.8,z0),'pave',S=3);k.quad(P(b,ri,z0),P(b,ri,z1),P(b,ro+.8,z1),P(b,ro+.8,z0),'ashlar',S=3);k.quad(P(a,ri,z0-1.0),P(b,ri,z0-1.0),P(b,ri,z0),P(a,ri,z0),'ashlar',S=3);k.quad(P(a,ro+.8,z0-1),P(b,ro+.8,z0-1),P(b,ri,z0-1),P(a,ri,z0-1),'rubble',S=3)
    m=36
    for i in range(m):
        f0,f1=i/m,(i+1)/m;a,b=a0+(a1-a0)*f0,a0+(a1-a0)*f1;z0=.05+(L-.05)*f0;z1=.05+(L-.05)*f1;p=[P(b,ri,0)[:2],P(b,ro+1.4,0)[:2],P(a,ro+1.4,0)[:2],P(a,ri,0)[:2]];p=p;k.chex(p,min(z0,z1)-1,[z1,z1,z0,z0])
        q=[P(b,ri-.12,0)[:2],P(b,ri+.12,0)[:2],P(a,ri+.12,0)[:2],P(a,ri-.12,0)[:2]]
        if i>0: k.chex(q,min(z0,z1)-.2,[z1+1.0,z1+1.0,z0+1.0,z0+1.0])
        if i%2==0:x,y,_=P(a,ri+.15,0);k.box(x-.13,x+.13,y-.13,y+.13,z0-.1,z0+.95,'ashlar','fblrt',False)
        k.quad(P(a,ri+.05,z0+.8),P(b,ri+.05,z1+.8),P(b,ri+.05,z1+.98),P(a,ri+.05,z0+.98),'wood',S=9);k.quad(P(b,ri+.22,z1+.8),P(a,ri+.22,z0+.8),P(a,ri+.22,z0+.98),P(b,ri+.22,z1+.98),'wood',S=9);k.quad(P(a,ri+.05,z0+.98),P(b,ri+.05,z1+.98),P(b,ri+.22,z1+.98),P(a,ri+.22,z0+.98),'wood',S=9)
    for i in range(32):                                              # landing terrace along the south wall
        a,b=-20-i*165/32,-20-(i+1)*165/32;r2=ri-1.4;k.quad(P(a,ro+1.6,L),P(a,r2,L),P(b,r2,L),P(b,ro+1.6,L),'pave');k.quad(P(a,r2,L-3),P(b,r2,L-3),P(b,r2,L),P(a,r2,L),'ashlar');k.chex([P(b,r2,0)[:2],P(b,ro+2.5,0)[:2],P(a,ro+2.5,0)[:2],P(a,r2,0)[:2]],L-3,L)
    k.box(-1.5,1.5,-12.2,-3.0,L-3,L-.02,'ashlar','lrft',True,'pave');k.loft(k.circle(4.2,28),[(0,-24),(.2,L-.5),(-.1,L-.48),(-.1,L)],'ashlar','pave')
    k.loft(k.circle(1.0,16),[(0,L),(.05,L+.5),(-.15,L+.52),(-.15,L+.7)],'ashlar',None);k.anchor('cen.stone',(0,-1.9,L),180);k.lamp((0,0,L+1.6),'water',18)
    for i,deg in enumerate((-45,-95,-150)):
        x,y,_=P(deg,ro-.9,0);q=Kit(*k.w((x,y,L)),0,d);q.o=k.w((x,y,L));f=math.radians(deg);q.R=__import__('numpy').array([[math.cos(f+math.pi/2),-math.sin(f+math.pi/2),0],[math.sin(f+math.pi/2),math.cos(f+math.pi/2),0],[0,0,1]]).T.T;q.yaw=(90-deg+180)%360
        q.stela(0,0,0,2.6,1.4,('glyph_c','water','glyph_a')[i],('moon','star','tree')[i]) if 0 else None
        k.stela(x,y,L,2.6,1.4,('glyph_c','water','glyph_a')[i],('moon','star','tree')[i]);p=P(deg,ri+.1,L);k.anchor(f'cen.rub{i+1}',(p[0],p[1]+.2,L),180);k.brazier(*P(deg+20,ro-.8,0)[:2],L,1.1)
    for s in(-1,1): k.box(s*5-1,s*5+1,-22.2,-20.6,0,.5);k.stela(s*5,-21.4,.3,3.0,1.2,'water','moon')
    k.anchor('art.cenote',P(-172,ri+.4,L));k.anchor('npc.stillwater',P(-70,ri-.4,L),0);k.anchor('cen.rim',P(172,ro+3.0,.05));return k

def falls(d):
    k=kit('falls',d,180);w=1.9
    # the shrine behind the water
    for a,b,y in((-13,-2.1,9),(-2.1,2.1,-1),(2.1,13,9)): k.terrace([(a,-7),(b,-7),(b,y),(a,y)],-1.0,1.0,'ashlar','pave',0,False)      # open over the hidden stair
    z=0.0
    H=5.4;k.wallx(-12,12,-5.5,-4.2,z,H,[(0,2.6,3.0),(-7,1.7),(7,1.7)],'ashlar');k.wallx(-12,12,7.6,8.6,z,H,[],'ashlar');k.wally(-12,-11,-4.2,7.6,z,H,[(1.5,1.6)],'ashlar');k.wally(11,12,-4.2,7.6,z,H,[(1.5,1.6)],'ashlar')
    k.wallx(-11,11,-.9,-.1,z,3.1,[(0,3.0,2.9),(-7,1.5),(7,1.5)],'stucco');k.vault(-11,11,-4.2,-.9,3.1,1.9,ends=True)
    for a,b in((-11,-2.1),(2.1,11)): k.vault(a,b,-.1,7.6,3.1,2.0,ends=True);k.quad((a,-.1,z+.03),(b,-.1,z+.03),(b,7.6,z+.03),(a,7.6,z+.03),'pave')
    for s in(-1,1): a,b=sorted((s*1.5,s*2.1));k.box(a,b,-.1,7.6,z,3.1,'ashlar','fblr')
    k.quad((-11,-4.2,z+.03),(11,-4.2,z+.03),(11,-.9,z+.03),(-11,-.9,z+.03),'pave')
    k.loft([(-12,-5.5),(12,-5.5),(12,8.6),(-12,8.6)],[(-.3,H),(-.35,H+.4),(0,H+.45),(.3,H+2.6),(-.1,H+2.65),(-.1,H+3.1)],'ashlar','stucco',False);k.cbox(-12,12,-5.5,8.6,5.2,H+3)
    for i in range(9): k.carved(('water','skyband','water')[i%3],(-11.4+i*2.55,-5.55,H+.6),(-8.95+i*2.55,-5.55,H+.6),(-8.95+i*2.55,-5.28,H+2.5),(-11.4+i*2.55,-5.28,H+2.5))
    for s in(-1,1): k.relief('moon' if s<0 else 'star',(s*4,-5.45,2.4),2.4,2.6,.45);k.relief('jaguar',(s*10,-5.45,2.4),2.4,2.6,.45)
    k.shaft(0,0,3.0);k.anchor('falls.door',(0,-1.0,0))
    k.box(-9.6,9.6,8.6,16.5,-1,8.45,'ashlar','blrt',top='pave')          # spillway carrying the water from the cliff to the roof
    for s in(-1,1): a,b=sorted((s*8.7,s*9.6));k.box(a,b,-5.2,16.5,8.45,9.5,'ashlar','fblrt',False)
    for s in(-1,1):                                                  # two small shrines on the banks
        k.terrace(k.notched(4,3.6,.6,s*22,-2),0,1.4,'ashlar','stucco');k.stairs(s*22-1.8,s*22+1.8,-8.2,-5.5,0,1.4,'ashlar',.6);k.house(s*22,-1.6,6.4,5,1.4,wall=2.5,rise=1.7,front='stucco',frieze='water',dw=1.6)
    for i,x in enumerate((15.6,17.6,19.6)): k.anchor(f'falls.sluice{i+1}',(x,-13.5,0));k.box(x-.7,x+.7,-12.7,-12.1,-.2,.4)
    k.anchor('art.falls',(-7,5.6,.03));k.anchor('falls.view',(12,-12,0));k.lamp((0,-3,2.6),'water',14);k.lamp((-7,3,2.4),'fire',10);k.lamp((7,3,2.4),'fire',10);return k

def sanctuary(d):
    k=kit('sanctuary',d,180);z=1.6
    k.terrace(k.notched(17,14,2,0,2),0,z,'ashlar','pave',.3);k.stairs(-4,4,-15.4,-11.7,0,z,'ashlar',1)
    k.house(0,10,24,8,z,rooms=3,front='stucco',frieze=['moon','star','sun'],comb=4,dw=2);
    for s in(-1,1): k.house(s*12.2,-2,5.6,7,z,wall=2.5,rise=1.7,front='red',frieze='star',dw=1.6)
    for i,(x,v) in enumerate(((-6,'moon'),(0,'star'),(6,'sun'))): k.stela(x,1.6,z,3.0,1.4,'numbers',v);k.anchor(f'mount.view{i+1}',(x,.2,z),180)
    k.loft(k.circle(2.2,24,0,-6),[(0,z),(.05,z+.35)],'ashlar','pave');k.anchor('art.sanctuary',(0,11,z));k.anchor('mount.arrive',(0,-9,z));[k.brazier(s*6.4,-9,z,1.3) for s in(-1,1)];return k

def undercity(d):
    k=kit('undercity',d,180);r=k.rnd
    k.paved(-27,27,-19,19,.12,'pave');k.cbox(-27,27,-19,19,-.6,.12)
    # a street of small vaulted houses on two terraces
    for y,f in((13.5,1),(-14.5,-1)):
        q=Kit(*k.w((0,y,0)),180 if f>0 else 0,d,5+f);k.__dict__.setdefault('kids',[]).append(q);q.terrace(q.notched(21,4.6,0),0,1.3,'ashlar','stucco',.1,False)
        for x in(-13,0,13): q.stairs(x-1.5,x+1.5,-7.2,-4.5,0,1.3,'ashlar',.5);q.house(x,.6,11,6.8,1.3,wall=2.5,rise=1.6,rooms=2,front='red' if x else 'stucco',frieze=['star','fret'],dw=1.4)
        if f>0: q.anchor('under.wall',(0,-3.6,1.3));q.anchor('art.undercity',(13,1.6,1.33))
    for i in range(5): a=math.radians(-60+i*30);x,y=math.sin(a)*7.4,math.cos(a)*5.0-3.0;k.anchor(f'under.chime{i+1}',(x,y,.12));k.lathe(x,y+.0,.12,[(.8,0),(.8,.16),(.6,.22),(.01,.22)],'ashlar',14)
    k.loft(k.circle(2.4,24,0,-2.5),[(0,.12),(.05,.6),(-.1,.62),(-.1,.8)],'ashlar','pave');k.lamp((0,-2.5,3.4),'star',26)
    for x in(-22,22):
        for y in(-6,6): k.loft(k.notched(1.1,1.1,0,x,y),[(-.2,0),(-.2,.7),(0,.75),(.1,9),(-.3,9.1),(-.3,9.8),(0,9.85),(0,20)],'ashlar',None);k.lamp((x,y*.75,3.2),'star',15);k.relief('star',(x-(1.12 if x>0 else -1.12),y,3),1.8,1.8,.2,'l' if x>0 else 'r')
    for x,y in((-16,0),(16,0),(-9,-8),(9,-8)): k.brazier(x,y,.12,1.2)
    k.anchor('npc.echo',(4.8,-7.5,.12),0);k.anchor('under.arrive',(-25,0,.12));return k

HOMES=[(-34,-128,180),(-58,-132,150),(-82,-140,170),(34,-134,190),(54,-142,170),(110,-136,200),(136,-134,180),(40,-58,100),(56,-48,240),(-44,-46,90),(-40,-36,140),(-140,-64,60),(-148,60,120),(-134,40,80),(140,84,250),(146,104,220),(-60,136,160),(40,-32,20)]
def homes(d):
    """family house groups: thatched houses on low platforms round a yard, a form still built and lived in today"""
    from worldplan import height
    k=Kit(0,0,0,180,d);k.kids=[]
    for i,(x,n,y) in enumerate(HOMES):
        h=float(height(x,n));q=Kit(x,n,h-.05,y,d,i);k.kids.append(q);q.loft(q.notched(5.4,4.2),[(-.3,-1.4),(0,.7),(-.08,.72),(-.08,.85)],'rubble','stucco');q.stairs(-1.1,1.1,-5.6,-4.1,0,.85,'ashlar',0);q.thatch(0,0,7.6,5.2,.85,3.2,.9,True,2.5)
        z=.85;q.wallx(-3.7,3.7,-2.5,-2.3,z,z+2.25,[(0,1.3,2.0)],'plaster');q.wallx(-3.7,3.7,2.3,2.5,z,z+2.25,[],'plaster');q.wally(-3.7,-3.5,-2.3,2.3,z,z+2.25,[],'plaster');q.wally(3.5,3.7,-2.3,2.3,z,z+2.25,[],'plaster')
        for j in range(3): q.jar(-4.4+j*.7,-3.3,.85,.26)
    return k
ZONES=dict(gateway=gateway,bridge=bridge,market=market,royal=royal,calendar=calendar,portal=portal,pyramid=pyramid,sun=sun,moon=moon,observatory=observatory,library=library,jaguar=jaguar,stars=stars,garden=garden,cenote=cenote,falls=falls,sanctuary=sanctuary,undercity=undercity,homes=homes)
def flat(k):
    out=[k]
    for q in getattr(k,'kids',[]): out+=flat(q)
    return out
