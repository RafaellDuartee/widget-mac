# Design System: Painel de Projetos

Versão 1.4.0 (app 1.3.0). Estilo Retro OS com fonte monoespaçada, janela única, bordas grossas e sombra dura, sem cantos arredondados. Os valores das seções 1 a 9 foram tirados do código final (`renderer/styles.css` e `renderer/renderer.js`). O formato do ícone do aplicativo, com as regras e os erros a evitar, está na seção 10. A aplicação deste sistema no Mute Remoto está na seção 11 e o widget de mesa do macOS na seção 12.

## 1. Princípios

- Retro OS: bordas sólidas de 2px, sombras sem desfoque, cantos retos.
- Texto sempre em fonte monoespaçada, títulos em caixa alta com espaçamento largo.
- Uma única cor de destaque (azul por padrão) que o usuário pode trocar. Todo o resto é cinza neutro.
- Cor com significado só nas categorias dos cards, sempre acompanhada do nome em texto.
- Densidade alta: o widget fica aberto o dia inteiro, então tudo é compacto e legível.
- A transparência é aplicada na janela inteira (fundo, cards, textos e bordas juntos).
- Exceção importante: o ícone do app NÃO segue a regra de cantos retos e sombra dura. Ele segue o padrão do macOS (seção 10).

## 2. Tipografia

Família: Share Tech Mono (substituta da Proto Mono), embutida no app em `renderer/fonts/share-tech-mono-latin-400-normal.woff2`. Fallback: `ui-monospace, Menlo, monospace`. Peso único (400), sem itálico. Suavização `-webkit-font-smoothing: antialiased`.

| Uso | Tamanho | Espaçamento entre letras | Caixa |
| --- | --- | --- | --- |
| Nome do app na barra de título | 18px | 0.12em | Alta |
| Data na barra de título | 12px | normal | Normal |
| Abas | 13px | 0.08em | Alta |
| Nome do projeto (cabeçalho da coluna) | 14px | 0.1em | Alta |
| Texto do card | 13.5px, altura de linha 1.35 | normal | Normal |
| Chip de categoria | 11px | 0.05em | Alta |
| Botões | 12px | 0.08em | Alta |
| Título de seção em Ajustes (label) | 13px | 0.08em | Alta |
| Campo de texto | 14px (compacto 13px) | normal | Normal |
| Texto livre da aba Hoje | 15px, altura de linha 1.5 | normal | Normal |
| Dicas e textos de apoio (hint) | 12px | 0.04em | Normal |
| Mensagens de status | 13px | normal | Normal |
| Item vazio ("Sem novidades") | 12px | 0.05em | Alta |

## 3. Cores

### 3.1 Neutros

| Token | Valor | Uso |
| --- | --- | --- |
| `--ink` | `#1A1A1A` | Texto principal e todas as bordas |
| `--muted` | `#4A4A4A` | Textos de apoio |
| Fundo da janela | `#F0F0F0` | Área da janela atrás das abas |
| Fundo do conteúdo | `#FFFFFF` | Área principal |
| Cabeçalho da coluna | `#E4E4E4` | Barra com o nome do projeto |
| Card, caixa de adicionar, linhas de lista | `#F6F6F6` | Superfície dos cards |
| Botão cinza, botão quadrado, botão da janela | `#D4D4D4` | Ações secundárias |
| Aba inativa | `#C8C8C8` (borda `#5A5A5A`, texto `#3A3A3A`) | Abas não selecionadas |
| Borda tracejada de item vazio | `#8A8A8A` | "Sem novidades" |
| Ícone de arrastar | `#6A6A6A` | Pontinhos do card |
| Divisor de lista | `#C8C8C8` | Menu de dias |

### 3.2 Cor de destaque (acento)

Padrão `#0078D7` (azul). Definida pelo usuário em Ajustes, exposta como variáveis CSS:

- `--accent`: cor escolhida.
- `--accent-text`: calculada automaticamente. Usa branco `#FFFFFF` ou preto `#1A1A1A`, o que der melhor contraste com o acento (luminância WCAG).

Presets oferecidos:

