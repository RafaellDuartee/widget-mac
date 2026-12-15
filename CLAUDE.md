# Painel de Projetos: guia completo do projeto

Documento de passagem de conhecimento. Reúne tudo o que foi construído, decidido e descoberto até a versão 1.4.1 (15/12/2026). Leia inteiro antes de mudar qualquer coisa: várias decisões parecem estranhas sem o histórico da seção 12.

## 1. O que é

App de Mac de quadro de projetos, no estilo kanban, para o Rafael acompanhar o status diário dos trabalhos dele, que correm em paralelo. Os projetos são as colunas e as tarefas são os cards. Cada card tem uma categoria de status.

Partes:
- App Electron (`app/`): janela sem moldura que fica sempre aberta na mesa, com três abas:
  - Quadro: colunas e cards.
  - Hoje: texto livre que a IA organiza em cards.
  - Ajustes.
- Widget de mesa do macOS (`widget/`): extensão WidgetKit em Swift, embutida no app em `Contents/PlugIns/PainelWidget.appex`. Só mostra as tarefas em aberto. Clicar abre o app.
- Build no GitHub Actions (`.github/workflows/build.yml` e `scripts/`): o widget só compila com as ferramentas da Apple. O Rafael não tem Xcode e não quer rodar build na máquina dele.

Repositório: `RafaellDuartee/widget-mac` (privado), ramo `main`. Cada push no `main` gera os zips e as prévias do widget no ramo `builds`.

## 2. Sobre o usuário e como trabalhar com ele

- Rafael, engenheiro de dados. Usa um Mac com chip Apple (arm64) e macOS 26 (Tahoe, 26.7.3 em 15/12/2026).
- Escreve em português. Responda em português, num tom falado e levemente formal.
- Em todo texto escrito para ele (mensagens, documentos, textos da interface), não use o travessão longo (o caractere de em dash) nem asteriscos.
- Não quer compilar nada na máquina dele. Quer baixar o zip pronto e arrastar para a pasta de apps. Comandos curtos de Terminal para instalar ou diagnosticar ele aceita colar.
- O app instalado fica em `/Applications/#Custom-Apps/Painel de Projetos.app`. Atenção ao `#` no nome da pasta: sempre use aspas.
- Ele usa o app todos os dias. Nunca perca nem sobrescreva os dados em Documentos (seção 5).

## 3. Estrutura do repositório

```
.github/workflows/build.yml   build no Mac do GitHub (macos-latest)
app/                          app Electron
  main.js                     processo principal: janela, dados, IA, IPC, retrato do widget
  preload.js                  ponte segura (contextBridge) exposta como window.api
  lib/store.js                lógica pura: formato do arquivo, categorias, IA, virada de dia
  lib/openrouter.js           chamadas HTTP ao OpenRouter
  renderer/index.html         CSP restrita, carrega styles.css e renderer.js
  renderer/renderer.js        interface em JavaScript puro (sem framework), estado único
  renderer/styles.css         visual Retro OS
  renderer/fonts/             Share Tech Mono (woff2)
  build/icon.icns             ícone do app (seção 10 do design system)
  package.json                versão, dependências e configuração do electron-builder
widget/                       extensão WidgetKit
  Shared.swift                modelo, leitura do retrato, paleta e todas as telas SwiftUI
  WidgetMain.swift            @main, provider da timeline, configuração do widget
  native/                     módulo nativo (Swift e C) que o app carrega para pedir a recarga do widget
  Preview.swift               ferramenta de build que desenha o widget em PNG
  Info.plist                  Info.plist da extensão (com __VERSION__ substituído no build)
  PainelWidget.entitlements   sandbox e exceção de leitura
  project.yml                 projeto XcodeGen da extensão
  Resources/ShareTechMono-Regular.ttf
  sample-widget.json          exemplo do retrato que o app grava
scripts/build-widget.sh       compila a extensão (xcodebuild), o módulo de recarga e as prévias
scripts/assemble.sh           põe o widget dentro do app, assina, gera os zips
docs/DESIGN-SYSTEM.md         design system completo (cores, tipografia, componentes, ícone, widget)
tests/smoke.js                teste de fumaça do app Electron (seção 9)
```

