#!/bin/bash
# join the shot segments, lay the narration over the synthesised bed, normalise loudness → out/alcatraz_firari.mp4
set -e
cd /home/user/pixelcore/projects/alcatraz
mkdir -p out
ls segs | grep '^s.*mp4$' | sort | sed "s#^#file '#; s#\$#'#" > segs/list.txt
ffmpeg -v error -y -f concat -safe 0 -i segs/list.txt -c copy out/video_only.mp4
ffmpeg -v error -y -i out/video_only.mp4 -i audio/narration.mp3 -i audio/bed.wav -filter_complex \
 "[1:a]adelay=300|300,aformat=channel_layouts=stereo,volume=1.0[n];[2:a]volume=0.55[b];[n][b]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-14:TP=-1.5:LRA=11[a]" \
 -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart out/alcatraz_firari.mp4
ffprobe -v error -show_entries format=duration,size -of default=nw=1 out/alcatraz_firari.mp4
