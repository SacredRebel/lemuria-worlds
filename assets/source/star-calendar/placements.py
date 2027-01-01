"""Which prop stands at which anchor. One list for Blender and the game: id, prop, position, yaw, role."""
import json,math
STATIC='static';MOVE='moving'
def build(A):
    out=[]
    def put(id,prop,at,dy=0,yaw=None,fwd=0,side=0,**k):
        a=A[at];y=a['yaw'] if yaw is None else yaw;r=math.radians(y)          # fwd: metres along the way the anchor faces
        out.append(dict(id=id,prop=prop,x=round(a['x']+math.sin(r)*fwd+math.cos(r)*side,3),h=round(a['h']+dy,3),n=round(a['n']+math.cos(r)*fwd-math.sin(r)*side,3),yaw=y,**k))
    put('gate.door','gate_door','gate.door',role='door')
    put('bridge.span','bridge_span','bridge.span',role='span')
    for s in 'LR': put(f'bridge.lever{s}.base','lever_base',f'bridge.lever{s}');put(f'bridge.lever{s}','lever_arm',f'bridge.lever{s}',.5,role='lever')
    for i in range(1,5): put(f'market.count{i}','pedestal',f'market.count{i}',role='count');put(f'lib.slot{i}','pedestal',f'lib.slot{i}',role='slot')
    put('cal.wheel13','wheel13','cal.wheel13',role='wheel');put('cal.wheel20','wheel20','cal.wheel20',role='wheel')
    for i in range(1,4):
        put(f'cal.lever{i}.base','lever_base',f'cal.lever{i}');put(f'cal.lever{i}','lever_arm',f'cal.lever{i}',.5,role='lever')
        put(f'sun.mirror{i}.stand','mirror_stand',f'sun.mirror{i}');put(f'sun.mirror{i}','mirror',f'sun.mirror{i}',1.75,role='mirror')
        put(f'falls.sluice{i}.frame','sluice_frame',f'falls.sluice{i}',fwd=-1);put(f'falls.sluice{i}','sluice',f'falls.sluice{i}',fwd=-1,role='sluice')
        put(f'stars.stone{i}.base','sight_base',f'stars.stone{i}');put(f'stars.stone{i}','sight',f'stars.stone{i}',role='sight')
    for i in range(1,7): put(f'moon.tile{i}','tile',f'moon.tile{i}',role='tile')
    for s in 'LR':
        put(f'jag.eye{s}','eye_plate',f'jag.eye{s}',role='plate');put(f'summit.disc{s}.stand','disc_stand',f'summit.disc{s}');put(f'summit.disc{s}','disc',f'summit.disc{s}',.68,role='disc')
    put('jag.door','mouth_door','jag.door',role='door');put('falls.door','star_door','falls.door',role='door');put('obs.door','star_door','obs.door',fwd=-.75,role='door')
    for i in range(1,6): put(f'under.chime{i}','chime',f'under.chime{i}',.2,role='chime')
    put('obs.core','star_core','obs.instrument',role='core');put('obs.ringAx','ringA','obs.instrument',2.0,role='ring');put('obs.ringBx','ringB','obs.instrument',2.0,role='ring')
    for s in 'AB': put(f'obs.hold{s}','eye_plate',f'obs.hold{s}',role='plate',scale=.7);put(f'obs.ring{s}','lever_arm',f'obs.ring{s}',role='lever')
    put('portal.ring','portal_ring','portal.ring',role='portal')
    for c in ('maize','beans','squash','cacao'):
        a=next(k for k,v in A.items() if v.get('crop')==c)
        for i in range(12): put(f'{a}.{i}',f'crop_{c}',a,0,fwd=(i//4-1)*2.2,side=(i%4-1.5)*2.4,role='crop')
        for q in out[-12:]: q['n']=round(q['n']+(-9 if c in('maize','beans') else 9),3);q['h']=.70   # into the bed beside the path
    for k in A:
        if k.startswith('art.'): put(k,'record',k,1.02,role='record')
        if k.startswith('art.'): put(k+'.stand','pedestal',k)
    for k in('npc.ninth','npc.ember','npc.stillwater'): put(k,'jaguar_statue',k,role='guardian')
    for i,(x,n,h) in enumerate(((-104,46.2,-17.6),(-107.5,42,-17.6),(-100.5,38.5,-17.4),(-68,63.5,-22),(-131,24,-13.6),(63,115.5,-19.3),(70,108.7,-18.6),(90,113.6,-14),(-134,188.5,-13.6),(-130,180.5,-13.7),(-161,184,-11),(-47,136,-21.7),(-55,150,-18),(36,106,-25.4),(-36,86,-26.7))):
        out.append(dict(id=f'cave.crystal{i}',prop='crystal',x=x,h=h-.2,n=n,yaw=i*77%360,scale=1.1+i%3*.35,role='crystal'))
    return out
if __name__=='__main__':
    import sys;A=json.load(open(sys.argv[1]))['anchors'];o=build(A);json.dump(dict(schema='l75.placements/1',items=o),open(sys.argv[2],'w'),indent=0);print(len(o),'placed')
