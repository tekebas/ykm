#!/usr/bin/env bash
# Ana sayfa vitrini için Bahçelievler filmi: özgün 1080p tanıtım filminin yalnız yazısız planlarından
# sessiz bir kurgu çıkarır (masaüstü 16:9 + telefon için dikey 9:16).
# Kullanım: bash scripts/build_hero_film.sh "<BAHÇELİEVLER 2 klasörü>"
#   klasörde: "YENİBOSNA 10645 PARSEL (1).mp4", "10645 render_6 - Photo.jpg", "10645 render_12 - Foto.jpg"
# Özgün dosyalar repoda tutulmaz. Süre değişirse frontend/src/lib/hero-films.ts içindeki `seconds` güncellenir.
set -euo pipefail
DIR="$1"
HERE="$(cd "$(dirname "$0")" && pwd)"
OUT="$HERE/../frontend/public/video"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
SRC="$DIR/YENİBOSNA 10645 PARSEL (1).mp4"

# Plan: başlangıç:bitiş (sn) | dikey kırpımın sol kenarı (t: plan içi süre). Özgünde 0-11 sn arası ve sonu yazılı/efektli.
WIDE=(
  "28.6:31.2"   # dıştan köşe bakış
  "15.4:18.6"   # bloklar arasından avluya giriş
  "22.5:24.7"   # balkon ve manzara
  "45.6:47.85"  # bahçe yolu, kamelya
  "56.5:60.5"   # avludan geri çekiliş
)
# Telefon: dikey kırpım binayı kestiğinden açılış ve kapanış, binanın tamamını gösteren 8K çizimlerden yapılır
TALL=(
  "still:0"
  "15.4:18.6|656"
  "22.5:24.7|700"
  "45.6:47.85|470"
  "57.3:59.1|600"
  "still:1"
)
FADE=0.6
# 30 kare/sn kaynak 24 kare/sn oynar: ara kare üretmeden %20 ağır çekim
LOOK="setpts=(PTS-STARTPTS)*1.25,fps=24,settb=1/24,eq=contrast=1.05:saturation=1.07,colorbalance=bs=0.025:rh=0.02:bh=-0.015,format=yuv420p"

build() { # $1: çıktı, $2: plan dizisinin adı, sonrası: kodlama ayarları
  local out=$1 graph="" prev="c0" total=0 n=0 range a b len off crop; local -n shots=$2; shift 2
  for shot in "${shots[@]}"; do
    range=${shot%%|*}; a=${range%:*}; b=${range#*:}
    if [ "$a" = still ]; then
      graph+="[$((b + 1)):v]settb=1/24,format=yuv420p[c$n];"
      len=${STILL_SECS[$b]}
    else
      crop=""; [ "$shot" != "$range" ] && crop=",crop=608:1080:x=${shot#*|}:y=0"
      graph+="[0:v]trim=$a:$b,$LOOK$crop[c$n];"
      len=$(awk "BEGIN{print ($b-$a)*1.25}")
    fi
    if [ $n = 0 ]; then total=$len; else
      off=$(awk "BEGIN{print $total-$FADE}")
      graph+="[$prev][c$n]xfade=transition=fade:duration=$FADE:offset=$off[x$n];"
      prev="x$n"; total=$(awk "BEGIN{print $total+$len-$FADE}")
    fi
    n=$((n + 1))
  done
  ffmpeg -v error -y -i "$SRC" -i "$TMP/0.mp4" -i "$TMP/1.mp4" -filter_complex "${graph}[$prev]format=yuv420p[v]" -map "[v]" -an \
    -c:v libx264 -preset slow -profile:v high "$@" -movflags +faststart \
    -color_primaries bt709 -color_trc bt709 -colorspace bt709 "$OUT/$out"
  echo "$out: $total sn"
}

STILL_SECS=(3.2 3.4)
python3 "$HERE/hero_film_still.py" "$DIR/10645 render_6 - Photo.jpg" "$TMP/0.mp4" 0.475 0.53 "${STILL_SECS[0]}" in
python3 "$HERE/hero_film_still.py" "$DIR/10645 render_12 - Foto.jpg" "$TMP/1.mp4" 0.497 0.73 "${STILL_SECS[1]}" out

if [ "${ONLY:-}" != tall ]; then build bahcelievler-vitrin.mp4 WIDE -crf 27 -maxrate 3400k -bufsize 6800k; fi
build bahcelievler-vitrin-mobil.mp4 TALL -crf 26 -maxrate 1300k -bufsize 2600k
