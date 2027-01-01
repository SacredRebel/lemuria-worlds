# Mixamo FBX (Blender export) -> every joint, every frame, as plain numbers. three's loader drops a turn that has only one or two of its three angles.
import struct,zlib,sys,os,json,bisect
def parse(f):
    b=open(f,'rb').read();big=struct.unpack_from('<I',b,23)[0]>=7500
    def node(o):
        e,n,l=struct.unpack_from('<QQQ' if big else '<III',b,o);o+=24 if big else 12;k=b[o];o+=1
        if e==0:return None,o+k
        name=b[o:o+k].decode();o+=k;P=[]
        for _ in range(n):
            t=chr(b[o]);o+=1
            if t in'YCIFDL':
                fm={'Y':'<h','C':'<b','I':'<i','F':'<f','D':'<d','L':'<q'}[t];P.append(struct.unpack_from(fm,b,o)[0]);o+=struct.calcsize(fm)
            elif t in'SR':
                L=struct.unpack_from('<I',b,o)[0];o+=4;P.append(b[o:o+L]);o+=L
            else:
                c,en,cl=struct.unpack_from('<III',b,o);o+=12;d=b[o:o+cl];o+=cl
                P.append(struct.unpack('<%d%s'%(c,{'f':'f','d':'d','l':'q','i':'i','b':'b'}[t]),zlib.decompress(d) if en else d))
        ch=[]
        while o<e:
            c,o=node(o)
            if c is None:break
            ch.append(c)
        return (name,P,ch),e
    o=27;R={}
    while True:
        c,o=node(o)
        if c is None:return R
        R[c[0]]=c
def props(n):return {p[1][0].decode():p[1][4:] for q in n[2] if q[0]=='Properties70' for p in q[2]}
def dense(f):
    d=parse(f);ids={n[1][0]:n for n in d['Objects'][2]};con=[c[1] for c in d['Connections'][2]];M={i:n for i,n in ids.items() if n[0]=='Model'}
    up={c[1]:c[2] for c in con if c[0]==b'OO' and c[1] in M};cur={};nod={}
    for c in con:
        if c[0]==b'OP' and c[1] in ids:
            if ids[c[1]][0]=='AnimationCurve':cur.setdefault(c[2],{})[c[3].decode()[-1]]=ids[c[1]]
            elif ids[c[1]][0]=='AnimationCurveNode':nod.setdefault(c[2],{})[c[3].decode()]=c[1]
    T=lambda n:[t/46186158000 for t in next(k[1][0] for k in n[2] if k[0]=='KeyTime')];V=lambda n:next(k[1][0] for k in n[2] if k[0]=='KeyValueFloat')
    ts=[t for c in cur.values() for a in c.values() for t in(T(a)[0],T(a)[-1])];a0,a1=min(ts),max(ts);n=round((a1-a0)*30)+1;J=[]
    for i,m in M.items():
        p=props(m);assert not any(p.get(k,[0])!=[0,0,0] for k in('PreRotation','PostRotation') if k in p)
        o={'name':m[1][1].split(b'\0')[0].decode().replace('mixamorig:','').replace('mixamorig',''),'up':up.get(i,0),'id':i}
        for key,dflt in(('Lcl Translation',[0,0,0]),('Lcl Rotation',[0,0,0]),('Lcl Scaling',[1,1,1])):
            base=list(p.get(key,dflt));o[key[4]+'0']=base;cn=nod.get(i,{}).get(key)
            if cn is None:continue
            q=props(ids[cn]);L=[]
            for ax,b in zip('XYZ',base):
                c=cur.get(cn,{}).get(ax)
                if c is None:L.append([q.get('d|'+ax,[b])[0]]*n);continue
                t,v=T(c),V(c);r=[]
                for k in range(n):
                    x=a0+k/30;j=min(max(bisect.bisect_right(t,x)-1,0),len(t)-1);h=min(j+1,len(t)-1);u=0 if h==j else min(1,max(0,(x-t[j])/(t[h]-t[j])));r.append(v[j]+(v[h]-v[j])*u)
                L.append(r)
            o[key[4]]=[[round(L[a][k],5) for a in range(3)] for k in range(n)]
        J.append(o)
    return {'n':n,'joints':J}
for d in sys.argv[1:]:
    for f in sorted(os.listdir(d)):
        if f.endswith('.fbx'):json.dump(dense(d+'/'+f),open(d+'/'+f[:-4]+'.dense.json','w'))
