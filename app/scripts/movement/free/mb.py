"""Runs NVIDIA's MotionBricks (SOMA, NVIDIA Open Model Agreement) on the processor: poses in, the movement between them out.
   jobs.json: {jobs:[{name, ctx:[frame*4], tgt:[frame*1..4], tokens:[6..16], fix:bool}]}   frame: {p:[x,y,z], R:[30*9]} world, y up, metres"""
import json,os,sys,numpy as np,onnxruntime as ort
z=np.load(os.environ['LAB']+'/somaskel.npz');names=[str(n) for n in z['names']];par=z['par'];rest=z['rest'].astype(np.float64)
M=json.load(open(os.environ['LAB']+'/motionbricks/motionbricks/assets/onnx/soma/soma_n1.json'))['joint_names']
G=[]
for i in range(len(names)):
    m=rest[i].copy(); G.append(m if par[i]<0 else m@G[par[i]])   # row vectors
P=np.array([g[3,:3] for g in G])*.01;R0=np.array([g[:3,:3].T for g in G])   # column convention rotation
ix=[names.index(n) for n in M];up=[]
for i in ix:
    a=par[i]
    while a>=0 and a not in ix:a=par[a]
    up.append(ix.index(a) if a>=0 else -1)
RP=P[ix];RR=R0[ix];OFF=np.array([np.zeros(3) if u<0 else RR[u].T@(RP[j]-RP[u]) for j,u in enumerate(up)])
def fk(p,R):
    o=np.zeros((30,3));o[0]=p
    for j in range(1,30):o[j]=o[up[j]]+R[up[j]]@OFF[j]
    return o
def yawm(a):c,s=np.cos(a),np.sin(a);return np.array([[c,0,s],[0,1,0],[-s,0,c]])
LL,RL=M.index('LeftLeg'),M.index('RightLeg')
def head(J):a=J[RL]-J[LL];a[1]=0;a/=np.linalg.norm(a)+1e-9;f=np.cross([0,1,0],a);return np.arctan2(f[0],f[2])
def six(v):
    x=v[:3]/np.linalg.norm(v[:3]);zz=np.cross(x,v[3:]);zz/=np.linalg.norm(zz);return np.stack([x,np.cross(zz,x),zz],1)
def quat(R):from scipy.spatial.transform import Rotation as Q;return Q.from_matrix(R)
def wrap(a):return np.arctan2(np.sin(a),np.cos(a))
S=None
def session():
    global S
    if S is None:
        o=ort.SessionOptions();o.intra_op_num_threads=int(os.environ.get('MBT','4'));o.log_severity_level=3;S=ort.InferenceSession(os.environ['LAB']+'/soma_fp32.onnx',o,providers=['CPUExecutionProvider'])
    return S
def run(ctx,tgt,tokens=None,fix=True,poses=True):
    F=[(np.array(f['p'],float),np.array(f['R'],float).reshape(30,3,3)) for f in ctx+tgt];nt=len(tgt)
    J=[fk(*f) for f in F];o=J[3][0].copy();o[1]=0;al=head(J[3])-np.arctan2(1.,0.);A=yawm(al)   # model = A^-1 (world - o)
    while len(F)<8:F.append(F[-1]);J.append(J[-1])
    g=np.zeros((1,8,5),np.float32);l=np.zeros((1,8,4),np.float32);b=np.zeros((1,8,267),np.float32);hs=[];Js=[]
    for i in range(8):Js.append((J[i]-o)@A);hs.append(head(Js[i]))
    for i in range(8):
        n=i if i==3 else min(i+1,7);h=Js[i][0];d=wrap(hs[n]-hs[i])
        g[0,i]=[*h,np.cos(hs[i]),np.sin(hs[i])];l[0,i]=[d*30,(Js[n][0][0]-h[0])*30,(Js[n][0][2]-h[2])*30,h[1]]
        q=Js[i][1:].copy();q[:,0]-=h[0];q[:,2]-=h[2];b[0,i,:87]=q.ravel();Rm=np.einsum('ij,kjl->kil',A.T,F[i][1]);b[0,i,87:]=np.concatenate([Rm[:,:,0],Rm[:,:,1]],1).ravel()
    has=np.array([[1]*(4+nt)+[0]*(4-nt)],np.int32);hl=has.copy();hl[0,3]=0;hl[0,3+nt]=0
    hp=has.copy()
    if not poses:hp[0,4:]=0
    allow=np.array([[1 if (t in tokens if tokens else True) else 0 for t in range(6,17)]],np.int32)
    out,k=session().run(['pred_global_motions','pred_num_tokens'],{'global_root_values':g,'has_global_root_values':has,'local_root_values':l,'has_local_root_values':hl,'local_poses':b,'has_local_poses':hp,'allowed_pred_num_tokens':allow})
    n=int(np.ravel(k)[0])*4;X=out[0,3:n-3].astype(float);res=[]
    for x in X:
        R=np.stack([six(x[92+j*6:98+j*6]) for j in range(30)]);res.append([A@x[:3]+o,np.einsum('ij,kjl->kil',A,R),np.clip(x[-4:],0,1)])
    if fix: # the ends meet the poses that were asked for; the difference is spread over the movement
        N=len(res);from scipy.spatial.transform import Rotation as Q
        a0=(F[3][0]-res[0][0]);a1=(F[4][0]-res[-1][0]);d0=[(Q.from_matrix(F[3][1][j]@res[0][1][j].T)).as_rotvec() for j in range(30)];d1=[(Q.from_matrix(F[4][1][j]@res[-1][1][j].T)).as_rotvec() for j in range(30)]
        for i,r in enumerate(res):
            u=i/(N-1);r[0]=r[0]+a0*(1-u)+a1*u;r[1]=np.stack([Q.from_rotvec(d0[j]*(1-u)).as_matrix()@Q.from_rotvec(d1[j]*u).as_matrix()@r[1][j] for j in range(30)])
    return res
