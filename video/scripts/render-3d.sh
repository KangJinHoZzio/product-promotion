#!/bin/bash
# 사용: bash scripts/render-3d.sh <장면...>  (이미 있는 프레임 폴더에 덮어쓴다)
cd "$(dirname "$0")/.."
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
declare -A LAST=([1]=44 [2]=44 [3]=74 [4]=59 [5]=74)
for s in "$@"; do
  "$B" -b --factory-startup -P blender/hello_clear.py -- $s 0 ${LAST[$s]} 1 96 100 blender/frames/s$s 2>&1 | grep -E "장면|Error:|Traceback" || exit 1
  ffmpeg -v error -y -framerate 30 -i blender/frames/s$s/s${s}_%03d.png -c:v libx264 -crf 10 -preset medium -pix_fmt yuv420p -g 5 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" public/clips/s$s.mp4 && echo "완료 s$s"
done