## 4. App Electron

Versões: Electron 45.0.0, electron-builder 26.15.3, Node 22 no CI. Identificador do app: `com.rafael.painelprojetos`. Versão atual no `app/package.json`: 1.4.1.

### 4.1 Janela
- Sem moldura (`frame: false`), transparente, sem sombra nativa.
- Tamanho inicial 1000 x 640, mínimo 760 x 480. Posição e tamanho ficam salvos.
- Nível normal: respeita a ordem das janelas. A opção "Manter sempre por cima" fica em Ajustes.
- `setVisibleOnAllWorkspaces(true)`: aparece em todas as áreas de trabalho.
- Instância única. Fechar a janela encerra o app.
- Barra de título no padrão do Mac, pedido explícito do Rafael:
  - à esquerda, os botões na ordem fechar, minimizar e ampliar;
  - à direita, "PROJETOS" e a data, que é um botão: abre o menu de dias, alinhado à direita.
- Segurança: `contextIsolation`, `sandbox`, sem `nodeIntegration`, navegação e novas janelas bloqueadas, CSP `default-src 'none'`.

### 4.2 Abas e funções
- Quadro:
  - colunas por projeto, com setas para reordenar;
  - botão "+" no pé de cada coluna para adicionar um card;
  - rolagem vertical própria em cada coluna, para a janela nunca crescer.
- Card:
  - texto editável: clique no texto, Enter ou clicar fora salva, Esc cancela, texto vazio mantém o antigo;
  - seletor de categoria no chip;
  - excluir pelo "x";
  - arrastar pelo ícone de pontinhos para reordenar dentro do mesmo projeto.
- Concluídos:
  - card concluído sai do quadro, mas continua no arquivo do dia;
  - o botão "Concluídos (n)" abre a lista de hoje (com "Reabrir") e a dos dias anteriores.
- Histórico: clicar na data abre o menu de dias. Um dia passado abre em somente leitura, com setas para o dia anterior e o seguinte e o botão "Voltar para hoje".
- Hoje: texto livre. Ao processar, a IA devolve só as mudanças, aplicadas ao quadro (seção 6). O texto original fica guardado no arquivo do dia, com horário.
- Ajustes:
  - transparência de 40 a 100% (aplicada na janela inteira);
  - cor de destaque (presets, seletor livre, botão Padrão azul `#0078D7`);
  - sempre por cima e abrir ao iniciar o Mac;
  - chave do OpenRouter, guardada criptografada pelo `safeStorage`, ou seja, no Chaveiro;
  - modelo, com o botão "Listar modelos baratos";
  - categorias: criar, renomear, trocar cor e remover. "Concluído" é fixa;
  - projetos: adicionar e remover, com confirmação na própria linha;
  - pasta de dados.

### 4.3 IPC (preload expõe `window.api`)
`init`, `board:set`, `settings:set`, `key:set`, `key:test`, `models:list`, `ai:process`, `cats:set`, `day:list`, `day:get`, `done:list`, `win:minimize`, `win:zoom`, `win:close`, `open:folder`, além do evento `board:updated` (com `{ projects, date }`), enviado na virada do dia.

### 4.4 Ajustes salvos
`~/Library/Application Support/Painel de Projetos/settings.json`. Padrões: `opacity` 100, `accent` `#0078D7`, `model` vazio, `alwaysOnTop` false, `openAtLogin` false, `bounds` null, `apiKeyEnc` null, `categories` null. Com `categories` null, o app usa as categorias padrão.

### 4.5 Virada do dia
A cada 60 segundos o app confere a data. Num dia novo:
- leva os cards não concluídos para o dia novo;
- deixa os concluídos no arquivo do dia anterior;
- zera o texto original.

## 5. Dados do usuário (não pode quebrar)

