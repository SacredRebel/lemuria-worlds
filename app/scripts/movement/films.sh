# films.sh n : the films of this job, printed to the log
f(){ timeout ${T:-1500} node scripts/movement/film.mjs "$@"; [ -s test-results/movement/$1.json ] && python3 scripts/movement/read.py $1; }
pair(){ n=$1; q="$2"; shift 2; for s in chosen free; do KEEP=1 PLAY=pair timeout ${T:-1500} node scripts/movement/film.mjs $n-$s "/avatar?course&crowd=0&with=$s" & done; wait; python3 scripts/movement/pair.py $n "$q"; rm -f test-results/movement/$n-chosen*.jpg test-results/movement/$n-free*.jpg; } # both sets of moves, the same scenes from the same angle
show(){ for j in test-results/movement/*.jpg; do [ -f $j ] && echo "PICTURE $(basename $j) $(base64 -w0 $j)"; done; }
export SIZE=800x500 CROP=.32,.2,.68,.95 CELL=230 COLS=10 EVERY=10; WIDE=.25,.15,.75,.95; DAY=walk+day
case $1 in
1) PLAY=$DAY f village /sanctuary;;
2) OLD=1 f village-old /sanctuary;;
3) PLAY=$DAY f courtyard "/portal?depth=world"; f seven "/worlds?world=living-gardens";;
4) PLAY=$DAY f oak /worlds/residences/residence-01-oak-court;;
5) f future "/worlds/future-earth?region=europe"; f drafts "/world-builder?template=garden&mode=walk";;
6) SIZE= CROP=.15,.25,.85,.9 THUMB=1 f village-thumb /sanctuary;;
7) f course "/avatar?course&crowd=0"; f course-other "/avatar?course&crowd=0&mover=other"; OLD=1 f course-old "/avatar?course&crowd=0";;
8) PLAY=park CROP=$WIDE SPOTS="Crate,Low wall,Gap,Chest-high wall,High wall,Two ledges,Ladder" f park-a "/avatar?course&crowd=0";;
9) PLAY=park CROP=$WIDE SPOTS="Climbing wall,Pole,Rope,Beam,Slide,Wall run" f park-b "/avatar?course&crowd=0";;
10) PLAY=park CROP=$WIDE SPOTS="Wall run,Roll,Dive,Glide,Gentle slope,Steep slope,Stairs,Narrow door" f park-c "/avatar?course&crowd=0";;
11) CROP=.2,0,.8,.75 EVERY=15 SCRIPT='const pick=async(who,moves)=>{if(who)await p.getByRole("button",{name:who,exact:true}).click();for(const m of moves){await p.evaluate(m=>{const b=[...document.querySelectorAll("[role=listbox] [role=option]")].find(q=>q.textContent.trim()===m);b?.click();document.querySelector("[data-testid=moves-page]").scrollIntoView();},m);await __later(2.5);say("part",who||"",m,"from picture",__n());await F(1.25)}};await pick("",["climb-wall","dance1","wall-run"]);await pick("Fox",["run"]);await pick("Horse",["run"]);await pick("Bird",["flap"]);await pick("Dragon",["fly-flap"])' f moves "/avatar?moves&move=climb-wall"; timeout 900 node scripts/people-check.mjs course phone;;
12) CROP=$WIDE LIMIT=2400 T=2400 PLAY=$DAY f living /worlds/living-earth;;
21) EVERY=15 CROP=$WIDE LIMIT=2400 T=2400 f lyra /worlds/lyra;;
13) EVERY=15 CROP=$WIDE LIMIT=2400 T=2400 f dream /worlds/infinite-dream;;
22) EVERY=15 CROP=$WIDE LIMIT=2400 T=2400 f skysea /worlds/skysea;;
14) EVERY=15 CROP=$WIDE LIMIT=2400 T=2400 OLD=1 f lyra-old /worlds/lyra;;
15) export MAP=../black-mountain; SIZE=480x300 CROP= EVERY=15 PLAY=short TURN=0,0,180 LIMIT=2400 T=2400 f map /twin/;;
16) EVERY=15 CROP=$WIDE LIMIT=2400 T=2400 OLD=1 f dream-old /worlds/infinite-dream;;
23) EVERY=15 CROP=$WIDE LIMIT=2400 T=2400 OLD=1 f skysea-old /worlds/skysea;;
17) CROP=$WIDE LIMIT=2400 T=2400 OLD=1 f living-old /worlds/living-earth;;
24) SIZE= CROP=.15,.25,.85,.9 LIMIT=2400 T=2400 THUMB=1 f living-thumb /worlds/living-earth;;
18) timeout 700 node scripts/movement/first-load.mjs; export MAP=../black-mountain; timeout 1300 node scripts/movement/long-frames.mjs 45 sprint; git clone -q --depth 1 https://github.com/SacredRebel/black-mountain-spatial ../map-before && echo LONG the map of main, before: && MAP=../map-before timeout 900 node scripts/movement/long-frames.mjs 45 sprint; timeout 900 node scripts/movement/long-frames.mjs 25 walk;;
19) export MAP=../black-mountain; SIZE=480x300 CROP= EVERY=15 PLAY=day TURN=0,0,180 LIMIT=2400 T=2400 f map-day /twin/;;
20) SIZE= CROP= CELL=160 COLS=14 THUMB=1 PLAY=thumbpark f park-thumb "/avatar?course&crowd=0"; export MAP=../black-mountain; OLD=1 SIZE=480x300 CROP= EVERY=15 PLAY=short TURN=0,0,180 LIMIT=1500 f map-old /twin/;;
25) EVERY=12 CROP=$WIDE LIMIT=2400 T=2400 PLAY=ride f ride '/worlds/living-earth?kittest'; EVERY=20 CROP=$WIDE LIMIT=1500 PLAY=lake f lake '/worlds/living-earth?kittest';;
26) CROP= SIZE=640x480 EVERY=4 SCENES=gaits pair pc-gaits .12,.12,.88,.95;;
27) CROP= SIZE=640x480 EVERY=4 SCENES=climbs pair pc-climbs .12,.06,.88,.95;;
28) CROP= SIZE=390x664 EVERY=4 SCENES=both pair phone ""; SIZE= CROP= CELL=195 COLS=7 EVERY=20 THUMB=1 PLAY=switching f switching "/avatar?course&crowd=0";;
esac
show; true
