"""python edit3.py film|cut60|teaser30|vertical [--proxy|--hd] : picture, titles, music and sound from the frames on disk -> 4K master + HD copy + manifest."""
import sys,os,json,glob,subprocess,hashlib,time,math; sys.path.insert(0,'/home/user/film/src'); import numpy as np,cv2; from PIL import Image,ImageDraw,ImageFont; import score as M
ROOT='/home/user/film'; FPS=24; B=16; cv2.setNumThreads(2)
VIZ='Architectural visualization  ·  Concept, not built'; CON='Conceptual cinematic  ·  Proposal, not built'; GAME='Actual gameplay  ·  Living Earth, development build'; DUO='Actual gameplay  ·  Two connected clients, local test session, scripted players'
V2={'ridge':('Black Mountain',CON),'plan':('The proposed masterplan',CON),'signature':('Signature Estate',VIZ+', site not decided'),'oak':('Oak Sanctuary',VIZ),'healing':('International Healing Center',VIZ),'bath':('Thermal Bath House',VIZ),'sound':('Temple of Sound',VIZ),'gathering':('Gathering Sanctuary',VIZ),'water':('Water Garden',VIZ),'farm':('Regenerative farm',VIZ),'community':('Library Rotunda',CON),'majestic':('Majestic Studios',VIZ)}
V3={'dawn':('Black Mountain',CON),'descend':('The village',CON),'street':('Village square',VIZ),'hall':('Gathering Hall',VIZ),'greatroom':('Signature Estate, great room',VIZ+', site not decided'),'retreat':('Still Water Pavilion',VIZ),'orchard':('Food forest station',VIZ),'lake':('The central lake',VIZ),'amphi':('Amphitheatre',VIZ),'gate':('Sanctuary gateway',VIZ),'door':('Temple of Resonance',VIZ),'nave':('The round hall',VIZ),'earth':('Earth Chamber',VIZ),'waterroom':('Water Chamber',VIZ),'solar':('Solar Chamber',VIZ),'air':('Air Chamber',VIZ),'resonance':('Resonance Chamber',VIZ),'celestial':('Celestial Chamber',VIZ),'silence':('Silence Chamber',VIZ),'lotus':('Lotus Court',VIZ),'meditation':('Meditation pavilions',VIZ),'observatory':('Celestial Pavilion',VIZ),'night':('Lemuria after dark',CON)}
T={**V2,**V3}
C=lambda *l,b,big=False,**k:dict(id='card',lines=l,beats=b,big=big,**k); V=lambda i,b,o=0.:dict(id=i,beats=b,off=o)
END=('LEMURIA','THE HIDDEN WORLD')
def go(t): return [V(q.split(':')[0],int(q.split(':')[1]),float(q.split(':')[2]) if q.count(':')>1 else 0.) for q in t.split()]
E={'film':dict(clips=go('dawn:8 ridge:7:.6 plan:11:.6 descend:4 street:6 hall:5 community:6 water:6 signature:5 greatroom:5 oak:5 healing:5 bath:5 retreat:5 farm:6 orchard:4 lake:5 majestic:4 amphi:6 sound:5 gate:3 door:4 nave:5 earth:3 waterroom:2 solar:3 air:2 resonance:3 celestial:2 silence:3 gathering:4 lotus:5 meditation:5 observatory:6 night:8')+[C(*END,b=9,big=True)],marks=[(0,0),(8,1),(15,2),(53,1),(68,2),(98,3),(113,0),(120,1),(143,2),(163,4)]),
 'cut60':dict(clips=go('dawn:5:.5 plan:8:1.5 street:4:.5 community:4:.6 signature:4:.8 greatroom:4 healing:4:.6 lake:3 farm:3:.5 amphi:4:1. gate:3 door:3:.3 nave:4 earth:2 solar:2 resonance:2 celestial:2 silence:2 lotus:4 observatory:5:.5 night:8')+[C(*END,b=10,big=True)],marks=[(0,0),(5,1),(13,2),(39,3),(44,1),(63,2),(72,4)]),
 'teaser30':dict(clips=go('dawn:4:1. plan:5:3. signature:3:1. lake:3 gate:3 door:3:.4 nave:3 resonance:2 celestial:2 observatory:4:1. night:5:.8')+[C(*END,b=8,big=True)],marks=[(0,0),(4,2),(15,1),(28,3),(33,4)])}