- Pasta: `~/Documents/Status dos Projetos/`, um arquivo `AAAA-MM-DD.txt` por dia.
- O app lê o que existe. Só cria a pasta ou o arquivo do dia se não existirem, e nunca substitui um arquivo existente sem antes copiá-lo.
- Cópia de segurança: na primeira gravação de cada arquivo existente na sessão, o app guarda uma cópia em `.backup/AAAA-MM-DD-<timestamp>.txt`.
- Gravação atômica: grava em `.tmp` e depois renomeia.

Formato do arquivo:
```
Dia: 2026-12-14

[PhData]
- Dashboard WEBZ Membership v2. | prioridade

[Axonify]
- TICKET DATA-2790 | aguardando
- Feito ontem | concluído

[Qubika]

Texto original:
[10:32] texto que o Rafael escreveu na aba Hoje
```

Regras do formato:
- O status vai depois de ` | `, escrito com o nome da categoria em minúsculas.
- Linha sem status vira a categoria padrão (a primeira que não é Concluído).
- O texto pode conter `|`: só o último ` | ` separa o status, e só se o rótulo for uma categoria conhecida ou um rótulo curto.
- Rótulo desconhecido (por exemplo, uma categoria criada à mão) é preservado: vira `raw:<rótulo>` em memória e o app cria uma categoria nova com esse nome.
- Renomear uma categoria guarda o nome antigo como apelido, então arquivos antigos continuam legíveis.
- Arquivos antigos usavam rótulos curtos ("estagiário", "freelancer") e continuam sendo lidos.
- O Rafael tem pelo menos uma categoria própria ("!PRIORIDADE!", vermelha) e usa o tema Grafite. Teste sempre com categorias personalizadas.

## 6. Categorias e IA

Categorias padrão (id, nome, cor):
- `andamento`, Em andamento, `#0078D7`
- `bloqueado`, Bloqueado, `#E81123`
- `aguardando`, Aguardando, `#D98200`
- `freelancer`, Com o freelancer, `#8E5BD9`
- `estagiario`, Com o estagiário, `#0B8F86`
- `concluido`, Concluído, `#2E9E4F` (fixa; esconde o card do quadro)

IA pelo OpenRouter (`lib/openrouter.js` e `buildMessages` em `lib/store.js`):
- Chat completions com `temperature 0` e `response_format: json_object`. Se a API recusar com 400 ou 404, tenta de novo sem esse campo.
- O prompt de sistema, em português, lista as categorias com uma dica de uso para cada uma e manda devolver só as mudanças, no formato `{"changes":[{"project","id|null","text","status"}]}`.
- O quadro enviado à IA leva só os cards em aberto, com ids.
- `applyChanges`:
  - atualiza por id;
  - se o texto bater com um card em aberto, atualiza esse card em vez de duplicar;
  - nunca apaga cards;
  - devolve a lista de projetos desconhecidos.
- `pickModels` filtra os modelos que aceitam JSON e ordena por preço.
- A chave é testada em `/key`, com `/auth/key` de reserva.

## 7. Widget (WidgetKit)

### 7.1 Como os dados chegam
- O widget roda em sandbox e não lê Documentos.
- O app grava um retrato em `~/Library/Application Support/Painel de Projetos/widget.json` sempre que o conteúdo muda: `writeWidgetSnapshot()`, chamado em `persistBoard`, `saveSettings` e `loadBoard`.
- O retrato traz:
  - `v`, `updatedAt`, `date`;
  - `accent` e `accentText`;
  - `categories`, com `{id, name, color}`;
  - `projects`, com `{name, cards: [{text, status}]}`, só os cards em aberto.
