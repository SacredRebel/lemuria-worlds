#!/bin/bash
# queue4.sh SHOT:SPP... : renders the L74-07 shots one at a time; finished shots are skipped, so it can be restarted.
cd /home/user/film/src; for s in "$@"; do n=${s%:*}; st=$(python3 -c "import shots3;print(shots3.S['$n']['step'])" 2>/dev/null | tail -1)
[ -f ../renders/v3/$n/record-0.json ] && [ $(ls ../renders/v3/$n | grep -c jpg$) -ge $(python3 -c "import shots3;q=shots3.S['$n'];n=round(q['s']*24);print(len([k for k in range(n) if k%q['step']==0]))" 2>/dev/null | tail -1) ] && continue
python3 -W ignore shoot3.py $n --size 1920x1080 --spp ${s#*:} >> ../logs/v3.log 2>&1; done; echo QUEUE DONE
