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

for ARCH in arm64 x86_64; do
  swiftc -O -parse-as-library -module-name PainelWidget -sdk "$SDK" -target "$ARCH-apple-macos14.0" \
    widget/Shared.swift widget/WidgetMain.swift -o "$OUT/PainelWidget-$ARCH"
  swiftc -O -module-name PainelReload -sdk "$SDK" -target "$ARCH-apple-macos14.0" \
    widget/Reload.swift -o "$OUT/reload-$ARCH"
done

APPEX="$OUT/PainelWidget.appex"
mkdir -p "$APPEX/Contents/MacOS" "$APPEX/Contents/Resources"
lipo -create "$OUT/PainelWidget-arm64" "$OUT/PainelWidget-x86_64" -output "$APPEX/Contents/MacOS/PainelWidget"
sed "s/__VERSION__/$VERSION/g" widget/Info.plist > "$APPEX/Contents/Info.plist"
plutil -lint "$APPEX/Contents/Info.plist"
cp widget/Resources/ShareTechMono-Regular.ttf "$APPEX/Contents/Resources/"
lipo -create "$OUT/reload-arm64" "$OUT/reload-x86_64" -output "$OUT/painel-widget-reload"

# Previa em PNG dos quatro tamanhos (so para conferencia)
swiftc -O -parse-as-library -module-name PainelPreview -sdk "$SDK" -target "$(uname -m)-apple-macos14.0" \
  widget/Shared.swift widget/Preview.swift -o "$OUT/preview"
PAINEL_FONT="$PWD/widget/Resources/ShareTechMono-Regular.ttf" "$OUT/preview" "$OUT/previews"
echo "widget pronto"