- Se a pasta `~/Library/Containers/com.rafael.painelprojetos.widget/Data` já existir, o app grava uma cópia lá também. O app nunca cria essa pasta: criar o container de outro app pode quebrar a sandbox dele.
- O widget lê pela exceção de sandbox `com.apple.security.temporary-exception.files.home-relative-path.read-only` = `/Library/Application Support/Painel de Projetos/`. O caminho real da pasta pessoal vem de `getpwuid`, porque dentro da sandbox `NSHomeDirectory()` aponta para o container. Das duas cópias, vale a de `updatedAt` mais novo.
- Depois de gravar, com um atraso de 1,5 segundo, o app chama `WidgetCenter.shared.reloadAllTimelines()` de dentro do próprio processo, pelo módulo nativo `Contents/Frameworks/painel-widget.node`. O resultado fica em `~/Library/Application Support/Painel de Projetos/widget-reload.log`. A timeline também se renova sozinha a cada 5 minutos.
- Até a 1.4.0, o pedido vinha de um programa solto (`painel-widget-reload`) e o macOS recusava todos, com `ChronoCoreErrorDomain Code=10`. O widget só mudava na renovação automática, a cada 16 minutos. Assinar o programa com o identificador do app não resolveu. Ver seção 11.
- Clique: `widgetURL("painelprojetos://abrir")`. O protocolo está registrado no electron-builder (`protocols`) e em `app.setAsDefaultProtocolClient`. O evento `open-url` chama `showWindow()`.

### 7.2 Visual
- Estilo "etiquetas" (desde a 1.4.0), sem nenhum contorno. O conteúdo ocupa o bloco inteiro do widget (`.contentMarginsDisabled()`) e os elementos se separam só por cor de fundo e espaço.
- Tamanhos: `systemSmall`, `systemMedium`, `systemLarge`, `systemExtraLarge`.
  - Pequeno: até 5 projetos, duas linhas cada, com um quadradinho colorido por tarefa. Sem etiquetas.
  - Médio: até 4 colunas, 2 cards cada, texto em 1 linha.
  - Grande: até 4 colunas, 5 cards, texto em até 4 linhas.
  - Extragrande: até 6 colunas, 5 cards, texto em até 3 linhas.
- Barra de título em bloco na cor de destaque, sem linha embaixo. No card branco, a categoria é uma etiqueta colorida em cima do texto.
- Encaixe do texto (`FittedText`): como a fonte é monoespaçada, o widget calcula as quebras de linha e termina o texto entre palavras. Se a maior palavra não couber, a fonte do card diminui até 8,5. A coluna mostra só os cards que cabem inteiros na altura e o resto vira "+N mais".
- O fundo vem do `containerBackground`, com `Palette.background`: `#E9E9E9` em foco e branco com 16% no modo vibrante.
- Modo vibrante: quando o widget fica fora de foco na mesa, o macOS tira as cores e transforma claridade em opacidade. Se o fundo for claro com texto preto, o texto some. Por isso a `Palette` tem duas versões:
  - cor cheia (`renderingMode == .fullColor`);
  - vibrante: texto branco sobre preenchimentos brancos de baixa opacidade. A etiqueta é branca com texto `#1A1A1A`, que vira recorte.
- Fonte Share Tech Mono embutida, registrada em tempo de execução com `CTFontManagerRegisterFontsForURL` (`Retro.registered`).
- Alternativa do sistema: em Ajustes do Sistema > Mesa e Dock > Widgets > Estilo do widget, a opção "Cor total" desliga o modo vibrante.

### 7.3 Assinatura e instalação
- Não há conta de desenvolvedor da Apple. Tudo é assinado ad hoc (`Signature=adhoc`, sem TeamIdentifier).
- Funciona com uma condição: tirar a quarentena (`com.apple.quarantine`) do app instalado. Sem isso, o macOS 26 registra o plugin, mas o widget não aparece na galeria.
- Ordem de assinatura em `scripts/assemble.sh`:
  1. `codesign --force --deep -s -` no app;
  2. reassinar o appex com as entitlements;
  3. `codesign --force -s -` no app, sem `--deep`, para refazer o selo sem apagar as entitlements do widget;
  4. `codesign --verify --deep --strict`.

Instalação no Mac do Rafael (bloco que ele cola no Terminal; troque o nome do zip):
```
osascript -e 'quit app "Painel de Projetos"'
rm -rf "/Applications/#Custom-Apps/Painel de Projetos.app"
ditto -x -k ~/Downloads/Painel-de-Projetos-1.4.1-arm64.zip "/Applications/#Custom-Apps/"
xattr -dr com.apple.quarantine "/Applications/#Custom-Apps/Painel de Projetos.app"
open "/Applications/#Custom-Apps/Painel de Projetos.app"
killall chronod NotificationCenter
```
O app precisa ser aberto uma vez para registrar o widget. O `killall chronod` força a galeria e os widgets a recarregar. Se um widget já colocado na mesa continuar com o visual antigo, tire-o e coloque de novo.

