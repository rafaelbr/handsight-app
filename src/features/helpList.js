// A lista de Ajuda: a mesma navegação de dois níveis das Configurações.
//
// ANTES havia dois botões na barra do topo: o "?" (que explicava a imagem) e
// o do tutorial (como colocar uma imagem). AGORA há um só. O "?" abre uma
// LISTA com os assuntos, e cada item abre a sua explicação - o mesmo
// percurso do menu de Configurações, com os mesmos controlos:
//
//   - as setas sobem e descem na lista (ou nos itens do painel);
//   - o botão do meio (o de Quadrantes) vira OK e confirma;
//   - o Voltar volta um nível, e fecha a ajuda quando não há mais nível.
//
// O card das setas fica POR CIMA do painel (z-index 50 contra 40) e é
// exactamente por isso que a lista funciona: quem navega precisa de ver as
// setas enquanto a explicação está aberta. Um painel que as cobrisse deixaria
// o utilizador sem saber para onde está a ir.

import { t } from "../core/i18n.js";
import { openSheetFor, closeSheet } from "./shell.js";
import { ASSUNTOS, desenhaTopico, traduz } from "./helpContent.js";

// Os assuntos, na ordem da lista. Cada um aponta para um painel que já
// existe: nada de painel novo, só a porta de entrada.
//
// O "Boas-vindas e segurança" e a "Acessibilidade" saíram: o primeiro era o
// aviso de primeira visita, que o welcome já entrega e não precisa de segunda
// porta; o segundo era uma lista do que foi corrigido, que não é ajuda para
// usar a app.
// O primeiro assunto e o tutorial ilustrado da fotografia (p-howto, em
// index.html) - o unico com desenho, porque o desenho do botao ai vale mais
// do que a frase. Os outros sao o manual rapido, um por funcao, e o texto
// vive em helpContent.js.
//
// A ordem e a do percurso: por uma imagem, fotografar, ver ao vivo, medir
// (quadrantes e sonda), deixar ler, e depois as funcoes que se ajustam nas
// Configuracoes.
const ITENS = [
    { id: "howto", painel: "p-howto", nome: "How to add an image" },
    ...ASSUNTOS.map((a) => ({ id: a.id, conteudo: a.id, nome: a.nome })),
    { id: "seguranca", painel: "p-safety", nome: "Safety and privacy" },
];

let lista = null;
let nivel = "lista";           // "lista" | "secao"
let itemAtual = null;          // o id do item aberto
let indice = 0;                // a linha selecionada na lista
// Transição interna: enquanto a ajuda troca de nível, uma folha se fecha e
// outra se abre - e o aviso de "folha fechada" não pode zerar o estado no
// meio do movimento, senão o Voltar morre ao entrar numa seção.
let navegando = false;
let ativo = false;

export function isHelpActive() {
    return ativo;
}

export function isHelpAtList() {
    // A lista precisa estar REALMENTE na tela: se o painel fechou por outro
    // caminho (o X, o Esc) e o estado aqui ficou velho, as setas continuariam
    // sequestradas navegando uma lista invisível - e o modo quadrante, que é
    // dono delas nesse estado, pararia de responder.
    const painel = document.getElementById("p-help");
    return ativo && nivel === "lista" && Boolean(painel) && !painel.hidden;
}

/** Abre a ajuda na lista (o primeiro nível). */
export function openHelpList() {
    nivel = "lista";
    itemAtual = null;
    indice = 0;
    ativo = true;
    desenhaLista();
    navegando = true;
    try {
        openSheetFor(document.getElementById("p-help"), null);
    } finally {
        navegando = false;
    }
    atualizaBotoes();
}