def chain(ctx,v,n,tokens=(10,),keep=20,h=.92,poses=None,rate=1.,until=1e9):
    """One movement after the other, straight ahead at v (m/s): only the way of the hips is asked for, or the poses given as well."""
    all=[dict(f) for f in ctx];k=0
    while len(all)<n:
        c=all[-4:];p=np.array(c[-1]['p']);L=tokens[0]*4-6;vv=v[min(len(v)-1,len(all)*len(v)//n)] if isinstance(v,list) else v
        t=[{'p':[0,h,p[2]+vv*(L+i)/30],'R':(poses[int((len(all)+L+i)*rate)%len(poses)]['R'] if poses and len(all)<until else ctx[-1]['R'])} for i in range(4)]
        P=poses if poses and len(all)<until else None
        if P:
            for i,q in enumerate(t):e=P[int((len(all)+L+i)*rate)%len(P)]['p'];q['p'][1]=e[1];q['p'][0]=e[0]
        r=run(c,t,tokens,False,P is not None)
        for q in r[:keep]:all.append({'p':q[0].tolist(),'R':q[1].ravel().tolist(),'c':q[2].tolist()})
    return all
def work(J):
    out={};pk=lambda f:{'p':[round(float(v),5) for v in f['p']],'R':[round(float(v),5) for v in f['R']],'c':[float(v) for v in f.get('c',[0]*4)]}
    for j in J['jobs']:
        if 'v' in j:out[j['name']]=[pk(f) for f in chain(j['ctx'],j['v'],j['n'],j.get('tokens',(10,)),j.get('keep',20),j.get('h',.92),j.get('poses'),j.get('rate',1.),j.get('until',1e9))]
        else:out[j['name']]=[pk({'p':p,'R':R.ravel(),'c':c}) for p,R,c in run(j['ctx'],j['tgt'],j.get('tokens'),j.get('fix',True),j.get('poses',True))]
    return out
json.dump({'names':M,'up':up,'P':RP.tolist(),'R':RR.reshape(30,9).tolist(),'OFF':OFF.tolist()},open(os.environ['LAB']+'/somarest.json','w'))

if __name__=='__main__':
    if sys.argv[1]=='serve':  # stays open, so that the model is read only once
        from http.server import BaseHTTPRequestHandler,HTTPServer
        class H(BaseHTTPRequestHandler):
            def do_POST(q):
                try:b=json.dumps(work(json.loads(q.rfile.read(int(q.headers['Content-Length']))))).encode();q.send_response(200)
                except Exception as e:b=repr(e).encode();q.send_response(500)
                q.send_header('Content-Length',str(len(b)));q.end_headers();q.wfile.write(b)
            def log_message(q,*a):pass
        session();HTTPServer(('127.0.0.1',int(sys.argv[2])),H).serve_forever()
    json.dump(work(json.load(open(sys.argv[1]))),open(sys.argv[2],'w'))
