"""python edit.py trailer|teaser|gameplay [--proxy] : picture, titles, music and sound from the frames on disk -> 4K master + HD copy + manifest."""
import sys,os,json,glob,subprocess,hashlib,time,math; sys.path.insert(0,'/home/user/film/src'); import numpy as np,cv2; from PIL import Image,ImageDraw,ImageFont; import score as M
ROOT='/home/user/film'; FPS=24; B=16; cv2.setNumThreads(2)
VIZ='Architectural visualization  ·  Concept, not built'; CON='Conceptual cinematic  ·  Proposal, not built'; GAME='Actual gameplay  ·  Living Earth, development build'; DUO='Actual gameplay  ·  Two connected clients, local test session, scripted players'
T={'01-ridge':('Black Mountain','Conceptual cinematic  ·  Land from public elevation data, buildings proposed'),'02-plan':('The proposed masterplan',CON),'03-signature':('Signature Estate',VIZ+', site not decided'),'04-oak':('Oak Sanctuary',VIZ),'05-octave':('Octave Hearth House',VIZ),'06-healing':('International Healing Center',VIZ),'07-bath':('Thermal Bath House',VIZ),'08-sound':('Temple of Sound',VIZ),'09-gathering':('Gathering Sanctuary',VIZ),'10-water':('Water Garden',VIZ),'11-farm':('Regenerative farm',VIZ),'12-community':('Library Rotunda',CON),'13-majestic':('Majestic Studios sound stage',VIZ),'14-sunset':('',CON),
 'run':('Explore',GAME),'village':('Discover the village',GAME),'garden':('Grow',GAME),'estate':('Walk the estates',GAME),'lake':('Go anywhere',GAME),'ridge':('Roam',GAME),'octave':('Visit',GAME),'healing':('Enter the resort',GAME),'together':('Play together',DUO)}
C=lambda *l,b,big=False,**k:dict(id='card',lines=l,beats=b,big=big,**k); V=lambda i,b,o=0.:dict(id=i,beats=b,off=o)
END=('LEMURIA','LIVING EARTH')
E={'trailer':dict(clips=[C('Majestic Studios presents','a proposal for a living world',b=6),V('01-ridge',10),V('02-plan',13),V('03-signature',6),V('04-oak',5),V('05-octave',5),V('06-healing',6),V('07-bath',5),V('08-sound',6),V('09-gathering',6),V('10-water',6),V('11-farm',6),V('12-community',6),V('13-majestic',4),C('And this is the game','in development, not yet released',b=4),V('run',8),V('village',5,.6),V('garden',6),V('estate',7,.4),V('lake',7),V('together',13),V('14-sunset',9),C(*END,b=9,big=True)],marks=[(0,0),(6,1),(29,2),(59,1),(77,2),(97,0),(101,3),(147,4)]),
 'peek':dict(clips=[C('Majestic Studios presents','a proposal for a living world',b=4),V('01-ridge',7,.6),V('02-plan',9,2.),V('03-signature',6),V('06-healing',6),V('12-community',6),V('13-majestic',4),V('14-sunset',6),C(*END,b=7,big=True)],marks=[(0,0),(4,1),(20,2),(38,3),(48,4)]),
 'teaser':dict(clips=[C('What if the Earth could heal','',b=3),V('01-ridge',5,2.),V('02-plan',6,3.),V('03-signature',3,1.5),V('08-sound',3,1.),V('10-water',3,1.5),V('12-community',3,1.),V('run',3,2.6),V('lake',3,2.4),V('together',4,.2),V('14-sunset',4,2.),C(*END,b=5,big=True)],marks=[(0,0),(3,1),(8,2),(23,3),(36,4)]),
 'gameplay':dict(clips=[C('Lemuria: Living Earth','gameplay from the current development build',b=5),V('run',9),V('village',7),V('octave',7),V('garden',7),V('estate',8,.6),V('ridge',5,.5),V('healing',7),V('lake',7),V('together',13),V('14-sunset',6,1.),C(*END,b=9,big=True)],marks=[(0,0),(5,2),(28,3),(75,4)])}
def spline(P,u):
    P=np.array(P,float)
    if len(P)==2: return P[0]+(P[1]-P[0])*u
    Q=np.r_[[2*P[0]-P[1]],P,[2*P[-1]-P[-2]]]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P[:,:3],axis=0),axis=1)+.5)]; t=np.interp(u*d[-1],d,np.arange(len(P))); i=min(int(t),len(P)-2); f=t-i; a,b,c,e=Q[i:i+4]
    return .5*(2*b+(c-a)*f+(2*a-5*b+4*c-e)*f*f+(3*b-a-3*c+e)*f**3)
