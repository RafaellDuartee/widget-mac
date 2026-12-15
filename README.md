# Painel de Projetos

App de quadro de projetos para Mac (Electron) com widget de mesa (WidgetKit).

- `app/`: o app. Dados em Documentos/Status dos Projetos, um arquivo por dia.
- `widget/`: extensão WidgetKit em Swift. Lê o retrato `widget.json` que o app grava em
  ~/Library/Application Support/Painel de Projetos/.
- `scripts/`: compilação do widget e montagem dos zips, usados pelo GitHub Actions.

Cada push no `main` gera os zips (arm64 e x64) e prévias do widget no ramo `builds`.

Guia completo para quem for mexer no projeto (inclusive o Claude Code): `CLAUDE.md`. Design system: `docs/DESIGN-SYSTEM.md`.
