#!/bin/bash
# many bot runs, three at a time: tests/batch.sh diff "l1 l2 .." reps
k=0; for r in $(seq 1 $3); do for l in $2; do node tools/t.mjs tests/run.mjs --l=$l --diff=$1 --t=700 --q=low --s=.2 > tmp/b_${l}_$r.txt 2>&1 & k=$((k+1)); [ $((k%3)) = 0 ] && wait; done; done; wait
for r in $(seq 1 $3); do for l in $2; do f=tmp/b_${l}_$r.txt; echo "$l $r deaths $(grep -c 'DIED' $f) $(grep -o 'NO PROGRESS.*' $f | cut -c1-260)$(grep -o 'END.*time":[0-9]*' $f | grep -o 'time.*') $(grep -m1 'err\]' $f | cut -c1-200)"; done; done