| Nome | Valor |
| --- | --- |
| Azul (padrão) | `#0078D7` |
| Vermelho | `#C8102E` |
| Verde | `#2E7D32` |
| Roxo | `#6B46C1` |
| Laranja | `#C2410C` |
| Grafite | `#3A3A3A` |

Além dos presets existe seletor de cor livre e o botão "Padrão" que volta ao azul.

Onde o acento aparece: barra de título, botão primário, botão "+" de cada coluna, item selecionado do menu de dias, linha de inserção ao arrastar, controle deslizante e caixas de seleção.

### 3.3 Categorias de status

As categorias são editáveis em Ajustes (nome e cor). Padrão de fábrica:

| Id | Nome | Cor | Observação |
| --- | --- | --- | --- |
| `andamento` | Em andamento | `#0078D7` | Padrão para cards novos |
| `bloqueado` | Bloqueado | `#E81123` | |
| `aguardando` | Aguardando | `#D98200` | Esperando retorno ou aprovação |
| `freelancer` | Com o freelancer | `#8E5BD9` | |
| `estagiario` | Com o estagiário | `#0B8F86` | |
| `concluido` | Concluído | `#2E9E4F` | Fixa: não pode ser removida e esconde o card do quadro |

Regras:
- Cada categoria tem cor diferente. Novas categorias recebem automaticamente uma cor ainda não usada, nesta ordem: `#C2410C`, `#B83280`, `#4F7CAC`, `#A16207`, `#0E7490`, `#6B7280`.
- Rótulo que existe no arquivo mas não existe nas categorias aparece em cinza `#6B7280`.
- A cor nunca é o único sinal: o chip sempre mostra o nome por escrito.

### 3.4 Feedback

| Uso | Valor |
| --- | --- |
| Erro | `#B3261E` |
| Sucesso | `#1B6B34` |

## 4. Espaçamento, bordas e profundidade

- Cantos: sempre retos (raio 0) dentro do app. Só o ícone do app tem cantos arredondados, por ser padrão do macOS.
- Borda padrão: 2px sólida `--ink`. Controles pequenos (botões quadrados e da janela): 1px.
- Sombra da janela: `5px 5px 0 rgba(0, 0, 0, 0.3)` (dura, sem desfoque). Margem externa de 6px à direita e embaixo para ela caber.
- Sombra do menu de dias: `4px 4px 0 rgba(0, 0, 0, 0.3)`.
- Efeito de campo e card "afundado": `inset 2px 2px 0 rgba(0, 0, 0, 0.12)`.
- Escala de espaços usada: 2, 4, 6, 8, 10, 12, 16, 22px.
  - Padding do conteúdo: 16px.
  - Espaço entre colunas: 12px. Entre itens da coluna: 8px.
  - Padding do card: 9px 10px, espaço interno 8px.
  - Padding das abas: 10px 14px, espaço entre abas 4px.
  - Espaço entre seções de Ajustes: 22px.

## 5. Janela

- Sem moldura do sistema, fundo transparente, sem sombra nativa.
- Tamanho inicial 1000 x 640. Mínimo 760 x 480. Posição e tamanho são lembrados.
- Nível de janela normal: respeita a ordem das janelas e fica atrás dos apps abertos depois. Opção "Manter sempre por cima" em Ajustes.
- Aparece em todas as áreas de trabalho.
- Barra de título é a área de arrastar a janela. Botões e a data ficam fora dessa área.
- Transparência de 40% a 100% (padrão 100%), aplicada na janela inteira.

## 6. Componentes

### 6.1 Barra de título
Altura natural com padding 6px 12px 6px 8px, fundo `--accent`, texto `--accent-text`, borda inferior 2px. Segue a ordem do macOS: à esquerda os três botões da janela de 20 x 20px, na ordem fechar, minimizar e ampliar, fundo `#D4D4D4`, borda 1px. À direita o nome "Projetos" e a data como botão com seta (abre o menu de dias, alinhado à direita).

Decisão registrada: a primeira versão tinha os botões à direita, no padrão do Windows. Foi trocada a pedido do usuário, que usa o app no Mac.

