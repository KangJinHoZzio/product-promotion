#!/bin/bash
# 30초판 고화질 렌더링. 사용: bash scripts/render-3d-30.sh <장면...>
cd "$(dirname "$0")/.."; export HELLO_CUT=30
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
declare -A LAST=([1]=89 [2]=59 [3]=149 [4]=119 [5]=149 [61]=59 [62]=59 [63]=59 [7]=149)
for s in "$@"; do
  "$B" -b --factory-startup -P blender/hello_clear.py -- $s 0 ${LAST[$s]} 1 160 100 blender/frames/30/s$s 2>&1 | grep -E "장면|Error:|Traceback"
  mkdir -p public/frames30/s$s
  ffmpeg -v error -y -i blender/frames/30/s$s/s${s}_%03d.png -start_number 0 -q:v 1 -qmin 1 -pix_fmt yuvj444p public/frames30/s$s/%03d.jpg
  echo "완료 s$s $(ls public/frames30/s$s | wc -l)/$((LAST[$s]+1))"
done
