"""Poly Haven CC0 skies at 1k for real time, 2k stays for renders. skies.py HDRIDIR OUT"""
import bpy,sys,os
os.makedirs(sys.argv[2],exist_ok=True)
for a,b in dict(morning='kloofendal_28d_misty_puresky',day='kloofendal_48d_partly_cloudy_puresky',gold='qwantani_dawn_puresky',night='rogland_moonlit_night').items(): i=bpy.data.images.load(f'{sys.argv[1]}/{b}_2k.hdr');i.scale(1024,512);i.file_format='HDR';i.save(filepath=f'{sys.argv[2]}/{a}.hdr');print(a,os.path.getsize(f'{sys.argv[2]}/{a}.hdr')//1024,'KB')
