"""Downloads the pinned, licensed inputs of the Celestial Kingdom into app/.cache/celestial. Nothing here is committed.
Usage: python3 fetch_sources.py [--cinematic]"""
import hashlib,io,json,os,sys,tarfile,urllib.request
HERE=os.path.dirname(os.path.abspath(__file__));CACHE=os.path.normpath(os.path.join(HERE,'../../../app/.cache/celestial'))
PINS=os.path.join(HERE,'sources.json')
TEX={'marble':'marble_01','rock':'cliff_side','grass':'grass_ground','floor':'marble_mosaic_tiles'}
MAPS={'Diffuse':'diff','nor_gl':'nor','Rough':'rough'}
FIXED={'d3-celestial-license.txt':'https://raw.githubusercontent.com/ofrohn/d3-celestial/master/LICENSE',
 'stars.6.json':'https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/stars.6.json',
 'moon.jpg':'https://raw.githubusercontent.com/mrdoob/three.js/r176/examples/textures/planets/moon_1024.jpg'}
FONTS={'marcellus.woff2':('marcellus','marcellus-latin-400-normal'),'alegreya-500.woff2':('alegreya-sans','alegreya-sans-latin-500-normal'),'alegreya-700.woff2':('alegreya-sans','alegreya-sans-latin-700-normal')}
def get(u):
    with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'generic-client'}),timeout=120) as r:return r.read()
def main():
    os.makedirs(CACHE,exist_ok=True);pins=json.load(open(PINS)) if os.path.exists(PINS) else {}
    want=dict(FIXED)
    for res in(['1k','4k'] if '--cinematic' in sys.argv else ['1k']):
        for k,slug in TEX.items():
            if all(f'{k}_{m}_{res}.jpg' in pins for m in MAPS.values()):
                want.update({f'{k}_{m}_{res}.jpg':pins[f'{k}_{m}_{res}.jpg']['url'] for m in MAPS.values()});continue
            f=json.loads(get('https://api.polyhaven.com/files/'+slug))
            for a,m in MAPS.items():want[f'{k}_{m}_{res}.jpg']=f[a][res]['jpg']['url']
    for name,url in want.items():
        p=os.path.join(CACHE,name);b=open(p,'rb').read() if os.path.exists(p) else get(url);h=hashlib.sha256(b).hexdigest()
        if name in pins and pins[name]['sha256']!=h:raise SystemExit(f'{name}: the file at {url} is not the pinned one')
        pins[name]={'url':url,'sha256':h};open(p,'wb').write(b);print(name,len(b)//1024,'KB')
    os.makedirs(os.path.join(CACHE,'fonts'),exist_ok=True) # open fonts for the standalone page, out of pinned npm packages
    for name,(pkg,file) in FONTS.items():
        p=os.path.join(CACHE,'fonts',name);url=f'https://registry.npmjs.org/@fontsource/{pkg}/-/{pkg}-6.0.0.tgz'
        b=open(p,'rb').read() if os.path.exists(p) else tarfile.open(fileobj=io.BytesIO(get(url))).extractfile(f'package/files/{file}.woff2').read();h=hashlib.sha256(b).hexdigest()
        if name in pins and pins[name]['sha256']!=h:raise SystemExit(f'{name} is not the pinned file')
        pins[name]={'url':url,'sha256':h};open(p,'wb').write(b);print(name,len(b)//1024,'KB')
    json.dump(pins,open(PINS,'w'),indent=1,sort_keys=True)
main()