### 6.2 Abas
Quadro, Hoje, Ajustes. Aba ativa: fundo branco, borda `--ink`, sem borda inferior (se funde ao conteúdo), texto `--ink`. Aba inativa: `#C8C8C8`, borda `#5A5A5A`.

### 6.3 Coluna de projeto
Colunas com largura mínima de 170px que dividem o espaço igualmente. Rolagem horizontal quando não cabem. Cada coluna tem rolagem vertical própria, então a janela nunca cresce com muitos cards.

- Cabeçalho: fundo `#E4E4E4`, borda 2px, nome em caixa alta com reticências se for longo, duas setas quadradas (18 x 18px) para mover o projeto. Seta desabilitada com 30% de opacidade nas pontas.
- Rodapé da coluna: botão "+" de 30px de altura, cor de acento, largura total.

### 6.4 Card
Superfície `#F6F6F6`, borda 2px, efeito afundado. Estrutura:
1. Linha superior: ícone de arrastar (pontinhos 8 x 12px), texto da tarefa e botão quadrado de excluir (18 x 18px). O texto é editável: passar o mouse mostra cursor de texto e sublinhado pontilhado, e um clique troca o texto por um campo de várias linhas no estilo de 6.6, do mesmo tamanho de fonte do card. Enter ou clicar fora grava, Esc cancela, e texto vazio mantém o anterior.
2. Chip de categoria: quadradinho de cor 8 x 8px, nome da categoria em caixa alta e seta. É um seletor, então muda a categoria direto no card.

Estados:
- Arrastando: card com 45% de opacidade, cursor "agarrando".
- Destino do arraste: linha de 4px na cor de acento acima ou abaixo do card alvo.
- Editando: o campo ocupa o lugar do texto e cresce com o conteúdo.
- Somente leitura (histórico): sem ícone de arrastar, sem excluir, sem edição, chip sem seta nem seletor.

### 6.5 Botões

| Tipo | Fundo | Texto | Borda |
| --- | --- | --- | --- |
| Primário | `--accent` | `--accent-text` | 2px `--ink` |
| Cinza | `#D4D4D4` | `--ink` | 2px `--ink` |
| Pequeno | mesmo, padding 3px 10px | | |

Padding padrão 6px 16px. Desabilitado: 50% de opacidade. O botão quadrado (setas, excluir) é 18 x 18px, fundo `#D4D4D4`, borda 1px.

### 6.6 Campos
Fundo branco, borda 2px `--ink`, efeito afundado, sem contorno de foco. Padding 7px 10px (compacto 6px 8px). Área de texto da aba Hoje ocupa todo o espaço disponível, sem redimensionar.

### 6.7 Barra do quadro
Linha acima das colunas, mínimo 26px de altura, com margem inferior de 10px. No estado normal tem à direita o botão cinza pequeno "Concluídos (n)". Em histórico mostra o aviso "Vendo [data] (somente leitura)", setas de dia anterior e seguinte e o botão primário "Voltar para hoje". Aviso em 13px, caixa alta.

### 6.7.1 Lista de concluídos
Seções por dia (título no estilo label) com linhas `#F6F6F6` de borda 2px: nome do projeto em 12px caixa alta cinza (120px de largura), texto da tarefa e, só para hoje, o botão "Reabrir".

### 6.8 Menu de dias
Painel branco de 300px de largura e no máximo 300px de altura com rolagem, borda 2px e sombra dura. Cada linha traz a data e um resumo (por exemplo "6 tarefas, 1 concluída"). O dia atual em exibição usa o acento.

### 6.9 Ajustes
Seções em coluna, largura máxima 660px, rolagem vertical própria:
- Transparência (controle deslizante 40 a 100).
- Cor de destaque (presets de 28 x 28px, seletor livre 38 x 28px, botão Padrão).
- Janela (sempre por cima, abrir ao iniciar o Mac).
- Chave do OpenRouter (campo de senha e botões).
- Modelo (campo com lista de modelos baratos).
- Categorias (linha com seletor de cor, nome editável e Remover; a Concluído mostra "fixa").
- Projetos (linha com nome e Remover com confirmação).
- Dados (caminho da pasta e botão Abrir pasta).

