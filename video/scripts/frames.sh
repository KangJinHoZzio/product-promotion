#!/bin/bash
# Blender PNG를 Remotion용 JPG로 바꾼다. 사용: bash scripts/frames.sh <장면...>
cd "$(dirname "$0")/.."
for s in "$@"; do mkdir -p public/frames/s$s; ffmpeg -v error -y -i blender/frames/s$s/s${s}_%03d.png -start_number 0 -q:v 1 -qmin 1 -pix_fmt yuvj444p public/frames/s$s/%03d.jpg; done
