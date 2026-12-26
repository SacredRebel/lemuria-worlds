"""The film's music and sound, written in code (numpy only): no samples, no recordings, no outside material.
score.build(sections, total) -> stems. 90 beats a minute; one beat is 16 film frames."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000; BEAT=60/90; R=np.random.default_rng(90)
def bp(x,lo,hi,n=2): return sosfilt(butter(n,[lo,hi],'band',fs=SR,output='sos'),x)
def lp(x,f,n=2): return sosfilt(butter(n,f,'low',fs=SR,output='sos'),x)
def hp(x,f,n=2): return sosfilt(butter(n,f,'high',fs=SR,output='sos'),x)
def hz(m): return 440*2**((m-69)/12)
def env(n,a,r):
    e=np.ones(n); a=min(int(a*SR),n//2); r=min(int(r*SR),n-a); e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2; e[n-r:]=np.cos(np.linspace(0,np.pi/2,r))**2; return e
def put(b,x,t,g=1.,pan=0.):
    """Placed in space: level and arrival time differ between the ears, as they would for a real source."""
    i=int(t*SR)
    if i>=b.shape[1] or i<0: return
    th=(pan+1)*np.pi/4; d=int(abs(pan)*.0006*SR); n=min(len(x),b.shape[1]-i-40)
    if n<=0: return
    b[0,i+(d if pan>0 else 0):i+(d if pan>0 else 0)+n]+=x[:n]*g*np.cos(th); b[1,i+(d if pan<0 else 0):i+(d if pan<0 else 0)+n]+=x[:n]*g*np.sin(th)
def strings(m,dur,bright=1800,vib=5.1):
    n=int(dur*SR); t=np.arange(n)/SR; x=np.zeros(n)
    for c in(-7,-3,0,4,8):
        f=hz(m)*2**(c/1200); ph=2*np.pi*f*t+.22*np.minimum(t,1)*np.sin(2*np.pi*(vib+c*.03)*t+c)*f/200+R.uniform(0,6.28)
        for k in range(1,9): 
            if f*k<9000: x+=np.sin(k*ph)/k**1.25
    return lp(x,bright)*.05
def choir(m,dur):
    n=int(dur*SR); t=np.arange(n)/SR; x=np.zeros(n)
    for c in(-9,0,7):
        f=hz(m)*2**(c/1200); ph=2*np.pi*f*t+.5*np.sin(2*np.pi*4.7*t+c)
        for k in range(1,14):
            q=f*k
            if q<5000: x+=np.sin(k*ph)*(np.exp(-((q-620)/170)**2)+.55*np.exp(-((q-1080)/210)**2)+.18*np.exp(-((q-2600)/350)**2)+.03)
    return x*.06
def pluck(m,dur=2.4,b=.5):
    n=int(dur*SR); t=np.arange(n)/SR; f=hz(m); x=sum(np.sin(2*np.pi*f*k*np.sqrt(1+.0004*k*k)*t+k)*np.exp(-t*(1.3+k*1.1))/k**(1.6-b) for k in range(1,9)); x[:200]*=np.linspace(0,1,200); return x*.22
def drum(f=52,dur=1.6,snap=.4):
    n=int(dur*SR); t=np.arange(n)/SR; x=np.sin(2*np.pi*(f*t+f*.9*(1-np.exp(-t*18))/18*3))*np.exp(-t*3.2); x+=lp(R.normal(size=n),900)*np.exp(-t*26)*snap; return np.tanh(x*1.4)
def shaker(): n=int(.09*SR); return hp(R.normal(size=n),6000)*np.exp(-np.arange(n)/SR*55)*.4
def sub(m,dur): n=int(dur*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*hz(m)*t)+.35*np.sin(4*np.pi*hz(m)*t))*.3
def riser(dur): n=int(dur*SR); t=np.linspace(0,1,n); x=R.normal(size=n); o=np.zeros(n); 
def swell(dur):
    n=int(dur*SR); t=np.linspace(0,1,n); x=hp(R.normal(size=n),900); return lp(x,5200)*t**3*.35
def room(b,sec=3.2,mix=.3):
    n=int(sec*SR); t=np.arange(n)/SR; o=b.copy()
    for c in(0,1): ir=lp(np.random.default_rng(c+1).normal(size=n)*np.exp(-t*2.1),6500); ir[:int(.018*SR)]=0; ir/=np.sqrt((ir**2).sum()); o[c]+=fftconvolve(b[c],ir)[:b.shape[1]]*mix
    return o
# D minor to F major; the last part lifts. (bass, pad notes, melody)
CH=[(38,(50,57,62,65),(74,77,81)),(34,(46,53,58,62),(74,77,82)),(41,(53,57,60,65),(72,77,81)),(36,(48,55,60,64),(72,76,79))]
UP=[(41,(53,57,60,65),(77,81,84)),(36,(48,55,60,64),(76,79,84)),(38,(50,57,62,65),(77,81,86)),(34,(46,53,58,62),(77,82,86))]
MEL=[(0,0),(1.5,1),(2,2),(3,1)]
def music(marks,total):
    """marks: [(beat, level)] level 0 still air, 1 awe, 2 journey, 3 play, 4 arrival"""
    N=int((total+.5)*SR); soft=np.zeros((2,N)); hit=np.zeros((2,N)); beats=int(np.ceil(total/BEAT)); lv=lambda b:[l for q,l in marks if q<=b][-1]
    for bar in range(0,beats,4):
        t=bar*BEAT; v=lv(bar); C=(UP if v>=3 else CH)[(bar//4)%4]; d=4*BEAT+1.2; left=total-t
        if left<1.4: break
        d=min(d,left); g=[.55,.8,.9,.85,1.1][v]
        for i,m in enumerate(C[1]): x=strings(m,d,900+v*600)*env(int(d*SR),.9 if v<3 else .25,1.1); put(soft,x,t,g,(-.6,-.2,.25,.65)[i])
        put(soft,sub(C[0]-0,d)*env(int(d*SR),.3,.9),t,.5+.12*v)
        if v in(1,2,4): 
            for i,m in enumerate(C[1][1:]): x=choir(m+12,d)*env(int(d*SR),1.1,1.2); put(soft,x,t,.55 if v<4 else .9,(-.5,0,.5)[i])
        if v>=1:
            for q,k in MEL: put(soft,pluck(C[2][k%3]),t+q*BEAT,.34 if v<3 else .24,-.3+.2*k)
        if v>=2:
            for e in range(8 if v<3 else 16):
                st=BEAT/2 if v<3 else BEAT/4; m=C[1][[0,2,1,3,2,1,3,2][e%8]]+12; put(soft,pluck(m,.9,.2),t+e*st,.13 if v<3 else .17,.55*np.sin(e*1.3))
        if v>=2:
            pat={2:[(0,1),(2.5,.6)],3:[(0,1),(.75,.5),(1.5,.8),(2,.9),(2.75,.5),(3.5,.75)],4:[(0,1.2),(2,.9),(3,.6),(3.5,.7)]}[v]
            for q,a in pat: put(hit,drum(50 if q==0 else 64),t+q*BEAT,.62*a,.25*np.sin(q*5))
        if v==3:
            for e in range(16): put(hit,shaker(),t+e*BEAT/4,.22*(1.4 if e%4==2 else .8),.5 if e%2 else -.4)
            for q in(1,3): put(hit,bp(R.normal(size=int(.25*SR)),900,5200)*np.exp(-np.arange(int(.25*SR))/SR*22),t+q*BEAT,.2)
    for (q,l),(_,p) in zip(marks[1:],marks): 
        if l>p: put(hit,swell(2.2),q*BEAT-2.2,.5); put(hit,drum(38,2.6,.6),q*BEAT,1.)
    e=np.ones(N); k=int(2.6*SR); z=int(total*SR); e[z-k:z]=np.linspace(1,0,k)**1.6; e[z:]=0
    return room(soft,3.6,.42)*e,room(hit,1.7,.22)*e
# ---------- places ----------
def noise(n,a,b): return bp(R.normal(size=n),a,b)
def slow(n,lo,hi,sec=2.): k=max(2,int(n/SR/sec)+2); return np.interp(np.linspace(0,k-1,n),np.arange(k),R.uniform(lo,hi,k))
def wind(d,g=1.): n=int(d*SR); return np.stack([noise(n,120,700)*slow(n,.3,1.)+noise(n,700,2400)*slow(n,.02,.22) for _ in(0,1)])*.22*g
def bird(kind):
    d=.09 if kind else .22; n=int(d*SR); t=np.arange(n)/SR; f=(3200+1500*np.sin(2*np.pi*t/d*(1.5 if kind else .8))) if kind else 2300+700*np.cos(np.pi*t/d); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.hanning(n)*.16
def birds(b,t0,d,rate=1.1):
    t=t0+.2
    while t<t0+d-.3:
        p=R.uniform(-.9,.9); k=int(R.integers(2)); 
        for i in range(int(R.integers(2,6))): put(b,bird(k),t+i*.13,R.uniform(.12,.4),p)
        t+=R.exponential(rate)+.25
def water(d,g=1.): n=int(d*SR); return np.stack([noise(n,350,1500)*slow(n,.4,1.,.35)+noise(n,1500,5000)*slow(n,.05,.5,.12) for _ in(0,1)])*.2*g
def steps(b,t0,times,surface='grass',g=.5,pan=0.):
    for i,t in enumerate(times):
        n=int(.13*SR); e=np.exp(-np.arange(n)/SR*(28 if surface=='grass' else 45)); x=(noise(n,700,5200) if surface=='grass' else noise(n,200,1900)+.6*noise(n,60,200))*e; put(b,x,t0+t,g*(1 if i%2 else .85),pan+(.12 if i%2 else -.12))
def splash(b,t,g=.5): n=int(.6*SR); put(b,noise(n,500,4500)*np.exp(-np.arange(n)/SR*7),t,g)
def bed(b,t0,x,fade=.35):
    i=int(t0*SR); n=min(x.shape[1],b.shape[1]-i); f=min(int(fade*SR),n//2); e=np.ones(n); e[:f]=np.linspace(0,1,f); e[n-f:]=np.linspace(1,0,f); b[:,i:i+n]+=x[:,:n]*e
def bowl(b,t,m=57,g=.3):
    n=int(5*SR); q=np.arange(n)/SR; x=sum(np.sin(2*np.pi*hz(m)*r*q+r)*np.exp(-q*(.6+.5*r))*a for r,a in((1,1),(1.003,.7),(2.71,.5),(5.2,.22))); put(b,x*.3,t,g,.2)
