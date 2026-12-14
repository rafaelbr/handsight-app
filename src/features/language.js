// O card do idioma.
//
// ANTES era um menu suspenso, colado ao botão da barra do topo: uma lista
// pequena que descia do botão. AGORA é um CARD grande, do mesmo formato do
// "?" (uma folha "sheet" com título, nota e lista), e o botão continua na
// barra do topo, ao lado do tema e da Ajuda, a mostrar o código do idioma em
// uso (EN/PT/ES).
//
// A navegação é a de sempre, a mesma das Configurações e da Ajuda:
//   - as setas sobem e descem na lista;
//   - o botão do meio (o de Quadrantes) vira OK e confirma a escolha;
//   - o Voltar fecha o card.
//
// O nome de cada idioma é o nome do próprio idioma (English, Português,
// Español), nunca traduzido: é assim que se reconhece a língua.

import { t, currentLang, setLang, localeLabel, localeShort, LOCALE_ORDER } from "../core/i18n.js";
import { showStatus } from "../core/pipeline.js";
import { openSheetFor, closeSheet } from "./shell.js";

let lista = null;
let indice = 0;                // a linha selecionada na lista
let ativo = false;              // o card está na tela

export function isLanguageActive() {
  return ativo;
}

export function isLanguageAtList() {
  // O card precisa estar REALMENTE na tela: se fechou por outro caminho (o X,
  // o Esc) e o estado aqui ficou velho, as setas continuariam sequestradas
  // por uma lista invisível - e o modo quadrante, que é dono delas nesse
  // estado, pararia de responder.
  const painel = document.getElementById("p-lang");
  return ativo && Boolean(painel) && !painel.hidden;
}

/** Abre o card do idioma, com a linha do idioma em uso já seleccionada. */
export function openLanguageList() {
  const painel = document.getElementById("p-lang");
  if (!painel) return false;
  indice = Math.max(0, LOCALE_ORDER.indexOf(currentLang()));
  ativo = true;
  desenhaLista();
  openSheetFor(painel, null);
  atualizaBotoes();
  focaLinha();
  return true;
}

/**
 * O OK: confirma o idioma da linha seleccionada. A escolha muda a interface
 * toda (e a voz) e o card fecha - a escolha está feita, e não há um segundo
 * nível para descer.
 */
export function languageOk() {
  if (!ativo) return false;
  const codigo = LOCALE_ORDER[indice];
  if (!codigo) return false;
  aplica(codigo);
  closeLanguage();
  return true;
}

/** O Voltar: fecha o card sem mudar o idioma. */
export function languageVoltar() {
  if (!ativo) return false;
  closeLanguage();
  return true;
}

export function closeLanguage() {
  const estava = ativo;
  ativo = false;
  closeSheet();
  atualizaBotoes();
  if (estava) devolveFoco();
}

/** As setas, quando o card está na tela. */
export function languageMover(delta) {
  if (!isLanguageAtList()) return false;
  const total = LOCALE_ORDER.length;
  if (!total) return false;

  // Se o foco estava dentro do card, fica lá: a lista é redesenhada a cada
  // passo, e o foco não pode cair no vazio.
  const painel = document.getElementById("p-lang");
  const focado = document.activeElement;
  const dentro = Boolean(focado) && painel.contains(focado);

  indice = (indice + delta + total) % total;
  desenhaLista();
  if (dentro) focaLinha();
  falaLinha();
  return true;
}

// A linha é anunciada: quem não vê a tela precisa saber onde o cursor está.
function falaLinha() {
  const codigo = LOCALE_ORDER[indice];
  if (!codigo) return;
  const mensagem = t("lang.pick", {
    name: localeLabel(codigo),
    index: indice + 1,
    total: LOCALE_ORDER.length,
  });
  document.dispatchEvent(new CustomEvent("handsight:announce", {
    detail: { text: mensagem },
  }));
}

// A escolha muda o idioma: a interface inteira e a voz passam para ele.
function aplica(codigo) {
  if (!codigo) return;
  if (codigo !== currentLang()) setLang(codigo);
  showStatus(t("lang.set", { name: localeLabel(codigo) }), 2600);
}

// O botão do meio e o Voltar só fazem sentido com o card aberto.
function atualizaBotoes() {
  const botao = document.getElementById("langToggle");
  if (botao) botao.setAttribute("aria-expanded", String(ativo));

  const okBtn = document.getElementById("quadMode");
  if (okBtn) {
    okBtn.classList.toggle("is-ok", ativo);
    const rotulo = okBtn.querySelector(".lb");
    const nome = ativo ? t("settings.ok") : t("settings.quadrants");
    if (rotulo) rotulo.textContent = nome;
    // O nome acessível segue o nome visível - e o OK aberto não é
    // interruptor.
    okBtn.setAttribute("aria-label", nome);
    if (ativo) okBtn.setAttribute("aria-pressed", "false");
  }

  // O palco precisa de saber: o Voltar tem quatro donos agora (a Ajuda, as
  // Configurações, o idioma e a câmera), e o "disabled" dele é contado no
  // shell.js.
  document.dispatchEvent(new CustomEvent("handsight:panelchange"));
}

