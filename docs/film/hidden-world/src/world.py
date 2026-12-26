"""Lemuria Living Earth: cinematic master scene. Real terrain, lidar trees and the project's own models on their recorded candidate sites.
Frame: metres, x east, y north, z up, origin at pack (4800,2900), z above sea level minus 380."""
import bpy, json, math, os, sys
import numpy as np
from PIL import Image
S='/home/user/sacredrebel/black-mountain-spatial'; EXP='/home/user/lemuria-worlds/assets/export/worlds'; MW=S+'/docs/master-plan/l66-04/concepts'
OX,OY,OZ=4800.,2900.,380.
_d=None
def dem():
    global _d
    if _d is None:
        m=json.load(open(S+'/analysis/grids/dem.json')); a=np.asarray(Image.open(S+'/analysis/grids/dem.png')).astype(np.float64)
        z=m['value_min']+a/65534*(m['value_max']-m['value_min']); z[a==65535]=np.nan; z=z[::-1].copy()          # row 0 = south
        z=np.where(np.isnan(z),np.nanmin(z),z); _d=z.astype(np.float64)
    return _d
def bil(z,x,y,cell=5.):
    j=np.clip(np.asarray(x)/cell,0,z.shape[1]-1.001); i=np.clip(np.asarray(y)/cell,0,z.shape[0]-1.001); a=i.astype(int); b=j.astype(int); u=i-a; v=j-b
    return z[a,b]*(1-u)*(1-v)+z[a,b+1]*(1-u)*v+z[a+1,b]*u*(1-v)+z[a+1,b+1]*u*v
RECTS=[]  # (x,y,width,depth,level): the L72-06 sites stand close together, so their pads are cut to the plan
PADS=[]   # (x,y,r,level) pack frame
def height(x,y):
    """Ground in pack frame, levelled at each building pad (a drawing convenience, not a grading design)."""
    x=np.asarray(x,float); y=np.asarray(y,float); h=bil(dem(),x,y)
    for px,py,r,l in PADS:
        d=np.hypot(x-px,y-py); k=np.clip((d-r)/(r*.9+6),0,1); k=k*k*(3-2*k); h=h*k+l*(1-k)
    for px,py,a,b,l in RECTS:
        d=np.hypot(np.maximum(np.abs(x-px)-a/2,0),np.maximum(np.abs(y-py)-b/2,0)); k=np.clip((d-3.5)/9,0,1); k=k*k*(3-2*k); h=h*k+l*(1-k)
    return h
def W(x,y,z=0.): return (x-OX,y-OY,z-OZ)
def placements():
    w=json.load(open(EXP+'/living-earth/world.json')); out=[]
    for b in w['buildings']:
        f=EXP+'/'+b['folder']+'/'+b['model']+'.glb'
        out.append(dict(id=b['id'],model=b['model'],name=b.get('name'),file=f,x=b['x']+5030+2.5,y=3092.5-b['z'],yaw=b['yaw'],r=max(b['w'],b['d'])*.62))
    p=json.load(open(S+'/twin/data/placements.json'))['placements']; have={o['model'] for o in out}
    for q in p:
        if 'site' not in q: continue
        s=q['site']; m=q['model'].split(' ')[-1]
        if m in have: continue
        f=(S+'/twin/'+q['file']) if q['file'].startswith('..') else EXP+q['file'].split('/worlds',1)[1]
        out.append(dict(id=s['id'],model=m,name=q.get('label'),file=os.path.normpath(f),x=s['x'],y=s['y'],yaw=math.radians(q.get('turn',0)),r=max(q['footprint'])*.62))
    # not on the map: shown on a camera-only spot, recorded as such in the manifest
    out.append(dict(id='x-signature',model='lemuria-signature-estate',name='Lemuria Signature Estate',file=S+'/docs/master-plan/l66/library/lemuria-signature-estate/lemuria-signature-estate.glb',x=5860,y=2250,yaw=0,r=50,view_only=True))
    return out