E['vertical']=E['cut60']
def spline(P,u):
    P=np.array(P,float)
    if len(P)==2: return P[0]+(P[1]-P[0])*u
    Q=np.r_[[2*P[0]-P[1]],P,[2*P[-1]-P[-2]]]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[:,:3],axis=0),axis=1)+.5)]; t=np.interp(u*d[-1],d,np.arange(len(P))); i=min(int(t),len(P)-2); f=t-i; a,b,c,e=Q[i:i+4]
    return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-e)*f*f+(3*b-a-3*c+e)*f**3)
def font(n,s): return ImageFont.truetype(f'{ROOT}/fonts/{n}.ttf',s)
def src(i): return f'{ROOT}/renders/'+('v3/' if i in V3 else 'v2/')+i
_dis=None
def frame(i,k):
    """Frame k of a clip. Where only every second frame was rendered, the one between is made from its two neighbours by optical flow."""
    global _dis; d=src(i); f=f'{d}/{k:05d}.jpg'
    if os.path.exists(f): return cv2.imread(f),True
    a,b=f'{d}/{k-1:05d}.jpg',f'{d}/{k+1:05d}.jpg'
    if not os.path.exists(b): return (cv2.imread(a),False) if os.path.exists(a) else (None,False)
    A,Z=cv2.imread(a),cv2.imread(b); _dis=_dis or cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); ga,gz=[cv2.cvtColor(q,cv2.COLOR_BGR2GRAY) for q in(A,Z)]; f1,f2=_dis.calc(ga,gz,None),_dis.calc(gz,ga,None); h,w=ga.shape; X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    p=cv2.remap(A,X-f1[...,0]*.5,Y-f1[...,1]*.5,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); q=cv2.remap(Z,X-f2[...,0]*.5,Y-f2[...,1]*.5,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); return cv2.addWeighted(p,.5,q,.5,0),False
LIFT={'greatroom':(1.95,1.04),'dawn':(.8,1.04),'earth':(1.15,1.),'resonance':(1.12,1.),'community':(1.28,1.05),'majestic':(1.25,1.06),'farm':(1.08,1.),'street':(1.12,1.02),'hall':(1.12,1.02)}   # gamma lift, warmth
_lut={}
def grade(x,i=''):
    """Blender shots only: a light contrast curve, and a lift for the evening shots. Gameplay is never graded."""
    if i not in _lut: g,wm=LIFT.get(i,(1.04,1.01)); t=(np.arange(256)/255)**(1/g); q=t-.022*np.sin(2*np.pi*t); _lut[i]=(np.stack([np.clip(q*(2-wm),0,1),np.clip(q,0,1),np.clip(q*wm,0,1)],1)*255+.5).astype(np.uint8).reshape(1,256,3)
    return cv2.LUT(x,_lut[i])
