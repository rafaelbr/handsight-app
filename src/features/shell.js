// App shell: the bottom dock, the floating panels, and the toolbar in the card
// head that turns the quadrant mode on and off and moves between blocks.
//
// The page never scrolls; only a panel scrolls, inside itself. A panel opens
// over the image and closes on Escape, on the scrim or on its own close
// button, and only one is open at a time.
//
// The stage holds a single card and a single canvas, so there is nothing to
// switch: the toolbar in the card head chooses the quadrant mode, and the
// Original button only changes the appearance of the picture.

import { t, currentLang, localeLabel, localeShort, LOCALE_ORDER, text, formatNumber } from "../core/i18n.js";
import { layoutCanvases, setShowOriginal, isCameraLive, isLiveFxOn } from "../core/pipeline.js";
import { alternaFuncao } from "./dock.js";
import { isHelpActive } from "./helpList.js";
import { isSettingsActive } from "./settings.js";
import { isLanguageActive } from "./language.js";
import { alternaProcessamento } from "./camera.js";
import { openSettingsList, closeSettings } from "./settings.js";
import { openHelpList } from "./helpList.js";
import {
  setQuadrantMode,
  isQuadrantMode,
  moveSelection,
  canMove,
  blocksCount,
  hasSelection,
  selectedBlockPosition,
} from "./grid.js";
import { moveProbe } from "./sonifier.js";
import { isTrainingOn, trainingArrow, trainingHub } from "./training.js";

let dock = null;
let scrim = null;
let openSheet = null;

// ---- O tutorial ilustrado ----
//
// A primeira coisa que alguem precisa de saber e como meter uma imagem no
// programa. O tutorial e um painel com tres desenhos e tres frases: aparece
// sozinho na primeira visita, depois da marca, e fica sempre no botao da
// barra do topo.

const HOWTO_KEY = "handsight-howto-seen";

export function openHowto() {
  const painel = document.getElementById("p-howto");
  if (!painel) return false;
  openSheetFor(painel, null);
  return true;
}

/** O tutorial ja foi visto? (a primeira visita e a unica que o traz sozinho) */
export function howtoSeen() {
  try {
    return localStorage.getItem(HOWTO_KEY) === "1";
  } catch {
    return false;
  }
}

function markHowtoSeen() {
  try {
    localStorage.setItem(HOWTO_KEY, "1");
  } catch {
    /* sem armazenamento: o tutorial volta a aparecer, e nao ha nada a fazer */
  }
}

export function isSheetOpen(sheet) {
  return openSheet === sheet;
}

export function closeSheet() {
  if (!openSheet) return;
  openSheet.hidden = true;
  openSheet.classList.remove("show");
  scrim.classList.remove("show");
  openSheet = null;
  // Avisa quem depende do estado: as configurações soltam as setas, que
  // voltam a ser do modo quadrante.
  document.dispatchEvent(new CustomEvent("handsight:sheetclosed"));
}

export function openSheetFor(sheet, button) {
  const same = openSheet === sheet;
  closeSheet();
  if (same) return;

  // No animation: a panel that fades in can be caught mid-fade in a hidden tab
  // and then never appears, because the animation clock does not advance there.
  // Appearing on the click is the only behaviour that always works.
  sheet.hidden = false;
  sheet.classList.add("show");
  scrim.classList.add("show");
  openSheet = sheet;
  // O painel que se abriu: o foco NAO entra nele (as setas e que navegam), e
  // por isso o leitor de tela nunca diz o titulo. Quem o diz e a app - e o
  // titulo do painel e o que o leitor de tela nao sabe.
  document.dispatchEvent(
    new CustomEvent("handsight:sheetopen", { detail: { sheet } }),
  );
}

// ---- The controls card ----
//
// Four controls: Quadrantes turns the quadrant mode on and off, the four
// arrows move the selection one block at a time, and Original puts the
// untouched photograph on screen. The middle of the cross shows which block
// the reading is on, so the eye can confirm where the arrows have gone.
//
// A camera muda o emprego das setas: com ela aberta nao ha quadrantes, e a
// SETA ESQUERDA passa a ligar o processamento ao vivo. O nome do botao muda
// com o estado, porque quem usa com leitor de ecra precisa de ouvir o que o
// toque vai fazer - nao "mover a selecao" quando nao ha selecao nenhuma.

