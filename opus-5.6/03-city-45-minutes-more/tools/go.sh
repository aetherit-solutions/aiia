#!/bin/bash
# build, run a scripted check, and tile its pictures: tools/go.sh script cols pic1 pic2 ...
cd "$(dirname "$0")/.."; export TMPDIR=$PWD/tmp; node tools/build.mjs || exit 1; s=$1; c=$2; shift 2
Q=${Q:-?test} SIZE=${SIZE:-960x540} timeout ${T:-280} node tools/shot.mjs tools/s/$s.js 2>&1 | grep -v ReadPix
[ $# -gt 0 ] && (cd shots; python3 ../tools/sheet.py s1.jpg $c $(for i in "$@"; do echo $i.png; done)); date
