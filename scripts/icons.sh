#!/bin/sh
# Renders the PNG icons from public/favicon.svg. Needs rsvg-convert, run after changing the logo.
set -eu
cd "$(dirname "$0")/../public"
full=$(mktemp --suffix=.svg)
trap 'rm -f "$full"' EXIT
# Maskable and Apple icons are cropped by the system: full bleed, smaller mark.
sed -e 's/ rx="8"//' -e 's/<path /<path transform="translate(6.4 6.4) scale(0.8)" /' favicon.svg >"$full"
for size in 192 512; do
  rsvg-convert -w $size -h $size favicon.svg -o icons/icon-$size.png
  rsvg-convert -w $size -h $size "$full" -o icons/maskable-$size.png
done
rsvg-convert -w 180 -h 180 "$full" -o icons/apple-touch-icon.png
