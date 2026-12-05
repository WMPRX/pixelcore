#!/bin/bash
# render every shot (3 at a time), then encode a 1080x1920 segment per shot
cd /home/user/pixelcore/projects/alcatraz
export PX_PORT=8457
python3 -c "
import json
for s in json.load(open('shots.json')): print(s['i'], s['mod'], s['v'], s['frames'], round(s['dur'],4))
" | xargs -P 3 -L 1 bash -c 'i=$0; m=$1; v=$2; n=$3; d=$4; o=frames/s$(printf %02d $i);
  node tools/capture.mjs $m $v $n 24 $o $d >> logs/s$i.log 2>&1;
  [ -f segs/s$(printf %02d $i).mp4 ] || ffmpeg -v error -y -framerate 24 -i $o/f%05d.png -vf scale=1080:1920:flags=neighbor -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p segs/s$(printf %02d $i).mp4 && echo "seg $i ok"'