const DIRS = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

// A direção de cada seta, para a app a DIZER. O leitor de tela lê o nome do
// botão ("Move the probe down"), que é o que a seta faria - não o que
// aconteceu. E quando não há blocos para escolher, a seta mexe na sonda: aí a
// direção é a única coisa que o leitor não sabe.
const ACOES_SETA = {
  up: "Up",
  down: "Down",
  left: "Left",
  right: "Right",
};

// O nome de cada seta, nos dois trabalhos que ela tem fora do treino e da
// câmara: escolher um bloco (modo quadrantes) ou mexer na sonda (tela
// principal). O nome tem de dizer o trabalho que a seta tem AGORA - um nome
// que não combine com a função é pior do que nenhum: quem não vê a tela
// acredita no que ouve.
const NOMES_SETA = {
  up: { selecao: "Move selection up", sonda: "Move probe up" },
  down: { selecao: "Move selection down", sonda: "Move probe down" },
  left: { selecao: "Move selection left", sonda: "Move probe left" },
  right: { selecao: "Move selection right", sonda: "Move probe right" },
};

// O nome de uma seta, conforme o que ela está a fazer AGORA.
//
// A seta é um botão só, com quatro trabalhos diferentes: no treino troca de
// imagem e de nível; com a câmara aberta a esquerda liga o processamento ao
// vivo; dentro de um painel as de cima e de baixo levam o foco; no modo
// quadrantes andam de bloco em bloco; e na tela principal mexem na sonda.
//
// Cada trabalho tem o seu nome, e o nome troca com o trabalho. Uma seta
// desligada ainda tem nome - e o nome é o motivo de ela estar desligada.
function etiquetaSeta(name) {
  if (isTrainingOn()) return etiquetaSetaTreino(name);

  const aoVivo = isCameraLive();
  const painelAberto = Boolean(document.querySelector(".sheet.show"));

  // Dentro de um painel as setas de cima e de baixo levam o foco de um
  // controlo para o seguinte. As da esquerda e da direita não têm trabalho
  // lá dentro - excepto a esquerda, que com a câmara aberta liga o
  // processamento ao vivo.
  if (painelAberto) {
    if (name === "up") return text("Move focus up");
    if (name === "down") return text("Move focus down");
    if (name === "left" && aoVivo) {
      return isLiveFxOn() ? text("Stop live processing") : text("Start live processing");
    }
    return text("Not available in this panel");
  }

  // Com a câmara aberta não há blocos: a esquerda liga o processamento ao
  // vivo e as outras três ficam sem trabalho.
  if (aoVivo) {
    if (name === "left") {
      return isLiveFxOn() ? text("Stop live processing") : text("Start live processing");
    }
    return text("Not available with the camera on");
  }

  // No modo quadrantes as setas andam de bloco em bloco; sem ele, mexem na
  // sonda.
  const nome = isQuadrantMode() ? NOMES_SETA[name].selecao : NOMES_SETA[name].sonda;
  return text(nome);
}

// No modo de treino as setas mudam de emprego: a esquerda e a direita trocam
// de imagem, a de cima e a de baixo mudam de dificuldade. O nome da seta
// carrega o estado - qual a imagem e qual o nivel - para quem nao ve a tela.
function etiquetaSetaTreino(name) {
  const acao = {
    left: text("Previous training picture"),
    right: text("Next training picture"),
    up: text("Harder training level"),
    down: text("Easier training level"),
  }[name] || "";
  const hub = trainingHub();
  return `${acao}. ${t("train.arrow.state", {
    level: hub.level,
    image: formatNumber(hub.image),
    total: formatNumber(hub.total),
  })}`;
}