## 8. Build (GitHub Actions)

`build.yml` roda em `macos-latest`. Com `macos-15`, o job ficou mais de 10 minutos na fila sem pegar máquina.

Passos:
1. `npm ci` em `app/`.
2. `electron-builder --mac dir --arm64 --x64 --publish never`, com `identity: null`.
3. `scripts/build-widget.sh`:
   - gera `widget/Info.generated.plist`;
   - `xcodegen generate`;
   - `xcodebuild -target PainelWidget -configuration Release`, universal (arm64 e x86_64), macOS 14.0 mínimo, `APPLICATION_EXTENSION_API_ONLY`, assinatura `-`;
   - compila o módulo nativo `painel-widget.node` (clang e `swiftc`);
   - desenha as prévias em PNG (cor cheia e vibrante) com `Preview.swift`.
4. `scripts/assemble.sh`:
   - copia o appex para `Contents/PlugIns` e o módulo de recarga para `Contents/Frameworks`;
   - assina na ordem da seção 7.3;
   - registra com `pluginkit -a` e confere com `pluginkit -m`, só como diagnóstico;
   - gera os zips com `ditto -c -k --keepParent`.
5. `upload-artifact` e publicação no ramo `builds` (órfão, forçado), com os zips cortados em partes de 90 MB por causa do limite de 100 MB por arquivo do GitHub, mais as PNGs e um `BUILD.txt` com o commit.

Antes de publicar, `scripts/check-reload.sh` abre o app montado e confere se o módulo nativo carrega. Só o `main` publica no ramo `builds`. Para testar outro ramo, rode `gh workflow run build.yml --ref <ramo>` e baixe o artifact. Se a fila das máquinas com chip Apple estiver longa, acrescente `-f maquina=macos-26-intel`.

Para pegar o resultado:
- `git clone --depth 1 -b builds`.
- Remonte cada zip com `cat Painel-de-Projetos-<versao>-<arch>.zip.part-* > Painel-de-Projetos-<versao>-<arch>.zip`.
- Confira com `unzip -t`.

O log do job sai pela API do GitHub em `actions/jobs/<id>/logs`.

Antes de cada entrega:
- Suba a versão em `app/package.json`. Ela vale também para o widget.
- Confira as prévias PNG, nos dois modos.
- Entregue os dois zips: arm64 e x64.

## 9. Testes

- `tests/smoke.js`: abre o app Electron de verdade com dados de exemplo em pastas temporárias e confere:
  - a barra no padrão do Mac;
  - a edição de cards (Enter, Esc e clicar fora);
  - a gravação no arquivo do dia;
  - o retrato do widget sem os concluídos.

  Rodar em Linux:
  ```
  cd app && npm install && xvfb-run -a node_modules/electron/dist/electron --no-sandbox --disable-gpu ../tests/smoke.js "$PWD" /tmp/shots
  ```
- Testes de lógica de `lib/store.js` existiram (formato do arquivo, categorias, IA, virada de dia, cópia de segurança), mas se perderam. Vale recriá-los com `node:assert` antes de mexer no formato do arquivo.
- O widget não roda em Linux. A conferência visual é pelas prévias PNG do CI. A conferência real é no Mac do Rafael.

## 10. Design system

Está em `docs/DESIGN-SYSTEM.md`, que também fica no projeto do Claude "Hardware/Software-projects". Pontos que mais pesam:
- Estilo Retro OS:
  - fonte monoespaçada Share Tech Mono (substituta livre da Proto Mono dos mockups);
  - bordas de 2 px na cor `#1A1A1A`;
  - sombra dura, cantos retos;
  - uma única cor de destaque.
