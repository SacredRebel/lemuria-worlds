"""Shots for "Lemuria: The Hidden World" (L74-07). Same world, same rules as shots2.py; every building is a recovered project model on its recorded site."""
import json,math,numpy as np,bpy,shots_lib as L,real as V,world as w
from shots2 import S,shot,sky,couple,talk,A,R,DAY,GOLD,EVE,VIZ,CON,SE
GT='grand-temple';GH='l63-ce-03-gathering-hall';KH='l63-ce-06-community-kitchen-and-food-hall';RET='resort-still-water-pavilion';AMP='amphitheatre';CS='central-sanctuary';OBS='celestial-pavilion';MED='meditation-pavilions';LOT='lotus-court'
B=16/24
DAWN=dict(name='qwantani_sunset_puresky',ev=.75,sun=9,haze=4600,air=(.52,.5,.62),glow=(1.,.62,.34))
def P(m,*q): return [L.rel(m,*a) for a in q]
def lit(m,pts,power=140,color=(1,.70,.40),size=.35): V.lamps(P(m,*pts),power,color,size); return []
def ring(r,n,z,t0=0): return [(r*math.cos(t0+k*2*math.pi/n),r*math.sin(t0+k*2*math.pi/n),z) for k in range(n)]
# ----- sunrise, and down into the village
shot('dawn',8*B,CON,sky(DAWN,98,lens=.55),25,lambda:[(A(2350,1750,210),A(4400,2350,120)),(A(2520,1800,200),A(4500,2400,115)),(A(2700,1840,192),A(4600,2440,110))],title='Black Mountain',step=2)
shot('descend',4*B,CON,sky(DAY,150,ev=.3,haze=14000),25,lambda:[(A(4800,2900,85),A(5010,3090,3)),(A(4850,2950,52),A(5020,3100,3)),(A(4900,2992,27),A(5030,3105,3))],title='The village',step=2)
# ----- village life
def no_domes(m):
    """The village models carry plain green domes for shrubs; they are taken away so only scanned plants are seen."""
    import bmesh
    for o in bpy.data.collections['src '+m].objects:
        if o.type!='MESH': continue
        k={i for i,q in enumerate(o.material_slots) if q.material and q.material.name.startswith('chaparral')}
        if k: b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b,geom=[f for f in b.faces if f.material_index in k],context='FACES'); b.to_mesh(o.data); b.free()
VC='village-02-visitor-centre'; SR='village-03-shop-row'
def street(l): return no_domes(VC) or V.clear_glass() or couple(l,'Female_Adult_08','Male_Adult_05',(8.,-3.2),(13.,-.6))+talk(l,9.5,3.2,'Male_Adult_14','Female_Adult_11')+talk(l,11,-5.4,'Female_Adult_05','Female_Adult_15',axis=50)+couple(l,'Male_Adult_18','Female_Adult_01',(17,4.6),(13.5,.8))
def vk(): r=R('village-02-visitor-centre'); return [(r(-7,-21,1.75,True),r(3,-3,2.7)),(r(-3.6,-21,1.7,True),r(3,-3,2.7))]
shot('street',6*B,VIZ,sky(GOLD,behind=55),27,vk,street,dict(),title='Village square')
def sk(): r=R(SR); return [(r(-15,-15,1.75,True),r(0,-3,2.7)),(r(-12,-16,1.7,True),r(0,-3,2.7))]
shot('shops',5*B,VIZ,sky(GOLD,behind=55),26,sk,lambda l:no_domes(SR) or V.clear_glass() or couple(l,'Male_Adult_03','Female_Adult_17',(8,-3.),(12,-.2))+talk(l,9,3.2,'Female_Adult_01','Male_Adult_07')+talk(l,12,-4.2,'Male_Adult_14','Female_Adult_11',axis=40),dict(),title='Village shops')
def kk(): r=R(GH); return [(r(-19,-27,1.75,True),r(0,-4,3.4)),(r(-15.5,-27.5,1.7,True),r(0,-4,3.4))]
shot('hall',5*B,VIZ,sky(GOLD,behind=-50,ev=.75),25,kk,lambda l:V.clear_glass() or lit(GH,[(x,y,3.6) for x in(-9,-3,3,9) for y in(-5,3)],210) or couple(l,'Male_Adult_03','Female_Adult_17',(9,-3.4),(13,-.2))+talk(l,10,3.4,'Female_Adult_01','Male_Adult_07'),dict(),title='Gathering Hall')
# ----- estate interior, along the recovered L66 tour point
shot('greatroom',5*B,VIZ,sky(DAY,200,ev=1.5),18,lambda:[(L.rel(SE,-4.9,11.2,1.62),L.rel(SE,3.9,5.4,1.75)),(L.rel(SE,-3.5,10.7,1.62),L.rel(SE,3.9,5.4,1.75))],lambda l:V.clear_glass(),None,title='Signature Estate, great room',step=2)
def rk(): r=R(RET); return [(r(-12,-15,1.8,True),r(0,0,2.2)),(r(-8.6,-16,1.7,True),r(0,0,2.2))]
shot('retreat',5*B,VIZ,sky(GOLD,behind=60),26,rk,lambda l:V.clear_glass() or [],dict(),title='Still Water Pavilion',step=2)
# ----- land and water
shot('lake',5*B,VIZ,sky(GOLD,behind=50,ev=.5),24,lambda:[(A(4225,1935,30),(4335,2050,515)),(A(4208,1950,31),(4338,2056,515))],None,None,title='The central lake',step=2)
def ork(): return [(A(3985,3078,17),A(3938,3126,2.)),(A(3991,3084,18),A(3939,3126,2.))]
shot('orchard',4*B,VIZ,sky(GOLD,behind=50),26,ork,None,dict(),title='Food forest and field station',step=2)
# ----- music in the open
def am(l):
    r=R(AMP); z=r(0,3)[2]; return []
