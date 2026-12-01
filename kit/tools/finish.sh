#!/usr/bin/env bash
# Encode frames + mix + kinetic captions -> mp4, then QA.
# Usage: bash finish.sh "Title Of Short" [--no-captions]
set -e
T="${1:-short}"
NO_CAP="${2:-}"
F="out/${T// /-}.mp4"
mkdir -p out

I=$(ffmpeg -hide_banner -i mix_raw.wav -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1 | awk '{print $2}')
if [[ -z "$I" || "$I" == "-inf" ]]; then I="-14.0"; fi
G=$(awk -v i="$I" 'BEGIN{printf "%.2f", -14 - i}')
echo "loudness $I LUFS -> gain $G dB (linear) + -1 dBFS peak limiter"
ffmpeg -v error -y -i mix_raw.wav -af "volume=${G}dB,alimiter=limit=0.891:attack=3:release=40:level=disabled" -ar 48000 -ac 2 mix.wav

VF_FILTER="null"
if [ "$NO_CAP" != "--no-captions" ] && [ -f "work/words.json" ] && [ -f "captions.py" ]; then
  python3 captions.py work/words.json --out work/captions.ass
  VF_FILTER="ass=work/captions.ass"
fi

ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -map 0:v:0 -map 1:a:0 -vf "$VF_FILTER" -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$F"
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate -of compact "$F"
echo "--- QA (empty = no black/frozen spans)"
ffmpeg -i "$F" -vf "freezedetect=n=0.0005:d=0.4,blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "freeze_start|black_start" || true
ffmpeg -i "$F" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
ffmpeg -v error -y -i "$F" -vf "fps=2,scale=180:-1,tile=10x4" -frames:v 1 out/qa_sheet.jpg
echo "$F"