def font(n,s): return ImageFont.truetype(f'{ROOT}/fonts/{n}.ttf',s)
def src(i): return f'{ROOT}/renders/v2/{i[3:]}' if i[0].isdigit() else f'{ROOT}/renders/game/{i}'
_dis=None
def frame(i,k):
    """Frame k of a clip. Where only every second frame was rendered, the one between is made from its two neighbours by optical flow."""
    global _dis; d=src(i); f=f'{d}/{k:05d}.jpg'
    if os.path.exists(f): return cv2.imread(f),True
    a,b=f'{d}/{k-1:05d}.jpg',f'{d}/{k+1:05d}.jpg'
    if not os.path.exists(b): return (cv2.imread(a),False) if os.path.exists(a) else (None,False)
    A,Z=cv2.imread(a),cv2.imread(b); _dis=_dis or cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); ga,gz=[cv2.cvtColor(q,cv2.COLOR_BGR2GRAY) for q in(A,Z)]; f1,f2=_dis.calc(ga,gz,None),_dis.calc(gz,ga,None); h,w=ga.shape; X,Y=np.meshgrid(np.arange(w,dtype=np.float32),np.arange(h,dtype=np.float32))
    p=cv2.remap(A,X-f1[...,0]*.5,Y-f1[...,1]*.5,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); q=cv2.remap(Z,X-f2[...,0]*.5,Y-f2[...,1]*.5,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); return cv2.addWeighted(p,.5,q,.5,0),False
LIFT={'12-community':(1.28,1.05),'13-majestic':(1.25,1.06),'05-octave':(1.12,1.),'11-farm':(1.08,1.)}   # gamma lift, warmth
_lut={}
def grade(x,i=''):
    """Blender shots only: a light contrast curve, and a lift for the evening shots. Gameplay is never graded."""
    if i not in _lut: g,wm=LIFT.get(i,(1.04,1.01)); t=(np.arange(256)/255)**(1/g); q=t-.022*np.sin(2*np.pi*t); _lut[i]=(np.stack([np.clip(q*(2-wm),0,1),np.clip(q,0,1),np.clip(q*wm,0,1)],1)*255+.5).astype(np.uint8).reshape(1,256,3)
    return cv2.LUT(x,_lut[i])
