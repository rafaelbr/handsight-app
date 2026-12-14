// O SENSOR DA GPU
// ===============
//
// A app descobre que a GPU morreu por um caminho indirecto: a mascara falha e
// a mensagem vem do motor. Mas ha um caminho directo, e e o que interessa:
// quando o PROCESSO DA GPU do browser morre, o Chrome perde todos os contextos
// de GPU que tinha abertos - e avisa com o evento `webglcontextlost`.
//
// E o que acontece no telefone: o ort-web cria a sessao do WebGPU, o driver
// Vulkan da Adreno crasha dentro de `vkCreateComputePipelines`, e o processo
// da GPU do Chrome vai abaixo. O browser reinicia-o - e a reinicializacao
// demora **quarenta e quatro segundos** neste aparelho. Durante esse tempo:
//
//   * o palco nao pode ser repintado (nao ha GPU para desenhar);
//   * a fotografia desaparece do canvas, porque a superficie de desenho foi
//     descartada - e so volta com uma pintura nova, que a rotacao do ecra
//     provocava;
//   * a thread principal fica travada, porque qualquer operacao que dependa
//     da GPU (ler um pixel de um canvas acelerado, por exemplo) fica a
//     espera de uma GPU que nao volta.
//
// O sensor nao e um detector de "a GPU esta lenta": e um detector de "a GPU
// MORREU". E o que ele evita e o pior - a app nao volta a pedir a GPU (o
// crash repete-se, e cada repeticao custa outra reinicializacao de quarenta
// e quatro segundos), e a app sabe que o palco esta vazio sem precisar de
// o ler (e o ler, com a GPU em baixo, e o que trava a thread).
//
// O sensor e um canvas de 1x1 com um contexto WebGL. Nao se ve, nao custa
// nada (um pixel), e e o unico modo de o browser dizer "a GPU morreu" sem
// adivinhar.
//
// Se o browser nao tem WebGL nenhum, nao ha sensor - e nao ha GPU para
// perder. A app fica como estava.
let canvas = null;
let contexto = null;
// A GPU esta viva? Comeca viva: enquanto o sensor nao disser nada, presume-se
// que a GPU esta de pe.
let viva = true;
const ouvintesMorreu = new Set();
const ouvintesVoltou = new Set();

/** A GPU esta de pe? */
export function gpuViva() {
  return viva;
}

/** Chamado quando a GPU morre. */
export function aoMorrerGPU(ouvinte) {
  ouvintesMorreu.add(ouvinte);
  return () => ouvintesMorreu.delete(ouvinte);
}

/** Chamado quando a GPU volta (o browser recria o contexto). */
export function aoVoltarGPU(ouvinte) {
  ouvintesVoltou.add(ouvinte);
  return () => ouvintesVoltou.delete(ouvinte);
}

function avisar(ouvintes) {
  for (const ouvinte of ouvintes) {
    try {
      ouvinte();
    } catch (erro) {
      // Um ouvinte que falha nao pode impedir os outros de correrem.
      console.error("HandSight: o ouvinte da GPU falhou", erro);
    }
  }
}

/**
 * Instala o sensor. Chamar uma vez, no arranque da app.
 *
 * O contexto WebGL e pedido com `failIfMajorPerformanceCaveat: false` (o
 * valor de omissao), para que o browser entregue um contexto por software
 * quando nao ha GPU - um sensor que falha nao serve para nada, e o que
 * interessa e saber quando a GPU MORRE, nao se ela existe.
 */
export function instalarSondaGPU() {
  if (canvas) return;

  try {
    canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    // O canvas nao vai para o ecrã: e um sensor, nao um desenho.
    canvas.style.display = "none";
    contexto =
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl") ||
      null;
  } catch {
    contexto = null;
  }

  // Sem WebGL nao ha sensor. E tambem nao ha GPU que possa morrer - a app
  // fica como estava, sem eventos.
  if (!contexto) {
    viva = true;
    return;
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    // O contexto perdeu-se: a GPU foi abaixo (ou o browser precisou dela).
    //
    // O `preventDefault` E FEITO, e e o que permite ao browser restaurar o
    // contexto: sem ele, o contexto fica morto para sempre e o evento
    // `webglcontextrestored` nunca chega - e sem esse evento a app nunca
    // sabe que a GPU voltou, nem quando pode pintar o palco outra vez.
    // (Com o `preventDefault`, o browser recria o contexto e avisa - que e
    // exactamente o que o sensor precisa de saber.)
    event.preventDefault();
    if (!viva) return;
    viva = false;
    avisar(ouvintesMorreu);
  });

  canvas.addEventListener("webglcontextrestored", () => {
    if (viva) return;
    viva = true;
    avisar(ouvintesVoltou);
  });
}
