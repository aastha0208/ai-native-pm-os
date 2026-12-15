#!/usr/bin/env sh
# Downloads the pinned libraries gen.html and mm.html render with, into lib/.
# They are build tools for the drawings, not part of the published page, so they
# are not committed (see .gitignore). Versions are the ones the guide was drawn
# with on 15 Dec 2026: changing one can change every drawing.
set -eu
cd "$(dirname "$0")"
mkdir -p lib/excalidraw-assets
U=https://unpkg.com
EX=$U/@excalidraw/excalidraw@0.17.6/dist
get() { curl -fsSL -o "$2" "$1" && echo "ok  $2"; }
get $U/react@18.3.1/umd/react.production.min.js          lib/react.production.min.js
get $U/react-dom@18.3.1/umd/react-dom.production.min.js  lib/react-dom.production.min.js
get $EX/excalidraw.production.min.js                     lib/excalidraw.production.min.js
for f in Virgil.woff2 Cascadia.woff2 Assistant-Regular.woff2 vendor-677e88ca78c86bddf13d.js; do
  get $EX/excalidraw-assets/$f lib/excalidraw-assets/$f
done
cp lib/excalidraw-assets/Virgil.woff2 lib/Virgil.woff2
get $U/mermaid@11.4.1/dist/mermaid.min.js                lib/mermaid.min.js
