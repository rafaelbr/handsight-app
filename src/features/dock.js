// Os interruptores do menu: cada botão liga e desliga a sua função, e o estado
// na tela é o mesmo do interruptor que já existe dentro do painel dela.
//
// O menu não abre mais painel nenhum - os painéis moram nas Configurações. Um
// toque no botão é um toque no interruptire equivalente, e é isso que acontece:
// o valor é trocado de verdade, não é um estado visual só do botão.

const INTERRUPTORES = {
  // id do botão no menu -> id do interruptire no painel
  quant: "filterOn",
  seg: "segOn",
  read: "autoScan",
  voice: "voiceGuidance",
  train: "trainOn",
};

/**
 * Liga ou desliga a função. A troca é feita no interruptire do painel, para
 * que o que o botão mostra e o que o painel mostr seja sempre a mesma coisa.
 * Devolve o estado novo.
 */
export function alternaFuncao(id, botao) {
  const alvo = document.getElementById(INTERRUPTORES[id]);
  if (!alvo) return;

  const novo = alvo.type === "checkbox" ? !alvo.checked : alvo.getAttribute("aria-pressed") !== "true";
  if (alvo.type === "checkbox") alvo.checked = novo;
  else alvo.setAttribute("aria-pressed", String(novo));

  // O painel reage ao "change" dele: dispara o mesmo evento que um toque.
  alvo.dispatchEvent(new Event("change", { bubbles: true }));

  if (botao) {
    botao.setAttribute("aria-checked", String(novo));
    botao.classList.toggle("is-on", novo);
  }
  return novo;
}

/** Poe todos os interruptores do menu no estado atual das funções. */
export function sincronizaDock() {
  for (const [id, alvoId] of Object.entries(INTERRUPTORES)) {
    const alvo = document.getElementById(alvoId);
    const botao = document.querySelector(`.dock-btn[data-toggle="${id}"]`);
    if (!alvo || !botao) continue;
    const ligado = alvo.type === "checkbox" ? alvo.checked : alvo.getAttribute("aria-pressed") === "true";
    botao.setAttribute("aria-checked", String(ligado));
    botao.classList.toggle("is-on", ligado);
  }
}

/**
 * Ouve os interruptires dos painéis: quando a função é ligada ou desligada
// por lá, o botão do menu acompanha - e não ao contrário, senão os dois
// ficam divergindo.
 */
export function initDock() {
  for (const [id, alvoId] of Object.entries(INTERRUPTORES)) {
    const alvo = document.getElementById(alvoId);
    if (!alvo) continue;
    alvo.addEventListener("change", () => {
      const botao = document.querySelector(`.dock-btn[data-toggle="${id}"]`);
      if (!botao) return;
      const ligado = alvo.type === "checkbox" ? alvo.checked : alvo.getAttribute("aria-pressed") === "true";
      botao.setAttribute("aria-checked", String(ligado));
      botao.classList.toggle("is-on", ligado);
    });
  }
  sincronizaDock();

  // O painel de segmentação é construído depois: o interruptore nasce tarde,
  // então a primeira sincronia acontece quando ele aparece.
  document.addEventListener("handsight:review", sincronizaDock);
}