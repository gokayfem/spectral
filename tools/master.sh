#!/bin/sh
set -eu
cp cache/release/0000.jpg output/Spectral-Cover.jpg
ffmpeg -hide_banner -loglevel error -y -i output/Spectral-Cover.jpg -vf scale=1920:1080:flags=lanczos -q:v 1 cache/poster.jpg
title='Spectral · Gaussian splat editing in GLSL'
credit='Adapted from SA3D_R&D_XP47 by Stéphane Agullo, https://superspl.at/view?id=cdcec084 (CC BY 4.0 https://creativecommons.org/licenses/by/4.0/). Materials, object replacements and lighting via GLSL. github.com/gokayfem/caldera and github.com/gokayfem/shader-skills.'
node tools/reel-stream.cjs | ffmpeg -hide_banner -loglevel error -y -framerate 24 -f image2pipe -vcodec mjpeg -i pipe:0 -i cache/release.wav -i cache/poster.jpg \
  -map 0:v -map 1:a -map 2:v \
  -filter:v:0 "scale=3840:2160:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" \
  -colorspace:v:0 bt709 -color_primaries:v:0 bt709 -color_trc:v:0 bt709 -c:v:0 libx264 -preset:v:0 medium -threads:v:0 8 -crf:v:0 15 -g:v:0 48 \
  -c:v:1 copy -disposition:v:1 attached_pic \
  -af "loudnorm=I=-15:TP=-1.5:LRA=9" -ar 48000 -c:a aac -b:a 256k -movflags +faststart \
  -metadata title="$title" -metadata comment="$credit" output/Spectral-Release-4K.mp4
test -s cache/release/0611.jpg
ffmpeg -hide_banner -loglevel error -y -i output/Spectral-Release-4K.mp4 -map 0:V -map 0:a -map 0:v:1 \
  -filter:v:0 'scale=1920:1080:flags=lanczos,format=yuv420p' -c:v:0 libx264 -preset:v:0 fast -threads:v:0 8 -crf:v:0 16 -g:v:0 48 \
  -c:v:1 copy -disposition:v:1 attached_pic -c:a copy -movflags +faststart \
  -metadata title="$title" -metadata comment="$credit" output/Spectral-Release.mp4