Remover projeto ou categoria pede confirmação na própria linha, sem janela extra.

## 7. Comportamento e estados

- Sem projetos: mensagem "Nenhum projeto. Adicione um em Ajustes."
- Coluna sem cards visíveis: item tracejado "Sem novidades".
- Cards concluídos saem do quadro mas permanecem no arquivo do dia.
- Rolagem preservada quando a tela é redesenhada.
- Texto não selecionável na interface, exceto campos de texto e o caminho da pasta.

## 8. Dados (resumo)

- Pasta: Documentos/Status dos Projetos, um arquivo `AAAA-MM-DD.txt` por dia.
- Formato: `Dia:`, blocos `[Projeto]`, linhas `- tarefa | categoria` e a seção `Texto original:`.
- Cópia de segurança automática em `.backup` antes de regravar um arquivo existente.
- Chave do OpenRouter criptografada no Chaveiro do Mac, nunca em arquivo de texto.

## 9. Observações de implementação

- Tecnologia: Electron, HTML, CSS e JavaScript puros, sem framework.
- Tokens em `:root`: `--accent`, `--accent-text`, `--ink`, `--muted`. Os demais valores estão fixos no CSS e podem virar variáveis se o sistema crescer.
- A fonte original do mockup era a Proto Mono, substituída pela Share Tech Mono por ser livre para embutir. Trocar é só mudar o `@font-face` e a família em `styles.css`.
- Empacotamento: electron-builder gera um zip por arquitetura (arm64 e x64). O ícone entra como `build/icon.icns`.

## 10. Ícone do aplicativo

Esta é a seção que mais gerou retrabalho, então ela é detalhada de propósito. Leia o item 10.1 antes de desenhar qualquer ícone.

### 10.1 Princípio e o erro a evitar

O ícone é um bloco do macOS, não uma janela Retro OS. O arquivo contém um único bloco liso de cantos arredondados, com margem transparente em volta. O estilo Retro OS vive somente no desenho (glifo) que fica no centro do bloco.

O que aconteceu da primeira vez, para não repetir:

1. O ícone foi desenhado como se fosse uma janela do app: um quadrado de cantos retos, com borda preta grossa e sombra dura deslocada, ocupando quase toda a tela de 1024 px. No Dock o macOS aplica a própria máscara arredondada, e o resultado era um quadrado dentro de outro quadrado.
2. Na tentativa seguinte o bloco ficou arredondado, mas ainda com borda preta grossa em volta. Continuava parecendo uma moldura dentro da moldura do sistema.

Regra final: o bloco não tem borda, não tem sombra e não tem moldura. A sombra que aparece no Dock é do próprio macOS.

| Fazer | Não fazer |
| --- | --- |
| Um bloco só, cantos arredondados, cor lisa `#F0F0F0` | Quadrado de cantos retos |
| Margem transparente de 100 px em volta do bloco | Bloco encostando nas bordas da tela |
| Borda grossa de tinta apenas nas formas do desenho | Borda grossa em volta do bloco |
| Sem sombra no arquivo | Sombra dura deslocada, como a das janelas do app |
| Fundo do canvas transparente (PNG RGBA) | Fundo preenchido ou cantos brancos |
| No máximo cinco formas no desenho | Cabeçalhos, detalhes e textos pequenos que somem em 16 px |
| Uma única cor de destaque quando o desenho é todo "ativo" | Uma cor por categoria dentro do ícone |

### 10.2 Estrutura do arquivo

Tela de 1024 x 1024 px, PNG RGBA, fundo transparente.

| Camada | Medidas | Cor |
| --- | --- | --- |
| Bloco | Quadrado de 824 x 824 px centrado (margem de 100 px nos quatro lados), cantos arredondados de raio 184 px, sem borda e sem sombra | `#F0F0F0` |
| Glifo | Caixa de 500 x 500 px centrada no bloco. Desenhado numa grade de 100 x 100 e ampliado 5 vezes | Ver 10.3 |

Conversão da grade para a tela de 1024: a coordenada X em pixels é 262 mais 5 vezes o X da grade, e o mesmo vale para Y. Larguras e alturas são multiplicadas por 5.

