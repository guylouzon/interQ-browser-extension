#!/bin/sh
# builds the store/sideload packages into dist/ : interq-chromium.zip (Chrome, Edge, Opera, Brave, Vivaldi) and interq-firefox.zip (+ dist/firefox/ folder for about:debugging)
set -e
cd "$(dirname "$0")"
V=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' manifest.json | head -1)
FV=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' manifest.firefox.json | head -1)
FILES="background.js lib popup images"
rm -rf dist && mkdir -p dist/chromium dist/firefox
cp -r $FILES manifest.json dist/chromium/
cp -r $FILES dist/firefox/ && cp manifest.firefox.json dist/firefox/manifest.json
(cd dist/chromium && zip -qr ../interq-chromium-$V.zip .)
(cd dist/firefox && zip -qr ../interq-firefox-$FV.zip .)
echo "built dist/interq-chromium-$V.zip and dist/interq-firefox-$FV.zip"
