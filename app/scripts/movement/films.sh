# films.sh n : the films of this job, printed to the log
f(){ timeout 1500 node scripts/movement/film.mjs "$@"; [ -s test-results/movement/$1.json ] && python3 scripts/movement/read.py $1; }
show(){ for j in test-results/movement/*.jpg; do [ -f $j ] && echo "PICTURE $(basename $j) $(base64 -w0 $j)"; done; }
export CELL=200 COLS=12 EVERY=10
case $1 in
1) f village /sanctuary;;
2) OLD=1 f village-old /sanctuary;;
3) f courtyard "/portal?depth=world"; f seven "/worlds?world=living-gardens";;
4) f oak /worlds/residences/residence-01-oak-court;;
5) f future "/worlds/future-earth?region=europe"; f drafts "/world-builder?template=garden&mode=walk";;
6) THUMB=1 f village-thumb /sanctuary;;
7) f course "/avatar?course&crowd=0"; f course-other "/avatar?course&crowd=0&mover=other"; OLD=1 f course-old "/avatar?course&crowd=0";;
8) PLAY=park SPOTS="Crate,Low wall,Gap,Chest-high wall,High wall,Two ledges,Ladder" f park-a "/avatar?course&crowd=0";;
9) PLAY=park SPOTS="Climbing wall,Pole,Rope,Beam,Slide,Wall run" f park-b "/avatar?course&crowd=0";;
10) PLAY=park SPOTS="Roll,Dive,Glide,Gentle slope,Steep slope,Stairs,Narrow door" f park-c "/avatar?course&crowd=0";;
11) SCRIPT='await F(.5)' f moves "/avatar?moves&move=climb-wall"; timeout 900 node scripts/people-check.mjs course phone;;
esac
show