shot('amphi',6*B,VIZ,sky(EVE,behind=60,lens=.6,sun=12),26,lambda:[(R(AMP)(-5,-15.5,4.6),R(AMP)(0,4,2.2)),(R(AMP)(-1.5,-13,4.),R(AMP)(0,4,2.3))],lambda l:lit(AMP,[(0,6,3.2),(-3,5,2.6),(3,5,2.6)],170),None,title='Amphitheatre',step=2)
# ----- the sanctuary district
shot('gate',3*B,VIZ,sky(EVE,behind=40,lens=.6,sun=14),24,lambda:[(R(CS)(0,-37,2.3),R(CS)(0,0,4.6)),(R(CS)(0,-31.5,2.),R(CS)(0,0,4.2))],lambda l:V.no_stand_ins(CS) or V.beds(CS,26000),None,title='Sanctuary gateway',step=2)
def dc(l):
    r=R(GT); z=r(0,0)[2]; lit(GT,[(-2.2,-15.5,2.7),(2.2,-15.5,2.7)]+ring(8,6,5.5),240); V.person('Female_Adult_05','walk_neutral_01',[r(-.45,-21.5),r(-.45,-10)],z=z); V.person('Male_Adult_10','walk_neutral_01',[r(.5,-22.2),r(.5,-10)],phase=.4,z=z); return []
shot('door',4*B,VIZ,sky(EVE,behind=35,lens=.6,sun=14),22,lambda:[(R(GT)(0,-27.5,1.9),R(GT)(0,-10,4.6)),(R(GT)(0,-25,1.8),R(GT)(0,-10,3.9))],dc,None,title='Temple of Resonance')
shot('nave',5*B,VIZ,sky(DAY,200,ev=1.2),17,lambda:[(R(GT)(3.4,-10.2,1.7),R(GT)(-.8,5,6.2)),(R(GT)(1.2,-8.2,1.9),R(GT)(-.4,5,8.6))],lambda l:lit(GT,ring(10.5,12,5.2)+ring(5,5,6.5,.4)+ring(11,8,1.6,.2),40,(1,.82,.62)),None,title='Temple of Resonance, the round hall',step=2)
def cham(n,title,beats,m=None,ev=1.1,power=24,side=1,color=(1,.84,.66),rad=5.2,eye=5.45,up=2.7,z2=1.6):
    m=m or n+'-chamber'; shot(n,beats*B,VIZ,sky(DAY,200,ev=ev),19,lambda:[(R(m)(side*2.2,-eye,1.65),R(m)(-side*.7,3,up)),(R(m)(side*1.1,-eye+1.,1.6),R(m)(-side*.3,3,up))],lambda l:lit(m,ring(rad,8,3.9)+ring(rad*.55,4,z2,.6),power,color),None,title=title,step=2)