### 10.3 Regras do glifo

- Só retângulos, polígonos de lados retos e linhas de pontas retas. Sem degradê e sem transparência. Os cantos do bloco são arredondados, mas as formas do glifo não.
- Cada forma tem borda de 5 unidades da grade (25 px na tela de 1024) em `#1A1A1A`. A borda é centrada na aresta da forma, ou seja, 12,5 px para dentro e 12,5 px para fora. Linhas e arcos, que já têm espessura própria, não levam borda extra.
- Paleta: destaque (padrão `#0078D7`), cinza apagado `#8A8A8A`, branco `#FFFFFF`, tinta `#1A1A1A` e o fundo do bloco `#F0F0F0` para recortes.
- Significado das cores: destaque é ativo, cinza é apagado ou desligado, branco é elemento de interação (cursor, botão, hub) e tinta é contorno e traço.
- Margem mínima de 4 unidades entre as arestas das formas e o limite da grade (0 a 100). Entre formas vizinhas, 8 unidades de aresta a aresta no sentido vertical e 10 no horizontal (nunca menos de 6), para as bordas não se fundirem. Com a borda de 5 unidades, o vão visível entre duas formas fica em torno de 3 a 5 unidades.
- No máximo cinco formas, para continuar legível em 16 px. Cabeçalhos, rótulos e detalhes finos ficam de fora.
- Sem texto no ícone.

### 10.4 Receita passo a passo

1. Crie o canvas 1024 x 1024 transparente.
2. Desenhe o bloco: retângulo arredondado de (100, 100) a (924, 924), raio 184, preenchido com `#F0F0F0`. Nada mais nele.
3. Desenhe cada forma do glifo na grade de 100 x 100, convertendo com a regra do 10.2.
4. Para cada forma, pinte primeiro um retângulo de tinta `#1A1A1A` expandido 12,5 px em cada lado e depois o preenchimento da cor da forma, encolhido 12,5 px em cada lado.
5. Exporte em PNG RGBA. Gere o `.icns` com os tamanhos 128, 256, 512 e 1024.
6. Confira o resultado nos itens do 10.5.

### 10.5 Checklist de aceite

- O bloco não tem borda nem sombra. Se aparecer linha preta em volta do bloco, está errado.
- Há uma margem transparente visível em volta do bloco (100 px de 1024).
- Os cantos do bloco são arredondados e o canvas é transparente fora deles.
- O glifo está centrado, com no máximo cinco formas.
- Em 16 px as formas ainda se distinguem. Se as bordas se fundirem, aumente o espaço entre as formas ou tire uma forma.
- O ícone fica coerente ao lado dos outros apps do mesmo sistema (Mute Remoto e Painel de Projetos).

### 10.6 Ícone do Mute Remoto (Alto-falante)

Coordenadas na grade de 100 x 100:

| Forma | Posição e tamanho | Cor |
| --- | --- | --- |
| Corpo e cone | Polígono 4,34 28,34 62,10 62,90 28,66 4,66, com borda | Destaque |
| Onda interna | Arco de raio 16, centro em (61,4; 50), abertura de 97 graus, espessura 9, pontas retas | Tinta |
| Onda externa | Arco de raio 34, centro em (60,1; 50), abertura de 100 graus, espessura 9, pontas retas | Cinza `#8A8A8A` |

Leitura: som saindo do computador, com a onda externa apagada lembrando o estado mudo.

Outros conceitos estudados no mesmo formato: Grade 2x2 (a primeira versão, com cursor), Nível (barras de volume), Interruptores, Rede (hub com quatro máquinas) e Alvo cortado.

### 10.7 Ícone do Painel de Projetos (Quadro)

Conceito: o quadro kanban, três colunas de alturas diferentes com cards, todas no azul de destaque porque representam trabalho ativo. Coordenadas na grade de 100 x 100, todas as formas em destaque `#0078D7` com borda de tinta:

