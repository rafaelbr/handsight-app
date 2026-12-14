// O painel de Configurações, e a navegação de dois níveis que ele tem.
//
// ANTES: cada função tinha um botão no menu que abria o painel dela.
// AGORA: os botões do menu são liga/desliga da função, e os painéis moram
// aqui dentro - o botão de Configurações abre a lista, a lista abre a seção.
//
// A navegação usa os MESMOS controles do palco, com outro papel:
//   - as setas sobem e descem na lista (ou nos itens da seção);
//   - o botão do meio (o de Quadrantes) vira OK e confirma;
//   - o Voltar volta um nível, e fecha as configurações quando não há mais
//     nível para voltar.
//
// Dois níveis: "lista" (as seções) e "secao" (o painel da função). O Voltar
// só desce um nível por toque, então fechar exige dois toques a partir da
// seção - força o usuário a perceber onde está, em vez de fechar sem querer.

import { t, text } from "../core/i18n.js";
import { openSheetFor, closeSheet } from "./shell.js";

// As seções, na ordem do menu. Cada uma aponta para o painel que já existe:
// nada de painel novo, só a porta de entrada. A Imagem ficou fora: o painel
// dela se abre pelo botão Imagem do card, direto.
const SECOES = [
    { id: "quant", painel: "p-quant", nome: "Quantization" },
    { id: "seg", painel: "segSection", nome: "Segmentation" },
    { id: "read", painel: "p-read", nome: "Reading" },
    { id: "voice", painel: "p-voice", nome: "Voice" },
    { id: "train", painel: "p-train", nome: "Training" },
    { id: "review", painel: "p-review", nome: "External AI" },
];

let lista = null;
let nivel = "lista";           // "lista" | "secao"
let secaoAtual = null;         // o id da seção aberta
let indice = 0;                // a linha selecionada na lista
// Transição interna: enquanto as configurações trocam de nível, uma folha se
// fecha e outra se abre - e o aviso de "folha fechada" não pode zerar o estado
// no meio do movimento, senão o Voltar morre ao entrar numa seção.
let navegando = false;
// As configurações ficam "ativas" da abertura da lista até o fecho total.
// Não é o mesmo que "o painel da lista está na tela": quando uma seção abre,
// ela toma o lugar da lista - e o Voltar/OK continuam valendo lá dentro.
let ativo = false;

export function isSettingsActive() {
    return ativo;
}

export function isSettingsAtList() {
    // A lista precisa estar REALMENTE na tela: se o painel fechou por outro
    // caminho (o X, o Esc) e o estado aqui ficou velho, as setas continuariam
    // sequestradas navegando uma lista invisível - e o modo quadrante, que é
    // dono delas nesse estado, pararia de responder.
    const lista = document.getElementById("p-settings");
    return ativo && nivel === "lista" && Boolean(lista) && !lista.hidden;
}

/** Abre as configurações na lista (o primeiro nível). */
export function openSettingsList() {
    nivel = "lista";
    secaoAtual = null;
    indice = 0;
    ativo = true;
    desenhaLista();
    navegando = true;
    try {
        openSheetFor(document.getElementById("p-settings"), null);
    } finally {
        navegando = false;
    }
    atualizaBotoes();
}

/** Abre a seção escolhida (o segundo nível). */
export function openSettingsSection(id) {
    const secao = SECOES.find((s) => s.id === id);
    if (!secao) return false;
    const painel = document.getElementById(secao.painel);
    if (!painel) return false;

    nivel = "secao";
    secaoAtual = id;
    ativo = true;
    indice = SECOES.findIndex((s) => s.id === id);
    navegando = true;
    try {
        openSheetFor(painel, null);
    } finally {
        navegando = false;
    }
    atualizaBotoes();
    return true;
}

/**
 * O OK, de controle remoto de televisão: na lista, abre a seção selecionada.
 * DENTRO de uma seção, confirma o que está focado - se nada estiver focado,
 * focaliza o primeiro controle, para a próxima vez já ter alvo. Não fecha
 * nada: fechar é papel do Voltar.
 */
export function settingsOk() {
    if (!ativo) return false;
    if (nivel === "lista") {
        const secao = SECOES[indice];
        if (secao) openSettingsSection(secao.id);
        return true;
    }

    const painel = document.getElementById(secaoAtual ? SECOES.find((s) => s.id === secaoAtual)?.painel : null);
    if (!painel) return false;

    const focado = document.activeElement;
    // O foco precisa estar DENTRO do painel: se estiver no body ou fora, o OK
    // entra no primeiro controle em vez de confirmar o que não é daqui.
    if (focado && painel.contains(focado) && focado !== document.body) {
        if (focado.tagName === "BUTTON" || focado.tagName === "SELECT" || focado.getAttribute("role") === "switch") {
            focado.click();
            return true;
        }
        if (focado.type === "checkbox" || focado.type === "range") {
            focado.focus();
            focado.dispatchEvent(new Event("change", { bubbles: true }));
            return true;
        }
        focado.click();
        return true;
    }

    // Nada focado: o OK aponta o primeiro controle.
    const primeiro = painel.querySelector(
        "button:not([data-close]), select, input:not([type=hidden]), [role=switch]",
    );
    if (primeiro) primeiro.focus();
    return true;
}

/**
 * O Voltar: um nível por toque. Da seção volta para a lista; da lista fecha.
 */
export function settingsVoltar() {
    if (!ativo) return false;
    if (nivel === "secao") {
        nivel = "lista";
        secaoAtual = null;
        desenhaLista();
        navegando = true;
        try {
            openSheetFor(document.getElementById("p-settings"), null);
        } finally {
            navegando = false;
        }
        atualizaBotoes();
        return true;
    }
    closeSettings();
    return true;
}

