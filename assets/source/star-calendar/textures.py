"""Shared runtime textures in three sizes. textures.py TEX CARVE FLTEX OUT"""
import sys,os;from PIL import Image;from concurrent.futures import ThreadPoolExecutor
import re;T,C,FL,OUT=sys.argv[1:5];src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bl.py')).read();STONE=dict(re.findall(r"(\w+)=\('(\w+)',\(",src))
jobs=[]
sets={**{k:[f'{T}/{v}/{q}_2k.jpg' for q in('Diffuse','nor_gl','arm')] for k,v in STONE.items()},'carved':[f'{C}/carved_{q}.jpg' for q in('color','normal','arm')],**{k:[f'{T}/{v}/{q}_2k.jpg' for q in('Diffuse','nor_gl','arm')] for k,v in dict(moss='mossy_rock',mud='brown_mud_leaves_01',grass='forrest_ground_01').items()}}
for s in(512,1024,2048):
    os.makedirs(f'{OUT}/{s}',exist_ok=True)
    for k,f in sets.items(): jobs+=[(p,f'{OUT}/{s}/{k}_{q}.webp',s if k!='carved' else min(4096,s*2),90 if q=='nor' else 80) for p,q in zip(f,('color','nor','arm'))]
def go(j):
    p,o,s,q=j;i=Image.open(p).convert('RGB');s=min(s,i.size[0]);i.resize((s,s),Image.LANCZOS).save(o,quality=q,method=4)
with ThreadPoolExecutor(3) as e: list(e.map(go,jobs))
for k in(512,1024,2048): print(k,sum(os.path.getsize(f'{OUT}/{k}/{f}') for f in os.listdir(f'{OUT}/{k}'))//2**20,'MB')
