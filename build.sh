#!/bin/sh
# Makes the Poki upload: build/build-it-up.zip
# Same files as the local game, plus the Poki SDK script. No ads by default;
# run `./build.sh ads` to switch on the short ad between levels.
set -e
cd "$(dirname "$0")"
rm -rf build/stage build/build-it-up.zip
mkdir -p build/stage
cp -R src lib manifest.webmanifest build/stage/
mkdir -p build/stage/assets/font
cp -R assets/icons assets/title.webp assets/completion-sfx build/stage/assets/
cp assets/font/*.woff2 assets/font/OFL-fredoka.txt assets/font/OFL-Mitr.txt assets/font/OFL-Baloo2.txt assets/font/OFL-MPlusRounded1c.txt assets/font/OFL-Jua.txt assets/font/Fredoka-full.ttf build/stage/assets/font/
# add the SDK right after <title>, before the game script loads
sed -e 's|<html lang="en">|<html lang="en" data-poki-build>|' -e 's|<title>Build It Up!</title>|<title>Build It Up!</title>\
<script defer src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>|' index.html > build/stage/index.html
if [ "$1" = "ads" ]; then sed -i '' 's|data-poki-build>|data-poki-build data-ads="on">|' build/stage/index.html; echo "Ads: on"; else echo "Ads: off"; fi
grep -q poki-sdk.js build/stage/index.html || { echo "SDK tag not added"; exit 1; }
find build/stage -name .DS_Store -delete
(cd build/stage && zip -qr -X ../build-it-up.zip .)
rm -rf build/stage
echo "Built build/build-it-up.zip"
unzip -l build/build-it-up.zip | tail -1