def text(W,parts):
    """parts: (x,y,anchor,font,size,colour,text,tracking) in 4K pixels -> premultiplied layer cropped to its ink"""
    k=W/3840; L=Image.new('RGBA',(W,W*9//16),(0,0,0,0)); S=Image.new('RGBA',L.size,(0,0,0,0)); d=ImageDraw.Draw(L); e=ImageDraw.Draw(S)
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
def titles(W,i):
    n,cl=T[i]; g=not i[0].isdigit(); y=1640 if g else 1820; return text(W,[(170,y-10,'l','Cormorant-600',128,WH,n,2),(176,y+152,'l','Inter-600',52,WH,cl,1.5)])
def card(W,c):
    if c['big']: return [text(W,[(1920,640,'m','Cormorant-500',330,WH,c['lines'][0],70),(1920,1040,'m','Inter-500',78,GO,c['lines'][1],44)]),text(W,[(1920,1330,'m','Inter-500',50,WH,'A Majestic Studios concept film. Every building shown is a proposal: not built, not approved, and the land is not acquired.',1),(1920,1400,'m','Inter-500',50,WH,'Not surveyed and not georeferenced. People are digital characters.',1),(1920,1700,'m','Inter-500',38,SO,'Land: USGS 3DEP. Contains modified Copernicus Sentinel data 2024. © OpenStreetMap contributors, Microsoft. Buildings and music: original work.',1),(1920,1752,'m','Inter-500',38,SO,'People and movement: Microsoft Rocketbox (MIT), Quaternius (CC0). Plants, surfaces and skies: Poly Haven (CC0). Made with Blender Cycles, FFmpeg and the Living Earth game.',1)])]
    return [text(W,[(1920,960,'m','Cormorant-500',170,WH,c['lines'][0],6),(1920,1210,'m','Inter-500',54,GO,c['lines'][1],6)])]
PINS=[('Sacred spaces',3690,2950),('Majestic Studios',4302,3032),('Farm and market',4632,3152),('Healing resort',4900,3321),('Village',5030,3080),('Founders Estates',5650,3120)]
def pins(W):
    import world as w
    if not hasattr(pins,'c'):
        from importlib import util; pins.c={n:text(W,[(0,0,'l','Inter-600',46,WH,n,1.5)]) for n,_,_ in PINS}; pins.r=json.load(open(sorted(glob.glob(src('02-plan')+'/record-*.json'))[0])) if glob.glob(src('02-plan')+'/record-*.json') else None; pins.z={n:float(w.height(x,y)) for n,x,y in PINS}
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
def sound(ed,total):
    soft,hit=M.music(ed['marks'],total); N=soft.shape[1]; amb=np.zeros((2,N)); fx=np.zeros((2,N)); t=0.
    for c in ed['clips']:
        d=c['beats']*B/FPS; i=c['id']; o=c.get('off',0)
        if i=='card': M.bed(amb,t,M.wind(d,.5))
        elif i in('01-ridge','02-plan','14-sunset'): M.bed(amb,t,M.wind(d,1.3)); M.birds(amb,t,d,2.2)
        elif i in('08-sound','09-gathering'): M.bowl(fx,t+.1,57 if i[1]=='8' else 53,.55); M.bed(amb,t,M.wind(d,.18))
        elif i in('10-water','07-bath'): M.bed(amb,t,M.water(d,1.1)); M.birds(amb,t,d,1.6)
        elif i=='lake': M.bed(amb,t,M.water(d,.9)); M.steps(fx,t,np.arange(.1,2.,.42)); [M.splash(fx,t+q,.28) for q in np.arange(2.2,d-.2,.52)]
        else: M.bed(amb,t,M.wind(d,.6)); M.birds(amb,t,d,1.0)
        if i=='run': 
            j=3.2-o; M.steps(fx,t,[q for q in np.arange(.1,d,.34) if not j-.05<q<j+.75],'grass',.6)
            if 0<j<d-.7: M.steps(fx,t,[j+.78,j+.8],'earth',1.1)
        elif i in('village','estate','ridge','octave','healing'): M.steps(fx,t,np.arange(.15,d,.4),'earth' if i=='estate' else 'grass',.5)
        elif i=='garden': M.steps(fx,t,np.arange(.1,1.5,.42),'earth',.45); M.put(fx,M.pluck(86,.7),t+1.9,.3)
        elif i=='together': M.steps(fx,t,np.arange(3.6,d,.38),'grass',.5,-.15); M.steps(fx,t,np.arange(3.5,d,.39),'grass',.45,.4)
        elif i in('06-healing','12-community','03-signature'): M.steps(fx,t,np.arange(.2,d,.53),'earth',.16,.3)
        t+=d
    return soft,hit,amb,fx
def wav(p,x,ch=2):
    import wave; x=np.clip(x,-1,1); f=wave.open(p,'wb'); f.setnchannels(ch); f.setsampwidth(3); f.setframerate(M.SR); q=(x.T*8388607).astype('<i4'); f.writeframes(q.reshape(-1,1).view(np.uint8).reshape(-1,4)[:,:3].tobytes()); f.close()
def main():
    name=sys.argv[1]; proxy='--proxy' in sys.argv; ed=E[name]; W=1280 if proxy else 1920 if '--hd' in sys.argv else 3840; H=W*9//16; total=sum(c['beats'] for c in ed['clips'])*B/FPS; os.makedirs(ROOT+'/audio',exist_ok=True); os.makedirs(ROOT+'/out',exist_ok=True); A=f'{ROOT}/audio/{name}'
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
                if i[0].isdigit(): x=grade(x,i); x=(x*cv2.resize(vig,(x.shape[1],x.shape[0]))[...,None]).astype(np.uint8)
                img=cv2.resize(x,(W,H),interpolation=cv2.INTER_LANCZOS4 if W>x.shape[1] else cv2.INTER_AREA) if W!=x.shape[1] else x
                if i=='02-plan': draw_pins(img,W,o+k,13*B)
            if i=='card':
                for q,l in enumerate(tl): lay(img,l,min(1,max(0,(k-4-q*20)/14))*min(1,max(0,(n-k-(0 if c['big'] else 3))/10)))
            else: lay(img,tl,min(1,(k+1)/8))
            # breathe in from black at the first picture, out to black before the last card, soft joins into cards
            nx=ed['clips'][ci+1]['id'] if ci+1<len(ed['clips']) else None; pv=ed['clips'][ci-1]['id'] if ci else None; m=1.
            if i!='card' and pv=='card': m=min(1,(k+1)/(18 if ci==1 else 6))
            if i!='card' and nx=='card': m=min(m,(n-k)/14)
            if m<1: img=(img*m).astype(np.uint8)
            p.stdin.write(img.tobytes()); fr+=1
        log.append(dict(clip=i,start_s=round((fr-n)/FPS,3),seconds=round(n/FPS,3),kind='title card' if i=='card' else 'gameplay' if not i[0].isdigit() else T[i][1].split('  ·')[0].lower(),title=c.get('lines') or T[i][0],**({} if i=='card' else dict(rendered_frames=real,frames_between_by_optical_flow=n-real,on_screen_label=T[i][1]))))
    p.stdin.close(); p.wait(); json.dump(dict(film=name,seconds=round(fr/FPS,2),fps=FPS,size=[W,H],picture_source='Blender shots rendered at 1920x1080, gameplay captured at 1280x720, both enlarged (Lanczos) to this size; titles drawn at this size',clips=log),open(f'{ROOT}/out/{name}-edit.json','w'),indent=1); print(name,fr/FPS,'s in',round(time.time()-t0),'missing',missing)
if __name__=='__main__': main()