def text(W,parts):
    """parts: (x,y,anchor,font,size,colour,text,tracking) in 4K pixels -> premultiplied layer cropped to its ink"""
    k=W/3840; L=Image.new('RGBA',(W,W*16//9 if VERT else W*9//16),(0,0,0,0)); S=Image.new('RGBA',L.size,(0,0,0,0)); d=ImageDraw.Draw(L); e=ImageDraw.Draw(S)
    for x,y,an,fn,sz,col,s,tr in parts:
        if not s: continue
        f=font(fn,int(sz*k)); w=sum(d.textlength(c,font=f)+tr*k for c in s)-tr*k; q=x*k-(w/2 if an=='m' else 0)
        for c in s: d.text((q,y*k),c,font=f,fill=col); e.text((q,y*k),c,font=f,fill=(0,0,0,255)); q+=d.textlength(c,font=f)+tr*k
    from PIL import ImageFilter; sh=S.filter(ImageFilter.GaussianBlur(14*k)); a=np.asarray(sh).astype(np.float32); b=np.asarray(L).astype(np.float32); sa=np.clip(a[...,3]/255*1.7,0,.8); la=b[...,3]/255; al=la+sa*(1-la); rgb=b[...,:3]*la[...,None]; ys,xs=np.nonzero(al>.004)
    if not len(ys): return None
    y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1; return y0,x0,rgb[y0:y1,x0:x1,::-1].copy(),al[y0:y1,x0:x1,None].copy()
def lay(img,l,g):
    if l is None or g<=0: return
    y,x,c,a=l; r=img[y:y+c.shape[0],x:x+c.shape[1]]; r[:]=np.clip(r*(1-a*g)+c*g,0,255).astype(np.uint8)
WH=(255,252,244,255); SO=(255,252,244,215); GO=(240,206,140,255)
VERT=False
def titles(W,i):
    n,cl=T[i]
    if VERT: return text(W,[(1920,4480,'m','Cormorant-600',340 if len(n)<22 else 270,WH,n,3),(1920,4920,'m','Inter-600',140,WH,cl.split('  ·  ')[0],1.5),(1920,5110,'m','Inter-600',140,WH,cl.split('  ·  ')[1],1.5)])
    return text(W,[(170,1810,'l','Cormorant-600',128,WH,n,2),(176,1972,'l','Inter-600',52,WH,cl,1.5)])
LEGAL=['Every building shown is a proposal: not built, not approved, not surveyed.','The land is not acquired. No image here is a photograph of a real place','and none of it is gameplay. People are digital characters.']
CRED=['Land: USGS 3DEP. Contains modified Copernicus Sentinel data 2024.','© OpenStreetMap contributors, Microsoft. Music and sound: original.','People: Microsoft Rocketbox (MIT). Plants, surfaces, skies: Poly Haven (CC0).']
def card(W,c):
    if VERT: return [text(W,[(1920,2300,'m','Cormorant-500',620,WH,c['lines'][0],80),(1920,3080,'m','Inter-500',190,GO,c['lines'][1],44),(1920,3480,'m','Cormorant-500',190,WH,'Ancient wisdom. Future civilization.',4)]),text(W,[(1920,4500+q*130,'m','Inter-500',88,WH,l,1) for q,l in enumerate(LEGAL)]+[(1920,5250+q*110,'m','Inter-500',70,SO,l,1) for q,l in enumerate(CRED)])]
    return [text(W,[(1920,520,'m','Cormorant-500',330,WH,c['lines'][0],70),(1920,920,'m','Inter-500',84,GO,c['lines'][1],44),(1920,1110,'m','Cormorant-500',110,WH,'Ancient wisdom. Future civilization.',4)]),text(W,[(1920,1420,'m','Inter-500',46,WH,LEGAL[0]+' The land is not acquired.',1),(1920,1490,'m','Inter-500',46,WH,'No image here is a photograph of a real place and none of it is gameplay. People are digital characters.',1),(1920,1740,'m','Inter-500',38,SO,' '.join(CRED[:2]),1),(1920,1794,'m','Inter-500',38,SO,CRED[2]+' Made with Blender Cycles and FFmpeg.',1)])]
PINS=[('Sacred spaces',3690,2950),('Majestic Studios',4302,3032),('Farm and market',4632,3152),('Healing resort',4900,3321),('Village',5030,3080),('Founders Estates',5650,3120)]
def pins(W):
    import world as w
    if not hasattr(pins,'c'):
        from importlib import util; pins.c={n:text(W,[(0,0,'l','Inter-600',46,WH,n,1.5)]) for n,_,_ in PINS}; pins.r=json.load(open(sorted(glob.glob(src('plan')+'/record-*.json'))[0])) if glob.glob(src('plan')+'/record-*.json') else None; pins.z={n:float(w.height(x,y)) for n,x,y in PINS}
    return pins
def project(P,eye,look,lens,W):
    e,l=np.array(eye),np.array(look); f=(l-e)/np.linalg.norm(l-e); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f); d=np.array(P)-e; z=d@f; k=lens/36*W; return (W/2+k*(d@r)/z,W*9/32-k*(d@u)/z,z)
def draw_pins(img,W,k,N,lens=26):
    p=pins(W)
    if not p.r: return
    sp=spline
    q=sp([np.r_[a] for a in p.r['camera_path_m']],k/(N-1)); s=W/3840
    for j,(n,x,y) in enumerate(PINS):
        X,Y,z=project((x,y,p.z[n]+6),q[:3],q[3:],lens,W); a=min(1,max(0,(k-14-j*13)/10)); m=170*s
        if z<60 or not(m<X<W-700*s and 330*s<Y<W*9/16-520*s) or a<=0: continue
        t=p.c[n]; y1=int(Y-190*s*a); cv2.line(img,(int(X),int(Y)),(int(X),y1),(244,252,255),max(1,int(4*s)),cv2.LINE_AA); cv2.circle(img,(int(X),int(Y)),int(13*s),(140,206,240),-1,cv2.LINE_AA); yy,xx,c,al=t; lay(img,(max(0,y1-int(64*s)),int(X)+int(6*s),c,al),a)
BOWL={'nave':45,'earth':48,'waterroom':52,'solar':55,'air':57,'resonance':60,'celestial':64,'silence':67,'sound':57,'gathering':53,'meditation':60}
def sound(ed,total):
    """Places: wind, birds, water, footsteps, and one struck bowl for each chamber, climbing a scale through the seven."""
    soft,hit=M.music(ed['marks'],total); N=soft.shape[1]; amb=np.zeros((2,N)); fx=np.zeros((2,N)); t=0.
    M.bowl(fx,.4,45,.8)
    for c in ed['clips']:
        d=c['beats']*B/FPS; i=c['id']
        if i=='card': M.bed(amb,t,M.wind(d,.5)); M.bowl(fx,t+.1,45,.7)
        elif i in('dawn','ridge','plan','descend'): M.bed(amb,t,M.wind(d,1.3)); M.birds(amb,t,d,2.)
        elif i in BOWL: M.bowl(fx,t+.05,BOWL[i],.6); M.bed(amb,t,M.water(d,.8) if i=='waterroom' else M.wind(d,.15 if i!='meditation' else .5))
        elif i in('water','bath','lotus','lake','gate'): M.bed(amb,t,M.water(d,1.1 if i!='gate' else .45)); M.birds(amb,t,d,1.6)
        elif i in('night','observatory'): M.bed(amb,t,M.wind(d,.7)); n=int(d*M.SR); q=np.arange(n)/M.SR; M.bed(amb,t,np.stack([np.sin(2*np.pi*f*q)*(np.sin(2*np.pi*p*q)>.55)*.012 for f,p in((4300,3.1),(4550,2.7))]))
        else: M.bed(amb,t,M.wind(d,.6)); M.birds(amb,t,d,1.)
        if i in('street','hall','healing','community','signature','door'): M.steps(fx,t,np.arange(.2,d,.53),'earth',.2 if i!='door' else .3,.2)
        t+=d
    return soft,hit,amb,fx
def wav(p,x,ch=2):
    import wave; x=np.clip(x,-1,1); f=wave.open(p,'wb'); f.setnchannels(ch); f.setsampwidth(3); f.setframerate(M.SR); q=(x.T*8388607).astype('<i4'); f.writeframes(q.reshape(-1,1).view(np.uint8).reshape(-1,4)[:,:3].tobytes()); f.close()
PAN={'door':(.5,.5),'signature':(.6,.55),'healing':(.5,.5),'street':(.58,.5),'community':(.5,.5),'amphi':(.6,.62),'night':(.6,.6),'observatory':(.45,.5),'lake':(.5,.5),'resonance':(.68,.72),'plan':(.62,.7),'dawn':(.7,.7),'solar':(.72,.78),'earth':(.72,.72)}
def crop(x,i,u):
    a,b=PAN.get(i,(.5,.5)); h,w=x.shape[:2]; cw=h*9//16; c=int((a+(b-a)*u)*w-cw/2); c=max(0,min(w-cw,c)); return x[:,c:c+cw]
def main():
    global VERT; name=sys.argv[1]; VERT=name=='vertical'; proxy='--proxy' in sys.argv; ed=E[name]; W=(540 if proxy else 1080) if VERT else 1280 if proxy else 1920 if '--hd' in sys.argv else 3840; H=W*16//9 if VERT else W*9//16; total=sum(c['beats'] for c in ed['clips'])*B/FPS; os.makedirs(ROOT+'/audio',exist_ok=True); os.makedirs(ROOT+'/out',exist_ok=True); A=f'{ROOT}/audio/{name}'
    if '--noaudio' not in sys.argv or not os.path.exists(A+'.wav'):
        M.R=np.random.default_rng(90); so,hi,am,fx=[q[:,:int(total*M.SR)] for q in sound(ed,total)]; mix=so*.62+hi*.5+am*.55+fx*.6; pk=np.abs(mix).max(); g=.89/pk if pk>.89 else 1
        for n,q in(('music',so*.62+hi*.5),('ambience',am*.55),('effects',fx*.6)): wav(f'{A}-{n}.wav',q*g)
        wav(A+'.wav',mix*g); lfe=M.lp((hi.sum(0)*.35+so.sum(0)*.12),110,4)*g; six=np.stack([(so*.55+hi*.5+fx*.6)[0]*g,(so*.55+hi*.5+fx*.6)[1]*g,fx.sum(0)*.18*g,lfe,(am*.6+so*.22)[0]*g,(am*.6+so*.22)[1]*g]); wav(A+'-5.1.wav',six*.95,6)
    if '--audio' in sys.argv: return print('audio',name,total)
    out=f'{ROOT}/out/{name}-{"proxy" if proxy else "hd" if "--hd" in sys.argv else "4k"}.mp4'; enc=['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',A+'.wav','-af','loudnorm=I=-15:TP=-1.2:LRA=11','-ar','48000','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','ultrafast' if proxy else 'fast','-crf','24' if proxy else '17','-pix_fmt','yuv420p','-c:a','aac','-b:a','320k','-movflags','+faststart','-shortest',out]; p=subprocess.Popen(enc,stdin=subprocess.PIPE); rng=np.random.default_rng(5); t0=time.time(); log=[]; fr=0; missing=set()
    yy,xx=np.mgrid[0:720,0:1280]; vig=(1-.12*(((xx-640)/640)**2+((yy-360)/360)**2)**1.4/2)[...,None].astype(np.float32); last=None
    for ci,c in enumerate(ed['clips']):
        n=c['beats']*B; i=c['id']; tl=card(W,c) if i=='card' else titles(W,i); real=0; o=int(round(c.get('off',0)*FPS))
        for k in range(n):
            if i=='card': img=np.zeros((H,W,3),np.uint8); img[:]=(20,16,12)
            else:
                x,ok=frame(i,o+k); real+=ok
                if x is None: missing.add(i); x=np.full((720,1280,3),40,np.uint8)
                if True: x=grade(x,i); x=(x*cv2.resize(vig,(x.shape[1],x.shape[0]))[...,None]).astype(np.uint8)
                x=crop(x,i,(o+k)/max(1,o+n-1)) if VERT else x
                img=cv2.resize(x,(W,H),interpolation=cv2.INTER_LANCZOS4 if W>x.shape[1] else cv2.INTER_AREA) if W!=x.shape[1] else x
                if i=='plan' and not VERT: draw_pins(img,W,o+k,13*B)
            if i=='card':
                for q,l in enumerate(tl): lay(img,l,min(1,max(0,(k-4-q*20)/14))*min(1,max(0,(n-k-(0 if c['big'] else 3))/10)))
            else: lay(img,tl,min(1,(k+1)/8))
            # breathe in from black at the first picture, out to black before the last card, soft joins into cards
            nx=ed['clips'][ci+1]['id'] if ci+1<len(ed['clips']) else None; pv=ed['clips'][ci-1]['id'] if ci else None; m=1.
            if i!='card' and pv=='card': m=min(1,(k+1)/6)
            if ci==0: m=min(1,(k+1)/30)
            if i!='card' and nx=='card': m=min(m,(n-k)/14)
            if m<1: img=(img*m).astype(np.uint8)
            p.stdin.write(img.tobytes()); fr+=1
        log.append(dict(clip=i,start_s=round((fr-n)/FPS,3),seconds=round(n/FPS,3),kind='title card' if i=='card' else T[i][1].split('  ·')[0].lower(),title=c.get('lines') or T[i][0],**({} if i=='card' else dict(rendered_frames=real,frames_between_by_optical_flow=n-real,on_screen_label=T[i][1]))))
    p.stdin.close(); p.wait(); json.dump(dict(film=name,seconds=round(fr/FPS,2),fps=FPS,size=[W,H],picture_source='Blender Cycles shots rendered at 1920x1080 (native), enlarged with Lanczos where this size is larger; vertical version is a 9:16 crop of the same frames; titles drawn at this size',clips=log),open(f'{ROOT}/out/{name}-edit.json','w'),indent=1); print(name,fr/FPS,'s in',round(time.time()-t0),'missing',missing)
if __name__=='__main__': main()
