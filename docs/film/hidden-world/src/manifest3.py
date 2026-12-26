"""python manifest3.py : reference bible (each building <-> source model) and source manifest for the L74-07 films."""
import sys,json,hashlib,os,subprocess,glob; sys.path.insert(0,'/home/user/film/src'); import shots2,shots3,edit3 as E
F='/home/user/film'; P={p['model']:p for p in json.load(open(F+'/placements-used.json'))}
import shots as s1
B={'dawn':None,'ridge':None,'plan':'all','descend':'all','night':'all','lake':None,'street':'village-02-visitor-centre','hall':'l63-ce-03-gathering-hall','community':s1.LIB,'water':s1.WG,'signature':s1.SE,'greatroom':s1.SE,'oak':s1.OAK,'healing':s1.HC,'bath':s1.BATH,'retreat':'resort-still-water-pavilion','farm':s1.AG,'orchard':'l63-ag-05-food-forest-field-station','majestic':s1.MJ,'amphi':'amphitheatre','sound':s1.SND,'gathering':s1.GTH,'gate':'central-sanctuary','door':'grand-temple','nave':'grand-temple','waterroom':'water-chamber','lotus':'lotus-court','meditation':'meditation-pavilions','observatory':'celestial-pavilion',**{k:k+'-chamber' for k in('earth','solar','air','resonance','celestial','silence')}}
sha=lambda f:hashlib.sha256(open(f,'rb').read()).hexdigest()
def rel(f):
    for a,b in(('/home/user/bms-new/','black-mountain-spatial@06f2186:'),('/home/user/sacredrebel/black-mountain-spatial/','black-mountain-spatial@dcadb6e:'),('/home/user/lemuria-worlds/','lemuria-worlds@5c1a3e4:')): f=f.replace(a,b)
    return f
rows=[]; L=['# Lemuria: The Hidden World. Reference bible','','Mission L74-07. Every building in the film is an existing project model at its recorded place. **Everything is a proposal: not built, not surveyed, not approved, land not acquired.** Positions are candidates.','','| Seconds | Shot | On-screen name | Building model | Source file | x, y (pack metres) | Frames rendered / total | Label |','|---|---|---|---|---|---|---|---|']; t=0.
for c in E.E['film']['clips']:
    d=c['beats']*16/24; i=c['id']; 
    if i=='card': L.append(f'| {t:.1f} to {t+d:.1f} | end card | | | | | | |'); t+=d; continue
    m=B[i]; p=P.get(m) if m and m!='all' else None; n=c['beats']*16; o=round(c.get('off',0)*24); got=sum(os.path.exists(f'{E.src(i)}/{o+k:05d}.jpg') for k in range(n)); r=dict(shot=i,start_s=round(t,2),seconds=round(d,2),name=E.T[i][0],label=E.T[i][1],model=m,source=rel(p['file']) if p else ('all placed models' if m else 'USGS 3DEP land, lidar tree positions'),sha256=sha(p['file']) if p else None,x=p and p['x'],y=p and p['y'],frames_rendered=got,frames_in_cut=n,new_for_L74_07=i in E.V3); rows.append(r)
    L.append(f"| {t:.1f} to {t+d:.1f} | {i} | {r['name']} | {m or 'land only'} | {r['source']} | {'%.0f, %.0f'%(p['x'],p['y']) if p else ''} | {got} / {n} | {r['label'].split('  ·')[0]} |"); t+=d
L+=['','## Asked for in the storyboard, not found, so not shown','',
'- **Underground meditation spaces**: the project has no such model. The meditation pavilions stand in.',
'- **Hidden mountain sanctuary**: no model by that name. The Lotus Court and Gathering Sanctuary carry it.',
'- **Carved gateways**: no carved gateway model exists. The real stone gateway of the Gathering Sanctuary is shown, without carving.',
'- **Music rooms, film stage interiors, workshops**: the Majestic Studios model is an empty shell inside. The exterior and the amphitheatre are shown.',
'- **Cafes and shopfronts**: the shop row model exists but trees hide it at street level. The village square is shown.',
'- **Temple of the White Buffalo**: held until there is written Lakota and Chumash permission. None was found.',
'- **L71-02 chamber models, L71-03 craft library, L71-06 district modules**: the L72-06 package itself records them as not recovered.',
'- **163 buildings**: the L63 register lists 163 buildings among 199 records, but 99 of the 199 are massing only, with no drawing. '+str(len(P))+' different models at '+str(len(json.load(open(F+'/placements-used.json'))))+' places are in the film world.']
os.makedirs(F+'/pack3',exist_ok=True); open(F+'/pack3/REFERENCE-BIBLE.md','w').write('\n'.join(L)+'\n'); json.dump(dict(mission='L74-07',paid_generation_used=False,native_render='1920x1080',shots=rows),open(F+'/pack3/source-manifest.json','w'),indent=1); print(len(rows),'shots; missing models:',[r['shot'] for r in rows if r['model'] not in(None,'all') and not r['sha256']])