- O ícone do app é a exceção:
  - bloco arredondado `#F0F0F0`, de 824 px dentro de uma tela de 1024 px, raio 184;
  - sem borda e sem sombra;
  - glifo "Quadro" com 5 retângulos azuis de borda grossa (coordenadas na seção 10.7 do design system).
  - Já errei duas vezes desenhando o ícone como uma janela com borda; siga a receita.
- A cor nunca é o único sinal: o chip mostra sempre o nome da categoria.

## 11. Problemas conhecidos e próximos passos

1. Recarga imediata do widget: a 1.4.1 pede a recarga de dentro do app. Confirmar no Mac do Rafael, pelo `widget-reload.log` e pelo log do `chronod`, se o macOS aceita o pedido com assinatura ad hoc. Se recusar, a saída limpa é a conta de desenvolvedor.
2. Modo vibrante do estilo etiquetas: confirmar no macOS 26 se o nome na etiqueta branca fica legível.
3. Assinatura: sem Team ID, cada versão nova exige tirar a quarentena com o comando da seção 7.3. Com a conta de desenvolvedor da Apple (US$ 99 por ano):
   - o CI assina com Developer ID e autentica (notariza) o app;
   - o aviso do Gatekeeper some e a quarentena deixa de ser problema;
   - dá para usar App Group (`group.<TEAMID>.painelprojetos`) para compartilhar dados e recarregar o widget de forma oficial.
4. O modo vibrante perde a cor das categorias no tamanho pequeno, porque nele o nome da categoria não aparece. Avaliar mostrar uma letra ou abreviação.
5. Recriar os testes de lógica do `store.js` (seção 9).

## 12. Histórico de decisões (para não repetir erros)

- Colunas por projeto, e não por status, porque um projeto pode ter várias tarefas.
- O registro do dia fica numa aba separada (Hoje), para o quadro continuar enxuto.
- Os dados ficam em texto simples em Documentos, um arquivo por dia, agrupado por projeto, porque o Rafael quer poder ler e editar à mão.
- O número de cards ao lado do nome da coluna foi removido a pedido do Rafael.
- O design escolhido entre 8 mockups foi "Retro OS com fonte Proto Mono". "Trabalhos" virou "Projetos" em toda a interface.
- A transparência afeta a janela inteira, não só o fundo.
- A categoria "Aguardando" foi adicionada e as categorias passaram a ser editáveis. A IA escolhe entre as categorias que existirem.
- A barra foi invertida para o padrão do Mac em 14/12/2026.
- Ícone: o quadrado com borda e sombra foi descartado, porque no Dock ficava um quadrado dentro de outro. A versão com uma cor por categoria também foi descartada. Ficou todo azul.
- Widget:
  - a primeira versão foi compilada com `swiftc` direto. O macOS abria a extensão e ela saía sozinha em 7 ms, sem entregar os tamanhos para a galeria;
  - compilada com `xcodebuild` (XcodeGen), passou a funcionar. Não volte para o `swiftc` na extensão;
  - antes disso, o motivo de o widget não aparecer era a quarentena.
- Os cantos arredondados do widget não podem ser removidos (imposição do macOS). Até a 1.3.2, a saída foi o fundo transparente com uma janela quadrada dentro.
- Na 1.4.0, a janela quadrada com bordas do widget foi trocada pelo estilo etiquetas, a pedido do Rafael: ele não gostava dos contornos. O app continua no Retro OS com bordas.

## 13. Comandos úteis de diagnóstico no Mac

```
pluginkit -m -v -i com.rafael.painelprojetos.widget
codesign -dvv "/Applications/#Custom-Apps/Painel de Projetos.app/Contents/PlugIns/PainelWidget.appex"
log show --last 10m --style compact --predicate 'process == "chronod" AND category != "archiving"' | grep -A12 painelprojetos
log show --last 10m --style compact --predicate 'process == "PainelWidget"' | tail -40
killall chronod NotificationCenter
cat ~/Library/Application\ Support/Painel\ de\ Projetos/widget.json
```
O `chronod` é o serviço de widgets. A categoria "archiving" só gera ruído de cache de outros widgets.
