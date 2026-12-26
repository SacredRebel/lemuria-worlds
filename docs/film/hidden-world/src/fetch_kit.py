"""Downloads the photo-scanned kit: Poly Haven (CC0). Writes lib/kit.json with every file's md5 as published."""
import json,urllib.request,concurrent.futures as cf,os,hashlib
D='/home/user/film/lib/ph'; H={'User-Agent':'film-asset-fetch'}
get=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=H),timeout=120).read()
MODELS={k:'1k' for k in 'grass_medium_01 grass_medium_02 grass_bermuda_01 wild_rooibos_bush weed_plant_02 dandelion_01 celandine_01 flower_gazania flower_ursinia flower_heliophila shrub_02 shrub_03 shrub_04 searsia_burchellii searsia_lucida tree_small_02 island_tree_01 island_tree_02 jacaranda_tree fern_02 namaqualand_stones_01 rock_moss_set_01'.split()}
TEX='white_stucco_02 plastered_wall beige_wall_001 grey_plaster_03 japanese_cedar_planks oak_veneer_01 oak_wood_planks brown_planks_08 box_profile_metal_sheet grey_roof_01 concrete_wall_008 stone_wall_04 monastery_stone_floor concrete_pavers pavement_02 grass_path_2 forrest_ground_01 brown_mud_leaves_01 dry_ground_01 aerial_grass_rock rocky_terrain_02 gravel_ground_01 rough_linen bark_brown_02 rammed_earth'.split()
HDRI='kloofendal_48d_partly_cloudy_puresky qwantani_late_afternoon_puresky kloofendal_38d_partly_cloudy_puresky evening_road_01_puresky belfast_sunset_puresky qwantani_sunset_puresky autumn_field_puresky'.split()
J=[]
def plan(a,kind):
    try: f=json.loads(get('https://api.polyhaven.com/files/'+a))
    except Exception as e: print('skip',a,e); return []
    if kind=='m': b=f['blend'][MODELS[a]]['blend']; out=[(b['url'],f'{D}/models/{a}/{a}.blend',b['md5'])]+[(v['url'],f'{D}/models/{a}/{k}',v['md5']) for k,v in b['include'].items()]; out+=[(f['dry_diff']['1k']['jpg']['url'],f'{D}/models/{a}/textures/{a}_dry_diff_1k.jpg',f['dry_diff']['1k']['jpg']['md5'])] if 'dry_diff' in f else []; return out
    if kind=='t': return [(f[k]['2k']['jpg']['url'],f'{D}/tex/{a}_{n}.jpg',f[k]['2k']['jpg']['md5']) for k,n in(('Diffuse','diff'),('nor_gl','nor'),('Rough','rough')) if k in f]
    return [(f['hdri']['4k']['hdr']['url'],f'{D}/hdri/{a}.hdr',f['hdri']['4k']['hdr']['md5'])]
def pull(j):
    u,p,m=j; os.makedirs(os.path.dirname(p),exist_ok=True)
    if not(os.path.exists(p) and hashlib.md5(open(p,'rb').read()).hexdigest()==m):
        b=get(u); assert hashlib.md5(b).hexdigest()==m,p; open(p,'wb').write(b)
    return dict(url=u,file=os.path.relpath(p,'/home/user/film'),md5=m,size=os.path.getsize(p))
with cf.ThreadPoolExecutor(8) as e:
    for r in e.map(lambda q:plan(*q),[(a,'m') for a in MODELS]+[(a,'t') for a in TEX]+[(a,'h') for a in HDRI]): J+=r
    R=list(e.map(pull,J))
json.dump(dict(source='polyhaven.com',licence='CC0 1.0',files=R),open('/home/user/film/lib/kit.json','w'),indent=1); print(len(R),'files',sum(r['size'] for r in R)/1e6,'MB')