export function closeSettings() {
    nivel = "lista";
    secaoAtual = null;
    ativo = false;
    closeSheet();
    atualizaBotoes();
}

/** As setas, quando a lista está na tela. */
export function settingsMover(delta) {
    if (!isSettingsAtList()) return false;
    const total = SECOES.length;
    if (!total) return false;
    indice = (indice + delta + total) % total;
    desenhaLista();
    falaLinha();
    return true;
}

/**
 * As setas DENTRO de uma seção: movem o foco entre os controles do painel,
 // para o OK ter sempre um alvo. Sob e desce percorrem a lista de controles;
 // não fecham nada.
 */
export function settingsMoverSecao(delta) {
    if (!ativo || nivel !== "secao") return false;
    const secao = SECOES.find((s) => s.id === secaoAtual);
    if (!secao) return false;
    const painel = document.getElementById(secao.painel);
    if (!painel || painel.hidden) return false;

    const controles = [...painel.querySelectorAll(
        "button:not([data-close]), select, input:not([type=hidden]), [role=switch]",
    )].filter((el) => !el.closest("[hidden]"));
    if (!controles.length) return false;

    const atual = controles.indexOf(document.activeElement);
    const proximo = (atual + delta + controles.length) % controles.length;
    controles[proximo].focus();
    return true;
}

// A linha é anunciada: quem não vê a tela precisa saber onde o cursor está.
function falaLinha() {
    const secao = SECOES[indice];
    if (!secao) return;
    document.dispatchEvent(new CustomEvent("handsight:announce", {
        detail: { text: `${text(secao.nome)} — ${t("list.position", {
        index: indice + 1,
        total: SECOES.length,
      })}` },
    }));
}

// O botão do meio e o Voltar só fazem sentido com as configurações ativas.
function atualizaBotoes() {
    const aberto = ativo;
    // Avisa o palco: ele reavalia o que as setas podem fazer, que muda quando
    // a lista entra e sai da tela - e tambem o "disabled" do Voltar, que tem
    // tres donos (aqui, na ajuda e na camera) e por isso e contado no shell.
    // O evento e proprio das configuracoes: a leitura automatica ouve a
    // mudanca da grade, e nao deve reiniciar por causa disto.
    document.dispatchEvent(new CustomEvent("handsight:panelchange"));
    const okBtn = document.getElementById("quadMode");
    if (okBtn) {
        okBtn.classList.toggle("is-ok", aberto);
        const rotulo = okBtn.querySelector(".lb");
        const nome = aberto ? t("settings.ok") : t("settings.quadrants");
        if (rotulo) rotulo.textContent = nome;
        // O nome acessível segue o nome visível - e o OK aberto não é
        // interruptor.
        okBtn.setAttribute("aria-label", nome);
        if (aberto) okBtn.setAttribute("aria-pressed", "false");
    }
}

function desenhaLista() {
    if (!lista) return;
    lista.replaceChildren(
        ...SECOES.map((secao, i) => {
            const li = document.createElement("li");
            li.className = "settings-item" + (i === indice ? " is-selected" : "");
            li.dataset.section = secao.id;
            // Lista acessível: item de lista com aria-current, sem option e sem
            // botão dentro de option.
            if (i === indice) li.setAttribute("aria-current", "true");
            else li.removeAttribute("aria-current");

            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "settings-item-btn";
            // O nome da secção e texto de interface (Quantization, External
            // AI...), nao uma mensagem de estado: e `text()` que o traduz.
            botao.textContent = text(secao.nome);
            botao.addEventListener("click", () => {
                indice = i;
                openSettingsSection(secao.id);
            });
            li.append(botao);
            return li;
        }),
    );
}

export function initSettings() {
    lista = document.getElementById("settingsList");
    desenhaLista();

    document.getElementById("voltar")?.addEventListener("click", () => {
        settingsVoltar();
    });

    // O OK (o antigo Quadrantes) vira confirma dentro das configurações.
    // A captura vem antes do ouvinte do shell.js, que sem isso ligaria o modo
    // quadrante no meio da navegação.
    document.getElementById("quadMode")?.addEventListener("click", (event) => {
        if (ativo) {
            event.stopImmediatePropagation();
            settingsOk();
        }
    }, true);

    // As setas: com a lista na tela elas navegam a lista; dentro de uma seção
    // elas movem o foco entre os controles (para o OK ter alvo); fora disso
    // continuam movendo o bloco do quadrante, como sempre fizeram.
    for (const [delta, idBtn] of [[-1, "dirUp"], [1, "dirDown"]]) {
        document.getElementById(idBtn)?.addEventListener("click", (event) => {
            if (settingsMover(delta) || settingsMoverSecao(delta)) {
                event.stopImmediatePropagation();
            }
        }, true);
    }

    // O painel fechou por outro caminho (o X, o Esc): o estado daqui tinha que
    // voltar para "fechado", senão as setas continuavam sequestradas por uma
    // lista que não está mais na tela - e o modo quadrante parava de responder.
    document.addEventListener("handsight:sheetclosed", () => {
        // No meio de uma troca de nível, fechar é parte do movimento.
        if (navegando) return;
        if (ativo) {
            ativo = false;
            nivel = "lista";
            secaoAtual = null;
            atualizaBotoes();
        }
    });

    // Sem clique no fundo: o fundo não intercepta mais o toque, então o
    // usuário continua alcançando as setas e o menu com a lista aberta. A
    // lista fecha no seu X, no Esc, ou pelo Voltar (que sobe um nível).
}