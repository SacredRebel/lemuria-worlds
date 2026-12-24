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
# both:<detail>:<places>  old and new, one after the other on this machine, with pictures
# new:<detail>:<places>   only the new one
# off:<places>:<part> <part> ...   the new one with parts switched off, one by one (joined by + for several)
# walk:<which>  one of the walking checks
IFS=: read -r kind a b c <<<"$1"; S="${c:+--size $c --reach 220}"
grep -m1 'model name' /proc/cpuinfo
case $kind in
both) run old --dist ../before/app/dist --detail "$a" --shots "$b" $S; run new --detail "$a" --shots "$b" $S; pics old new;;
three) run old --dist ../before/app/dist --detail "$a" --shots "$b" $S; run mark --dist ../mark/app/dist --detail "$a" --shots "$b" $S; run new --detail "$a" --shots "$b" $S; pics old new;;
new) run new --detail "$a" --shots "$b"; pics new;;
off) run base --detail rich --shots "$a"; for o in $b; do run "off-$o" --detail rich --shots "$a" --off "${o//+/,}"; done;;
flight) run oldf --dist ../before/app/dist --detail rich --flight; run newf --detail rich --flight;;
walk) node scripts/$a.mjs $b 2>&1 | tail -60 | cut -c1-600;;
esac
