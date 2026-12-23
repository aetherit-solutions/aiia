#!/bin/bash
# resumable: finished frames are skipped, a crashed render is restarted
cd "$(dirname "$0")"; echo "start $(date +%s)" >> render_times.txt
for i in $(seq 1 20); do python3 render.py frames 2>&1 | grep --line-buffered -E "FRAME|ALLDONE|rror" >> render.log; [ $(ls frames/f????.exr | wc -l) = 300 ] && break; sleep 3; done
echo "end $(date +%s)" >> render_times.txt