function initStageTools() {
  const quadBtn = document.getElementById("quadMode");
  const originalFloat = document.getElementById("originalFloat");
  const pickImage = document.getElementById("pickImage");
  const hubValue = document.getElementById("dirHubValue");
  const voltarBtn = document.getElementById("voltar");
  const dirButtons = {};
  for (const name of Object.keys(DIRS)) {
    dirButtons[name] = document.getElementById(`dir${name[0].toUpperCase()}${name.slice(1)}`);
  }

  // As setas ficam HABILITADAS SEMPRE: elas têm função em cada estado - mover o
  // bloco do quadrante, navegar a lista das configurações, andar pelos
  // controles de um painel. Desabilitar tiraria o único caminho pelo teclado.
  //
  // A camera é a exceção que confirma a regra: sem quadrantes, tres das setas
  // ficam sem função, e um botão que nao faz nada quando parece fazer é pior
  // que um botão desabilitado. A esquerda, que ganhou o processamento ao
  // vivo, fica habilitada - e carrega o nome e o estado do que faz.
  function syncControls() {
    const aoVivo = isCameraLive();
    const treino = isTrainingOn();
    const painelAberto = Boolean(document.querySelector(".sheet.show"));

    if (quadBtn) {
      quadBtn.setAttribute("aria-pressed", String(isQuadrantMode()));
      quadBtn.disabled = aoVivo || blocksCount() <= 1;
    }
    for (const [name, button] of Object.entries(dirButtons)) {
      if (!button) continue;
      // No modo de treino as quatro setas tem trabalho: duas trocam de imagem
      // e duas mudam de dificuldade. Nenhuma delas fica sem funcão.
      if (treino) {
        button.disabled = false;
        button.setAttribute("aria-label", etiquetaSetaTreino(name));
        button.removeAttribute("aria-pressed");
        continue;
      }
      if (aoVivo && name !== "left") {
        button.disabled = true;
        button.setAttribute("aria-label", etiquetaSeta(name));
        button.removeAttribute("aria-pressed");
        continue;
      }
      button.disabled = false;
      // O nome segue o trabalho da seta: bloco, sonda, foco ou câmara.
      button.setAttribute("aria-label", etiquetaSeta(name));
      if (name === "left") {
        // O estado de "accionada" so existe com a camera: fora dela a seta
        // nao e um interruptor, e um aria-pressado pendurado nela diria que
        // ha uma funcao ligada quando nao ha.
        if (isCameraLive()) button.setAttribute("aria-pressed", String(isLiveFxOn()));
        else button.removeAttribute("aria-pressed");
      }
    }
    if (hubValue) {
      if (treino) {
        hubValue.textContent = trainingHub().position;
      } else {
        const position = selectedBlockPosition();
        hubValue.textContent = position.index ? String(position.index) : "–";
      }
    }

    // O Voltar tem quatro donos, e so um de cada vez: as configuracoes, a
    // ajuda e o idioma (onde ele sobe um nivel ou fecha) e a camera (onde ele
    // tira a foto e fecha). Cada uma escrevia o seu proprio "disabled" neste
    // botao, e a camera nasca desabilitada - depois de a ajuda fechar,
    // ninguem mais o tornava a por de pe. Uma conta so, feita aqui, para os
    // quatro donos.
    //
    // Na tela principal o Voltar tem um quinto trabalho: sair do modo
    // quadrantes (ou largar o bloco escolhido). Antes ficava desabilitado
    // sempre - apagado, a parecer uma coisa partida - mesmo com o modo
    // quadrante ligado, que e a unica coisa que ali ha para desfazer.
    if (voltarBtn) {
      const donos = isHelpActive() || isSettingsActive() || isLanguageActive() || isCameraLive();
      const quadrantes = isQuadrantMode();
      const blocoEscolhido = hasSelection();
      voltarBtn.disabled = !donos && !quadrantes && !blocoEscolhido;
      // Com a camera aberta e nenhum painel na tela, o nome do botao diz o que
      // o toque faz: "tirar a imagem e fechar a câmera" explica o que o toque
      // vai fazer - e o que fica no palco. Nos outros casos o nome e "Voltar" -
      // o rotulo visivel esta escondido, e o nome acessivel tem de existir
      // mesmo assim.
      if (isCameraLive() && !painelAberto) {
        voltarBtn.setAttribute("aria-label", text("Close the camera"));
      } else if (!donos && !painelAberto && quadrantes) {
        voltarBtn.setAttribute("aria-label", text("Exit quadrants"));
      } else if (!donos && !painelAberto && blocoEscolhido) {
        voltarBtn.setAttribute("aria-label", text("Show the whole picture"));
      } else {
        voltarBtn.setAttribute("aria-label", text("Back"));
      }
    }
  }

  quadBtn?.addEventListener("click", () => {
    setQuadrantMode(!isQuadrantMode());
  });

  // O Original virou uma etiqueta colada na imagem, fora do card: some com a
  // foto sem processamento e volta, como antes.
  originalFloat?.addEventListener("click", () => {
    const next = originalFloat.getAttribute("aria-pressed") !== "true";
    setShowOriginal(next);
    originalFloat.setAttribute("aria-pressed", String(next));
  });



  // O botão Imagem abre DIRECTO o selector de ficheiros: no telemóvel, um
  // painel a mais para chegar à escolha da foto é um passo que não serve para
  // nada. O selector é o MESMO que a área de soltar do painel usa, por isso o
  // carregamento continua igual - só o caminho do botão mudou.
  //
  // O painel da imagem (#p-source) continua no código, com o seu `hidden` e
  // com todas as suas funções: o arrastar para a janela, o Ctrl + V e o
  // carregamento por URL não dependem dele. O painel só deixou de ser a porta
  // de entrada.
  pickImage?.addEventListener("click", () => {
    document.getElementById("upload")?.click();
  });

  for (const [name, button] of Object.entries(dirButtons)) {
    button?.addEventListener("click", () => {
      // No modo de treino as setas sao do treino: a esquerda e a direita
      // trocam de imagem, a de cima e a de baixo mudam de dificuldade.
      if (isTrainingOn()) {
        trainingArrow(name);
        return;
      }
      // Com a camera aberta a seta esquerda nao move bloco nenhum: liga o
      // processamento ao vivo. As outras tres nao fazem nada nesse estado.
      if (isCameraLive()) {
        if (name === "left") alternaProcessamento();
        return;
      }
      // Sem blocos para escolher (o modo quadrante esta desligado) nao ha
      // bloco nenhum para andar: a seta mexe na sonda - e a app diz a
      // direcao, que o leitor de tela nao sabe.
      //
      // A direcao vai com a sonda: o sonifier põe a direcao na MESMA fila do
      // valor novo do ponto, e a frase sai inteira («Baixo. Azul.»). Se a
      // direcao saísse noutra frase, depois, ela cortava o valor a meio.
      if (!isQuadrantMode() && !document.querySelector(".sheet.show")) {
        moveProbe(DIRS[name][0], DIRS[name][1], false, text(ACOES_SETA[name]));
        return;
      }
      moveSelection(...DIRS[name]);
    });
  }

  // O Voltar na tela principal: sai do modo quadrantes, ou larga o bloco
  // escolhido e volta a imagem inteira.
  //
  // O botao tem outros donos (as configuracoes, a ajuda, o idioma e a camera),
  // e cada um trata o toque como o seu. Para saber de quem era o toque
  // ANTES de eles o tratarem, o estado e guardado num ouvinte do documento
  // em captura - que corre antes de todos os outros.
  let voltarEhDoShell = false;
  document.addEventListener("click", (event) => {
    if (!event.target?.closest?.("#voltar")) return;
    voltarEhDoShell =
      !isHelpActive() &&
      !isSettingsActive() &&
      !isLanguageActive() &&
      !isCameraLive() &&
      !document.querySelector(".sheet.show");
  }, true);

  voltarBtn?.addEventListener("click", () => {
    if (!voltarEhDoShell) return;
    if (isQuadrantMode()) {
      setQuadrantMode(false);
      return;
    }
    // Sem modo quadrante, mas com um bloco escolhido: o Voltar larga o
    // bloco e a imagem inteira volta ao palco.
    if (hasSelection()) setQuadrantMode(false);
  });

  // The block count, the selection and the mode all decide what is clickable.
  // A camera tambem: com ela aberta as setas trocam de funcao.
  document.addEventListener("handsight:selectionchange", syncControls);
  // A abertura e o fecho das configuracoes e da ajuda tambem mudam o que as
  // setas podem fazer: e o aviso do Voltar, que tem tres donos.
  document.addEventListener("handsight:panelchange", syncControls);
  document.addEventListener("handsight:quadmode", syncControls);
  document.addEventListener("handsight:image", syncControls);
  document.addEventListener("handsight:layout", syncControls);
  document.addEventListener("handsight:livefx", syncControls);
  document.addEventListener("handsight:camera", syncControls);
  document.addEventListener("handsight:imageloaded", syncControls);
  // O modo de treino muda o emprego das setas: o nome delas e o que fazem.
  document.addEventListener("handsight:train", syncControls);

  syncControls();
}

