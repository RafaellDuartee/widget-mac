#!/bin/bash
# Compila a extensao WidgetKit (PainelWidget.appex), o programa de recarga e a previa.
# Roda num Mac (GitHub Actions). Gera binarios universais (arm64 + x86_64).
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./app/package.json').version")
SDK=$(xcrun --show-sdk-path --sdk macosx)
OUT=build-widget
rm -rf "$OUT" && mkdir -p "$OUT"
swiftc --version

# Extensao do widget: compilada pelo Xcode (xcodebuild), com o projeto gerado pelo XcodeGen.
command -v xcodegen >/dev/null || brew install xcodegen
sed "s/__VERSION__/$VERSION/g" widget/Info.plist > widget/Info.generated.plist
(cd widget && xcodegen generate --quiet)
xcodebuild -project widget/PainelWidget.xcodeproj -target PainelWidget -configuration Release \
  SYMROOT="$PWD/$OUT/xbuild" OBJROOT="$PWD/$OUT/xobj" build | tail -25
APPEX="$OUT/PainelWidget.appex"
cp -R "$OUT/xbuild/Release/PainelWidget.appex" "$APPEX"
plutil -p "$APPEX/Contents/Info.plist"
lipo -info "$APPEX/Contents/MacOS/PainelWidget"
codesign -d --entitlements - "$APPEX" 2>/dev/null | head -20

# Modulo nativo de recarga, carregado pelo processo principal do Electron (Node-API)
NODE_INC="$(node -p "require('path').resolve(process.execPath, '../../include/node')")"
test -f "$NODE_INC/node_api.h"
for ARCH in arm64 x86_64; do
  clang -c -O2 -fPIC -Wall -Werror -isysroot "$SDK" -target "$ARCH-apple-macos14.0" -I "$NODE_INC" \
    widget/native/addon.c -o "$OUT/addon-$ARCH.o"
  swiftc -O -parse-as-library -emit-library -module-name PainelReload -sdk "$SDK" -target "$ARCH-apple-macos14.0" \
    widget/native/Reload.swift "$OUT/addon-$ARCH.o" -Xlinker -undefined -Xlinker dynamic_lookup \
    -o "$OUT/reload-$ARCH.node"
done
lipo -create "$OUT/reload-arm64.node" "$OUT/reload-x86_64.node" -output "$OUT/painel-widget.node"
codesign --force --sign - "$OUT/painel-widget.node"
node -e "if (typeof require('./$OUT/painel-widget.node').reload !== 'function') process.exit(1)"

# Previa em PNG dos quatro tamanhos (so para conferencia)
swiftc -O -parse-as-library -module-name PainelPreview -sdk "$SDK" -target "$(uname -m)-apple-macos14.0" \
  widget/Shared.swift widget/Preview.swift -o "$OUT/preview"
PAINEL_FONT="$PWD/widget/Resources/ShareTechMono-Regular.ttf" "$OUT/preview" "$OUT/previews"
echo "widget pronto"