| Forma | Grade (x, y, largura, altura) | Tela de 1024 (X, Y, largura, altura) |
| --- | --- | --- |
| Coluna 1, card de cima | 4, 4, 24, 36 | 282, 282, 120, 180 |
| Coluna 1, card de baixo | 4, 48, 24, 48 | 282, 502, 120, 240 |
| Coluna 2, card alto | 38, 4, 24, 92 | 452, 282, 120, 460 |
| Coluna 3, card de cima | 72, 4, 24, 52 | 622, 282, 120, 260 |
| Coluna 3, card de baixo | 72, 64, 24, 32 | 622, 582, 120, 160 |

Decisões registradas:
- A versão com barras de cabeçalho nas colunas e nove formas foi descartada: passava do limite de cinco formas e perdia leitura em 16 px.
- A versão com uma cor por categoria foi descartada por pedido do usuário. O ícone é todo azul.
- O bloco usa o fundo claro `#F0F0F0`. A variação com bloco azul e cards brancos foi estudada e não escolhida.

### 10.8 Cor do ícone

O ícone usa o destaque padrão `#0078D7`. Para outro app ou outra variação, troque só a cor de destaque por um dos presets da seção 3.2. Cinza, branco, tinta e bloco não mudam. O ícone não acompanha a cor que o usuário escolhe em Ajustes, porque é gerado antes da instalação.

### 10.9 Exportação

- Arquivo PNG de 1024 x 1024 px, RGBA, fundo transparente. O empacotador converte para `.icns` no Mac e `.ico` no Windows.
- O mesmo arquivo serve para a bandeja do sistema, reduzido para 18 px.
- No `.icns`, incluir os tamanhos 128, 256, 512 e 1024 px.
- Depois de instalar uma versão nova, o macOS pode continuar mostrando o ícone antigo por causa do cache. Tirar o app do Dock e abrir de novo costuma resolver.

### 10.10 Como criar o ícone de outro app

1. Escolha uma metáfora de 3 a 5 formas que represente a função principal do app.
2. Desenhe na grade de 100 x 100 seguindo as regras de 10.3.
3. Use o destaque para o que está ativo e o cinza para o que está apagado.
4. Mantenha o bloco idêntico ao de 10.2.
5. Siga a receita de 10.4 e o checklist de 10.5.
6. Compare ao lado dos ícones já existentes, em 128, 64, 32 e 16 px.

## 11. Aplicação no Mute Remoto

O Mute Remoto segue este sistema com estas adaptações. Os valores de fonte, cor, borda e sombra são os das seções 2 a 4.

| Item | Como ficou |
| --- | --- |
| Janela | Sem moldura do sistema e transparente, 480 x 700 px já incluindo a margem de 6 px da sombra. Sem opção de redimensionar |
| Barra de título | Fundo `--accent`, nome "Mute Remoto" e estado da conexão em caixa alta. Botões de minimizar e fechar de 20 x 20 px. Fechar só esconde a janela, o app e o servidor continuam na bandeja |
| Abas | Computadores e Ajustes, no mesmo estilo da seção 6.2 |
| Card de computador | Superfície `#F6F6F6`, borda de 2px, efeito afundado. Ícone de alto-falante em blocos, título "Computador N", nome da máquina, chip de status e, quando existe, o atalho de teclado. Etiqueta "Este" com o destaque no computador local |
| Chip de status | Quadradinho de 8 x 8px com o texto ao lado. Som ligado `#2E9E4F`, Mutado `#E81123`, Offline `#6B7280`. A cor nunca aparece sozinha |
| Offline | Card com 50% de opacidade e sem clique |
| Ajustes | Cor de destaque (presets da seção 3.2, seletor livre e botão Padrão, com gravação imediata), Este computador, Janela e Atalhos de teclado. Botões Descartar e Salvar e conectar fixos no rodapé da aba |
| Campo de atalho | Campo somente leitura que grava a combinação ao receber foco. Durante a gravação usa `--accent` como fundo. Esc cancela, Delete limpa, e é obrigatório usar Ctrl, Alt, Shift ou Cmd junto (teclas F1 a F24 podem ficar sozinhas) |
| Erros | Caixa de borda de 2px e texto em `#B3261E`, com a mensagem escrita por extenso |

Diferença em relação ao Painel de Projetos: o foco por teclado dos botões tem contorno visível de 2px em tinta, para manter a navegação pelo teclado possível.