/** Abre o item escolhido (o segundo nível). */
export function openHelpSection(id) {
    const item = ITENS.find((i) => i.id === id);
    if (!item) return false;

    // O assunto tem duas portes: um painel fixo (o tutorial ilustrado) ou a
    // folha do manual, que e desenhada com o texto do assunto. No segundo
    // caso, a folha e a mesma para todos - muda o conteudo, nao o painel.
    const painel = item.painel
        ? document.getElementById(item.painel)
        : document.getElementById("p-help-topic");
    if (!painel) return false;

    if (item.conteudo) desenhaTopico(item.conteudo);

    nivel = "secao";
    itemAtual = id;
    indice = ITENS.findIndex((i) => i.id === id);
    navegando = true;
    try {
        openSheetFor(painel, null);
    } finally {
        navegando = false;
    }
    // O foco entra no assunto desenhado: a lista ficou escondida, e o foco
    // que estava nela nao serve de nada para quem nao ve a tela.
    if (item.conteudo) {
        document.getElementById("helpTopicBody")?.focus?.();
    }
    atualizaBotoes();
    return true;
}

/**
 * O OK: na lista, abre o item selecionado. DENTRO de um painel, confirma o
 * que estiver focado - se nada estiver focado, focaliza o primeiro controlo,
 * para a próxima vez já ter alvo. Não fecha nada: fechar é papel do Voltar.
 */
export function helpOk() {
    if (!ativo) return false;
    if (nivel === "lista") {
        const item = ITENS[indice];
        if (item) openHelpSection(item.id);
        return true;
    }

    const item = ITENS.find((i) => i.id === itemAtual);
    const painel = item ? document.getElementById(item.painel) : null;
    if (!painel) return false;

    const focado = document.activeElement;
    // O foco precisa estar DENTRO do painel: se estiver no body ou fora, o OK
    // entra no primeiro controlo em vez de confirmar o que não é daqui.
    if (focado && painel.contains(focado) && focado !== document.body) {
        if (
            focado.tagName === "BUTTON" ||
            focado.tagName === "SELECT" ||
            focado.getAttribute("role") === "switch"
        ) {
            focado.click();
            return true;
        }
        if (focado.type === "checkbox" || focado.type === "range") {
            focado.dispatchEvent(new Event("change", { bubbles: true }));
            return true;
        }
        focado.click();
        return true;
    }

    // Nada focado: o OK aponta o primeiro controlo.
    const primeiro = painel.querySelector(
        "button:not([data-close]), select, input:not([type=hidden]), [role=switch]",
    );
    if (primeiro) primeiro.focus();
    return true;
}

/** O Voltar: um nível por toque. Do painel volta para a lista; da lista fecha. */
export function helpVoltar() {
    if (!ativo) return false;
    if (nivel === "secao") {
        nivel = "lista";
        itemAtual = null;
        desenhaLista();
        navegando = true;
        try {
            openSheetFor(document.getElementById("p-help"), null);
        } finally {
            navegando = false;
        }
        atualizaBotoes();
        return true;
    }
    closeHelp();
    return true;
}

export function closeHelp() {
    nivel = "lista";
    itemAtual = null;
    ativo = false;
    closeSheet();
    atualizaBotoes();
}

// O botão do meio e o Voltar só fazem sentido com a ajuda ativa.
function atualizaBotoes() {
    const aberto = ativo;
    const okBtn = document.getElementById("quadMode");
    if (okBtn) {
        okBtn.classList.toggle("is-ok", aberto);
        const rotulo = okBtn.querySelector(".lb");
        const nome = aberto ? t("settings.ok") : t("settings.quadrants");
        if (rotulo) rotulo.textContent = nome;
        // O rótulo visível está escondido: o nome acessível tem de mudar com
        // ele, senão o leitor de tela continua a dizer "Quadrantes" quando o
        // botão é o OK do painel.
        okBtn.setAttribute("aria-label", nome);
        // Aberto, este botão não é interruptor: tirar o estado evita que
        // anuncie "não pressionado" a um OK.
        if (aberto) okBtn.setAttribute("aria-pressed", "false");
    }
    // O "disabled" do Voltar nao e escrito aqui: o shell.js faz a conta dos
    // tres donos do botao (ajuda, configuracoes, camera), porque a camera
    // tambem precisa dele. Este e o aviso de que o estado mudou.
    // O evento e proprio da ajuda: a leitura automatica ouve a mudanca da
    // grade, e nao deve reiniciar por causa disto.
    document.dispatchEvent(new CustomEvent("handsight:panelchange"));
}

