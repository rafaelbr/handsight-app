# Acessibilidade

HandSight foi feito para ser usado com leitor de tela e teclado, com som e voz
como caminho principal. Este arquivo registra o que foi corrigido e o que
ficou como opção, para não haver melhora "invisível" nem limitação escondida.

## O que foi corrigido

| Problema | Correção |
|---|---|
| Botões só com ícone (`Imagem`, `Câmera`, `Quadrantes`, `Voltar`) sem nome acessível | Nomes `aria-label` fixos ou dinâmicos. O botão da câmera diz **Abrir a câmera** ou **Capturar imagem**; o do meio diz **OK** quando uma lista (Ajuda, Configurações, Idioma) está aberta |
| Botão do meio continuava a chamar-se "Quadrantes" quando virava OK | O nome acessível muda com o nome visível nas listas |
| Menu com `aria-selected` inválido em botões `role="switch"` | Removido; o estado continua no `aria-checked`/aparência do interruptor |
| `nav` com `role="group"` (deixava de ser landmark) | Removido o `role`; continua o `aria-label` |
| Botão **Analisar imagem** com contraste 3,15:1 (branco no laranja) | Texto do botão passa a usar a cor de fundo do tema: 5,35:1 no claro e 5,55:1 no escuro |
| Legenda da segmentação roleia sem estar focável | `#segLegend` ganhou `tabindex="0"`, papel e nome |
| Alvos pequenos na barra de topo, no X dos painéis, no "?" e nas setas | Área de toque de 44 px sem mudar o desenho visível (34/30/24/40 px continuam, a zona de toque cresce) |
| Campos, selects e sliders com alvo curto | Campos e selects 44 px visíveis; sliders 44 px de área de toque, linha e thumb mantidos finos |
| Ícones pequenos nos controles | De 17 para 19 px nos controles do palco, 18 px no tema, 16 px no X |
| Welcome fechado continuava a cobrir o app | `.welcome:not([open]) { display: none; }` repõe o fecho nativo; o `inert` só existe enquanto o diálogo está aberto |
| Caixa de aceite podia avançar a página | A caixa só liga o botão **Continuar**; quem avança é sempre o botão |
| Idioma no rodapé do welcome, longe do progresso | Botão **EN/PT/ES** na barra do topo, o mesmo do app, com `select` nativo invisível e nomes das línguas na própria língua |
| Cabeçalho do welcome diferente do cabeçalho do app | A `.topbar` da app, com as mesmas classes e as mesmas medidas: marca e h1 à esquerda, idioma, tema e Ajuda à direita, 34 px visíveis e 44 px de toque cada. O X do welcome saiu — a app não tem X |
| O tema mudava num sítio e não noutro | `bindThemeButton` serve o botão da app e o do welcome, e o tema é um só, guardado em `handsight-theme` |
| A Ajuda do app inalcancável com o welcome aberto (o #frame fica inerte) | Os painéis da Ajuda vivem FORA do #frame, no ody. Enquanto o welcome está aberto, o welcome **move-os para dentro de si**: um <dialog> modal cria o seu próprio contexto de empilhamento, e nada do que está fora dele passa para a frente — a folha ficaria por baixo do diálogo, invisível. Ao fechar, voltam ao ody, que é o sítio deles na app. Os dois botões abrem a MESMA folha |
| Item selecionado da Ajuda com contraste 3,18:1 (texto do acento sobre o fundo do acento) | O texto do item selecionado passa a --ink, e a seta a --accent-strong: 4,5:1 ou mais nos dois temas |
| "Sight" da marca com 3,15:1 sobre o branco do tema claro, a 19 px | O acento da marca voltou a `var(--accent)`: #b8452c no claro (5,35:1) e #e2704f no escuro. A barra do topo passou a ser a do welcome, e a marca passou a viver nela a 19-26 px — corpo normal, não letra grande |
| A leitura automática repetia o mesmo bloco sem parar, com bloco escolhido | Na varredura de linhas, com bloco escolhido e Avanço automático ligado, um ciclo é a imagem toda: o Repetir espera pelo último bloco e recomeça pelo primeiro. A descrição do interruptor diz isso |
| Notas de classe e Repetir vinham desligados, e a velocidade em 160 px/s | Os dois interruptores passaram a ligados por padrão, a velocidade a 200 px/s e a nota a 100 ms — a leitura arranca em modo coluna com 7 sondas |
| Slider de sondas aceitava número par, sem sonda no centro | O número de sondas é sempre ímpar, de 1 a 13, e uma sonda assenta exactamente no centro da faixa; o valor é corrigido no código, não só no `step` do slider |
| Largura da faixa sem relação com a grade | O máximo do slider segue a contagem de quadrantes (9 → 3, 1 → 1) e o `aria-valuetext` diz a largura e o total: "1 quadrante de largura, de 3" |
| A leitura automática espalhava as sondas pela largura inteira sem aviso | A faixa é centrada e a sua largura é medida em **quadrantes da imagem**: um quadrante é um bloco da grade, então com um bloco selecionado 1 quadrante preenche o bloco inteiro. O Strip width diz quantos são |
| Formas do treino cinzas com a legenda e o nome da cor coloridos | A forma é pintada na cor da classe, na luminância do nível: a matiz diz qual é a classe, a claridade continua a ser o tom do exercício |

## Revisão geral de 12 de dezembro de 2026 (só análise — nada foi implementado)

Uma passagem de leitura por todo o código, à procura de problemas de
acessibilidade que ainda não estavam corrigidos. **Nenhum destes achados foi
implementado**: o que está aqui é a lista do que há a corrigir, com o sítio
exato de cada um e uma sugestão. O que já estava bem continua como está.

### Alta

| # | Problema | Onde | Sugestão |
|---|---|---|---|
| B1 | **As setas não avançam dentro de uma secção das Configurações ou da Ajuda.** A lista de controlos é montada e o foco é posto no índice do elemento activo — mas o elemento activo já é a seta, que não está na lista, e o índice dá −1. O resultado é que a seta não muda o foco de controlo para controlo | `src/features/settings.js:183-199`, `src/features/helpList.js:228-244` | Guardar o último controlo focado e usar esse índice; e filtrar a lista pela visibilidade real (hoje entra `#filterOn`, que está com `display:none`) |
| B2 | **Cinco interruptores não existem para o leitor de tela**: `#filterOn`, `#autoScan`, `#voiceGuidance`, `#trainOn` e `#segOn` estão com `display:none !important`. Ficam fora da árvore de acessibilidade — e o interruptor mestre da Voz é um deles: não se pode desligar a voz dentro do painel | `src/style.css:4404-4406` | Trocar o `display:none` por `clip-path`/opacidade, mantendo o desenho mas deixando o interruptor na árvore |
| B3 | **A leitura automática e o treino não são anunciados com o painel fechado**: as regiões `#scan-live` e `#train-live` estão dentro das folhas, que estão fechadas | `index.html:412`, `index.html:850` | Encaminhar as duas mensagens para o `#status`, que é a região viva que está sempre presente |
| B4 | **O estado do SegNeXt e o aviso offline só existem dentro da folha de Segmentação**: quem está noutro painel não ouve nada | `src/features/deeplab.js:212`, `:231` | Espelhar as duas mensagens no `#status` |

### Média

| # | Problema | Onde | Sugestão |
|---|---|---|---|
| B5 | **O painel aberto e o bloco escolhido só existem na voz da app**: com «Orientação por voz» desligado, nada é anunciado | `src/features/controlSpeech.js` | Uma região viva que diga o painel e o bloco, independente da voz |
| B7 | **`#welcomeHelpBtn` aponta para um ID que não existe** (`welcomeHelpSheet`; a folha é `#p-help`) | `index.html:907` | Corrigir o `aria-controls` |
| B8 | **Valores lidos como números crus**: `#segOpacity` sem `aria-valuetext` (lê «0» em vez de «0 %»); `#levels` e `#kernel` também sem ele | `index.html` | Escrever o `aria-valuetext` com a unidade |
| B9 | **Sem síntese de voz, os interruptores ficam `disabled` com um `title` em inglês** que não é traduzido | `src/features/sonifier.js:1145-1163` | Traduzir o título, ou escrevê-lo no `#status` |
| B10 | **O botão OK diz «não pressionado»**: `aria-pressed="false"` num botão que não é interruptor | `settings.js:231`, `helpList.js:202`, `language.js:134` | Tirar o atributo |
| B11 | **`#loadURL` muda de nome e perde o foco** («Carregando…»), sem nada no `#status` | `src/features/source.js` | Avisar no `#status` e devolver o foco |
| B12 | **O canvas é `role="img"` com `tabindex="0"` e uma descrição de ~1900 caracteres**; o leitor de tela em modo de navegação intercepta as setas | `index.html` (canvas), `#filtered-desc` | `role="application"` e uma descrição curta |
| C1 | **A fala da app e as frases do `#status` sobrepõem-se** durante cerca de 5 s (a fala espera 700 ms; as frases do `#status` são longas) | `src/features/controlSpeech.js` | Uma fila única, ou esperar que o `#status` se cale |

### Baixa

| # | Problema | Onde |
|---|---|---|
| B13 | Os títulos dos painéis (`.sheet-title`) são `<span>`, não headings — a navegação por cabeçalhos não os encontra | `index.html` |
| B14 | Ao fechar `#p-help-topic`, o foco cai no `<body>` (ao contrário do que acontece na folha do idioma) | `src/features/helpList.js` |
| B15 | O `Esc` tem duas significações: sai da lista e sai do painel | `src/features/settings.js`, `helpList.js` |
| B16 | As setas nascem `disabled` no HTML, apesar de a app as ligar logo a seguir | `index.html:153-168` |
| C2 | A lanterna fala duas vezes: `showStatus` **e** `speak` | `src/features/camera.js:239-245` |
| C3 | O treino fala fora da fila e fora da velocidade da app (`speak` directo) | `src/features/training.js:317-336` |
| C4 | A revisão com IA fala fora da fila, ignora o interruptor mestre e a velocidade | `src/features/aiReview.js:645`, `:654` |
| C7 | `cutSpeech()` corta a leitura da cor ao mexer num interruptor | `src/features/sonifier.js` |
| C9 | O que a app não diz e devia: o painel, a selecção, o progresso do SegNeXt e a leitura automática | (geral) |

### Já resolvidos por esta fase

- **B6 — as setas activas sem função com os Quadrantes desligado**: as setas
  passaram a mexer na sonda, e o nome acessível acompanha a função real
  (sonda, selecção, foco, treino, câmara).
- **O conflito entre a fala da direcção e a fala do valor do ponto**: a direcção
  entrou na fila do `sonifier` e sai na mesma frase do valor novo
  («Baixo. Céu. Azul.»), sem cortar a leitura a meio.

### Top 10 por prioridade

1. Navegação por setas dentro das secções das Configurações e da Ajuda (B1).
2. Tirar `.switch-funcao` do `display:none` (B2).
3. Regiões vivas para a leitura, o treino e o SegNeXt (B3, B4).
4. Eliminar a duplicação de vozes (C2, C3, C4).
5. Resolver a sobreposição entre a fala da app e o `#status` (C1).
6. Desabilitar ou renomear as setas sem função (B6 — feito).
7. `role="application"` no canvas (B12).
8. `aria-valuetext` no `#segOpacity`; tirar o `aria-pressed` do OK; `data-fem` no `#segOn` e no `#aiMaskOn`; `aria-expanded` no `#stageHelp` (B8, B10).
9. Corrigir o `aria-controls` do botão de Ajuda do welcome e o foco ao fechar (B7, B14).
10. Explicar em português, no `#status`, o `disabled` sem síntese de voz (B9).

### O que já está bem (não mexer)

Nomes acessíveis completos; `role="switch"` com `aria-checked` no menu;
`aria-valuetext` em 11 dos 14 sliders; `#status` com a estrutura correcta;
`#segClassLabel` promovido condicionalmente; tradução de `aria-label`, `title` e
`placeholder`; o welcome como `<dialog>` nativo com `inert`; a legenda de
segmentação com `<table>` a sério; sem IDs duplicados nem `label[for]`
inválidos; contraste do foco ≥ 5,3:1.

## O que não cabia sem estragar o layout

- **Rótulos do menu em 320 px** ficam com 9 px para o menu continuar com duas
  colunas. Aumentar quebraria a faixa.
- **Controles principais só com ícone** no desktop, para deixar a imagem o
  maior possível. O rótulo visual está escondido; o nome acessível continua lá.
- **Setas visuais ficam em 40 px** em telas muito estreitas; passar para 44 px
  visíveis encostaria o cartão na borda a 320 px. A zona de toque é 44 px.

## Opções para esses casos

- **Zoom do navegador** (`Ctrl/Cmd +` ou `Ctrl/Cmd -`): o welcome e os painéis
  acompanham o texto e rolam sozinhos.
- **Paisagem no telefone pequeno**: dá mais espaço aos controles.
- **Áudio-primeiro**: o app foi feito para som e voz; a tela é um complemento.
- **Leitor de tela e teclado**: setas, OK, Voltar e Esc têm nome e função em
  cada estado.

## Câmera e avisos visíveis

O `#status` é só para leitor de tela. Falhas de câmera também aparecem numa
faixa visível no palco, com **Fechar**, e dizem o que fazer: nenhuma câmera,
permissão negada (como autorizar), ligação sem HTTPS/localhost ou câmera
ocupada. Não há câmera simulada no caminho do usuário; a simulação é só de
desenvolvimento, com `?cam=sim`.

## Verificação

- Axe (violations) nos painéis, nos temas claro e escuro, com a animação já
  terminada; e nas três páginas do welcome, a 320 e 390 px, sem violações.
- Teclado: Tab, setas, Enter, OK, Voltar, Esc. No welcome, antes do aceite o
  Esc volta uma página (na primeira não faz nada); depois fecha. Em revisão,
  começa na página 2 com a caixa marcada e trancada, e o foco volta à linha da
  Ajuda ao fechar.
- Leitor de tela: nomes, estados (`aria-pressed`, `aria-expanded`, `aria-live`)
  e foco ao abrir e fechar; cada página do welcome leva o foco ao seu título.
- Alvos de toque medidos em 320, 390 e 1000 px de largura; o círculo do idioma
  e o X do welcome medem 44 px.

## Notas de verificação

**A fonte da marca não esconde o texto.** O nome que o leitor de tela anuncia
continua a ser "HandSight" — o que mudou foi só a forma (itálico), nunca o texto
no HTML. A marca usa a Squarish Sans CT SC (SIL OFL), hospedada no projeto; a
fonte só é pedida quando a marca aparece e todo o resto da interface continua na
Inter Tight. A verificação foi feita pelo `document.fonts` e pelo pedido de
rede, não só pelo aspeto: a 320, 390, 768 e 1440 px, nos temas claro e escuro, a
marca carrega (`loaded`) e a página não passa da largura da janela.

**O tema claro passou a ser o padrão, e o contraste foi medido outra vez.** O
axe continua sem violações nos dois temas, mas o claro escondia um problema que o
escuro não tinha: os rótulos dos interruptores ligados do menu (Quantização,
Segmentação, Voz) davam 4,44:1, abaixo dos 4,5 exigidos, porque usavam
`--accent` (#b8452c) sobre `--accent-soft` (#f6e7e1). Com o claro como padrão
isso passaria a bater em todo o visitante. O rótulo passou a usar
`--accent-strong` (#9c3823), que já existia; o ícone fica na cor de sempre,
porque ícone não é texto. A marca não mudou: o laranja do HANDSIGHT é o mesmo nos
dois temas.

**O que o treino diz e o que o treino mostra passaram a ser a mesma cor.** O nome
da cor e o quadradinho da leitura vinham da máscara (a cor da classe), e o palco
mostrava a mesma cor depois de passar pelo balanço de branco e pela quantização —
que a mudavam. Para quem vê o ecrã a cor aparecia, mudava e desaparecia sozinha;
para quem só ouve, o nome dizia uma cor que a imagem já não tinha. Com a imagem
do treino mostrada tal como é pintada, os dois dizem o mesmo em todos os níveis:
Rosa no círculo do iniciante, Verde no avançado, Preto no fundo. A paleta foi
escolhida para o nome se manter o mesmo em cada luminância do exercício (rosa,
azul, verde e roxo aguentam os sete; o amarelo do meio para cima). Verificado nos
três níveis do treino, nos temas claro e escuro, com axe a zero.
