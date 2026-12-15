#!/bin/bash
# Coloca o widget dentro de cada app gerado pelo electron-builder, assina (ad hoc) e gera os zips.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./app/package.json').version")
mkdir -p out
for PAIR in "mac-arm64:arm64" "mac:x64"; do
  DIR=${PAIR%%:*}; ARCH=${PAIR##*:}
  APP="app/dist/$DIR/Painel de Projetos.app"
  test -d "$APP"
  mkdir -p "$APP/Contents/PlugIns"
  rm -rf "$APP/Contents/PlugIns/PainelWidget.appex"
  cp -R build-widget/PainelWidget.appex "$APP/Contents/PlugIns/"
  cp build-widget/painel-widget.node "$APP/Contents/Frameworks/painel-widget.node"
  # 1) assina tudo, 2) reassina o widget com a sandbox, 3) refaz o selo do app
  codesign --force --deep --sign - "$APP"
  codesign --force --sign - --entitlements widget/PainelWidget.entitlements "$APP/Contents/PlugIns/PainelWidget.appex"
  codesign --force --sign - "$APP"
  codesign --verify --deep --strict --verbose=2 "$APP"
  codesign -d --entitlements - "$APP/Contents/PlugIns/PainelWidget.appex" 2>/dev/null | head -20
  # Diagnostico: o sistema reconhece a extensao?
  pluginkit -a "$APP/Contents/PlugIns/PainelWidget.appex" || true
  pluginkit -m -v -i com.rafael.painelprojetos.widget || true
  ditto -c -k --sequesterRsrc --keepParent "$APP" "out/Painel-de-Projetos-$VERSION-$ARCH.zip"
done
ls -la out
