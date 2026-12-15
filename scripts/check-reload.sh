#!/bin/bash
# Abre o app montado na maquina do GitHub e confere se o modulo nativo pede a recarga.
# A resposta do macOS so e mostrada: a confirmacao real e no Mac do Rafael.
set -euo pipefail
cd "$(dirname "$0")/.."
case "$(uname -m)" in arm64) DIR=mac-arm64 ;; *) DIR=mac ;; esac
APP="$PWD/app/dist/$DIR/Painel de Projetos.app"
LOG="$HOME/Library/Application Support/Painel de Projetos/widget-reload.log"
rm -f "$LOG"
open "$APP"
for _ in $(seq 1 45); do [ -s "$LOG" ] && break; sleep 1; done
sleep 5
echo "== widget-reload.log"; cat "$LOG" || true
echo "== log do macOS"
/usr/bin/log show --last 2m --style compact --predicate '(subsystem == "com.apple.chrono") AND (eventMessage CONTAINS "reloadAllTimelines" OR eventMessage CONTAINS "PainelProjetos] reload")' | cut -c1-300 | tail -30 || true
pkill -x "Painel de Projetos" || true
grep -q "recarga pedida" "$LOG"
! grep -q "falha no modulo nativo" "$LOG"