## 12. Widget de mesa do macOS

O app traz junto um widget de verdade do macOS (WidgetKit), que aparece em "Editar Widgets" como "Painel de Projetos" e fica na mesa. O widget serve para olhar, não para trabalhar: mostra só as tarefas em aberto, não tem botões e um clique nele abre o app.

### 12.1 Como funciona

- A extensão do widget é escrita em Swift (SwiftUI) e vai dentro do app, em `Contents/PlugIns/PainelWidget.appex`. Ela roda isolada (sandbox) e não acessa a pasta Documentos.
- O app grava um retrato do quadro em `~/Library/Application Support/Painel de Projetos/widget.json` a cada mudança e pede ao macOS para redesenhar o widget. O widget lê esse arquivo por uma exceção de leitura nas permissões da sandbox.
- O retrato traz a data, a cor de destaque, as categorias com cores e os projetos com os cards em aberto. Concluídos ficam de fora.
- Sem o retrato (app nunca aberto), o widget mostra "Abra o Painel de Projetos uma vez para mostrar seus projetos aqui."
- O macOS limita quantas vezes um widget é redesenhado. Além do pedido do app, o widget se atualiza sozinho a cada 5 minutos.
- O clique abre o endereço `painelprojetos://abrir`, que traz a janela do app para a frente.

### 12.2 Visual

O widget usa o estilo "etiquetas": a mesma fonte e as mesmas cores de categoria do app, mas sem nenhum contorno. Os elementos se separam só por cor de fundo e espaço.

| Elemento | Em foco | Fora de foco (vibrante) |
| --- | --- | --- |
| Fundo do widget | `#E9E9E9` | branco a 16% |
| Barra de título | cor de destaque, texto na cor de contraste | branco a 22%, texto branco |
| Card | `#FFFFFF` | branco a 12% |
| Texto principal | `#1A1A1A` | branco |
| Texto de apoio | `#5A5A5A` | branco a 72% |
| Etiqueta | cor da categoria, texto `#FFFFFF` | branco a 30%, texto branco |

- O conteúdo ocupa o bloco inteiro. Os cantos arredondados são do sistema.
- Barra de título com 30 de altura (26 no pequeno), "PROJETOS" à esquerda e a data à direita. No pequeno, o total de tarefas em aberto no lugar da data.
- Cabeçalho da coluna: só o nome do projeto em caixa alta, fonte 10, sem caixa.
- Card: etiqueta da categoria em cima (fonte 8, caixa alta, cantos retos, largura do conteúdo) e o texto da tarefa embaixo, com altura de linha 1,3.
- Categoria desconhecida: etiqueta `#6B7280`.
- O texto quebra e termina entre palavras. Se a maior palavra não couber na coluna, a fonte do card diminui até 8,5.
- Fonte Share Tech Mono embutida na extensão.

### 12.3 Tamanhos

| Tamanho | O que mostra |
| --- | --- |
| Pequeno | Até 5 projetos, com o total de tarefas e um quadradinho colorido por tarefa. Sem etiquetas |
| Médio | Até 4 projetos em colunas, 2 cards cada, texto 10 em 1 linha |
| Grande | Até 4 projetos, 5 cards cada, texto 10,5 em até 4 linhas |
| Extragrande | Até 6 projetos, 5 cards cada, texto 11,5 em até 3 linhas |

A coluna mostra só os cards que cabem inteiros. Quando sobra conteúdo, aparece "+N mais" na coluna ou "+N projetos no app" embaixo.

### 12.4 Requisitos e limites

- macOS 14 (Sonoma) ou mais novo, que é quando os widgets passaram a ficar na mesa.
- O app precisa ser aberto uma vez depois de instalado para o macOS registrar o widget.
- O app tem só assinatura local (sem conta paga de desenvolvedor da Apple). Com isso o widget funciona apenas neste Mac.
- A compilação é feita no GitHub Actions (repositório `widget-mac`), porque o widget só compila com as ferramentas da Apple. Cada envio ao ramo `main` gera os zips e imagens de prévia dos quatro tamanhos no ramo `builds`.
