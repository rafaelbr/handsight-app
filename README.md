# HandSight

> **Experimente sem instalar nada:** a demo corre no navegador em
> **[rafaelbr.github.io/handsight-app](https://rafaelbr.github.io/handsight-app/)**.

Site que transforma uma imagem em som. Para pessoas cegas e com baixa visão, a
luminosidade de cada ponto vira notas musicais; a app também lê a imagem
sozinha, linha a linha, responde por voz e diz o que há na cena. Tudo corre no
navegador, em inglês, português e espanhol, e instala como app no celular.

## O que faz

- **Tom pelo dedo** — arraste sobre a imagem e ouça o brilho de cada ponto como
  nota; a cor e a classe do ponto são faladas.
- **Leitura automática** — a varredura lê a imagem linha a linha (ou coluna a
  coluna), ao ritmo que se escolher.
- **Voz** — a app fala os estados, as cores e as classes em PT, EN ou ES; a
  interface muda de idioma sozinha, pelo idioma do navegador.
- **Segmentação** — 150 classes do ADE20K (SegNeXt), corridas no próprio
  navegador: nada sai do computador.
- **Offline** — instalada, a app abre sem rede e segmenta sem ligação nenhuma.

## Requisitos

- Node.js 20.19+ e npm 10+.

## Rodar

```bash
npm install
npm run dev          # desenvolvimento, em http://localhost:5173
```

```bash
npm run build        # gera o dist/
npm run preview      # serve o build, em http://localhost:4173
```

## Instalar no celular

A app é uma PWA: sirva o `dist/` atrás de HTTPS, abra no Chrome do celular e
toque em **Instalar aplicativo**. A partir daí ela abre sozinha, sem o Chrome, e
sobrevive a perder a rede.

## Os modelos de segmentação

A segmentação corre com o SegNeXt (MSCAN-T/S/B/L). Os pesos não vêm no
repositório por causa do tamanho (363 MB no total, e o GitHub não aceita
ficheiros acima de 100 MB): descarregue-os no release
[**models-v1**](https://github.com/rafaelbr/handsight-app/releases/tag/models-v1) e
coloque cada `model.onnx` dentro de `public/models/<backbone>-ade20k/onnx/`.
Sem os pesos todo o resto da app funciona; só a segmentação fica indisponível.
(A demo do Pages já traz dois deles, o MSCAN-S e o MSCAN-T.)

| Backbone | Peso | mIoU (ADE20K) | Papel |
|---|---|---|---|
| MSCAN-T | 17 MB | 41,1 | o mais rápido (usado quando não há GPU) |
| MSCAN-S | 53 MB | 44,3 | o padrão quando há GPU |
| MSCAN-B | 106 MB | 48,5 | o mais preciso dos leves |
| MSCAN-L | 187 MB | 51,0 | o mais preciso |

## Privacidade

Nada sai do computador. A chave da **Revisão IA** — opcional, e configurada pelo
próprio utilizador — fica só no `sessionStorage` do navegador e morre com o
separador. O único pedido para fora é o endpoint que o utilizador escrever nas
Configurações; sem endpoint configurado, nada é enviado.

## Acessibilidade

A interface é feita para leitor de tela e teclado, com som e voz como caminho
principal. O que foi corrigido ficou registado em `docs/acessibilidade.md`.

## Licenças

- Código: Apache-2.0 — ver `LICENSE`.
- Fonte da marca: Squarish Sans CT SC (SIL OFL 1.1) — ver `src/fonts/OFL.txt`.
- Fotografia inicial: John De Leon, Pexels License — ver `IMAGE-CREDITS.md`.

## Estrutura

```
handsight-app/
├── index.html · vite.config.js · package.json
├── public/
│   ├── manifest.webmanifest   # a app instalável
│   ├── sw.js                  # service worker: o casco + os pesos
│   ├── icons/                 # ícones da PWA e da aba
│   └── models/                # os .onnx entram aqui (ver acima)
├── src/
│   ├── core/                  # áudio, voz, geometria, idiomas, nomes de cor
│   └── features/              # a câmera, a máscara, a leitura, os painéis
└── docs/acessibilidade.md
```