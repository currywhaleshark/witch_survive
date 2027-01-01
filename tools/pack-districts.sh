#!/bin/sh
# Split the source atlases into the independently downloadable rows used by the game.
set -eu
cd "$(dirname "$0")/.."
for i in 1 2 3 4 5; do
  # Match the original 508% background size and the five CSS positions.
  y=$(( (1007 * (i-1) + 2) / 4 ))
  magick design/districts.webp -crop "1254x247+0+$y" +repage -quality 94 "web/district$i.webp"
  if [ "$i" -gt 1 ]; then
    magick design/scenery.webp -crop "1600x740+0+$((740*(i-2)))" +repage -quality 94 "web/scenery$i.webp"
  fi
done