function desenhaLista() {
  if (!lista) return;
  lista.replaceChildren(
    ...LOCALE_ORDER.map((codigo, i) => {
      const li = document.createElement("li");
      li.className = "settings-item" + (i === indice ? " is-selected" : "");
      li.dataset.lang = codigo;
      // Lista acessível: item de lista com aria-current, sem option.
      if (i === indice) li.setAttribute("aria-current", "true");
      else li.removeAttribute("aria-current");

      const botao = document.createElement("button");
      botao.type = "button";
      botao.className = "settings-item-btn";
      // O nome do idioma é o nome do próprio idioma, no seu próprio
      // alfabeto: nunca traduzido. Por isso o botão fica fora da passagem de
      // tradução.
      botao.setAttribute("data-i18n-skip", "");
      botao.textContent = localeLabel(codigo);
      botao.addEventListener("click", () => {
        indice = i;
        aplica(codigo);
        closeLanguage();
      });
      li.append(botao);
      return li;
    }),
  );
}

// O foco vai para a linha escolhida: quem usa o teclado entra logo na lista.
function focaLinha() {
  const item = lista?.querySelector(".settings-item.is-selected .settings-item-btn");
  if (item) item.focus();
}

// O foco volta ao botão que abriu o card - mas só se nenhum outro painel
// tiver aberto no entretanto (trocar de card abre outro).
function devolveFoco() {
  requestAnimationFrame(() => {
    if (!document.querySelector(".sheet.show")) {
      document.getElementById("langToggle")?.focus();
    }
  });
}

// O código no botão: EN, PT ou ES.
function syncCodigo() {
  const code = document.getElementById("langCode");
  if (code) code.textContent = localeShort(currentLang());
}

export function initLanguage() {
  lista = document.getElementById("langList");
  desenhaLista();

  // O botão da barra do topo abre o card; aberto, o mesmo botão fecha.
  document.getElementById("langToggle")?.addEventListener("click", () => {
    if (isLanguageAtList()) {
      closeLanguage();
      return;
    }
    openLanguageList();
  });

  // O Voltar fecha o card, sem mudar o idioma.
  document.getElementById("voltar")?.addEventListener("click", () => {
    languageVoltar();
  });

  // O OK (o antigo Quadrantes) vira confirma dentro do card do idioma. Este
  // ouvinte fica ANTES do do shell.js (initLanguage corre antes de initShell),
  // para que o modo quadrante não ligue no meio da navegação.
  document.getElementById("quadMode")?.addEventListener("click", (event) => {
    if (ativo) {
      event.stopImmediatePropagation();
      languageOk();
    }
  }, true);

  // As setas: com o card na tela elas andam na lista dos idiomas; fora dele
  // continuam movendo o bloco do quadrante, como sempre fizeram.
  for (const [delta, idBtn] of [[-1, "dirUp"], [1, "dirDown"]]) {
    document.getElementById(idBtn)?.addEventListener("click", (event) => {
      if (languageMover(delta)) {
        event.stopImmediatePropagation();
      }
    }, true);
  }

  // O teclado: as setas andam na lista enquanto o foco estiver dentro do
  // card. O Esc fecha, pelo shell.
  document.addEventListener("keydown", (event) => {
    if (!isLanguageAtList()) return;
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const painel = document.getElementById("p-lang");
    const focado = document.activeElement;
    if (!focado || !painel.contains(focado)) return;
    event.preventDefault();
    languageMover(event.key === "ArrowDown" ? 1 : -1);
  });

  // O card fechou por outro caminho (o X, o Esc): o estado aqui tinha que
  // voltar para "fechado", senão as setas continuariam sequestradas por uma
  // lista que já não está na tela.
  document.addEventListener("handsight:sheetclosed", () => {
    if (!ativo) return;
    ativo = false;
    atualizaBotoes();
    devolveFoco();
  });

  // O motor de idiomas avisa toda a mudança, incluindo a que este card
  // provocou: o código no botão e a linha seleccionada nunca ficam
  // desatualizados.
  document.addEventListener("handsight:locale", (event) => {
    const proximo = event.detail?.lang;
    if (!proximo) return;
    syncCodigo();
    if (LOCALE_ORDER.includes(proximo)) {
      indice = LOCALE_ORDER.indexOf(proximo);
      desenhaLista();
    }
  });

  syncCodigo();
}

// Exposed for the console: which languages this build offers.
export function debugLanguage() {
  return { current: currentLang(), available: LOCALE_ORDER };
}
