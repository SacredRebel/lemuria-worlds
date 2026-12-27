# films.sh n : the films of this job, printed to the log
f(){ timeout ${T:-1500} node scripts/movement/film.mjs "$@"; [ -s test-results/movement/$1.json ] && python3 scripts/movement/read.py $1; }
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
12) f living /worlds/living-earth; f lyra /worlds/lyra;;
13) f dream /worlds/infinite-dream; f skysea /worlds/skysea;;
14) OLD=1 f lyra-old /worlds/lyra;;
15) export MAP=../black-mountain; SIZE=480x300 EVERY=15 PLAY=short TURN=0,0,180 LIMIT=2400 T=2400 f map /twin/;;
16) OLD=1 f dream-old /worlds/infinite-dream; OLD=1 f skysea-old /worlds/skysea;;
18) timeout 700 node scripts/movement/first-load.mjs; export MAP=../black-mountain; timeout 1300 node scripts/movement/long-frames.mjs 45 sprint; timeout 900 node scripts/movement/long-frames.mjs 25 walk;;
17) OLD=1 f living-old /worlds/living-earth; THUMB=1 f living-thumb /worlds/living-earth;;
esac
show
