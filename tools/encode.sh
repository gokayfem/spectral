#!/bin/sh
set -eu
dir=cache/uhd
# Stream in order so rendering and compression can overlap.
node tools/stream.cjs | ffmpeg -hide_banner -loglevel error -y -framerate 24 -f image2pipe -vcodec mjpeg -i pipe:0 -i cache/score.wav \
  -vf "scale=3840:2160:flags=lanczos:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium -threads 8 -crf 15 \
  -af "loudnorm=I=-16:TP=-1.8:LRA=9" -ar 48000 -c:a aac -b:a 256k -movflags +faststart \
  -metadata title="Spectral · Gaussian splat editing" \
  -metadata comment="Adapted from SA3D_R&D_XP47 by Stéphane Agullo, https://superspl.at/view?id=cdcec084 (CC BY 4.0 https://creativecommons.org/licenses/by/4.0/). New geometry, materials and lighting. GLSL and materials via github.com/gokayfem/shader-skills and github.com/gokayfem/caldera." \
  output/Spectral-4K.mp4
test -s $dir/0815.jpg
ffmpeg -loglevel error -y -i output/Spectral-4K.mp4 -vf "scale=1920:1080:flags=lanczos,format=yuv420p" -c:v libx264 -threads 8 -preset fast -crf 15 -c:a copy -movflags +faststart output/Spectral.mp4
ffmpeg -loglevel error -y -ss 17 -t 6 -i output/Spectral-4K.mp4 -vf "scale=1920:1080:flags=lanczos,format=yuv420p" -c:v libx264 -threads 8 -preset medium -crf 14 -af "afade=t=in:d=0.1,afade=t=out:st=5.48:d=0.52" -c:a aac -b:a 224k -movflags +faststart output/Object-swap.mp4