// A faixa ( o card e o menu ) é a única região que o painel não cobre: ele
// para na lateral dela, como era antes. A medida vem da própria faixa, em
// pixels, porque o tamanho e o lado dela mudam com a tela - e não há valor
// fixo no CSS que sirva nos dois sentidos.
function medeFaixa() {
  const faixa = document.querySelector(".rail");
  if (!faixa) return;
  const r = faixa.getBoundingClientRect();
  // O painel para na LATERAL da faixa: na tela deitada ela é a coluna da
  // direita, então o painel perde a largura dela; na tela de pé ela é a fileira
  // de baixo, e o painel perde a altura. É a medida da faixa, não a distância
  // até a borda - ela encosta na borda.
  const deitada = window.innerWidth >= window.innerHeight;
  document.documentElement.style.setProperty(
    "--rail-direita",
    `${deitada ? Math.round(r.width) : 0}px`,
  );
  document.documentElement.style.setProperty(
    "--rail-baixo",
    `${deitada ? 0 : Math.round(r.height)}px`,
  );
}

export function initShell() {
  dock = document.querySelector(".dock");
  scrim = document.getElementById("scrim");
  if (!dock) return;

  // O menu tem dois tipos de botão: os interruptores (liga/desliga da função,
  // que não abrem painel) e o de Configurações, que abre a lista. O painel de
  // cada função só se chega pelas configurações.
  dock.addEventListener("click", (event) => {
    const button = event.target.closest(".dock-btn");
    if (!button || button.disabled) return;

    if (button.dataset.toggle) {
      alternaFuncao(button.dataset.toggle, button);
      return;
    }
    // O botão de Configurações abre a LISTA, não um painel: o painel de cada
    // função só se chega pelo segundo nível.
    if (button.classList.contains("dock-settings")) {
      openSettingsList();
      return;
    }
    const panel = document.getElementById(button.dataset.panel);
    if (panel) openSheetFor(panel, button);
  });

  // Sem clique no fundo: com um painel aberto o usuário precisa continuar
  // alcançando as setas e o menu - e o fundo cobria os dois. O painel fecha no
  // seu próprio X, no Esc, e pelo Voltar quando são as configurações.
  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", closeSheet);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && openSheet) closeSheet();
  });

  // A fresh page should never leave a panel marked as open.
  document.querySelectorAll(".sheet").forEach((sheet) => {
    sheet.hidden = true;
    sheet.classList.remove("show");
  });

  // A fronteira do painel é a lateral da faixa: mede agora, e de novo sempre
  // que a tela mudar de tamanho ou o layout for refeito.
  medeFaixa();
  window.addEventListener("resize", medeFaixa);
  document.addEventListener("handsight:layout", medeFaixa);

  // A ajuda vive fora do menu: o "?" abre a LISTA de assuntos, e cada item
  // abre a sua explicação - o mesmo percurso das Configurações. Nada aqui
  // liga ou desliga: é só ler.
  const stageHelp = document.getElementById("stageHelp");
  stageHelp?.addEventListener("click", () => {
    openHelpList();
  });

  // O tutorial: agora e um item da lista de Ajuda, aberto pelo "?". Quem o
  // fecha com o X marca que ele ja foi visto - para nao voltar sozinho na
  // visita seguinte. (O Voltar nao marca: voltar para a lista e sair do
  // tutorial sem o ter fechado, e o tutorial continua por ver.)
  document
    .querySelector("#p-howto [data-close]")
    ?.addEventListener("click", markHowtoSeen);

  // The Image panel gets out of the way once the new picture is on the
  // canvas: the whole point of loading it is to look at the result.
  document.addEventListener("handsight:imageloaded", () => {
    const sourcePanel = document.getElementById("p-source");
    if (sourcePanel && openSheet === sourcePanel) closeSheet();
  });

  // A new picture starts on the whole image, with the mode off and the
  // untouched photograph out of the way.
  document.addEventListener("handsight:image", () => {
    setQuadrantMode(false);
    setShowOriginal(false);
    document.getElementById("originalFloat")?.setAttribute("aria-pressed", "false");
  });

  initStageTools();
}
