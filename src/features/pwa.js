// A app como PWA: o manifest, os ícones e o service worker.
//
// Só em produção. Com o servidor de desenvolvimento a app muda a cada
// gravação, e um service worker a servir cache aí seria um cache a mentir.
//
// O service worker só existe em contexto seguro: http://localhost ou HTTPS. Um
// IP da rede local (http://192.168.x.x) NÃO é contexto seguro - a app continua
// a abrir e a funcionar por lá, mas não instala e não guarda nada. É por isso
// que o teste no celular passa pelo encaminhamento de porto por USB, que faz o
// telefone falar com http://localhost.

/** A cor da barra do sistema, a acompanhar o tema da app. */
function pintaThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]:not([media])');
  if (!meta) return;
  const escuro = document.documentElement.dataset.theme !== "light";
  meta.content = escuro ? "#1b1a18" : "#ffffff";
}

export function initPwa() {
  pintaThemeColor();
  // O tema muda pelo botão (no cabeçalho e no welcome): o atributo no <html> é
  // o sítio onde os dois escrevem, e observá-lo cobre os dois de uma vez.
  new MutationObserver(pintaThemeColor).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  if (!import.meta.env.PROD) return;
  if (!("serviceWorker" in navigator)) return;

  const url = new URL(`${import.meta.env.BASE_URL}sw.js`, document.baseURI);

  // Um service worker NOVO tomou conta da pagina. A pagina aberta veio do
  // casco antigo - e um casco antigo pode pedir um JS ou um CSS que o build
  // novo ja nao tem (o servidor responde 504) e ficar a correr codigo velho
  // sem ninguem saber. Recarrega-se UMA vez, e so quando ja havia um
  // controlador: na primeira instalacao nao ha nada de velho para substituir,
  // e recarregar ai so interrompia o welcome.
  const jaControlada = Boolean(navigator.serviceWorker.controller);
  let aRecarregar = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!jaControlada || aRecarregar) return;
    aRecarregar = true;
    location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker.register(url, { scope: import.meta.env.BASE_URL })
      .catch(() => {
        // Sem service worker a app continua a funcionar: é só o offline e a
        // instalação que ficam de fora.
      });
  });

  // A pagina pode estar a correr um build que o servidor ja nao tem: e o que
  // acontece quando um service worker velho serve o HTML guardado, com o nome
  // dos assets de outra vez. O CSS desse nome da 504, a app abre sem estilo,
  // e o telefone conta symptomas que nao sao do codigo - a camera que trava
  // ao rodar, os quadros que nao correm.
  //
  // O `build.json` e a prova: nunca esta no cache de um worker antigo (e um
  // ficheiro novo a cada build), e por isso chega sempre pela rede. A pagina
  // compara-o com os ficheiros que ela propria carregou.
  setTimeout(verificaBuild, 1500);
  // O telefone fica com a app aberta horas. O build pode mudar entretanto:
  // a verificacao volta a cada minuto, e quando a pagina volta ao primeiro
  // plano. Sao duas perguntas pequenas a um ficheiro de algumas centenas de
  // bytes.
  setInterval(verificaBuild, 60000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) verificaBuild();
  });
}

// Os ficheiros do build que a pagina esta a correr: o script e o CSS do
// index. Os nomes com hash sao os que mudam a cada build.
function ficheirosDaPagina() {
  return [...document.querySelectorAll('script[src], link[rel="stylesheet"][href]')]
    .map((el) => (el.getAttribute("src") || el.getAttribute("href") || "").split("/").pop())
    .filter((nome) => /^index-[\w-]+\.(js|css)$/.test(nome));
}

// Quando o servidor nao responde, a verificacao nao insiste a cada minuto.
//
// O telefone que fala com o PC por USB ou pela rede local perde o servidor
// de vez em quando (o PC adormece, a rede muda, o cabo sai). Cada tentativa
// falhada e um `ERR_CONNECTION_REFUSED` no consola, dezoito em dezoito por
// minuto, e um erro repetido esconde o erro que importa.
//
// A regra: um pedido falhado espera cinco minutos antes de tentar outra vez.
// Um pedido que corre bem volta a cadencia normal.
const ESPERA_ENTRE_FALHAS_MS = 5 * 60 * 1000;
let proximaTentativa = 0;

async function verificaBuild() {
  if (!("serviceWorker" in navigator)) return;

  // Sem rede nao ha build novo para descobrir. O pedido seria recusado, e o
  // browser escreveria o erro no console a cada minuto - ruido para uma
  // situacao normal e prevista (a app offline), e nao para uma falha.
  if (navigator.onLine === false) return;

  // O servidor falhou ha pouco: espera-se. O `build.json` e um ficheiro de
  // algumas centenas de bytes - nao ha nada a perder em esperar.
  if (Date.now() < proximaTentativa) return;

  let info = null;
  try {
    const resposta = await fetch(`${import.meta.env.BASE_URL}build.json?nocache=${Date.now()}`, {
      cache: "no-store",
    });
    if (!resposta.ok) {
      proximaTentativa = Date.now() + ESPERA_ENTRE_FALHAS_MS;
      return;
    }
    info = await resposta.json();
  } catch {
    // Sem rede (ou sem o ficheiro, no desenvolvimento): nada a verificar. E o
    // servidor que nao esta a responder nao se tenta a cada minuto.
    proximaTentativa = Date.now() + ESPERA_ENTRE_FALHAS_MS;
    return;
  }

  // O servidor respondeu: a cadencia normal volta.
  proximaTentativa = 0;

  const assets = Array.isArray(info?.assets) ? info.assets : [];
  if (!assets.length) return;

  const daPagina = ficheirosDaPagina();
  if (!daPagina.length) return;

  const doBuild = new Set(assets.map((nome) => nome.split("/").pop()));
  const velho = daPagina.some((nome) => !doBuild.has(nome));
  if (!velho) return;

  // A pagina esta a correr um build que o servidor ja nao tem.
  const chave = `handsight:build:${info.build}`;

  // Ja se tentou uma vez e a pagina voltou a ser velha: o service worker esta
  // a servir o HTML guardado. Tira-se o worker (e o cache dele deixa de
  // interceptar) e recarrega-se: a proxima pagina vem da rede, com o build
  // novo. O worker novo instala-se a seguir e volta a guardar tudo.
  if (sessionStorage.getItem(chave)) {
    if (sessionStorage.getItem(`${chave}:sem-worker`)) return;
    sessionStorage.setItem(`${chave}:sem-worker`, "1");
    try {
      const registos = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registos.map((registo) => registo.unregister()));
    } catch {
      // Sem permissao para desregistar: a recarga ainda pode servir.
    }
    location.reload();
    return;
  }

  sessionStorage.setItem(chave, "1");
  location.reload();
}