/** As setas, quando a lista está na tela. */
export function helpMover(delta) {
    if (!isHelpAtList()) return false;
    const total = ITENS.length;
    if (!total) return false;
    indice = (indice + delta + total) % total;
    desenhaLista();
    falaLinha();
    return true;
}

/**
 * As setas DENTRO de um painel: movem o foco entre os controlos, para o OK
 * ter sempre um alvo. Sob e desce percorrem a lista de controlos; não fecham
 * nada.
 */
export function helpMoverSecao(delta) {
    if (!ativo || nivel !== "secao") return false;
    const item = ITENS.find((i) => i.id === itemAtual);
    if (!item) return false;
    const painel = document.getElementById(item.painel);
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
    const item = ITENS[indice];
    if (!item) return;
    document.dispatchEvent(new CustomEvent("handsight:announce", {
        detail: { text: `${traduz(item.nome)} — ${t("list.position", {
        index: indice + 1,
        total: ITENS.length,
      })}` },
    }));
}

function desenhaLista() {
    if (!lista) return;
    lista.replaceChildren(
        ...ITENS.map((item, i) => {
            const li = document.createElement("li");
            li.className = "settings-item" + (i === indice ? " is-selected" : "");
            li.dataset.help = item.id;
            // Lista acessível: a linha é um item de lista, não uma option com
            // um botão dentro. A linha escolhida leva aria-current.
            if (i === indice) li.setAttribute("aria-current", "true");
            else li.removeAttribute("aria-current");

            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "settings-item-btn";
            // O nome do assunto é texto de interface (How to add an image, The
            // picture...), não uma mensagem de estado: é `text()` que o traduz.
            botao.textContent = traduz(item.nome);
            botao.addEventListener("click", () => {
                indice = i;
                openHelpSection(item.id);
            });
            li.append(botao);
            return li;
        }),
    );
}

export function initHelpList() {
    lista = document.getElementById("helpList");
    desenhaLista();

    // A lingua mudou: o manual e a lista sao refeitos na lingua nova. A folha
    // do assunto aberto e redesenhada com o texto novo - o conteudo e feito
    // em JS, e so o motor de traducao o sabe trocar.
    document.addEventListener("handsight:locale", () => {
        desenhaLista();
        if (nivel !== "secao" || !itemAtual) return;
        const item = ITENS.find((i) => i.id === itemAtual);
        if (item?.conteudo) desenhaTopico(item.conteudo);
    });

    document.getElementById("voltar")?.addEventListener("click", () => {
        helpVoltar();
    });

    // O OK (o antigo Quadrantes) vira confirma dentro da ajuda. A captura vem
    // antes do ouvinte do shell.js, que sem isso ligaria o modo quadrante no
    // meio da navegação.
    document.getElementById("quadMode")?.addEventListener("click", (event) => {
        if (ativo) {
            event.stopImmediatePropagation();
            helpOk();
        }
    }, true);

    // As setas: com a lista na tela elas navegam a lista; dentro de um painel
    // elas movem o foco entre os controlos (para o OK ter alvo); fora disso
    // continuam movendo o bloco do quadrante, como sempre fizeram.
    for (const [delta, idBtn] of [[-1, "dirUp"], [1, "dirDown"]]) {
        document.getElementById(idBtn)?.addEventListener("click", (event) => {
            if (helpMover(delta) || helpMoverSecao(delta)) {
                event.stopImmediatePropagation();
            }
        }, true);
    }

    // O painel fechou por outro caminho (o X, o Esc): o estado daqui tinha que
    // voltar para "fechado", senão as setas continuavam sequestradas por uma
    // lista que já não está na tela - e o modo quadrante parava de responder.
    document.addEventListener("handsight:sheetclosed", () => {
        // No meio de uma troca de nível, fechar é parte do movimento.
        if (navegando) return;
        if (ativo) {
            ativo = false;
            nivel = "lista";
            itemAtual = null;
            atualizaBotoes();
        }
    });
}