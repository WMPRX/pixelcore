#!/bin/bash
# YouTube 16:9: render (at 480x270) only the frames the dynamic edit reads, 3 shots at a time → frames_w/sNN
cd /home/user/pixelcore/projects/alcatraz
export PX_PORT=8457 PX_EXTRA=ar=wide
mkdir -p logs frames_w
ASPECT=wide NEED_ONLY=1 python3 tools/edit.py
python3 -c "
import json, os
for s in sorted(json.load(open('shots.json')), key=lambda s: -len(open(f'out/need_s{s[\"i\"]:02d}.txt').read().split()) if os.path.exists(f'out/need_s{s[\"i\"]:02d}.txt') else 0):
    if os.path.exists(f'out/need_s{s[\"i\"]:02d}.txt'): print(s['i'], s['mod'], s['v'], s['frames'], round(s['dur'],4))
" | xargs -P 3 -L 1 bash -c 'i=$0; m=$1; v=$2; n=$3; d=$4; ii=$(printf %02d $i);
  PX_NEED=out/need_s$ii.txt node tools/capture.mjs $m $v $n 24 frames_w/s$ii $d >> logs/w$i.log 2>&1; echo "shot $i done"'