cham('earth','Earth Chamber',3); cham('waterroom','Water Chamber',2,m='water-chamber'); cham('solar','Solar Chamber',3); cham('air','Air Chamber',2,ev=.75,power=16); cham('resonance','Resonance Chamber',3,rad=6.2,eye=6.6); cham('celestial','Celestial Chamber',2,ev=1.0,power=36,color=(.86,.9,1.)); cham('silence','Silence Chamber',3,rad=4.2,eye=4.1,power=16)
# ----- hidden sanctuaries
shot('lotus',5*B,VIZ,sky(GOLD,150,ev=1.2),21,lambda:[(R(LOT)(-1.6,-13.4,2.2),R(LOT)(0,3,1.)),(R(LOT)(1.2,-12.0,1.8),R(LOT)(0,3,1.))],lambda l:V.beds(LOT,26000),None,title='Lotus Court',step=2)
shot('meditation',5*B,VIZ,sky(EVE,behind=60,lens=.6,sun=14),26,lambda:[(R(MED)(-12.2,-17.8,2.7,True),R(MED)(0,0,2.1)),(R(MED)(-9.6,-18.4,2.4,True),R(MED)(0,0,2.1))],lambda l:V.no_stand_ins(MED) or V.beds(MED,30000) or lit(MED,[(-6,0,2.4),(6,1,2.4)],120),dict(),title='Meditation pavilions',step=2)
# ----- after dark
def night(l,near,radius=330,inside=260,outside=70,tint=(.30,.46,1.)):
    """Blue hour: the photographed sky is held down and cooled, and each building is lit by lamps inside it and at its walls."""
    sc=bpy.context.scene; t=sc.world.node_tree; bg=next(n for n in t.nodes if n.type=='BACKGROUND'); k=bg.inputs[0].links[0].from_socket; m=t.nodes.new('ShaderNodeMix'); m.data_type='RGBA'; m.blend_type='MULTIPLY'; m.inputs[0].default_value=1; m.inputs[7].default_value=(*tint,1); bw=t.nodes.new('ShaderNodeHueSaturation'); bw.inputs['Saturation'].default_value=.25; t.links.new(k,bw.inputs['Color']); t.links.new(bw.outputs[0],m.inputs[6]); t.links.new(m.outputs[2],bg.inputs[0])
    for o in bpy.data.objects:
        if o.type=='LIGHT' and o.data.type=='SUN': o.data.color=(.55,.7,1.)
    n=0
    for p in json.load(open('/home/user/film/placements-used.json')):
        d=math.hypot(p['x']-near[0],p['y']-near[1])
        if d>radius: continue
        r=p['r']/1.24; f=lambda a,b,z:(p['x']+a*math.cos(p['yaw'])-b*math.sin(p['yaw']),p['y']+a*math.sin(p['yaw'])+b*math.cos(p['yaw']),p['z']+z)
        V.lamps([f(-.4*r,0,2.3),f(.4*r,0,2.3)],inside,(1,.66,.34),.3); V.lamps([f(.95*r,.55*r,2.4),f(-.95*r,-.55*r,2.4)],outside,(1,.62,.30),.2); n+=1
    sc.cycles.use_light_tree=True; print('buildings lit',n); return []
NIGHT=dict(name='belfast_sunset_puresky',ev=2.35,sun=.35,haze=5200,strength=.075,air=(.012,.02,.045),glow=(.05,.045,.06))
shot('observatory',6*B,VIZ,sky(NIGHT,behind=70,ev=1.8),20,lambda:[(R(OBS)(-3.4,-9.2,1.7),R(OBS)(.4,3,3.9)),(R(OBS)(1.2,-8.8,1.6),R(OBS)(0,3,4.4))],lambda l:night(l,L.rel(OBS,0,0)[:2],60,0,0) or lit(OBS,[(0,-3,.6),(-5.5,3,.7),(5.5,3,.7)]+ring(8.5,8,.8,.3),38,(1,.64,.32),.12),None,title='Celestial Pavilion',step=2)
shot('night',8*B,CON,sky(NIGHT,behind=60),25,lambda:[(A(4880,2930,26),A(5030,3130,6)),(A(4850,2895,44),A(5022,3130,6)),(A(4815,2855,68),A(5014,3130,8))],lambda l:night(l,(5000,3120),420,2600,2000),None,title='',step=2)
MB='drawn-f-majestic-stage-b'
shot('studio',5*B,VIZ,sky(DAY,200,ev=1.),19,lambda:[(R(MB)(-6.5,-7.5,2.1),R(MB)(3,5,2.6)),(R(MB)(-4.2,-7.2,1.9),R(MB)(3,5,2.6))],lambda l:V.clear_glass() or lit(MB,[(x,y,6.) for x in(-8,0,8) for y in(-4,5)],300,(1,.8,.58)),None,title='Majestic Studios sound stage, inside',step=2)
