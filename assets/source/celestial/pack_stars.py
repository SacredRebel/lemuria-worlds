"""Packs the star catalogue into app/src/worlds/celestial/stars.ts. Six bytes a star: right ascension, declination, magnitude, B-V."""
import base64,json,struct
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3];J=json.loads((ROOT/'app/.cache/celestial/stars.6.json').read_text());clip=lambda v:max(0,min(255,round(v)));out=[]
for f in J['features']:
    ra,dec=f['geometry']['coordinates'];p=f['properties'];out.append(struct.pack('<HhBB',round(ra%360/360*65535),round(dec/90*32767),clip((float(p['mag'])+1.5)*32),clip((float(p.get('bv') or 0)+.4)*100)))
f=ROOT/'app/src/worlds/celestial/stars.ts';t=f"""// {len(out)} real stars to magnitude 6: Hipparcos places, brightness and colour, from d3-celestial (BSD-3-Clause, Olaf Frohn).
// Six bytes each: right ascension, declination, magnitude, B-V. Packed by assets/source/celestial/pack_stars.py.
export const STARS='{base64.b64encode(b''.join(out)).decode()}';
""";f.write_text(t);print(len(out),'stars')
