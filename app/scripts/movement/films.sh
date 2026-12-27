# films.sh n : the films of this job, printed to the log
f(){ timeout 1500 node scripts/movement/film.mjs "$@"; [ -s test-results/movement/$1.json ] && python3 scripts/movement/read.py $1; }
show(){ for j in test-results/movement/*.jpg; do [ -f $j ] && echo "PICTURE $(basename $j) $(base64 -w0 $j)"; done; }
export CELL=200 COLS=12 EVERY=10
case $1 in
1) f village /sanctuary;;
2) OLD=1 f village-old /sanctuary;;
3) f courtyard /portal?depth=world; f seven /worlds?world=living-gardens;;
4) f oak /worlds/residences/residence-01-oak-court;;
5) f future "/worlds/future-earth?region=europe";;
6) THUMB=1 f village-thumb /sanctuary;;
7) f drafts "/world-builder?template=garden&mode=walk";;
8) f course "/avatar?course&crowd=0";;
esac
show
