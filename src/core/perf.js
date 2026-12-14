// Medição do custo de cada etapa.
//
// O modo automático da câmara corre um ciclo por quadro: capturar o vídeo,
// copiar, balancear o branco, mediana, quantizar, pintar — e, ao lado, pedir a
// máscara ao motor. Quando o ciclo anda lento, adivinhar a etapa cara saiu
// caro: a mediana, que parecia o gargalo por ser O(k²), é afinal um histograma
// deslizante quase O(1). Este módulo mede, para a próxima optimização ter
// números em vez de palpites.
//
// A medição está sempre ligada, de propósito: performance.now() custa uma
// fracção de microssegundo, e ter os números desde o primeiro dia vale mais do
// que a poupança. relatorio() dá o resultado; zerar() começa uma volta nova.
//
// As medidas de ganho de cada optimização ficam anotadas em
// docs/desempenho.md — este módulo só produz os números.

const etapas = new Map();
const contagens = new Map();
// De quando é esta volta: as taxas por segundo são medidas contra ela.
let desde = performance.now();

function obter(nome) {
  let e = etapas.get(nome);
  if (!e) {
    e = { nome, n: 0, total: 0, ultimo: 0, max: 0 };
    etapas.set(nome, e);
  }
  return e;
}

/** Acrescenta um tempo já medido, a uma etapa. */
export function acumular(nome, ms) {
  const e = obter(nome);
  const valor = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  e.n += 1;
  e.total += valor;
  e.ultimo = valor;
  if (valor > e.max) e.max = valor;
}

/** Mede uma função sincrona e devolve o que ela devolveu. */
export function medir(nome, fn) {
  const t0 = performance.now();
  try {
    return fn();
  } finally {
    acumular(nome, performance.now() - t0);
  }
}

/**
 * Envolve um gerador, medindo o tempo gasto DENTRO dele — o que ele gasta a
 * trabalhar, não as pausas em que devolve o controlo ao navegador. É o que a
 * mediana precisa: ela é um gerador que cede a cada três linhas, e sem isto o
 * tempo medido incluiria a espera entre blocos.
 */
export function* medido(nome, gerador) {
  let t0 = performance.now();
  let resultado = gerador.next();
  while (!resultado.done) {
    acumular(nome, performance.now() - t0);
    yield resultado.value;
    t0 = performance.now();
    resultado = gerador.next();
  }
  acumular(nome, performance.now() - t0);
}

/** Conta um acontecimento: pedidos, respostas, quadros deitados fora. */
export function contar(nome, passo = 1) {
  contagens.set(nome, (contagens.get(nome) || 0) + passo);
}

export function zerar() {
  etapas.clear();
  contagens.clear();
  desde = performance.now();
}

/**
 * O resultado, com a etapa mais pesada primeiro.
 *
 * As contagens vêm com a taxa por segundo: uma máscara pintada a 7/s não é a
 * mesma coisa que 7 máscaras pintadas numa volta de 20 s, e a diferença é
 * exactamente o que interessa quando se pergunta se a segmentação acompanha.
 */
export function relatorio() {
  const segundos = Math.max(0.001, (performance.now() - desde) / 1000);
  return {
    segundos: Math.round(segundos * 100) / 100,
    etapas: [...etapas.values()]
      .map((e) => ({
        nome: e.nome,
        n: e.n,
        total: Math.round(e.total * 100) / 100,
        media: e.n ? Math.round((e.total / e.n) * 100) / 100 : 0,
        ultimo: Math.round(e.ultimo * 100) / 100,
        max: Math.round(e.max * 100) / 100,
      }))
      .sort((a, b) => b.total - a.total),
    contagens: [...contagens.entries()]
      .map(([nome, n]) => ({
        nome,
        n,
        porSegundo: Math.round((n / segundos) * 100) / 100,
      }))
      .sort((a, b) => b.n - a.n),
  };
}

/**
 * Quanto do ciclo ainda não está explicado pelas etapas medidas: a diferença
 * entre o ciclo inteiro e a soma das partes. Se este número for grande, o
 * custo está fora das etapas — num temporizador, num yield, na espera.
 *
 * A máscara NÃO entra na soma: ela corre no worker, em paralelo, e o seu tempo
 * não está dentro do ciclo. Somá-la daria um número negativo e sem sentido.
 */
const DENTRO_DO_CICLO = [
  "captura.video",
  "captura.leitura",
  "ganhosBrancos",
  "copia",
  "aoVivo.copiar",
  "balancoBranco",
  "mediana",
  "quantizacao",
  "aoVivo.marcar",
  "aoVivo.leitura",
  "pintura",
];

export function naoExplicado() {
  const ciclo = etapas.get("ciclo");
  if (!ciclo || !ciclo.n) return 0;
  let partes = 0;
  for (const nome of DENTRO_DO_CICLO) {
    const e = etapas.get(nome);
    if (e) partes += e.total;
  }
  return Math.round((ciclo.total - partes) * 100) / 100;
}