#!/usr/bin/env bash
# uBlock Origin con los cambios de Kiwi NXT (extensiones/cambios/), en un navegador de verdad:
# que bloquee y esconda como siempre, y que descubra a los rastreadores disfrazados.
#
# El Chromium de las demas pruebas ya no acepta extensiones MV2, asi que baja un Chrome de
# pruebas 138, el ultimo que las acepta (170 MB, una sola vez). Si ya tienes uno, pon su ruta
# en CHROMIUM_MV2. Necesita node, igual que las pruebas del DevKit.
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/util.sh"
VERSION=138.0.7204.183
DEVKIT="$RAIZ/pruebas/devkit"
if [[ ! -d "$DEVKIT/node_modules/playwright" ]]; then
  (cd "$DEVKIT" && PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm ci --no-fund --no-audit --silent) || exit 1
fi
CHROMIUM="${CHROMIUM_MV2:-$CACHE_PRUEBAS/chrome-$VERSION/chrome-linux64/chrome}"
if [[ ! -x "$CHROMIUM" ]]; then
  mkdir -p "$CACHE_PRUEBAS/chrome-$VERSION"
  curl -fsSL --retry 3 -o "$T/chrome.zip" "https://storage.googleapis.com/chrome-for-testing-public/$VERSION/linux64/chrome-linux64.zip" \
    && unzip -qo "$T/chrome.zip" -d "$CACHE_PRUEBAS/chrome-$VERSION" || { echo "No pude bajar Chrome $VERSION"; exit 1; }
fi
export CHROMIUM
node "$DEVKIT/ublock.js"
