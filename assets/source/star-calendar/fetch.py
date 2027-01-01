"""Downloads every scan and body this world is built from, and refuses any file that is not the one it was made with.
python3 fetch.py WORKDIR      (reads sources.lock.json beside this file; about 750 MB)"""
import json,os,sys,hashlib,urllib.request
from concurrent.futures import ThreadPoolExecutor
W=sys.argv[1];L=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sources.lock.json')))
sha=lambda b:hashlib.sha256(b).hexdigest()
def get(e):
    p=os.path.join(W,e['path'])
    if os.path.exists(p) and sha(open(p,'rb').read())==e['sha256']: return
    for k in range(4):
        try: b=urllib.request.urlopen(urllib.request.Request(e['url'],headers={'User-Agent':'asset-build/1.0'}),timeout=120).read();break
        except Exception as x:
            if k==3: raise
    if sha(b)!=e['sha256']: raise SystemExit('Changed at its source, not used: '+e['url'])
    os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(b)
with ThreadPoolExecutor(6) as x: list(x.map(get,L))
print(len(L),'files, all as recorded')
