import { defineConfig } from "vite";

// A ajuda externa fala directamente com o serviço que o utilizador configurar:
// não há endpoint da NVIDIA aqui, nem chave que venha com o app. O browser
// faz o pedido ao endpoint do utilizador; se esse serviço não permitir CORS, a
// chamada falha e o painel da IA explica isso.
//
// O /florence pertence a uma página de teste antiga e não é usado pela app;
// fica como está.

// A lista dos ficheiros do build, para o service worker guardar tudo no
// install.
//
// Os nomes dos assets levam um hash (index-a1b2c3.js), e por isso nenhuma lista
// escrita à mão pode estar certa: a cada build os nomes mudam. O plugin emite
// `sw-assets.json` no fim de cada build, com os ficheiros que o bundle produziu,
// e o service worker lê esse ficheiro quando instala. Sem isto a app instalada
// abria o HTML do cache mas não o JS nem o CSS - um casco vazio.
function listaAssetsDoBuild() {
  return {
    name: "handsight:sw-assets",
    apply: "build",
    generateBundle(_options, bundle) {
      const ficheiros = [];
      for (const [nome, saida] of Object.entries(bundle)) {
        if (saida.type === "asset" || saida.type === "chunk") ficheiros.push(`./${nome}`);
      }
      this.emitFile({
        type: "asset",
        fileName: "sw-assets.json",
        source: `${JSON.stringify({ assets: ficheiros }, null, 2)}\n`,
      });

      // A identidade do build. O `build.json` diz QUAL e o build que o
      // servidor tem: a pagina compara-o com os ficheiros que ela propria
      // carregou, e descobre assim que esta a correr um build antigo - o
      // caso de um service worker velho a servir HTML com o nome dos assets
      // de outra vez, onde o CSS desse nome ja nao existe e a app abre sem
      // estilo nenhum.
      //
      // O ficheiro e NOVO a cada build (por isso nunca esta no cache de um
      // service worker antigo) e nunca e guardado: e a rede que o traz.
      let id = 0;
      for (const nome of ficheiros) {
        for (let i = 0; i < nome.length; i++) {
          id = (id * 31 + nome.charCodeAt(i)) >>> 0;
        }
      }
      this.emitFile({
        type: "asset",
        fileName: "build.json",
        source: `${JSON.stringify({ build: id.toString(36), assets: ficheiros }, null, 2)}\n`,
      });
    },
  };
}

export default defineConfig({
  // Relative base so the built site also works when opened from a subfolder
  // or served by a simple static host.
  base: "./",
  plugins: [listaAssetsDoBuild()],
  server: {
    // On the network by default: the same address serves the phone on the
    // same Wi-Fi, which is how the app is tested on a real device.
    host: true,
    // O isolamento de origem (COOP/COEP) dá o SharedArrayBuffer de que os
    // threads do WASM precisam: sem ele o ort-web corre num thread só, e num
    // telefone a segmentação fica muito mais lenta.
    //
    // O "credentialless" e o DOIS headers: o "require-corp" bloquearia os
    // pedidos de sem credenciais a outros sites (uma foto de um URL, por
    // exemplo) que não tragam a sua propria politica de origem cruzada. Com
    // o "credentialless" o isolamento continua, e esses pedidos passam sem
    // cookie nenhum.
    //
    // Num servidor de producao estes headers sao do SERVIDOR, nao da app: o
    // build estatico nao os leva consigo. O README diz como os por.
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "credentialless",
    },
    watch: {
      // The backups are copies of the project: watching them only produces
      // reloads and file lock errors.
      ignored: ["**/backups/**", "**/dist/**"],
    },
  },
  preview: {
    // The build, served to the phone as well.
    host: true,
    port: 4173,
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "credentialless",
    },
  },
});