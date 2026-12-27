# Reads what measure.mjs wrote: speeds, reaction, foot sliding, stops, jump, frames.
import json,os,sys,math
OUT=os.environ.get('OUT','test-results/movement')
def run(n):
    d=json.load(open(f'{OUT}/{n}.json')); R=d['rows']; M=d['marks']; 
    if len(R)<50 or len(R[-1])<2: return print(n,'no body found, frames',len(R))
    k=len(R[-1])-1; R=[r for r in R if len(r)==k+1]
    path=[sum(math.dist((a[i+1][6],a[i+1][8]),(b[i+1][6],b[i+1][8])) for a,b in zip(R,R[1:]) if math.dist((a[i+1][6],a[i+1][8]),(b[i+1][6],b[i+1][8]))<3) for i in range(k)]
    # the player: moves most while keys are down, hardly before
    def mv(i,t0,t1): 
        q=[r for r in R if t0<=r[0]<=t1]; return math.dist((q[0][i+1][6],q[0][i+1][8]),(q[-1][i+1][6],q[-1][i+1][8])) if len(q)>1 else 0
    T={m:t for t,m in M}; w0,w1=T['walk'],T['walkstop']
    i=max(range(k),key=lambda i:mv(i,w0,w1)-mv(i,R[0][0],w0)*2+R[-1][i+1][12]*.01)
    P=[(r[0]/1000,)+tuple(r[i+1]) for r in R]; dt=[b[0]-a[0] for a,b in zip(P,P[1:])]; s=sorted(dt)
    H=[(p[7],p[8],p[9]) for p in P]; scale=1
    hd=[p[11]-min(p[2],p[5]) for p in P]; size=sorted(hd)[len(hd)//2]
    V=[math.hypot(H[j+1][0]-H[j][0],H[j+1][2]-H[j][2])/max(dt[j],1e-3) for j in range(len(dt))]
    def seg(a,b): return [j for j in range(len(dt)) if T[a]/1000<=P[j][0]<T[b]/1000]
    out=[f'{n:9} body {i}/{k} height {size:.2f}  fps {1/ (sum(dt)/len(dt)):.0f}  worst frame {s[-1]*1000:.0f}ms  95% {s[int(.95*len(s))]*1000:.0f}ms']
    def med(x): x=sorted(x); return x[len(x)//2] if x else 0
    for a,b in(('walk','walkstop'),('run','runturn'),('back','backstop')):
        q=seg(a,b); late=q[len(q)//2:]; v=med([V[j] for j in late]); 
        t=next((P[j][0]-T[a]/1000 for j in q if V[j]>.15*max(v,.1)),None); t9=next((P[j][0]-T[a]/1000 for j in q if V[j]>.9*max(v,.1)),None)
        # slide: ground covered by the lower foot while it is down, per step second
        slid=dist=0; g=lambda j:min(P[j][2],P[j][5]); 
        for j in late:
            L,Rf=P[j][1:4],P[j][4:7]; L2,R2=P[j+1][1:4],P[j+1][4:7]; f=(L,L2) if L[1]<Rf[1] else (Rf,R2); near=min(g(x) for x in range(max(0,j-25),min(len(P),j+25)))
            if g(j)>near+.035: continue
            
            slid+=math.hypot(f[1][0]-f[0][0],f[1][2]-f[0][2]); dist+=V[j]*dt[j]
        out.append(f'   {a:5} {v:.2f} m/s  first move {("%.0f"%(t*1000)) if t is not None else "-"}ms  90% speed {("%.0f"%(t9*1000)) if t9 is not None else "-"}ms  standing foot slides {slid/max(1e-3,sum(1 for j in late)*sum(dt)/len(dt))*100:.0f} cm each second ({100*slid/max(dist,.01):.0f}% of the way while down) ({dist:.1f} m)')
    # Step by step: how far a toe goes from where it came down until it lifts, the task's own limit (2 cm). A step counts from the picture after touching down to the one before the heel pulls it up.
    for a,b in (('walk','walkstop'),('run','runturn')):
        q=seg(a,b); q=q[len(q)//3:]; each=[]
        for o in (1,4):
            low=sorted(P[j][o+1] for j in q)[:max(1,len(q)//10)]; floor=low[len(low)//2] if low else 0; cur=[]
            for j in q+[None]:
                if j is not None and P[j][o+1]<floor+.012: cur.append(j); continue
                if len(cur)>6: cur=cur[2:-2]; each.append(max(math.dist((P[cur[0]][o],P[cur[0]][o+2]),(P[x][o],P[x][o+2])) for x in cur))
                cur=[]
        if each: out.append(f'   {a:5} toe moves while it stands, step by step: '+' '.join(f'{x*100:.1f}' for x in each)+' cm')
    for a,b in(('walkstop','run'),('runstop','back')):
        q=seg(a,b); v0=V[q[0]]; e=next((P[j][0]-T[a]/1000 for j in q if V[j]<.05*max(v0,.2)),None); far=math.hypot(H[q[-1]][0]-H[q[0]][0],H[q[-1]][2]-H[q[0]][2]); out.append(f'   {a} still after {("%.0f"%(e*1000)) if e else "-"}ms, {far:.2f} m on')
    q=seg('jump','end'); y0=H[q[0]][1]; out.append(f'   jump hips up {max(H[j][1] for j in q)-y0:.2f} m')
    # body heading from hips->path unavailable: pops = foot jump relative to hips per frame above 9 m/s
    pops=0
    for j in range(len(dt)):
        for o in(1,4):
            r=math.dist([P[j+1][o+c]-P[j+1][7+c] for c in range(3)],[P[j][o+c]-P[j][7+c] for c in range(3)])/max(dt[j],.004)
            if r>14: pops+=1
    out.append(f'   foot snaps (over 14 m/s against the hips): {pops}'); print('\n'.join(out))
for n in sys.argv[1:]:
    try: run(n)
    except Exception as e: print(n,'ERR',repr(e))
