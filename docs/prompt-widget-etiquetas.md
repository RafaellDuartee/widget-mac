# Tarefa: redesenhar o widget no estilo "etiquetas"

Leia o CLAUDE.md inteiro antes de começar, principalmente as seções 7, 8 e 12.

O Rafael escolheu um visual novo para o widget de mesa. Ele não gosta das bordas da versão atual (1.3.2): a janela quadrada com contorno grosso, os cards e os cabeçalhos contornados. O visual novo foi aprovado num mockup (canvas "Widget de Status dos Trabalhos", prancheta "11. Widget: etiquetas (escolhida)"). Mude só o widget (pasta `widget/`). O app Electron fica como está.

## O que muda

1. Tirar a janela quadrada de dentro do widget. Saem a margem de 9 pt, a borda de 2 pt e a sombra dura. O conteúdo passa a ocupar o bloco inteiro do widget, de ponta a ponta (continuar com `.contentMarginsDisabled()`).
2. Nenhum contorno em lugar nenhum: nem nos cards, nem nos cabeçalhos das colunas, nem no "sem novidades". Os elementos se separam só por cor de fundo e espaçamento.
3. A categoria vira uma etiqueta colorida em cima do texto do card, no lugar do quadradinho com o nome ao lado.

## Especificação (pontos do SwiftUI; os valores vieram do mockup)

Cores no modo em foco (`renderingMode == .fullColor`):
- Fundo do widget (`containerBackground`): `#E9E9E9`.
- Texto principal: `#1A1A1A`. Texto de apoio: `#5A5A5A`.
- Card: fundo `#FFFFFF`, sem borda.
- Barra de título: fundo na cor de destaque do retrato (`accent`; o Rafael usa o grafite `#333333`) e texto em `accentText`.
- Etiqueta: fundo na cor da categoria, texto branco `#FFFFFF`. Categoria desconhecida: `#6B7280`.

Modo fora de foco (vibrante, qualquer `renderingMode` diferente de `.fullColor`):
- Fundo do widget: branco com 16% de opacidade.
- Barra de título: branco com 22% de opacidade, texto branco.
- Card: branco com 12% de opacidade.
- Texto principal: branco. Texto de apoio: branco com 72% de opacidade.
- Etiqueta: fundo branco e texto `#1A1A1A`. O macOS transforma o texto escuro em recorte, então o nome continua legível.

Barra de título (todos os tamanhos):
- Altura 30, padding horizontal 14. No pequeno: altura 26, padding 12.
- Esquerda: "PROJETOS", fonte 13 (12 no pequeno), espaçamento entre letras de cerca de 1,8.
- Direita: a data no formato "Ter, 15 dez", fonte 11. No pequeno, no lugar da data, vai o total de tarefas em aberto.
- Sem linha embaixo.

Colunas (médio, grande e extragrande):
- Colunas lado a lado, com espaço de 7 entre elas (10 no extragrande) e padding de 10 em volta (8 vertical e 10 horizontal no médio).
- Cabeçalho da coluna: só o nome do projeto em maiúsculas, fonte 10, espaçamento entre letras de cerca de 1,2, cor do texto principal, uma linha com reticências. Sem caixa, sem fundo, sem contador.
- Espaço de 5 entre o cabeçalho e os cards, e entre os cards.
- Projeto sem cards: o texto "SEM NOVIDADES", fonte 9, cor de apoio, sem caixa tracejada.
- Quando sobram cards: "+N mais", fonte 9, cor de apoio.

Card:
- Pilha vertical: primeiro a etiqueta, depois o texto da tarefa.
- Padding 7 e espaço 5 entre etiqueta e texto (no médio, padding 5 e espaço 4).
- Etiqueta: nome da categoria em maiúsculas, fonte 8, espaçamento entre letras de cerca de 0,5, padding de 2 na vertical e 5 na horizontal, cantos retos, uma linha com reticências, alinhada à esquerda (largura do conteúdo, não a do card).
- Texto da tarefa: altura de linha de cerca de 1,3.

Quantidades por tamanho:

| Tamanho | Colunas | Cards por coluna | Fonte do texto | Linhas do texto |
| --- | --- | --- | --- | --- |
| Médio | até 4 | 2 | 10 | 1 |
| Grande | até 4 | 5 | 10,5 | 4 |
| Extragrande | até 6 | 5 | 11,5 | 3 |

Pequeno:
- Barra como descrita acima.
- Até 5 projetos, um embaixo do outro, com espaço de 5 entre eles e padding de 8 na vertical e 12 na horizontal.
- Cada projeto ocupa duas linhas:
  - em cima, o nome em maiúsculas (fonte 10, espaçamento de cerca de 1) e, à direita, a quantidade de tarefas em cor de apoio;
  - embaixo, um quadradinho de 9 x 9 por tarefa, na cor da categoria (branco no modo vibrante), sem contorno, com espaço de 3 entre eles. Sem tarefas: "SEM NOVIDADES" em fonte 8, cor de apoio.
- Sem etiquetas no pequeno: não cabem.

Mantém como está:
- A fonte Share Tech Mono embutida.
- A leitura do `widget.json`, a timeline e o `widgetURL`.
- O fundo do widget arredondado: é imposição do macOS.

## Passos

1. Reescreva as telas em `widget/Shared.swift` (`Palette`, `TitleBar`, `CardView`, `ColumnView`, `SmallBody`, `PainelView`) conforme acima. Em `WidgetMain.swift`, volte o `containerBackground` para a cor de fundo da paleta: `#E9E9E9` em foco e branco com 16% de opacidade no modo vibrante. A extensão continua compilada pelo `xcodebuild`; não use `swiftc` direto nela.
2. Ajuste `widget/Preview.swift` se precisar, para as prévias PNG continuarem saindo nos quatro tamanhos e nos dois modos. Na prévia do modo vibrante, simule o fundo do sistema com um verde escuro (`#4A5E5A`) atrás do widget.
3. Suba a versão em `app/package.json` para 1.4.0.
4. Faça commit e push no `main`. O GitHub Actions compila. Se o job ficar mais de 10 minutos na fila, cancele e rode de novo pela API.
5. Quando o build terminar, baixe o ramo `builds` e confira as 8 prévias PNG contra a especificação: nenhum contorno, etiquetas coloridas, barra em bloco, textos sem cortar no meio da palavra.
6. Remonte os zips (arm64 e x64), confira com `unzip -t` e entregue ao Rafael, com o bloco de instalação da seção 7.3 do CLAUDE.md, trocando o nome do zip para 1.4.0.
7. Atualize a seção 7.2 do CLAUDE.md e a seção 12 de `docs/DESIGN-SYSTEM.md` com o visual novo. No histórico de decisões, registre que a janela quadrada com bordas foi trocada pelo estilo etiquetas a pedido do Rafael.

Para falar com o Rafael: responda em português, tom falado e levemente formal, sem o travessão longo e sem asteriscos.
