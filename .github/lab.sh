set -u
cd app; R="node scripts/render-check.mjs"; T="$RUNNER_TEMP/r"; mkdir -p "$T"
run(){ local n=$1; shift; echo "== $n $*"; $R --out "$T/$n" "$@" 2>&1 | grep -v '^$' | cut -c1-1500 | sed "s/^/RUN $n /"; }
pics(){ python3 - "$T" "$@" <<'P'
import sys,glob,os,io,base64
from PIL import Image
for n in sys.argv[2:]:
    for f in sorted(glob.glob(f'{sys.argv[1]}/{n}/*.png')):
        b=io.BytesIO();Image.open(f).convert('RGB').save(b,'JPEG',quality=80);print('PICTURE',n+'--'+os.path.basename(f)[:-4]+'.jpg',base64.b64encode(b.getvalue()).decode())
P
}
off(){ run base --detail rich --shots terrain,architecture; for o in "$@"; do run "off-$o" --detail rich --shots terrain,architecture --off "$o"; done; }
case $1 in
1) run old --dist ../before/app/dist --detail rich --shots terrain,vista,water,architecture,estate;;
2) run new --detail rich --shots terrain,vista,water,architecture,estate; pics new;;
a) for s in terrain vista water architecture estate; do run old --dist ../before/app/dist --detail rich --shots $s; run new --detail rich --shots $s; done; pics old new;;
b) for s in interior character night dusk; do run old --dist ../before/app/dist --detail rich --shots $s; run new --detail rich --shots $s; done; pics old new;;
c) run oldlow --dist ../before/app/dist --detail light; run newlow --detail light; pics oldlow newlow;;
d) run ultra --detail ultra; pics ultra;;
e) off near mid far soft cast-land cast-woods;;
f) off cast-plants near,mid,far ao haze bloom,smaa finish;;
g) off clouds land walls rooms grass plants;;
h) off woods houses life; run oldf --dist ../before/app/dist --detail rich --flight; run newf --detail rich --flight; python3 - <<'P'
import glob,zlib,os,subprocess
P
;;
esac
